jest.mock('../config/db', () => jest.fn());
jest.mock('dotenv', () => ({ config: jest.fn() }));
jest.mock('../models/User');
jest.mock('../models/Doctor');
jest.mock('../models/Appointment');
jest.mock('../models/Availability');
jest.mock('../models/Payment');
jest.mock('../models/Payout');

const connectDB = require('../config/db');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { seedDB } = require('../seeder');
const fixturePassword = ['Synthetic', 'local', 'fixture', '472!'].join(' ');
let previous, exit, log, error;

beforeEach(() => {
  previous = Object.fromEntries(['NODE_ENV', 'MONGO_URI', 'MONGO_STANDARD_URI', 'SEED_PASSWORD'].map(key => [key, process.env[key]]));
  Object.assign(process.env, { NODE_ENV: 'test', MONGO_URI: 'mongodb://127.0.0.1/mednexus_seed_qa', SEED_PASSWORD: fixturePassword });
  delete process.env.MONGO_STANDARD_URI;
  jest.clearAllMocks();
  exit = jest.spyOn(process, 'exit').mockImplementation(() => {});
  log = jest.spyOn(console, 'log').mockImplementation(() => {});
  error = jest.spyOn(console, 'error').mockImplementation(() => {});
  User.create.mockImplementation(async value => ({ ...value, _id: `synthetic-${value.email}` }));
  Doctor.create.mockImplementation(async value => ({ ...value, _id: `synthetic-${value.user}` }));
  Doctor.findById.mockResolvedValue({ fee: 50 });
  Appointment.create.mockImplementation(async value => value);
  connectDB.mockResolvedValue();
});

afterEach(() => {
  jest.restoreAllMocks();
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('successful local seeding never prints plaintext credentials', async () => {
  await seedDB();
  expect(exit).toHaveBeenCalledWith(0);
  const output = log.mock.calls.flat().join(' ');
  expect(output).not.toContain(User.create.mock.calls[0][0].password);
  expect(output).toContain('reset-password tool');
});

test('validation failures cannot leak a password through a raw error object', async () => {
  User.create.mockImplementationOnce(async value => {
    throw Object.assign(new Error(`Invalid input: ${value.password}`), { value: value.password });
  });
  await seedDB();
  expect(exit).toHaveBeenCalledWith(1);
  expect(error).toHaveBeenCalledWith(expect.stringContaining('sensitive details are hidden'));
  expect(error.mock.calls.flat().join(' ')).not.toMatch(/Invalid input:/);
  expect(error.mock.calls[0]).toHaveLength(1);
});

test('imported seeding entry point still rejects production before connecting or clearing data', async () => {
  process.env.NODE_ENV = 'production';
  await seedDB();
  expect(exit).toHaveBeenCalledWith(1);
  expect(connectDB).not.toHaveBeenCalled();
  expect(User.deleteMany).not.toHaveBeenCalled();
});
