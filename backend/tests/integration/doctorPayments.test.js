const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { app } = require('../../server');
const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Appointment = require('../../models/Appointment');
const Payment = require('../../models/Payment');
const Payout = require('../../models/Payout');
const assertTestDatabase = require('../helpers/testDatabase');
const { buildLegacyEarningsPlan, applyLegacyEarningsPlan } = require('../../utils/legacyEarningsRepair');

const withMongo = process.env.MONGO_TEST_URI ? describe : describe.skip;
const auth = (user) => ({ Authorization: `Bearer ${jwt.sign({ id: user._id, version: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '1h' })}` });

withMongo('Doctors can read only their own recorded-payment totals', () => {
  jest.setTimeout(60000);
  let admin, patient, doctorUser, otherDoctorUser, doctor, otherDoctor;
  beforeAll(async () => {
    assertTestDatabase(process.env.MONGO_TEST_URI);
    await mongoose.connect(process.env.MONGO_TEST_URI, { autoIndex: false });
    await Promise.all([User.createIndexes(), Appointment.createIndexes(), Payment.createIndexes(), Payout.createIndexes()]);
  });
  beforeEach(async () => {
    await Promise.all([Payment.deleteMany({}), Payout.deleteMany({}), Appointment.deleteMany({}), Doctor.deleteMany({}), User.deleteMany({})]);
    const create = (role, suffix = '') => User.create({ name: `QA ${role}${suffix}`, email: `doctor-pay-${role}${suffix}@example.test`, password: 'QA-password-12345', role, isVerified: true });
    [admin, patient, doctorUser, otherDoctorUser] = await Promise.all([create('admin'), create('patient'), create('doctor'), create('doctor', '2')]);
    [doctor, otherDoctor] = await Promise.all([
      Doctor.create({ user: doctorUser._id, specialty: 'General Practice', fee: 500 }),
      Doctor.create({ user: otherDoctorUser._id, specialty: 'Dermatology', fee: 900 }),
    ]);
  });
  afterAll(async () => {
    await Promise.all([Payment.deleteMany({}), Payout.deleteMany({}), Appointment.deleteMany({}), Doctor.deleteMany({}), User.deleteMany({})]);
    await mongoose.disconnect();
  });
  const receipt = (owner, amountMinor, status = 'received', currency = 'USD') => Payment.create({
    appointment: new mongoose.Types.ObjectId(), doctor: owner._id, patient: patient._id,
    amountMinor, currency, method: 'bank_transfer', reference: 'SECRET_BANK_REFERENCE',
    status, receivedAt: new Date(), recordedAt: new Date(), recordedBy: admin._id,
    ...(status === 'refunded' ? { refundedAt: new Date(), refundedBy: admin._id, refundReason: 'SECRET_REFUND_REASON' } : {}),
  });

  test('repairing legacy prices credits both hospital and the correct doctor once, while preserving existing receipts', async () => {
    doctor.fee = 50; await doctor.save();
    otherDoctor.fee = 40; await otherDoctor.save();
    const create = (owner, status, time, extra = {}) => Appointment.create({ patient: patient._id, doctor: owner._id, date: '2030-01-07', status, time, ...extra });
    const first = await create(doctor, 'completed', '09:00 AM');
    await create(doctor, 'completed', '10:00 AM');
    await create(otherDoctor, 'completed', '11:00 AM');
    const active = await create(doctor, 'confirmed', '01:00 PM');
    const paid = await create(doctor, 'completed', '02:00 PM');
    await Payment.create({ appointment: paid._id, doctor: doctor._id, patient: patient._id,
      amountMinor: 1700, currency: 'USD', method: 'cash', receivedAt: new Date(), recordedBy: admin._id });
    const plan = buildLegacyEarningsPlan(await Appointment.find().lean(), [doctor, otherDoctor], await Payment.find().lean(), true);
    expect(plan.items.filter(item => item.credit)).toHaveLength(3);
    expect(await applyLegacyEarningsPlan(plan, admin._id)).toEqual({ snapshots: 4, completedReviewed: 3 });
    await applyLegacyEarningsPlan(plan, admin._id);
    expect(await Payment.countDocuments()).toBe(4);
    expect(await Payment.countDocuments({ method: 'auto_credit' })).toBe(3);
    const repaired = await Appointment.findById(first._id);
    expect(repaired.feeAtBooking).toBe(50);
    expect(repaired.feeSnapshotSource).toBe('legacy_admin_fee');
    expect(repaired.feeRepairId).toBe(plan.id);
    expect(String(repaired.feeSnapshotBy)).toBe(String(admin._id));
    expect((await Appointment.findById(active._id)).feeAtBooking).toBe(50);
    expect((await Appointment.findById(paid._id)).feeAtBooking).toBeUndefined();
    const hospital = await request(app).get('/api/admin/earnings').set(auth(admin));
    expect(hospital.body.earnings.netReceived).toBeNull();
    expect(hospital.body.balances).toEqual([
      expect.objectContaining({ currency: 'LKR', netReceived: 140 }),
      expect.objectContaining({ currency: 'USD', netReceived: 17 }),
    ]);
    expect(hospital.body.doctors.find(row => row.doctorId === String(doctor._id)).balances).toEqual([
      expect.objectContaining({ currency: 'LKR', netReceived: 100 }),
      expect.objectContaining({ currency: 'USD', netReceived: 17 }),
    ]);
    expect(hospital.body.doctors.find(row => row.doctorId === String(otherDoctor._id)).netReceived).toBe(40);
    const own = (await request(app).get('/api/payments/my').set(auth(doctorUser))).body;
    expect(own.earnings.netReceived).toBeNull();
    expect(own.balances).toEqual([
      expect.objectContaining({ currency: 'LKR', netReceived: 100 }),
      expect.objectContaining({ currency: 'USD', netReceived: 17 }),
    ]);
    const stats = (await request(app).get('/api/admin/stats').set(auth(admin))).body;
    expect(stats.earnings.netReceived).toBeNull();
    expect(stats.earnings.byCurrency).toEqual(hospital.body.earnings.byCurrency);
  });

  test('own summary includes received money and refunds while excluding other doctors and all receipt details', async () => {
    await Promise.all([receipt(doctor, 20010), receipt(doctor, 5010, 'refunded'), receipt(otherDoctor, 999999)]);
    const own = await request(app).get(`/api/payments/my?doctorId=${otherDoctor._id}`).set(auth(doctorUser));
    expect(own.status).toBe(200);
    expect(own.body).toMatchObject({ success: true, earnings: {
      receivedAmount: 250.2, refundedAmount: 50.1, netReceived: 200.1, receivedPayments: 1, currency: 'USD', basis: 'recorded_payments',
    }, grossEarned: 200.1, totalPaidOut: 0, pendingBalance: 200.1 });
    expect(own.text).not.toMatch(/SECRET_|appointmentId|patientId|doctorId|recordedBy|reference|refundReason/);
    const other = await request(app).get('/api/payments/my').set(auth(otherDoctorUser));
    expect(other.status).toBe(200);
    expect(other.body.earnings).toMatchObject({ receivedAmount: 9999.99, refundedAmount: 0, netReceived: 9999.99, receivedPayments: 1 });
  });

  test('an unpaid completed booking never counts as received money', async () => {
    await Appointment.create({ patient: patient._id, doctor: doctor._id, date: '2030-01-07', time: '10:00 AM', status: 'completed', feeAtBooking: 500 });
    await receipt(otherDoctor, 90000);
    const result = await request(app).get('/api/payments/my').set(auth(doctorUser));
    expect(result.status).toBe(200);
    const empty = { receivedAmount: 0, refundedAmount: 0, netReceived: 0, receivedPayments: 0, currency: 'LKR', basis: 'recorded_payments' };
    expect(result.body.earnings).toEqual({ ...empty, byCurrency: [empty] });
  });

  test('anonymous, patient and admin callers cannot use a doctor-only payment summary', async () => {
    await receipt(doctor, 10000);
    expect((await request(app).get('/api/payments/my')).status).toBe(401);
    for (const user of [patient, admin]) expect((await request(app).get('/api/payments/my').set(auth(user))).status).toBe(403);
  });

  test('a missing doctor profile returns a safe 404 without leaking retained receipts', async () => {
    await receipt(doctor, 10000);
    await Doctor.deleteOne({ _id: doctor._id });
    const result = await request(app).get('/api/payments/my').set(auth(doctorUser));
    expect(result.status).toBe(404);
    expect(result.body).toEqual({ success: false, message: 'Doctor profile not found' });
    expect(result.text).not.toMatch(/SECRET_|amountMinor|stack|Mongo/);
    expect(await Payment.countDocuments({ doctor: doctor._id })).toBe(1);
  });

  test('only admin can fix doctor consultation fee and doctors cannot alter their own fee', async () => {
    const doctorAttempt = await request(app).put('/api/doctors/profile').set(auth(doctorUser)).send({ fee: 999 });
    expect(doctorAttempt.status).toBe(200);
    const unchanged = await Doctor.findById(doctor._id);
    expect(unchanged.fee).toBe(500);

    const adminUpdate = await request(app).put(`/api/admin/doctors/${doctor._id}/fee`).set(auth(admin)).send({ fee: 175 });
    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.doctor.fee).toBe(175);
    const updated = await Doctor.findById(doctor._id);
    expect(updated.fee).toBe(175);

    const forbidden = await request(app).put(`/api/admin/doctors/${doctor._id}/fee`).set(auth(doctorUser)).send({ fee: 200 });
    expect(forbidden.status).toBe(403);
  });

  test('admin can disburse salary to doctor bank and doctor sees updated paid out balance', async () => {
    await receipt(doctor, 20000); // $200.00
    const payoutRes = await request(app).post('/api/admin/payouts').set(auth(admin)).send({
      doctorId: doctor._id,
      amount: 150,
      bankDetails: { bankName: 'Apex Bank', accountNumber: '987654321', accountHolderName: 'Dr. QA' },
      reference: 'SAL-2026-11',
      notes: 'Monthly salary disbursement',
    });
    expect(payoutRes.status).toBe(201);
    expect(payoutRes.body.payout.amount).toBe(150);

    const myEarnings = await request(app).get('/api/payments/my').set(auth(doctorUser));
    expect(myEarnings.status).toBe(200);
    expect(myEarnings.body.grossEarned).toBe(200);
    expect(myEarnings.body.totalPaidOut).toBe(0);
    expect(myEarnings.body.payouts[0].status).toBe('pending');
    expect(myEarnings.body.reservedPayouts).toBe(150);
    expect(myEarnings.body.pendingBalance).toBe(50);
    expect(myEarnings.body.payouts).toHaveLength(1);
    expect(myEarnings.body.payouts[0].reference).toBe('SAL-2026-11');

    const adminHistory = await request(app).get('/api/admin/payouts').set(auth(admin));
    expect(adminHistory.status).toBe(200);
    expect(adminHistory.body.payouts).toHaveLength(1);

    const patientForbidden = await request(app).post('/api/admin/payouts').set(auth(patient)).send({ doctorId: doctor._id, amount: 50 });
    expect(patientForbidden.status).toBe(403);
  });

  test('competing payout requests reserve earnings once, cancellation releases them without claiming a transfer', async () => {
    await receipt(doctor, 20000);
    const payload = { doctorId: doctor._id, amount: 150, bankDetails: { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' } };
    const results = await Promise.all([1, 2].map(() => request(app).post('/api/admin/payouts').set(auth(admin)).send(payload)));
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await Payout.countDocuments({ doctor: doctor._id, status: 'pending' })).toBe(1);
    const payout = results.find(r => r.status === 201).body.payout;
    expect(payout.bankDetails.accountNumber).toBe('****2345');
    const held = (await request(app).get('/api/payments/my').set(auth(doctorUser))).body;
    expect(held).toMatchObject({ totalPaidOut: 0, reservedPayouts: 150, pendingBalance: 50 });
    expect((await request(app).post(`/api/admin/payouts/${payout._id}/cancel`).set(auth(admin))).status).toBe(200);
    const released = (await request(app).get('/api/payments/my').set(auth(doctorUser))).body;
    expect(released).toMatchObject({ totalPaidOut: 0, reservedPayouts: 0, pendingBalance: 200 });
  });

  test('mixed-currency reports isolate refunds, confirmed transfers and reservations without changing stored records', async () => {
    await Promise.all([
      receipt(doctor, 250010, 'received', 'LKR'), receipt(doctor, 10005, 'refunded', 'LKR'),
      receipt(doctor, 5025), receipt(doctor, 1010, 'refunded'), receipt(otherDoctor, 99900),
    ]);
    const bankDetails = { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' };
    const payout = (currency, amount, status, extra = {}) => Payout.create({
      doctor: doctor._id, doctorUser: doctorUser._id, processedBy: admin._id, bankDetails, currency, amount, status, ...extra,
    });
    await payout('LKR', 100.05, 'completed', { providerTransferId: 'synthetic-lkr-transfer', providerConfirmedAt: new Date() });
    await payout('USD', 10.05, 'completed', { providerTransferId: 'synthetic-usd-transfer', providerConfirmedAt: new Date() });
    await payout('USD', 4.1, 'completed');
    await payout('USD', 6.1, 'pending');
    await payout('LKR', 9999, 'failed');
    await payout('USD', 8888, 'cancelled');
    const paymentsBefore = await Payment.find().sort({ _id: 1 }).lean();
    const payoutsBefore = await Payout.find().sort({ _id: 1 }).lean();
    const own = await request(app).get(`/api/payments/my?doctorId=${otherDoctor._id}`).set(auth(doctorUser));
    expect(own.status).toBe(200);
    expect(own.body).toMatchObject({ grossEarned: null, totalPaidOut: null, reservedPayouts: null, pendingBalance: null,
      earnings: { receivedAmount: null, refundedAmount: null, netReceived: null, currency: null, receivedPayments: 2 } });
    expect(own.body.balances).toEqual([
      expect.objectContaining({ currency: 'LKR', receivedAmount: 2600.15, refundedAmount: 100.05, netReceived: 2500.1,
        totalPaidOut: 100.05, reservedPayouts: 0, pendingBalance: 2400.05, hospitalRetained: 2400.05 }),
      expect.objectContaining({ currency: 'USD', receivedAmount: 60.35, refundedAmount: 10.1, netReceived: 50.25,
        totalPaidOut: 10.05, reservedPayouts: 10.2, pendingBalance: 30, hospitalRetained: 40.2 }),
    ]);
    expect(own.text).not.toMatch(/SECRET_|0000012345|patientId|recordedBy|refundReason/);
    const hospital = await request(app).get('/api/admin/earnings').set(auth(admin));
    expect(hospital.status).toBe(200);
    expect(hospital.body).toMatchObject({ totalDoctorPayouts: null, hospitalRetained: null });
    expect(hospital.body.balances).toEqual([
      expect.objectContaining({ currency: 'LKR', netReceived: 2500.1, totalPaidOut: 100.05, hospitalRetained: 2400.05 }),
      expect.objectContaining({ currency: 'USD', netReceived: 1049.25, totalPaidOut: 10.05, hospitalRetained: 1039.2 }),
    ]);
    expect(hospital.body.doctors.find(row => row.doctorId === String(doctor._id)).balances).toEqual(own.body.balances);
    const history = await request(app).get(`/api/admin/payments?doctorId=${doctor._id}`).set(auth(admin));
    expect(history.body.earnings.byCurrency).toEqual(own.body.earnings.byCurrency);
    const detail = await request(app).get(`/api/admin/doctors/${doctorUser._id}`).set(auth(admin));
    expect(detail.body.doctor.earnings).toBeNull();
    expect(detail.body.doctor.earningsSummary.byCurrency).toEqual(own.body.earnings.byCurrency);
    const stats = await request(app).get('/api/admin/stats').set(auth(admin));
    expect(stats.body.earnings.netReceived).toBeNull();
    expect(stats.body.stats.revenue).toContain(new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(2500.1));
    expect(stats.body.stats.revenue).toContain('$1,049.25');
    expect(await Payment.find().sort({ _id: 1 }).lean()).toEqual(paymentsBefore);
    expect(await Payout.find().sort({ _id: 1 }).lean()).toEqual(payoutsBefore);
  });

  test('payouts require a currency for mixed earnings and cannot borrow or reserve another currency', async () => {
    await receipt(doctor, 250000, 'received', 'LKR');
    const payload = { doctorId: doctor._id, amount: 50, bankDetails: { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' } };
    const save = body => request(app).post('/api/admin/payouts').set(auth(admin)).send(body);
    expect((await save({ ...payload, currency: 'USD', amount: 1 })).status).toBe(409);
    await receipt(doctor, 5000);
    const paymentsBefore = await Payment.find().sort({ _id: 1 }).lean();
    expect((await save(payload)).status).toBe(400);
    for (const currency of ['EUR', ['USD'], null, 'usd']) expect((await save({ ...payload, currency })).status).toBe(400);
    expect((await save({ ...payload, currency: 'USD', amount: 50.01 })).status).toBe(409);
    expect((await save({ ...payload, currency: 'LKR', amount: 2500.01 })).status).toBe(409);
    expect(await Payout.countDocuments()).toBe(0);
    const usd = await save({ ...payload, currency: 'USD' });
    expect(usd.status).toBe(201);
    expect(usd.body.payout).toMatchObject({ currency: 'USD', amount: 50, status: 'pending' });
    let balances = (await request(app).get('/api/payments/my').set(auth(doctorUser))).body.balances;
    expect(balances).toEqual([
      expect.objectContaining({ currency: 'LKR', pendingBalance: 2500, reservedPayouts: 0 }),
      expect.objectContaining({ currency: 'USD', pendingBalance: 0, reservedPayouts: 50 }),
    ]);
    const history = await request(app).get(`/api/admin/payouts?doctorId=${doctor._id}`).set(auth(admin));
    expect(history.body.byCurrency).toEqual([{ currency: 'USD', totalPaidOut: 0, reservedPayouts: 50 }]);
    expect((await request(app).post(`/api/admin/payouts/${usd.body.payout._id}/cancel`).set(auth(admin))).status).toBe(200);
    const lkr = await save({ ...payload, currency: 'LKR', amount: 2500 });
    expect(lkr.status).toBe(201);
    balances = (await request(app).get('/api/payments/my').set(auth(doctorUser))).body.balances;
    expect(balances).toEqual([
      expect.objectContaining({ currency: 'LKR', pendingBalance: 0, reservedPayouts: 2500 }),
      expect.objectContaining({ currency: 'USD', pendingBalance: 50, reservedPayouts: 0 }),
    ]);
    expect(await Payment.find().sort({ _id: 1 }).lean()).toEqual(paymentsBefore);
  });

  test('a USD refund leaves LKR earnings intact and an unfunded currency cannot request a payout', async () => {
    const usd = await receipt(doctor, 5000);
    await receipt(doctor, 250000, 'received', 'LKR');
    const refund = await request(app).post(`/api/admin/payments/${usd._id}/refund`).set(auth(admin)).send({ reason: 'Synthetic USD refund' });
    expect(refund.status).toBe(200);
    expect(refund.body.payment.currency).toBe('USD');
    const balances = (await request(app).get('/api/payments/my').set(auth(doctorUser))).body.balances;
    expect(balances).toEqual([
      expect.objectContaining({ currency: 'LKR', netReceived: 2500, pendingBalance: 2500 }),
      expect.objectContaining({ currency: 'USD', receivedAmount: 50, refundedAmount: 50, netReceived: 0, pendingBalance: 0 }),
    ]);
    const result = await request(app).post('/api/admin/payouts').set(auth(admin)).send({
      doctorId: doctor._id, currency: 'USD', amount: 1,
      bankDetails: { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' },
    });
    expect(result.status).toBe(409);
    expect(await Payout.countDocuments()).toBe(0);
  });

  test('database startup preserves the original currency and amount of all financial documents', async () => {
    await Promise.all([receipt(doctor, 5000), receipt(doctor, 250000, 'received', 'LKR')]);
    await Payout.create({ doctor: doctor._id, doctorUser: doctorUser._id, processedBy: admin._id,
      currency: 'USD', amount: 10, status: 'pending',
      bankDetails: { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' },
    });
    const payments = await Payment.collection.find().sort({ _id: 1 }).toArray();
    const payouts = await Payout.collection.find().sort({ _id: 1 }).toArray();
    const previous = { MONGO_URI: process.env.MONGO_URI, MONGO_STANDARD_URI: process.env.MONGO_STANDARD_URI };
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    process.env.MONGO_URI = process.env.MONGO_TEST_URI;
    delete process.env.MONGO_STANDARD_URI;
    try {
      await require('../../config/db')();
      expect(await Payment.collection.find().sort({ _id: 1 }).toArray()).toEqual(payments);
      expect(await Payout.collection.find().sort({ _id: 1 }).toArray()).toEqual(payouts);
    } finally {
      log.mockRestore();
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    }
  });

  test('payout-only USD history retains its currency and removed-doctor attribution without an LKR settlement scalar', async () => {
    await Payout.create({ doctor: doctor._id, doctorUser: doctorUser._id, processedBy: admin._id,
      currency: 'USD', amount: 10, status: 'completed', providerTransferId: 'synthetic-history', providerConfirmedAt: new Date(),
      bankDetails: { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' },
    });
    const own = await request(app).get('/api/payments/my').set(auth(doctorUser));
    expect(own.status).toBe(200);
    expect(own.body).toMatchObject({ totalPaidOut: null, reservedPayouts: null, pendingBalance: null });
    expect(own.body.balances).toEqual([
      expect.objectContaining({ currency: 'USD', netReceived: 0, totalPaidOut: 10, reservedPayouts: 0, pendingBalance: 0, hospitalRetained: -10 }),
    ]);
    await Doctor.deleteOne({ _id: doctor._id });
    const hospital = await request(app).get('/api/admin/earnings').set(auth(admin));
    expect(hospital.status).toBe(200);
    expect(hospital.body).toMatchObject({ totalDoctorPayouts: null, hospitalRetained: null });
    expect(hospital.body.balances).toEqual(own.body.balances);
    expect(hospital.body.doctors.find(row => row.doctorId === String(doctor._id))).toMatchObject({
      name: 'Removed doctor', isActive: false, totalPaidOut: null, reservedPayouts: null, pendingBalance: null, balances: own.body.balances,
    });
    expect(await Payment.countDocuments()).toBe(0);
    expect(await Payout.countDocuments()).toBe(1);
  });
});
