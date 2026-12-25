const request = require('supertest');
const express = require('express');

jest.mock('../../middleware/auth', () => ({
  protect: (req, res, next) => {
    req.user = { _id: '507f1f77bcf86cd799439099', role: 'admin' };
    next();
  },
  authorize: () => (req, res, next) => next(),
}));
jest.mock('../../models/User');
jest.mock('../../models/Doctor');
jest.mock('../../models/Appointment');
jest.mock('../../models/Availability');
jest.mock('../../models/MedicalRecord');
jest.mock('../../models/Message');
jest.mock('../../models/ContactMessage');
jest.mock('../../models/Payment');
jest.mock('../../models/Payout');

const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Appointment = require('../../models/Appointment');
const Availability = require('../../models/Availability');
const MedicalRecord = require('../../models/MedicalRecord');
const Message = require('../../models/Message');
const Payment = require('../../models/Payment');
const Payout = require('../../models/Payout');
const ContactMessage = require('../../models/ContactMessage');
const adminRoutes = require('../../routes/adminRoutes');

const app = express();
app.use(express.json());
app.use('/api/admin', adminRoutes);

describe('Admin Routes', () => {
  beforeEach(() => jest.clearAllMocks());

  it('deletes only the selected standalone enquiry and reports missing records', async () => {
    const id = '507f1f77bcf86cd799439011';
    ContactMessage.findByIdAndDelete.mockResolvedValueOnce({ _id: id }).mockResolvedValueOnce(null);
    expect((await request(app).delete(`/api/admin/contact-messages/${id}`)).status).toBe(200);
    expect(ContactMessage.findByIdAndDelete).toHaveBeenCalledWith(id);
    expect((await request(app).delete(`/api/admin/contact-messages/${id}`)).status).toBe(404);
    expect(User.deleteMany).not.toHaveBeenCalled();
    expect(Appointment.deleteMany).not.toHaveBeenCalled();
    expect(Payment.deleteMany).not.toHaveBeenCalled();
    expect(MedicalRecord.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects malformed enquiry IDs before deletion and handles storage errors safely', async () => {
    expect((await request(app).delete('/api/admin/contact-messages/invalid')).status).toBe(400);
    expect(ContactMessage.findByIdAndDelete).not.toHaveBeenCalled();
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      ContactMessage.findByIdAndDelete.mockRejectedValueOnce(new Error('PRIVATE_DELETE_STORE'));
      const result = await request(app).delete('/api/admin/contact-messages/507f1f77bcf86cd799439011');
      expect(result.status).toBe(500);
      expect(result.text).not.toContain('PRIVATE_DELETE_STORE');
    } finally { log.mockRestore(); }
  });

  it('keeps a removed doctor USD-only payout history without exposing mislabeled legacy LKR totals', async () => {
    const doctorId = '507f191e810c19729de860ea';
    Doctor.find.mockReturnValue({ populate: async () => [] });
    Appointment.find.mockReturnValue({ select: async () => [] });
    Payment.find.mockResolvedValue([]);
    Payout.find.mockReturnValue({ sort: async () => [{ doctor: doctorId, currency: 'USD', amount: 75.05, status: 'completed', providerTransferId: 'synthetic-transfer', providerConfirmedAt: new Date() }] });
    const response = await request(app).get('/api/admin/earnings');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ earnings: { currency: 'LKR', netReceived: 0 }, totalDoctorPayouts: null, hospitalRetained: null });
    expect(response.body.balances).toEqual([expect.objectContaining({ currency: 'USD', netReceived: 0, totalPaidOut: 75.05, hospitalRetained: -75.05 })]);
    expect(response.body.doctors).toEqual([expect.objectContaining({ doctorId, name: 'Removed doctor', totalPaidOut: null, reservedPayouts: null, pendingBalance: null, balances: response.body.balances })]);
  });

  it.each(['!@'.repeat(10000), '!@!.' + '!.'.repeat(10000)])('rejects oversized email input before the fallback regex or database lookup (%#)', async email => {
    const response = await request(app).post('/api/admin/doctors').send({ name: 'Synthetic doctor', email, password: 'QA-password-123456' });
    expect(response.status).toBe(400);
    expect(User.findOne).not.toHaveBeenCalled();
    expect(User.create).not.toHaveBeenCalled();
    expect(Doctor.create).not.toHaveBeenCalled();
  });

  it.each([null, '', true, -1, 1.001, 1000001])('rejects invalid admin-set fees without saving: %p', async fee => {
    const result = await request(app).put('/api/admin/doctors/507f1f77bcf86cd799439011/fee').send({ fee });
    expect(result.status).toBe(400);
    expect(Doctor.findById).not.toHaveBeenCalled();
  });

  it('allows an administrator to set an exact zero consultation charge', async () => {
    const doctor = { _id: '507f1f77bcf86cd799439011', user: 'doctor-user', fee: 100, save: jest.fn() };
    Doctor.findById.mockResolvedValue(doctor);
    const result = await request(app).put(`/api/admin/doctors/${doctor._id}/fee`).send({ fee: 0 });
    expect(result.status).toBe(200); expect(result.body.doctor.fee).toBe(0);
    expect(doctor.save).toHaveBeenCalledTimes(1);
  });

  it('deactivates a doctor without deleting appointments or medical records', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const doctorId = '507f191e810c19729de860ea';
    const user = { _id: userId, name: 'QA Doctor', role: 'doctor', save: jest.fn() };
    const doctor = { _id: doctorId, available: true, save: jest.fn() };
    User.findById.mockResolvedValue(user);
    Doctor.findOne.mockResolvedValue(doctor);

    const res = await request(app).delete(`/api/admin/users/${userId}`);

    expect(res.statusCode).toBe(200);
    expect(user.isActive).toBe(false);
    expect(user.save).toHaveBeenCalled();
    expect(doctor.available).toBe(false);
    expect(doctor.save).toHaveBeenCalled();
    expect(Appointment.deleteMany).not.toHaveBeenCalled();
    expect(MedicalRecord.deleteMany).not.toHaveBeenCalled();
    expect(User.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it('creates a doctor with the chosen password without returning it', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({ _id: '507f1f77bcf86cd799439022', name: 'Dr QA', email: 'qa@example.com', role: 'doctor' });
    Doctor.create.mockResolvedValue({ _id: '507f1f77bcf86cd799439023', specialty: 'General', fee: 100 });
    Availability.create.mockResolvedValue({});

    const res = await request(app).post('/api/admin/doctors').send({
      name: 'Dr QA', email: 'QA@EXAMPLE.COM', password: 'plaintext-from-client', specialty: 'General', fee: 100,
    });

    expect(res.status).toBe(201);
    // The User pre-save hook hashes it; the integration suite checks the stored hash.
    expect(User.create.mock.calls[0][0]).toMatchObject({ email: 'qa@example.com', password: 'plaintext-from-client', role: 'doctor' });
    expect(Doctor.create.mock.calls[0][0]).not.toHaveProperty('tempPassword');
    expect(JSON.stringify(res.body)).not.toContain('plaintext-from-client');
    expect(res.body.user).not.toHaveProperty('password');
  });

  it.each([undefined, '', 'short', 'password123', 'qa@example.com'])('rejects a missing or weak doctor password before saving: %p', async password => {
    const res = await request(app).post('/api/admin/doctors').send({ name: 'Dr QA', email: 'qa@example.com', password });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].path).toBe('password');
    expect(User.create).not.toHaveBeenCalled();
  });

  it('doctor verification returns only account identity and verification fields', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const user = { _id: userId, name: 'QA Doctor', email: 'doctor@example.test', role: 'doctor',
      isVerified: false, isActive: true, dob: '1990-01-01', bloodType: 'AB+', address: 'PRIVATE_ADDRESS',
      tokenVersion: 9, password: 'PRIVATE_PASSWORD', resetPasswordToken: 'PRIVATE_RESET', save: jest.fn() };
    User.findById.mockResolvedValue(user);
    const response = await request(app).put(`/api/admin/verify-doctor/${userId}`);
    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({ _id: userId, name: 'QA Doctor', email: 'doctor@example.test', role: 'doctor', isVerified: true, isActive: true });
    expect(response.text).not.toMatch(/PRIVATE_|dob|bloodType|address|tokenVersion|password|resetPassword/);
    expect(user.save).toHaveBeenCalledTimes(1);
  });
});
