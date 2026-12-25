const { query, text, body, password: passwordRule, doctorRules, check } = require('../middleware/validateInput');
const { allowedTransitions } = require('../utils/slots');
const errorHandler = require('../middleware/errorHandler');
const express = require('express');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Payment = require('../models/Payment');
const { creditCompletedAppointment } = require('../utils/appointmentEarnings');
const Payout = require('../models/Payout');
const Availability = require('../models/Availability');
const ContactMessage = require('../models/ContactMessage');
const { protect, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const { isValidDate } = require('../utils/slots');
const { adminAppointmentFilter, adminAppointmentSelection, serializeAdminAppointment, summarizeAppointments } = require('../utils/adminAppointments');
const { summarizePayments, withAppointmentPayments } = require('../utils/payments');
const { summarizeBalances, maskBank } = require('../utils/payouts');

const router = express.Router();

// All admin routes require admin role
router.use(protect, authorize('admin'));
router.use(require('./adminPaymentRoutes'));
router.use(require('./adminPayoutRoutes'));

// ──────────────────────────────────────────────
// @route   GET /api/admin/stats
// @desc    Get platform-wide statistics
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const active = { isActive: { $ne: false } };
    const totalUsers = await User.countDocuments(active);
    const totalDoctors = await User.countDocuments({ ...active, role: 'doctor' });
    const totalPatients = await User.countDocuments({ ...active, role: 'patient' });
    const appointments = await Appointment.find(adminAppointmentFilter).select('status rescheduleHistory');
    const { appointmentSummary } = summarizeAppointments(appointments);
    const earnings = summarizePayments(await Payment.find());
    const totalAppointments = appointmentSummary.total;
    const monthlyAppointments = await Appointment.countDocuments({
      ...adminAppointmentFilter,
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }, // from 1st of current month
    });
    const pendingApprovals = await User.countDocuments({ ...active, role: 'doctor', isVerified: false });

    res.json({
      success: true,
      stats: {
        totalUsers: totalUsers.toLocaleString(),
        totalDoctors: totalDoctors.toLocaleString(),
        totalPatients: totalPatients.toLocaleString(),
        totalAppointments: totalAppointments.toLocaleString(),
        monthlyAppointments: monthlyAppointments.toLocaleString(),
        pendingApprovals: pendingApprovals.toString(),
        revenue: earnings.byCurrency.map(summary => new Intl.NumberFormat(summary.currency === 'USD' ? 'en-US' : 'en-LK', {
          style: 'currency', currency: summary.currency,
        }).format(summary.netReceived)).join(' / '),
      },
      appointmentSummary,
      earnings,
    });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// Earnings combine completion credits and retained historical receipts. Automatic
// service credits do not confirm that a bank transfer or card charge took place.
router.get('/earnings', async (req, res) => {
  try {
    const [doctors, appointments, payments, payouts] = await Promise.all([
      Doctor.find().populate('user', 'name isActive email'),
      Appointment.find(adminAppointmentFilter).select('doctor status'),
      Payment.find(),
      Payout.find().sort({ processedAt: -1 }),
    ]);
    const rowFor = (doctorId) => ({
      doctorId, userId: null, name: 'Removed doctor', specialty: '', fee: 100,
      bankDetails: { bankName: '', accountNumber: '', accountHolderName: '', routingNumber: '', branch: '' },
      isActive: false, completedAppointments: 0, payments: [], payoutRecords: [],
    });
    const rows = new Map(doctors.map((doctor) => [String(doctor._id), {
      ...rowFor(String(doctor._id)), userId: doctor.user?._id || null,
      name: doctor.user?.name || 'Removed doctor', specialty: doctor.specialty,
      fee: doctor.fee ?? 100,
      bankDetails: maskBank(doctor.bankDetails),
      isActive: Boolean(doctor.user && doctor.user.isActive !== false),
    }]));
    for (const appointment of appointments) {
      const key = String(appointment.doctor);
      if (!rows.has(key)) rows.set(key, rowFor(key));
      if (appointment.status === 'completed') rows.get(key).completedAppointments += 1;
    }
    for (const payment of payments) {
      const key = String(payment.doctor);
      if (!rows.has(key)) rows.set(key, rowFor(key));
      rows.get(key).payments.push(payment);
    }
    for (const payout of payouts) {
      const key = String(payout.doctor);
      if (!rows.has(key)) rows.set(key, rowFor(key));
      rows.get(key).payoutRecords.push(payout);
    }
    const result = [...rows.values()].map(({ payments: receipts, payoutRecords, ...row }) => {
      const summary = summarizePayments(receipts);
      const balances = summarizeBalances(receipts, payoutRecords);
      const singleBalance = balances.length === 1 && balances[0].currency === summary.currency ? balances[0] : null;
      return {
        ...row,
        ...summary,
        balances,
        totalPaidOut: singleBalance?.totalPaidOut ?? null,
        reservedPayouts: singleBalance?.reservedPayouts ?? null,
        pendingBalance: singleBalance?.pendingBalance ?? null,
      };
    });
    // Comparing amounts in different currencies would imply an exchange rate.
    result.sort((a, b) => a.name.localeCompare(b.name) || a.doctorId.localeCompare(b.doctorId));
    const earnings = summarizePayments(payments);
    const balances = summarizeBalances(payments, payouts);
    const singleBalance = balances.length === 1 && balances[0].currency === earnings.currency ? balances[0] : null;

    res.json({
      success: true,
      earnings,
      balances,
      totalDoctorPayouts: singleBalance?.totalPaidOut ?? null,
      hospitalRetained: singleBalance?.hospitalRetained ?? null,
      doctors: result,
      payoutsCount: payouts.length,
    });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.get('/users', [query('role').optional().isIn(['patient', 'doctor', 'admin'])], check, async (req, res) => {
  try {
    const { role } = req.query;
    let query = { isActive: { $ne: false } };
    if (role) query.role = role;

    const users = await User.find(query).select('_id name email phone avatar role isVerified isActive createdAt updatedAt').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   PUT /api/admin/verify-doctor/:userId
// @desc    Verify/approve a doctor account
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.put('/verify-doctor/:userId', validateObjectId('userId'), async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role !== 'doctor' || user.isActive === false) {
      return res.status(400).json({ success: false, message: 'User is not a doctor' });
    }

    user.isVerified = true;
    await user.save();

    res.json({ success: true, message: `Dr. ${user.name} has been verified`, user: {
      _id: user._id, name: user.name, email: user.email, role: user.role,
      isVerified: user.isVerified, isActive: user.isActive,
    } });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   POST /api/admin/doctors
// @desc    Add a new doctor to the system
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.post('/doctors', [text('name', 120, false), body('email').isString().bail().trim().isEmail(), passwordRule('password'), ...doctorRules], check, async (req, res) => {
  try {
    const { name, specialty, fee, password } = req.body;
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Name and valid email are required' });
    }

    // 1. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // 2. Create User document
    const user = await User.create({
      name,
      email,
      // Hashed by the User pre-save hook; never returned or logged.
      password,
      role: 'doctor',
      isVerified: true // Pre-verified since admin is adding them
    });

    // 3. Create Doctor profile
    const doctor = await Doctor.create({
      user: user._id,
      specialty: specialty || 'General Practice',
      fee: fee ?? 100,
    });

    // 4. Create default Availability
    const defaultAvailability = [
      { day: 'Monday', enabled: true, start: '09:00', end: '17:00' },
      { day: 'Tuesday', enabled: true, start: '09:00', end: '17:00' },
      { day: 'Wednesday', enabled: true, start: '10:00', end: '16:00' },
      { day: 'Thursday', enabled: true, start: '09:00', end: '17:00' },
      { day: 'Friday', enabled: true, start: '09:00', end: '14:00' },
      { day: 'Saturday', enabled: false, start: '00:00', end: '00:00' },
      { day: 'Sunday', enabled: false, start: '00:00', end: '00:00' },
    ];
    
    await Availability.create({
      doctor: doctor._id,
      schedule: defaultAvailability
    });

    res.status(201).json({
      success: true,
      message: 'Doctor added. They can sign in with this email and password.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      doctor: { id: doctor._id, specialty: doctor.specialty },
    });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   PUT /api/admin/doctors/:userId/credentials
// @desc    Set the login email and password of an existing doctor
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.put('/doctors/:userId/credentials', validateObjectId('userId'), [
  body('email').isString().bail().trim().isLength({ max: 254 }).isEmail().withMessage('Please provide a valid email'),
  passwordRule('password'),
], check, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    // Only doctor logins can be set here, never patient or administrator ones.
    if (!user || user.role !== 'doctor' || user.isActive === false) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const email = req.body.email.toLowerCase();
    if (email !== user.email && await User.findOne({ email })) {
      return res.status(400).json({ success: false, message: 'Email is already in use by another account' });
    }

    user.email = email;
    user.password = req.body.password;
    // Sign out existing sessions and cancel any outstanding reset code.
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();
    await Doctor.updateOne({ user: user._id }, { credentialsChanged: false });

    res.json({
      success: true,
      message: 'Login updated. The doctor can sign in with this email and password.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(400).json({ success: false, message: 'Email is already in use by another account' });
    }
    // The password is checked against the stored name only when it is saved.
    if (error.name === 'ValidationError' && error.errors?.password) {
      return res.status(400).json({ success: false, message: error.errors.password.message });
    }
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   GET /api/admin/doctors-detail
// @desc    Get all doctors with full detail including credentials
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.get('/doctors-detail', async (req, res) => {
  try {
    const doctors = await Doctor.find()
      .populate('user', 'name email phone avatar isVerified isActive createdAt');

    const result = doctors.filter(doc => doc.user && doc.user.isActive !== false).map(doc => ({
      _id: doc._id,
      userId: doc.user?._id,
      name: doc.user?.name,
      email: doc.user?.email,
      phone: doc.user?.phone,
      avatar: doc.user?.avatar,
      isVerified: doc.user?.isVerified,
      joinedDate: doc.user?.createdAt,
      specialty: doc.specialty,
      fee: doc.fee,
      experience: doc.experience,
      location: doc.location,
      bio: doc.bio,
      rating: doc.rating,
      reviews: doc.reviews,
      available: doc.available,
      credentialsChanged: doc.credentialsChanged,
      bankDetails: doc.bankDetails || {},
    }));

    res.json({ success: true, count: result.length, doctors: result });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   GET /api/admin/doctors/:userId
// @desc    Get a doctor's profile, earnings, appointments, and patients
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.get('/doctors/:userId', validateObjectId('userId'), async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.params.userId })
      .populate('user', 'name email phone avatar isVerified createdAt');

    if (!doctor || !doctor.user) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const appointments = await Appointment.find({ ...adminAppointmentFilter, doctor: doctor._id })
      .select(adminAppointmentSelection)
      .populate('patient', 'name email phone avatar createdAt')
      .sort({ date: -1, time: -1 });

    const { appointmentSummary } = summarizeAppointments(appointments);
    const earnings = summarizePayments(await Payment.find({ doctor: doctor._id }));
    const administrativeAppointments = await withAppointmentPayments(appointments.map((appointment) => serializeAdminAppointment({
      ...appointment.toObject(), doctor,
    })));
    const patients = [...new Map(
      appointments
        .filter((appointment) => appointment.patient)
        .map((appointment) => [String(appointment.patient._id), appointment.patient])
    ).values()];

    res.json({
      success: true,
      doctor: {
        id: doctor._id,
        userId: doctor.user._id,
        name: doctor.user.name,
        email: doctor.user.email,
        phone: doctor.user.phone,
        avatar: doctor.user.avatar,
        isVerified: doctor.user.isVerified,
        joinedDate: doctor.user.createdAt,
        specialty: doctor.specialty,
        fee: doctor.fee,
        bankDetails: doctor.bankDetails || {},
        experience: doctor.experience,
        location: doctor.location,
        bio: doctor.bio,
        rating: doctor.rating,
        reviews: doctor.reviews,
        available: doctor.available,
        totalAppointments: appointments.length,
        completedAppointments: appointments.filter((appointment) => appointment.status === 'completed').length,
        totalPatients: patients.length,
        earnings: earnings.netReceived,
        earningsSummary: earnings,
        appointmentSummary,
        patients,
        appointments: administrativeAppointments,
      },
    });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   DELETE /api/admin/users/:userId
// @desc    Delete a user account
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.delete('/users/:userId', validateObjectId('userId'), async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be deactivated here' });
    }
    if (user.isActive === false) {
      return res.json({ success: true, message: 'Account already deactivated' });
    }

    user.isActive = false;
    await user.save();

    if (user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: user._id });
      if (doctor) {
        doctor.available = false;
        await doctor.save();
      }
    }

    res.json({ success: true, message: `Account for ${user.name} deactivated; clinical history retained` });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   GET /api/admin/recent-activity
// @desc    Get recent platform activity
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.get('/recent-activity', async (req, res) => {
  try {
    // Fetch recent appointments
    const recentAppointments = await Appointment.find(adminAppointmentFilter)
      .select('_id patient doctor createdAt')
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
      .populate('patient', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Fetch recently registered users
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);

    // Build activity feed
    const activity = [];

    recentAppointments.forEach((appt) => {
      activity.push({
        id: appt._id,
        type: 'booking',
        message: `${appt.patient?.name || 'A patient'} booked with ${appt.doctor?.user?.name || 'a doctor'}`,
        time: appt.createdAt,
        icon: 'calendar_today',
      });
    });

    recentUsers.forEach((user) => {
      activity.push({
        id: user._id,
        type: 'registration',
        message: `${user.name} registered as ${user.role}`,
        time: user.createdAt,
        icon: 'person_add',
      });
    });

    // Sort by time descending
    activity.sort((a, b) => new Date(b.time) - new Date(a.time));

    res.json({ success: true, activity: activity.slice(0, 10) });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// Contact form inbox for administrators
router.get('/contact-messages', async (req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ success: true, count: messages.length, messages });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

router.put('/contact-messages/:id/status', validateObjectId('id'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['new', 'in-progress', 'resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid contact message status' });
    }

    const message = await ContactMessage.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!message) return res.status(404).json({ success: false, message: 'Contact message not found' });
    return res.json({ success: true, message });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// Support enquiries have no clinical or financial references. Only this
// standalone document is removed; patient accounts and history are retained.
router.delete('/contact-messages/:id', validateObjectId('id'), async (req, res) => {
  try {
    const message = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!message) return res.status(404).json({ success: false, message: 'Contact message not found' });
    return res.json({ success: true, message: 'Contact message deleted' });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   GET /api/admin/appointments
// @desc    Get all appointments with full patient/doctor info
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.get('/appointments', [
  query('status').optional().isString().bail().isIn(['pending', 'confirmed', 'completed', 'cancelled', 'rescheduled']),
  query('doctorId').optional().isString().bail().isMongoId(),
  query('dateFrom').optional().isString().bail().custom(isValidDate),
  query('dateTo').optional().isString().bail().custom(isValidDate),
], check, async (req, res) => {
  try {
    const filter = { ...adminAppointmentFilter };
    if (req.query.status === 'rescheduled') filter['rescheduleHistory.0'] = { $exists: true };
    else if (req.query.status) filter.status = req.query.status;
    if (req.query.doctorId) filter.doctor = req.query.doctorId;
    if (req.query.dateFrom && req.query.dateTo && req.query.dateFrom > req.query.dateTo) {
      return res.status(400).json({ success: false, message: 'Start date must not be after end date' });
    }
    if (req.query.dateFrom || req.query.dateTo) filter.date = {
      ...(req.query.dateFrom ? { $gte: req.query.dateFrom } : {}),
      ...(req.query.dateTo ? { $lte: req.query.dateTo } : {}),
    };
    const appointments = await Appointment.find(filter)
      .select(adminAppointmentSelection)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email avatar' } })
      .populate('patient', 'name email phone avatar')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: appointments.length,
      appointmentSummary: summarizeAppointments(appointments).appointmentSummary,
      appointments: await withAppointmentPayments(appointments.map(serializeAdminAppointment)),
    });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   PUT /api/admin/appointments/:id/status
// @desc    Admin update appointment status
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.put('/appointments/:id/status', validateObjectId('id'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['confirmed', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    const current = await Appointment.findOne({ _id: req.params.id, ...adminAppointmentFilter }).select(adminAppointmentSelection);
    if (!current) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (current.status === 'completed' && status === 'completed') {
      await creditCompletedAppointment(current, req.user._id);
      return res.json({ success: true, appointment: (await withAppointmentPayments([serializeAdminAppointment(current)]))[0] });
    }
    if (!allowedTransitions[current.status]?.includes(status)) return res.status(409).json({ success: false, message: 'Invalid appointment status transition' });
    const appointment = await Appointment.findOneAndUpdate(
      { _id: current._id, status: current.status, ...adminAppointmentFilter },
      { $set: { status }, $unset: { rescheduleIntent: '' } }, { new: true, runValidators: true }
    ).select(adminAppointmentSelection);
    if (!appointment) return res.status(409).json({ success: false, message: 'Appointment changed. Refresh and retry.' });

    if (status === 'completed') await creditCompletedAppointment(appointment, req.user._id);

    res.json({ success: true, appointment: (await withAppointmentPayments([serializeAdminAppointment(appointment)]))[0] });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'This time slot is already booked' });
    }
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   PUT /api/admin/doctors/:id/fee
// @desc    Admin sets/fixes the consultation charge for a doctor
// @access  Private (admin only)
// ──────────────────────────────────────────────
router.put('/doctors/:id/fee', validateObjectId('id'), async (req, res) => {
  try {
    const fee = req.body.fee;
    if (typeof fee !== 'number' || !Number.isFinite(fee) || fee < 0 || fee > 1000000 || !/^\d+(?:\.\d{1,2})?$/.test(String(fee))) {
      return res.status(400).json({ success: false, message: 'Please provide a valid consultation fee between 0 and 1,000,000' });
    }

    let doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      // Check if parameter is a user ID
      doctor = await Doctor.findOne({ user: req.params.id });
    }
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    doctor.fee = fee;
    await doctor.save();

    res.json({
      success: true,
      message: `Consultation fee for doctor successfully updated to LKR ${fee}`,
      doctor: {
        id: doctor._id,
        userId: doctor.user,
        fee: doctor.fee,
        specialty: doctor.specialty,
      },
    });
  } catch (error) {
    return errorHandler(error, req, res, () => {});
  }
});

// ──────────────────────────────────────────────
// @route   POST /api/admin/payouts
// @desc    Admin sends money / pays salary to a doctor's bank account
// @access  Private (admin only)
// ──────────────────────────────────────────────
// Payout requests are managed by adminPayoutRoutes after admin authorization.

router.get('/records', (req, res) => res.status(403).json({
  success: false, message: 'Administrators cannot access clinical records',
}));

module.exports = router;
