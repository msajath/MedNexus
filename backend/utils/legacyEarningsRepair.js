const crypto = require('node:crypto');
const Appointment = require('../models/Appointment');
const Payment = require('../models/Payment');
const { creditCompletedAppointment } = require('./appointmentEarnings');

const validFee = fee => typeof fee === 'number' && Number.isFinite(fee) && fee >= 0 && fee <= 1000000 && /^\d+(?:\.\d{1,2})?$/.test(String(fee));

// A read-only proposal. Missing historic prices may use current admin fees only
// after an operator reviews this exact plan and explicitly chooses that policy.
function buildLegacyEarningsPlan(appointments, doctors, payments, includeActive = false) {
  const recorded = new Set(payments.map(payment => String(payment.appointment)));
  const profiles = new Map(doctors.map(doctor => [String(doctor._id), doctor]));
  const items = [];
  for (const appointment of appointments) {
    if (appointment.bookingHold || recorded.has(String(appointment._id))) continue;
    if (appointment.status !== 'completed' && !(includeActive && ['pending', 'confirmed'].includes(appointment.status))) continue;
    const missing = appointment.feeAtBooking === undefined || appointment.feeAtBooking === null;
    if (!missing && appointment.status !== 'completed') continue;
    const doctor = profiles.get(String(appointment.doctor));
    const fee = missing ? doctor?.fee : appointment.feeAtBooking;
    if (!validFee(fee) || (!missing && fee === 0)) continue;
    items.push({ id: String(appointment._id), doctorId: String(appointment.doctor), status: appointment.status,
      fee, missing, currency: 'USD', credit: appointment.status === 'completed' && fee > 0 });
  }
  items.sort((a, b) => a.id.localeCompare(b.id));
  const id = crypto.createHash('sha256').update(JSON.stringify(items)).digest('hex');
  return { id, items };
}

async function applyLegacyEarningsPlan(plan, actorId) {
  const result = { snapshots: 0, completedReviewed: 0 };
  for (const item of plan.items) {
    let appointment = await Appointment.findOne({ _id: item.id, doctor: item.doctorId,
      status: item.status, bookingHold: { $exists: false } });
    if (!appointment) throw new Error('A planned appointment changed; rebuild and review the plan');
    // A received or refunded entry wins over any proposal, including concurrent
    // completion/refund. Never overwrite or resurrect that payment history.
    if (await Payment.findOne({ appointment: appointment._id })) continue;
    if (item.missing && appointment.feeAtBooking == null) {
      appointment = await Appointment.findOneAndUpdate({ _id: item.id, status: item.status,
        doctor: item.doctorId, feeAtBooking: null, bookingHold: { $exists: false } }, { $set: {
        feeAtBooking: item.fee, feeSnapshotSource: 'legacy_admin_fee', feeSnapshotAt: new Date(),
        feeSnapshotBy: actorId, feeRepairId: plan.id,
      } }, { returnDocument: 'after', runValidators: true });
      if (!appointment) throw new Error('A planned price changed; rebuild and review the plan');
      result.snapshots += 1;
    }
    if (appointment.feeAtBooking !== item.fee) throw new Error('A planned price changed; rebuild and review the plan');
    if (item.credit) {
      await creditCompletedAppointment(appointment, actorId);
      result.completedReviewed += 1;
    }
  }
  return result;
}

module.exports = { buildLegacyEarningsPlan, applyLegacyEarningsPlan };
