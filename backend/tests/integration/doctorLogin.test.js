const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const assertTestDatabase = require('../helpers/testDatabase');
const { app } = require('../../server');
const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Availability = require('../../models/Availability');

const withMongo = process.env.MONGO_TEST_URI ? describe : describe.skip;
const password = 'QA-password-123456';
const auth = user => ({ Authorization: `Bearer ${jwt.sign({ id: user._id, version: user.tokenVersion }, process.env.JWT_SECRET, { expiresIn: '1h' })}` });
const login = (email, secret) => request(app).post('/api/auth/login').send({ email, password: secret });

withMongo('Doctor logins set by an administrator', () => {
  jest.setTimeout(30000);
  let admin;
  beforeAll(async () => {
    assertTestDatabase(process.env.MONGO_TEST_URI);
    await mongoose.connect(process.env.MONGO_TEST_URI, { autoIndex: false });
    await User.createIndexes();
  });
  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Doctor.deleteMany({}), Availability.deleteMany({})]);
    admin = await User.create({ name: 'Login Admin', email: 'login-admin@qa.example', password, role: 'admin' });
  });
  afterAll(async () => mongoose.disconnect());

  const addDoctor = (email = 'added@qa.example') => request(app).post('/api/admin/doctors').set(auth(admin))
    .send({ name: 'Dr. Added', email, password, specialty: 'Cardiology', fee: 1500 });

  test('an added doctor signs in with the chosen email and password and reaches their own doctor data', async () => {
    const created = await addDoctor('Added@QA.example');
    expect(created.status).toBe(201);
    expect(created.text).not.toContain(password);
    const stored = await User.findById(created.body.user.id).select('+password');
    expect(bcrypt.getRounds(stored.password)).toBe(12);

    const signedIn = await login('added@qa.example', password);
    expect(signedIn.status).toBe(200);
    expect(signedIn.body.user).toMatchObject({ role: 'doctor', specialty: 'Cardiology' });
    const cookie = signedIn.headers['set-cookie'][0].split(';')[0];
    const me = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(me.body.user.doctorProfile._id).toBe(created.body.doctor.id);
    expect((await request(app).get('/api/admin/users').set('Cookie', cookie)).status).toBe(403);
  });

  test('replacing the login of an existing doctor revokes the old password, sessions and reset code', async () => {
    const userId = (await addDoctor()).body.user.id;
    const doctorUser = await User.findById(userId);
    doctorUser.generateResetToken();
    await doctorUser.save();
    await Doctor.updateOne({ user: userId }, { credentialsChanged: true });
    const oldSession = auth(doctorUser);

    const updated = await request(app).put(`/api/admin/doctors/${userId}/credentials`).set(auth(admin))
      .send({ email: 'Renamed@QA.example', password: 'QA-password-654321' });
    expect(updated.status).toBe(200);
    expect(updated.text).not.toContain('QA-password-654321');
    expect(updated.body.user.email).toBe('renamed@qa.example');

    expect((await login('added@qa.example', password)).status).toBe(401);
    expect((await login('renamed@qa.example', password)).status).toBe(401);
    expect((await login('renamed@qa.example', 'QA-password-654321')).status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(oldSession)).status).toBe(401);
    expect((await User.findById(userId).select('+resetPasswordToken')).resetPasswordToken).toBeNull();
    expect((await Doctor.findOne({ user: userId })).credentialsChanged).toBe(false);
  });

  test('only administrators can set logins, only for active doctors, with unused emails and safe passwords', async () => {
    const userId = (await addDoctor()).body.user.id;
    const patient = await User.create({ name: 'Login Patient', email: 'login-patient@qa.example', password, role: 'patient' });
    const put = (id, body, user = admin) => request(app).put(`/api/admin/doctors/${id}/credentials`).set(auth(user)).send(body);
    const valid = { email: 'other@qa.example', password: 'QA-password-654321' };

    expect((await put(userId, valid, patient)).status).toBe(403);
    expect((await put(userId, valid, await User.findById(userId))).status).toBe(403);
    expect((await put(patient._id, valid)).status).toBe(404);
    expect((await put(admin._id, valid)).status).toBe(404);
    expect((await put(userId, { ...valid, email: patient.email })).body.message).toBe('Email is already in use by another account');
    expect((await put(userId, { ...valid, password: 'password123' })).status).toBe(400);
    await User.updateOne({ _id: userId }, { name: 'Dr. Longer Name' });
    const matchesName = await put(userId, { ...valid, password: 'dr longer name' });
    expect(matchesName.status).toBe(400);
    expect(matchesName.body.message).toMatch(/not common or based on your name/);
    await User.updateOne({ _id: userId }, { isActive: false });
    expect((await put(userId, valid)).status).toBe(404);
  });
});
