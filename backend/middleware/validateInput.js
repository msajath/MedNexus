const { body, query, validationResult } = require('express-validator');
const { isValidDate } = require('../utils/slots');
const { isValidReportAttachment } = require('../utils/reportAttachments');
const { passwordIssue } = require('../utils/passwordPolicy');
const text = (field, max, optional = true) => {
  const rule = body(field);
  return (optional ? rule.optional() : rule).isString().bail().trim().isLength({ min: optional ? 0 : 1, max });
};
const password = (field) => body(field).custom((value, { req }) => {
  const issue = passwordIssue(value, { email: req.body?.email || req.user?.email, name: req.body?.name || req.user?.name });
  if (issue) throw new Error(issue);
  return true;
});
const isValidPhoneNumber = (value) => {
  if (typeof value !== 'string' || value.length > 40) return false;
  const normalized = value.trim();
  if (!normalized) return true;
  if (!/^\+?[0-9 ()-]+$/.test(normalized)) return false;
  const digits = normalized.replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 15;
};
const phone = (field) => body(field).optional().custom(isValidPhoneNumber)
  .withMessage('Use 7 to 15 digits with an optional leading +, spaces, parentheses or hyphens, or leave blank')
  .bail().trim();
const check = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array().map(({ msg, path }) => ({ msg, path })) });
  next();
};
const doctorRules = [text('specialty', 120), body('fee').optional().isFloat({ min: 0, max: 1000000 }),
  body('bankDetails').optional().isObject({ strict: true }),
  ...['bankName', 'accountNumber', 'accountHolderName', 'routingNumber', 'branch'].map(field =>
    text(`bankDetails.${field}`, 120).bail().not().matches(/[\u0000-\u001f\u007f]/)),
  text('experience', 120), text('location', 300), text('bio', 10000), text('licenseNumber', 120),
  body('available').optional().isBoolean({ strict: true }), body('languages').optional().isArray({ max: 20 }),
  text('languages.*', 100), body('education').optional().isArray({ max: 30 }),
  text('education.*.degree', 200), text('education.*.institution', 200), text('education.*.year', 40),
  body('experienceHistory').optional().isArray({ max: 30 }), text('experienceHistory.*.title', 200),
  text('experienceHistory.*.hospital', 200), text('experienceHistory.*.period', 100)];
const profileRules = [text('name', 120), phone('phone'), text('address', 1000),
  body('dob').optional().custom((value) => value === '' || isValidDate(value)),
  body('gender').optional().isIn(['Male', 'Female', 'Other', '']),
  body('bloodType').optional().isIn(['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Unknown', '']),
  body('avatar').optional({ nullable: true }).isString().bail().isLength({ max: 2800000 })
    .custom((value) => /^\/images\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp)$/.test(value) ||
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)), ...doctorRules];
const recordRules = [text('title', 200, false), body('type').optional().isIn(['Prescription', 'Lab Report', 'Diagnosis', 'Vaccination', 'Imaging', 'Discharge Summary', 'Other']),
  text('description', 10000), text('diagnosis', 10000), body('date').optional().custom(isValidDate),
  body('doctorId').optional({ nullable: true }).isMongoId().withMessage('Invalid doctor ID'),
  body('isPrivate').optional().isBoolean({ strict: true }), body('medications').optional().isArray({ max: 100 }),
  text('medications.*.name', 200, false), text('medications.*.dosage', 200), text('medications.*.frequency', 200), text('medications.*.duration', 200),
  body('attachments').optional().isArray({ max: 3 }).bail().custom((items) => items.every(isValidReportAttachment))
    .withMessage('Attach up to three PDF, PNG, JPEG, or WebP files, each under 700 KB')];
const scheduleRules = [body('schedule').isArray({ min: 7, max: 7 }).bail().custom((schedule) => {
  const days = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
  for (const item of schedule) {
    if (!item || !days.delete(item.day) || typeof item.enabled !== 'boolean' ||
        (['Saturday', 'Sunday'].includes(item.day) && item.enabled) ||
        !/^([01]\d|2[0-3]):(00|30)$/.test(item.start) || !/^([01]\d|2[0-3]):(00|30)$/.test(item.end) ||
        (item.enabled && (item.start >= item.end || (Number(item.end.slice(0, 2)) * 60 + Number(item.end.slice(3)) - Number(item.start.slice(0, 2)) * 60 - Number(item.start.slice(3)) < 30)))) return false;
  }
  return days.size === 0;
}).withMessage('Provide seven unique days with valid half-hour times; Saturday and Sunday must be closed')];
module.exports = { body, query, text, password, phone, isValidPhoneNumber, check, doctorRules, profileRules, recordRules, scheduleRules };
