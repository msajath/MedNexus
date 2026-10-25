// Dry-run by default. Does not run application startup, seeding or migrations.
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { validateMongoUriSecurity } = require('../utils/databaseSecurity');
const { buildLegacyEarningsPlan, applyLegacyEarningsPlan } = require('../utils/legacyEarningsRepair');

async function main() {
  const args = process.argv.slice(2);
  const allowed = new Set(['--apply', '--include-active', '--expected-plan', '--actor-email', '--output']);
  for (let i = 0; i < args.length; i++) {
    if (!allowed.has(args[i])) throw new Error('Unknown repair argument');
    if (['--expected-plan', '--actor-email', '--output'].includes(args[i])) {
      if (!args[++i] || args[i].startsWith('--')) throw new Error('Missing repair argument value');
    }
  }
  const value = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
  const applying = args.includes('--apply');
  if (applying && (!/^[a-f0-9]{64}$/.test(value('--expected-plan') || '') || !value('--actor-email'))) {
    throw new Error('Applying requires the reviewed --expected-plan hash and --actor-email');
  }
  const uri = process.env.MONGO_URI || process.env.MONGO_STANDARD_URI;
  validateMongoUriSecurity(uri, process.env.NODE_ENV);
  try {
    await mongoose.connect(uri, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 12000 });
    const [appointments, doctors, payments] = await Promise.all([
      Appointment.find({ bookingHold: { $exists: false }, status: { $in: ['completed', 'pending', 'confirmed'] } }).select('_id doctor status feeAtBooking').lean(),
      Doctor.find().select('_id fee').lean(),
      Payment.find().select('appointment').lean(),
    ]);
    const plan = buildLegacyEarningsPlan(appointments, doctors, payments, args.includes('--include-active'));
    const summary = { plan: plan.id, snapshots: plan.items.filter(i => i.missing).length,
      completedCredits: plan.items.filter(i => i.credit).length,
      additionalRevenue: plan.items.filter(i => i.credit).reduce((sum, i) => sum + Math.round(i.fee * 100), 0) / 100,
      currency: 'LKR', mode: applying ? 'apply' : 'dry-run' };
    if (value('--output')) fs.writeFileSync(value('--output'), JSON.stringify({ ...summary, items: plan.items }, null, 2));
    if (applying) {
      if (plan.id !== value('--expected-plan')) throw new Error('Repair plan changed; run a fresh dry-run and review it');
      const actor = await User.findOne({ email: value('--actor-email'), role: 'admin', isActive: { $ne: false } }).select('_id');
      if (!actor) throw new Error('The repair actor must be an active administrator');
      summary.result = await applyLegacyEarningsPlan(plan, actor._id);
    }
    console.log(JSON.stringify(summary));
  } finally { await mongoose.disconnect(); }
}
if (require.main === module) main().catch(error => {
  // Only our fixed operator messages are safe to print. Any driver/filesystem
  // error may contain a URI, server details or a sensitive local path.
  const safeMessages = new Set(['Unknown repair argument', 'Missing repair argument value',
    'Applying requires the reviewed --expected-plan hash and --actor-email',
    'Repair plan changed; run a fresh dry-run and review it',
    'The repair actor must be an active administrator',
    'A planned appointment changed; rebuild and review the plan',
    'A planned price changed; rebuild and review the plan']);
  console.error(safeMessages.has(error.message) ? error.message : 'Earnings repair failed; check database access and the reviewed plan');
  process.exitCode = 1;
});
module.exports = main;
