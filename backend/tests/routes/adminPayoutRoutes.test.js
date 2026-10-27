const request = require('supertest');
const express = require('express');
jest.mock('../../models/Doctor');
jest.mock('../../models/Payment');
jest.mock('../../models/Payout');
const Doctor = require('../../models/Doctor');
const Payment = require('../../models/Payment');
const Payout = require('../../models/Payout');
const { summarizePayouts, summarizeBalances, serializePayout, toMinor } = require('../../utils/payouts');
const app = express(); app.use(express.json());
app.use((req, res, next) => { req.user = { _id: 'admin' }; next(); });
app.use('/api/admin', require('../../routes/adminPayoutRoutes'));
const id = '507f1f77bcf86cd799439011';
const bank = { bankName: 'Sample Bank', accountNumber: '0000012345', accountHolderName: 'Sample Doctor' };
const payload = { doctorId: id, amount: 50, bankDetails: bank };
beforeEach(() => {
  jest.resetAllMocks();
  Doctor.findById.mockResolvedValue({ _id: id, user: id });
  Payment.find.mockResolvedValue([{ amountMinor: 10000, status: 'received' }]);
  Payout.find.mockResolvedValue([]);
  Payout.create.mockImplementation(async data => ({ _id: id, ...data }));
});
test('saving a salary request stays pending, masks bank data and ignores forged confirmation', async () => {
  const r = await request(app).post('/api/admin/payouts').send({ ...payload, status: 'completed', providerTransferId: 'forged' });
  expect(r.status).toBe(201);
  expect(r.body.payout).toMatchObject({ status: 'pending', amount: 50, bankDetails: { accountNumber: '****2345' } });
  expect(r.body.message).toMatch(/No money has been transferred/);
  expect(r.text).not.toContain(bank.accountNumber);
  expect(Payout.create.mock.calls[0][0]).not.toHaveProperty('providerTransferId');
});
test.each([0, -1, 0.001, '50', null, true, 1000001])('invalid payout money causes no writes: %p', async amount => {
  expect((await request(app).post('/api/admin/payouts').send({ ...payload, amount })).status).toBe(400);
  expect(Payout.create).not.toHaveBeenCalled();
});

test.each(['EUR', 'usd', '', null, 50, ['USD'], { value: 'USD' }])('invalid payout currencies fail before storage: %p', async currency => {
  expect((await request(app).post('/api/admin/payouts').send({ ...payload, currency })).status).toBe(400);
  expect(Doctor.findById).not.toHaveBeenCalled();
  expect(Payout.create).not.toHaveBeenCalled();
});

test('mixed-currency payouts require a currency and cannot spend another currency balance', async () => {
  Payment.find.mockResolvedValue([
    { amountMinor: 250000, status: 'received', currency: 'LKR' },
    { amountMinor: 5000, status: 'received', currency: 'USD' },
  ]);
  expect((await request(app).post('/api/admin/payouts').send(payload)).status).toBe(400);
  expect((await request(app).post('/api/admin/payouts').send({ ...payload, amount: 50.01, currency: 'USD' })).status).toBe(409);
  expect(Payout.create).not.toHaveBeenCalled();
  const result = await request(app).post('/api/admin/payouts').send({ ...payload, currency: 'USD' });
  expect(result.status).toBe(201);
  expect(result.body.payout).toMatchObject({ amount: 50, currency: 'USD', status: 'pending' });
});

test('USD reservations never consume LKR earnings and unfunded currencies are rejected', async () => {
  Payment.find.mockResolvedValue([{ amountMinor: 10000, status: 'received', currency: 'LKR' }]);
  Payout.find.mockResolvedValue([{ status: 'pending', amount: 999, currency: 'USD' }]);
  expect((await request(app).post('/api/admin/payouts').send({ ...payload, currency: 'USD' })).status).toBe(409);
  expect(Payout.create).not.toHaveBeenCalled();
  const result = await request(app).post('/api/admin/payouts').send({ ...payload, amount: 100, currency: 'LKR' });
  expect(result.status).toBe(201);
  expect(result.body.payout).toMatchObject({ amount: 100, currency: 'LKR' });
});

test('a supported currency with no receipts or payout history has no spendable balance', async () => {
  expect((await request(app).post('/api/admin/payouts').send({ ...payload, currency: 'USD' })).status).toBe(409);
  expect(Payout.create).not.toHaveBeenCalled();
});
test.each([{ bankName: 3 }, { accountNumber: '' }, { accountHolderName: '\u0000invalid' }])('invalid bank input causes no writes: %p', async invalid => {
  expect((await request(app).post('/api/admin/payouts').send({ ...payload, bankDetails: { ...bank, ...invalid } })).status).toBe(400);
  expect(Payout.create).not.toHaveBeenCalled();
});
test('missing doctor and insufficient unreserved earnings fail safely', async () => {
  Doctor.findById.mockResolvedValueOnce(null);
  expect((await request(app).post('/api/admin/payouts').send(payload)).status).toBe(404);
  Payout.find.mockResolvedValue([{ status: 'pending', amount: 70 }]);
  expect((await request(app).post('/api/admin/payouts').send(payload)).status).toBe(409);
  expect(Payout.create).not.toHaveBeenCalled();
});
test('unique-index conflicts reject competing payout requests', async () => {
  Payout.create.mockRejectedValue({ code: 11000 });
  expect((await request(app).post('/api/admin/payouts').send(payload)).status).toBe(409);
});
test('unexpected storage failures remain errors', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    Payout.create.mockRejectedValue(new Error('PRIVATE_STORAGE_FAILURE'));
    const r = await request(app).post('/api/admin/payouts').send(payload);
    expect(r.status).toBe(500); expect(r.text).not.toContain('PRIVATE_');
  } finally { log.mockRestore(); }
});
test('history validates filters and masks account numbers', async () => {
  expect((await request(app).get('/api/admin/payouts?doctorId=bad')).status).toBe(400);
  const chain = { populate: jest.fn().mockReturnThis(), sort: async () => [{ _id: id, status: 'pending', amount: 50, bankDetails: bank }] };
  Payout.find.mockReturnValue(chain);
  const r = await request(app).get(`/api/admin/payouts?doctorId=${id}`);
  expect(r.status).toBe(200); expect(r.body.transfersEnabled).toBe(false);
  expect(r.body.totalPaidOut).toBe(0); expect(r.body.reservedPayouts).toBe(50);
  expect(r.text).not.toContain(bank.accountNumber);
});
test('only pending payout requests may be cancelled', async () => {
  Payout.findOneAndUpdate.mockResolvedValueOnce({ _id: id, status: 'cancelled' }).mockResolvedValueOnce(null);
  expect((await request(app).post(`/api/admin/payouts/${id}/cancel`)).body.payout.status).toBe('cancelled');
  expect((await request(app).post(`/api/admin/payouts/${id}/cancel`)).status).toBe(409);
  expect(Payout.findOneAndUpdate.mock.calls[0][0]).toEqual({ _id: id, status: 'pending' });
});
test('only provider-confirmed transfers reduce paid balances; legacy claims stay unverified and reserved', () => {
  const items = [{ status: 'pending', amount: 10 }, { status: 'failed', amount: 999 }, { status: 'completed', amount: 20 },
    { status: 'completed', amount: 30, providerTransferId: 'provider-reference', providerConfirmedAt: new Date() }];
  expect(summarizePayouts(items)).toEqual({ currency: 'LKR', totalPaidOut: 30, reservedPayouts: 30,
    byCurrency: [{ currency: 'LKR', totalPaidOut: 30, reservedPayouts: 30 }] });
  expect(serializePayout(items[2]).status).toBe('unverified');
  expect(toMinor(12.35)).toBe(1235);
});

test('payout summaries keep confirmed transfers and reservations separate by currency', () => {
  const items = [
    { currency: 'USD', status: 'pending', amount: 10.05 },
    { currency: 'LKR', status: 'completed', amount: 150, providerTransferId: 'verified', providerConfirmedAt: new Date() },
    { currency: 'USD', status: 'completed', amount: 5.15 },
    { currency: 'USD', status: 'completed', amount: 20.25, providerTransferId: 'verified-usd', providerConfirmedAt: new Date() },
    { currency: 'LKR', status: 'cancelled', amount: 999 },
  ];
  expect(summarizePayouts(items)).toEqual({ currency: null, totalPaidOut: null, reservedPayouts: null,
    byCurrency: [{ currency: 'LKR', totalPaidOut: 150, reservedPayouts: 0 }, { currency: 'USD', totalPaidOut: 20.25, reservedPayouts: 15.2 }] });
  expect(summarizeBalances([
    { amountMinor: 250000, status: 'received', currency: 'LKR' },
    { amountMinor: 5010, status: 'received', currency: 'USD' },
  ], items)).toEqual([
    { currency: 'LKR', receivedAmount: 2500, refundedAmount: 0, netReceived: 2500, receivedPayments: 1, basis: 'recorded_payments',
      grossEarned: 2500, totalPaidOut: 150, reservedPayouts: 0, pendingBalance: 2350, hospitalRetained: 2350 },
    { currency: 'USD', receivedAmount: 50.1, refundedAmount: 0, netReceived: 50.1, receivedPayments: 1, basis: 'recorded_payments',
      grossEarned: 50.1, totalPaidOut: 20.25, reservedPayouts: 15.2, pendingBalance: 14.65, hospitalRetained: 29.85 },
  ]);
});

test('payout-only balances retain their currency without an invented LKR balance or negative available earnings', () => {
  const result = summarizeBalances([], [{ currency: 'USD', amount: 75.05, status: 'completed', providerTransferId: 'verified', providerConfirmedAt: new Date() }]);
  expect(result).toEqual([{ currency: 'USD', receivedAmount: 0, refundedAmount: 0, netReceived: 0, receivedPayments: 0, basis: 'recorded_payments',
    grossEarned: 0, totalPaidOut: 75.05, reservedPayouts: 0, pendingBalance: 0, hospitalRetained: -75.05 }]);
});
