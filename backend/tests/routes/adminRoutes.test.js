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

const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Appointment = require('../../models/Appointment');
const Availability = require('../../models/Availability');
const MedicalRecord = require('../../models/MedicalRecord');
const Message = require('../../models/Message');
const adminRoutes = require('../../routes/adminRoutes');

const app = express();
app.use(express.json());
app.use('/api/admin', adminRoutes);

describe('Admin Routes', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each(['!@'.repeat(10000), '!@!.' + '!.'.repeat(10000)])('rejects oversized email input before the fallback regex or database lookup (%#)', async email => {
    const response = await request(app).post('/api/admin/doctors').send({ name: 'Synthetic doctor', email });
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

  it('creates a doctor without returning or storing a plaintext password', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({ _id: '507f1f77bcf86cd799439022', name: 'Dr QA', email: 'qa@example.com', role: 'doctor' });
    Doctor.create.mockResolvedValue({ _id: '507f1f77bcf86cd799439023', specialty: 'General', fee: 100 });
    Availability.create.mockResolvedValue({});

    const res = await request(app).post('/api/admin/doctors').send({
      name: 'Dr QA', email: 'QA@EXAMPLE.COM', password: 'plaintext-from-client', specialty: 'General', fee: 100,
    });

    expect(res.status).toBe(201);
    expect(User.create.mock.calls[0][0].password).not.toBe('plaintext-from-client');
    expect(Doctor.create.mock.calls[0][0]).not.toHaveProperty('tempPassword');
    expect(JSON.stringify(res.body)).not.toContain('plaintext-from-client');
    expect(res.body.user).not.toHaveProperty('password');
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
