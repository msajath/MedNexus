const { createSmtpInbox } = require('./helpers/smtpInbox');

const environmentKeys = ['NODE_ENV', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
let previous;

beforeEach(() => {
  previous = Object.fromEntries(environmentKeys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { NODE_ENV: 'production', SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587',
    SMTP_SECURE: 'false', SMTP_USER: 'synthetic-user', SMTP_PASS: 'synthetic-local-fixture' });
  jest.resetModules();
});

afterEach(() => {
  jest.restoreAllMocks();
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test.each([['false', false], ['true', true]])('production SMTP with secure=%s requires encrypted transport', async (setting, secure) => {
  process.env.SMTP_SECURE = setting;
  const mailer = require('nodemailer');
  const sendMail = jest.fn().mockResolvedValue({ accepted: ['recipient@example.test'] });
  const transport = jest.spyOn(mailer, 'createTransport').mockReturnValue({ sendMail });
  await require('../utils/mailer').sendMail({ to: 'recipient@example.test', subject: 'Synthetic', text: 'Synthetic' });
  expect(transport).toHaveBeenCalledWith(expect.objectContaining({ secure, requireTLS: true }));
  expect(sendMail).toHaveBeenCalledTimes(1);
});

test('production does not send reset content to a local SMTP server that has no STARTTLS', async () => {
  const inbox = await createSmtpInbox();
  Object.assign(process.env, { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(inbox.port) });
  try {
    await expect(require('../utils/mailer').sendMail({ to: 'recipient@example.test', subject: 'Synthetic reset', text: 'Do not deliver' }))
      .rejects.toMatchObject({ code: 'ETLS' });
    expect(inbox.messages).toHaveLength(0);
  } finally { await inbox.close(); }
});

test('isolated test SMTP remains compatible with the loopback inbox', async () => {
  const inbox = await createSmtpInbox();
  Object.assign(process.env, { NODE_ENV: 'test', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(inbox.port) });
  try {
    await require('../utils/mailer').sendMail({ to: 'recipient@example.test', subject: 'Synthetic message', text: 'Local test message' });
    expect(inbox.messages).toHaveLength(1);
    expect(inbox.messages[0].subject).toBe('Synthetic message');
  } finally { await inbox.close(); }
});
