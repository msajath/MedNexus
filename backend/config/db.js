const mongoose = require('mongoose');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Availability = require('../models/Availability');
const DoctorLeave = require('../models/DoctorLeave');
const Payment = require('../models/Payment');
const Payout = require('../models/Payout');
const { validateMongoUriSecurity } = require('../utils/databaseSecurity');

const ensureStorageReady = async () => {
  // autoIndex is disabled for normal queries; explicitly require these safety indexes.
  await User.createIndexes();
  await Appointment.createIndexes();
  await Availability.createIndexes();
  await DoctorLeave.createIndexes();
  await Payment.createIndexes();
  await Payout.createIndexes();
  // Remove legacy plaintext doctor credentials before accepting requests.
  await Doctor.collection.updateMany(
    { tempPassword: { $exists: true } },
    { $unset: { tempPassword: '' } }
  );
  // Ensure all monetary records conform to Sri Lankan regulatory requirements (all in LKR).
  await Payment.collection.updateMany(
    { currency: 'USD' },
    { $set: { currency: 'LKR' } }
  );
  await Payout.collection.updateMany(
    { currency: 'USD' },
    { $set: { currency: 'LKR' } }
  );
};

const connectDB = async () => {
  const srvUri = process.env.MONGO_URI; // mongodb+srv://... (preferred)
  const standardUri = process.env.MONGO_STANDARD_URI; // mongodb://host1:27017,host2:27017/... (fallback)

  if (!srvUri && !standardUri) {
    console.error('❌ No MONGO_URI or MONGO_STANDARD_URI set in environment');
    throw new Error('No MongoDB connection string provided');
  }

  // Validate every configured target before attempting a connection. A fallback
  // must not silently select a different dataset after a primary failure.
  const targets = [srvUri, standardUri].filter(Boolean)
    .map((uri) => validateMongoUriSecurity(uri, process.env.NODE_ENV));
  if (process.env.NODE_ENV === 'production' &&
      new Set(targets.map((target) => target.database)).size > 1) {
    throw new Error('Production MongoDB fallback must use the same database name');
  }

  const tryConnect = async (uri, label) => {
    let conn;
    try {
      validateMongoUriSecurity(uri, process.env.NODE_ENV);
      conn = await mongoose.connect(uri, { autoIndex: false });
    } catch (err) {
      const message = err?.message?.startsWith('Production MongoDB') || err?.message?.startsWith('MongoDB TLS') ||
        err?.message === 'Invalid MongoDB connection string'
        ? err.message
        : 'Database connection could not be established';
      console.error(`❌ MongoDB Connection Error (${label}): ${message}`);
      return false;
    }
    // Index or migration failure is a data-integrity problem, not a reason to
    // silently switch to another database URI.
    await ensureStorageReady();
    console.log(`✅ MongoDB Connected (${label}): ${conn.connection.host}`);
    return true;
  };

  // Try SRV first (usual Atlas URI). If it fails due to DNS, retry with public DNS fallback, then standard URI.
  if (srvUri) {
    let ok = await tryConnect(srvUri, 'SRV');
    if (!ok) {
      try {
        const dns = require('dns');
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        ok = await tryConnect(srvUri, 'SRV (DNS fallback)');
      } catch (_) {}
    }
    if (ok) return;
  }

  if (standardUri) {
    const ok = await tryConnect(standardUri, 'STANDARD');
    if (ok) return;
  }

  throw new Error('All MongoDB connection attempts failed');
};

module.exports = connectDB;
