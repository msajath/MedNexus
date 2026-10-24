const { buildLegacyEarningsPlan } = require('../utils/legacyEarningsRepair');

test('a legacy repair proposal uses approved current fees only for missing prices, preserves snapshots and skips payment history', () => {
  const plan = buildLegacyEarningsPlan([
    { _id: 'legacy', doctor: 'doctor', status: 'completed' },
    { _id: 'booked', doctor: 'doctor', status: 'completed', feeAtBooking: 125 },
    { _id: 'paid', doctor: 'doctor', status: 'completed' },
    { _id: 'refunded', doctor: 'doctor', status: 'completed' },
    { _id: 'active', doctor: 'doctor', status: 'confirmed' },
    { _id: 'cancelled', doctor: 'doctor', status: 'cancelled' },
    { _id: 'hold', doctor: 'doctor', status: 'pending', bookingHold: { token: 'hidden' } },
    { _id: 'unknown-doctor', doctor: 'missing', status: 'completed' },
  ], [{ _id: 'doctor', fee: 50 }], [{ appointment: 'paid', status: 'received' }, { appointment: 'refunded', status: 'refunded' }], true);
  expect(plan.items).toEqual([
    { id: 'active', doctorId: 'doctor', status: 'confirmed', fee: 50, missing: true, currency: 'USD', credit: false },
    { id: 'booked', doctorId: 'doctor', status: 'completed', fee: 125, missing: false, currency: 'USD', credit: true },
    { id: 'legacy', doctorId: 'doctor', status: 'completed', fee: 50, missing: true, currency: 'USD', credit: true },
  ]);
  expect(plan.id).toMatch(/^[a-f0-9]{64}$/);
});

test('plan fingerprints change with the reviewed fee, and active bookings require explicit inclusion', () => {
  const bookings = [{ _id: 'one', doctor: 'doctor', status: 'completed' }, { _id: 'two', doctor: 'doctor', status: 'pending' }];
  const first = buildLegacyEarningsPlan(bookings, [{ _id: 'doctor', fee: 50 }], []);
  expect(first.items).toHaveLength(1);
  expect(buildLegacyEarningsPlan([...bookings].reverse(), [{ _id: 'doctor', fee: 50 }], []).id).toBe(first.id);
  expect(buildLegacyEarningsPlan(bookings, [{ _id: 'doctor', fee: 75 }], []).id).not.toBe(first.id);
});

test('free bookings can receive a missing snapshot without a money credit; invalid prices are never invented', () => {
  for (const fee of [-1, NaN, '50', 0.001, 1000001, undefined]) {
    expect(buildLegacyEarningsPlan([{ _id: 'one', doctor: 'doctor', status: 'completed' }], [{ _id: 'doctor', fee }], []).items).toHaveLength(0);
  }
  expect(buildLegacyEarningsPlan([{ _id: 'one', doctor: 'doctor', status: 'completed' }], [{ _id: 'doctor', fee: 0 }], []).items[0]).toMatchObject({ fee: 0, credit: false });
});
