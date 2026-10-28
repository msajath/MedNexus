const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { app } = require('../../server');
const User = require('../../models/User');
const ContactMessage = require('../../models/ContactMessage');
const assertTestDatabase = require('../helpers/testDatabase');
const withMongo = process.env.MONGO_TEST_URI ? describe : describe.skip;
const auth = user => ({ Authorization: `Bearer ${jwt.sign({ id: user._id, version: user.tokenVersion || 0 }, process.env.JWT_SECRET)}` });

withMongo('Nonclinical support enquiry CRUD persists in MongoDB', () => {
  jest.setTimeout(60000);
  let admin, patient, doctor;
  const payload = { name: 'Evaluation visitor', email: 'evaluation@example.test', subject: 'Synthetic support enquiry', message: 'A nonclinical evaluation support message.' };
  beforeAll(async () => {
    assertTestDatabase(process.env.MONGO_TEST_URI);
    await mongoose.connect(process.env.MONGO_TEST_URI, { autoIndex: false });
    await User.createIndexes();
  });
  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), ContactMessage.deleteMany({})]);
    [admin, patient, doctor] = await Promise.all(['admin', 'patient', 'doctor'].map(role => User.create({
      name: `Evaluation ${role}`, email: `evaluation-${role}@example.test`, password: 'QA-password-123456', role, isVerified: true,
    })));
  });
  afterAll(async () => {
    try { await Promise.all([User.deleteMany({}), ContactMessage.deleteMany({})]); }
    finally { await mongoose.disconnect(); }
  });

  test('creates, reads, updates only status, and physically deletes just the selected document', async () => {
    const created = await request(app).post('/api/contact').send(payload);
    expect(created.status).toBe(201);
    const stored = await ContactMessage.findOne({ subject: payload.subject }).lean();
    expect(stored).toMatchObject({ ...payload, status: 'new' });
    const retained = await ContactMessage.create({ ...payload, subject: 'Retained other enquiry' });
    const listed = await request(app).get('/api/admin/contact-messages').set(auth(admin));
    expect(listed.status).toBe(200);
    expect(listed.body.messages.find(item => item._id === String(stored._id))).toMatchObject({ ...payload, status: 'new' });
    const changed = await request(app).put(`/api/admin/contact-messages/${stored._id}/status`).set(auth(admin))
      .send({ status: 'resolved', name: 'Forged name', message: 'Forged content' });
    expect(changed.status).toBe(200);
    expect(await ContactMessage.findById(stored._id).lean()).toMatchObject({ ...payload, status: 'resolved' });
    const removed = await request(app).delete(`/api/admin/contact-messages/${stored._id}`).set(auth(admin));
    expect(removed.status).toBe(200);
    expect(await ContactMessage.collection.findOne({ _id: stored._id })).toBeNull();
    expect(await ContactMessage.countDocuments()).toBe(1);
    expect(await ContactMessage.findById(retained._id)).not.toBeNull();
    expect((await request(app).get('/api/admin/contact-messages').set(auth(admin))).body.messages.map(item => item._id)).toEqual([String(retained._id)]);
    expect((await request(app).delete(`/api/admin/contact-messages/${stored._id}`).set(auth(admin))).status).toBe(404);
  });

  test('anonymous, patient and doctor callers cannot delete support enquiries', async () => {
    const record = await ContactMessage.create(payload);
    const endpoint = `/api/admin/contact-messages/${record._id}`;
    expect((await request(app).delete(endpoint)).status).toBe(401);
    for (const user of [patient, doctor]) {
      expect((await request(app).delete(endpoint).set(auth(user))).status).toBe(403);
      expect((await request(app).get('/api/admin/contact-messages').set(auth(user))).status).toBe(403);
    }
    expect(await ContactMessage.countDocuments()).toBe(1);
  });

  test('invalid IDs, unknown records and invalid statuses leave saved records intact', async () => {
    const record = await ContactMessage.create(payload);
    const before = await ContactMessage.findById(record._id).lean();
    expect((await request(app).delete('/api/admin/contact-messages/not-an-id').set(auth(admin))).status).toBe(400);
    expect((await request(app).delete(`/api/admin/contact-messages/${new mongoose.Types.ObjectId()}`).set(auth(admin))).status).toBe(404);
    expect((await request(app).put(`/api/admin/contact-messages/${record._id}/status`).set(auth(admin)).send({ status: 'deleted' })).status).toBe(400);
    expect(await ContactMessage.findById(record._id).lean()).toEqual(before);
  });

  test('invalid create and profile phone values are rejected without persistence', async () => {
    expect((await request(app).post('/api/contact').send({ ...payload, email: 'invalid', message: 'tiny' })).status).toBe(400);
    expect(await ContactMessage.countDocuments()).toBe(0);
    const before = await User.findById(patient._id).lean();
    for (const phone of ['not a phone', '123', '++94771234567', 771234567]) {
      expect((await request(app).put('/api/auth/profile').set(auth(patient)).send({ phone })).status).toBe(400);
    }
    expect((await User.findById(patient._id).lean()).phone).toBe(before.phone);
    expect((await request(app).put('/api/auth/profile').set(auth(patient)).send({ phone: '+94 (77) 123-4567' })).status).toBe(200);
    expect((await User.findById(patient._id)).phone).toBe('+94 (77) 123-4567');
  });

  test('QA evidence routes are absent from the actual application', async () => {
    expect((await request(app).get('/__qa/contact-state/000000000000000000000000')).status).toBe(404);
  });
});
