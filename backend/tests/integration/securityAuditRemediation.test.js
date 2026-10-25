const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { app } = require('../../server');
const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Appointment = require('../../models/Appointment');
const MedicalRecord = require('../../models/MedicalRecord');
const assertTestDatabase = require('../helpers/testDatabase');

const withMongo = process.env.MONGO_TEST_URI ? describe : describe.skip;
const auth = user => ({ Authorization: `Bearer ${jwt.sign({ id: user._id, version: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '1h' })}` });
const futureMonday = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 15);
  while (date.getUTCDay() !== 1) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

withMongo('Security audit privacy and price-ownership regressions', () => {
  jest.setTimeout(30000);
  let patient, doctorUser, admin, doctor;
  beforeAll(async () => {
    assertTestDatabase(process.env.MONGO_TEST_URI);
    await mongoose.connect(process.env.MONGO_TEST_URI, { autoIndex: false });
    await Promise.all([User.createIndexes(), Appointment.createIndexes()]);
  });
  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Doctor.deleteMany({}), Appointment.deleteMany({}), MedicalRecord.deleteMany({})]);
    const create = role => User.create({ name: `Synthetic ${role}`, email: `audit-${role}@example.test`,
      password: ['Synthetic', 'test', 'fixture', '472!'].join(' '), role, isVerified: true });
    [patient, doctorUser, admin] = await Promise.all(['patient', 'doctor', 'admin'].map(create));
    doctor = await Doctor.create({ user: doctorUser._id, specialty: 'General Practice', fee: 42,
      licenseNumber: 'PRIVATE_LICENSE_CANARY', credentialsChanged: true,
      bankDetails: { bankName: 'PRIVATE_BANK_CANARY', accountNumber: 'PRIVATE_ACCOUNT_CANARY',
        accountHolderName: 'PRIVATE_HOLDER_CANARY', routingNumber: 'PRIVATE_ROUTING_CANARY' } });
    // A legacy or future schema field must not silently enter patient responses.
    await Doctor.collection.updateOne({ _id: doctor._id }, { $set: { futurePrivateField: 'PRIVATE_FUTURE_CANARY' } });
  });
  afterAll(async () => mongoose.disconnect());

  const privateFieldsAbsent = response => {
    expect(response.text).not.toMatch(/PRIVATE_|bankDetails|accountNumber|routingNumber|licenseNumber|credentialsChanged|futurePrivateField/);
  };

  test('booking returns the doctor identity and booked fee without the doctor financial profile', async () => {
    const response = await request(app).post('/api/appointments').set(auth(patient))
      .send({ doctorId: String(doctor._id), date: futureMonday(), time: '11:00 AM' });
    expect(response.status).toBe(201);
    expect(response.body.appointment.feeAtBooking).toBe(42);
    expect(response.body.appointment.doctor).toMatchObject({ _id: String(doctor._id), specialty: 'General Practice',
      fee: 42, user: { name: doctorUser.name } });
    privateFieldsAbsent(response);
  });

  test('a patient-selected doctor on a new report or record listing cannot disclose bank fields', async () => {
    expect(await Appointment.countDocuments()).toBe(0);
    const created = await request(app).post('/api/records').set(auth(patient))
      .send({ title: 'Synthetic report', doctorId: String(doctor._id) });
    expect(created.status).toBe(201);
    expect(created.body.record.doctor).toMatchObject({ _id: String(doctor._id), user: { name: doctorUser.name } });
    privateFieldsAbsent(created);
    const listed = await request(app).get('/api/records/my').set(auth(patient));
    expect(listed.status).toBe(200);
    expect(listed.body.records).toHaveLength(1);
    expect(listed.body.records[0].doctor.user.name).toBe(doctorUser.name);
    privateFieldsAbsent(listed);
  });

  test('self-registration cannot choose fees, while an administrator can set the approved booked charge', async () => {
    const email = 'audit-applicant@example.test';
    const registered = await request(app).post('/api/auth/register').send({ name: 'Synthetic applicant', email,
      password: ['Synthetic', 'test', 'fixture', '472!'].join(' '), role: 'doctor', fee: 999 });
    expect(registered.status).toBe(201);
    const applicant = await User.findOne({ email });
    const profile = await Doctor.findOne({ user: applicant._id });
    expect(applicant.isVerified).toBe(false);
    expect(profile.fee).toBe(100);
    expect((await request(app).put(`/api/admin/doctors/${profile._id}/fee`).set(auth(admin)).send({ fee: 75 })).status).toBe(200);
    expect((await request(app).put(`/api/admin/verify-doctor/${applicant._id}`).set(auth(admin))).status).toBe(200);
    const booking = await request(app).post('/api/appointments').set(auth(patient))
      .send({ doctorId: String(profile._id), date: futureMonday(), time: '11:00 AM' });
    expect(booking.status).toBe(201);
    expect(booking.body.appointment.feeAtBooking).toBe(75);
  });
});
