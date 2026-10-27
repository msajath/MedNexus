const Payment = require('../models/Payment');
const crypto = require('crypto');

const idOf = (value) => value == null ? null : String(value._id || value);
const normalizePaymentReference = (value) => {
  const reference = typeof value === 'string' ? value.trim() : '';
  if (/[\u0000-\u001f\u007f]/.test(reference)) throw new Error('Payment reference contains invalid control characters');
  return reference;
};

const paymentFingerprint = ({ appointmentId, amountMinor, currency, method, reference }) =>
  crypto.createHash('sha256').update(JSON.stringify({
    appointmentId: String(appointmentId), amountMinor, currency, method,
    reference: normalizePaymentReference(reference),
  })).digest('hex');

const serializePayment = (payment) => ({
  id: idOf(payment), appointmentId: idOf(payment.appointment), doctorId: idOf(payment.doctor),
  patientId: idOf(payment.patient), amount: payment.amountMinor / 100, currency: payment.currency,
  method: payment.method, reference: payment.reference || '', status: payment.status,
  receivedAt: payment.receivedAt, recordedAt: payment.recordedAt, recordedBy: idOf(payment.recordedBy),
  refundedAt: payment.refundedAt || null, refundedBy: idOf(payment.refundedBy), refundReason: payment.refundReason || '',
});

const summarizePayments = (payments) => {
  const currencies = new Map();
  for (const payment of payments) {
    if (!['received', 'refunded'].includes(payment.status)) continue;
    const currency = payment.currency || 'LKR';
    if (!currencies.has(currency)) currencies.set(currency, { grossMinor: 0, refundedMinor: 0, receivedPayments: 0 });
    const totals = currencies.get(currency);
    totals.grossMinor += payment.amountMinor;
    if (payment.status === 'refunded') totals.refundedMinor += payment.amountMinor;
    else totals.receivedPayments += 1;
  }
  if (!currencies.size) currencies.set('LKR', { grossMinor: 0, refundedMinor: 0, receivedPayments: 0 });
  const byCurrency = [...currencies.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([currency, totals]) => ({
    receivedAmount: totals.grossMinor / 100, refundedAmount: totals.refundedMinor / 100,
    netReceived: (totals.grossMinor - totals.refundedMinor) / 100,
    receivedPayments: totals.receivedPayments, currency, basis: 'recorded_payments',
  }));
  // A mixed ledger has no meaningful monetary scalar. Retain the old shape for
  // single-currency clients, while forcing mixed-currency consumers to use rows.
  return {
    ...(byCurrency.length === 1 ? byCurrency[0] : {
      receivedAmount: null, refundedAmount: null, netReceived: null,
      receivedPayments: byCurrency.reduce((count, summary) => count + summary.receivedPayments, 0),
      currency: null, basis: 'recorded_payments',
    }),
    byCurrency,
  };
};

const withAppointmentPayments = async (appointments) => {
  if (!appointments.length) return [];
  const payments = await Payment.find({ appointment: { $in: appointments.map((appointment) => appointment._id) } })
    .sort({ recordedAt: -1, _id: -1 });
  const latest = new Map();
  for (const payment of payments) {
    const key = idOf(payment.appointment);
    if (!latest.has(key) || payment.status === 'received') latest.set(key, payment);
  }
  return appointments.map((appointment) => {
    const payment = latest.get(idOf(appointment));
    return { ...appointment, paymentStatus: payment?.status || 'unpaid', payment: payment ? serializePayment(payment) : null };
  });
};

const findPaymentDuplicates = async (model = Payment) => {
  const [references, appointments, invalidReferences] = await Promise.all([
    model.aggregate([
      { $match: { reference: { $type: 'string', $ne: '' } } },
      { $group: { _id: '$reference', count: { $sum: 1 }, paymentIds: { $push: '$_id' }, methods: { $addToSet: '$method' } } },
      { $match: { count: { $gt: 1 } } },
      { $project: { _id: 0, reference: '$_id', count: 1, paymentIds: 1, methods: 1 } },
    ]),
    model.aggregate([
      { $match: { status: 'received' } },
      { $group: { _id: '$appointment', count: { $sum: 1 }, paymentIds: { $push: '$_id' } } },
      { $match: { count: { $gt: 1 } } },
      { $project: { _id: 0, appointmentId: '$_id', count: 1, paymentIds: 1 } },
    ]),
    model.find({ reference: { $type: 'string', $regex: /[\u0000-\u001f\u007f]/ } })
      .select('_id reference').lean(),
  ]);
  return { reusedReferences: references, multipleReceivedPayments: appointments, invalidReferences };
};

module.exports = {
  serializePayment, summarizePayments, withAppointmentPayments, normalizePaymentReference,
  paymentFingerprint, findPaymentDuplicates,
};
