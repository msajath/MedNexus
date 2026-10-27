const { summarizePayments } = require('./payments');

const toMinor = value => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 1000000 &&
  /^\d+(?:\.\d{1,2})?$/.test(String(value)) ? Math.round(value * 100) : null;

const summarizePayouts = payouts => {
  const confirmed = p => p.status === 'completed' && p.providerTransferId && p.providerConfirmedAt;
  const currencies = new Map();
  for (const payout of payouts) {
    const currency = payout.currency || 'LKR';
    if (!currencies.has(currency)) currencies.set(currency, { paidMinor: 0, reservedMinor: 0 });
    const totals = currencies.get(currency);
    if (confirmed(payout)) totals.paidMinor += Math.round(payout.amount * 100);
    else if (['pending', 'processing', 'completed'].includes(payout.status)) totals.reservedMinor += Math.round(payout.amount * 100);
  }
  if (!currencies.size) currencies.set('LKR', { paidMinor: 0, reservedMinor: 0 });
  const byCurrency = [...currencies.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([currency, totals]) => ({
    currency, totalPaidOut: totals.paidMinor / 100, reservedPayouts: totals.reservedMinor / 100,
  }));
  return { ...(byCurrency.length === 1 ? byCurrency[0] : { currency: null, totalPaidOut: null, reservedPayouts: null }), byCurrency };
};

const summarizeBalances = (payments, payouts) => {
  const earnings = summarizePayments(payments);
  const transfers = summarizePayouts(payouts);
  const currencies = new Set([
    ...payments.filter(p => ['received', 'refunded'].includes(p.status)).map(p => p.currency || 'LKR'),
    ...payouts.map(p => p.currency || 'LKR'),
  ]);
  if (!currencies.size) currencies.add('LKR');
  return [...currencies].sort().map(currency => {
    const receipt = earnings.byCurrency.find(row => row.currency === currency) || {
      receivedAmount: 0, refundedAmount: 0, netReceived: 0, receivedPayments: 0, currency, basis: 'recorded_payments',
    };
    const transfer = transfers.byCurrency.find(row => row.currency === currency) || { totalPaidOut: 0, reservedPayouts: 0 };
    const netMinor = Math.round(receipt.netReceived * 100);
    const paidMinor = Math.round(transfer.totalPaidOut * 100);
    const reservedMinor = Math.round(transfer.reservedPayouts * 100);
    return { ...receipt, grossEarned: receipt.netReceived, ...transfer,
      pendingBalance: Math.max(0, netMinor - paidMinor - reservedMinor) / 100,
      hospitalRetained: (netMinor - paidMinor) / 100,
    };
  });
};
const maskBank = bank => ({ bankName: bank?.bankName || '', accountNumber: bank?.accountNumber ? `****${bank.accountNumber.slice(-4)}` : '' });
const serializePayout = p => ({
  _id: p._id, doctor: p.doctor, doctorUser: p.doctorUser, amount: p.amount, currency: p.currency,
  bankDetails: maskBank(p.bankDetails), status: p.status === 'completed' && (!p.providerTransferId || !p.providerConfirmedAt) ? 'unverified' : p.status, reference: p.reference, notes: p.notes,
  processedBy: p.processedBy, processedAt: p.processedAt, createdAt: p.createdAt,
});
module.exports = { toMinor, summarizePayouts, summarizeBalances, maskBank, serializePayout };
