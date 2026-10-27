import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import DoctorDashboard from '../pages/DoctorDashboard'
import { apiFetchJson } from '../config'
import { getLocalDateString } from '../utils/date'

vi.mock('../config', () => ({ API_BASE: '', apiFetchJson: vi.fn() }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { name: 'Dr. Ada' } }) }))
vi.mock('../components/Sidebar', () => ({ default: () => null }))
vi.mock('../components/Footer', () => ({ default: () => null }))
const earnings = netReceived => ({ receivedAmount: netReceived + 25, refundedAmount: 25, netReceived, receivedPayments: 1, currency: 'USD', basis: 'recorded_payments' })
const appointments = Array.from({ length: 6 }, (_, index) => ({ _id: `a${index}`, patient: { _id: `p${index}`, name: `Patient ${index}` }, date: getLocalDateString(), time: `${9 + index}:00`, status: 'completed', feeAtBooking: 999, doctor: { fee: 999 } }))
const renderPage = () => render(<MemoryRouter><DoctorDashboard /></MemoryRouter>)
const moneyCard = () => within(screen.getByText('Consultation Earnings').parentElement)
beforeEach(() => { apiFetchJson.mockReset() })
afterEach(cleanup)

const mixedPaymentSummary = () => {
  const balances = [
    { currency: 'LKR', netReceived: 2500, totalPaidOut: 500, reservedPayouts: 100, pendingBalance: 1900 },
    { currency: 'USD', netReceived: 50, totalPaidOut: 10, reservedPayouts: 5, pendingBalance: 35 },
  ]
  return { earnings: { currency: null, netReceived: null, basis: 'recorded_payments', byCurrency: balances },
    totalPaidOut: null, pendingBalance: null, reservedPayouts: null, balances }
}

test('doctor earnings, transfers, reservations and available money keep each currency separate', async () => {
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? mixedPaymentSummary() : { appointments: [] })
  renderPage()
  expect(await moneyCard().findByText(/LKR\s*2,500\.00 \/ \$50\.00/)).toBeInTheDocument()
  expect(within(screen.getByText('Transferred to Bank').parentElement).getByText(/LKR\s*500\.00 \/ \$10\.00/)).toBeInTheDocument()
  expect(screen.getByText(/LKR\s*1,900\.00 \/ \$35\.00 pending/)).toBeInTheDocument()
  expect(screen.getByText(/LKR\s*100\.00 \/ \$5\.00/)).toBeInTheDocument()
  expect(screen.queryByText(/2,550\.00/)).not.toBeInTheDocument()
})

test('a payout-only USD balance stays readable without adding the empty receipt summary LKR default', async () => {
  const empty = { currency: 'LKR', receivedAmount: 0, refundedAmount: 0, netReceived: 0, receivedPayments: 0, basis: 'recorded_payments' }
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? {
    earnings: { ...empty, byCurrency: [empty] },
    balances: [{ ...empty, currency: 'USD', totalPaidOut: 10, reservedPayouts: 5, pendingBalance: 0 }],
  } : { appointments: [] })
  renderPage()
  expect(await moneyCard().findByText('$0.00')).toBeInTheDocument()
  expect(moneyCard().queryByText(/LKR/)).not.toBeInTheDocument()
  expect(within(screen.getByText('Transferred to Bank').parentElement).getByText('$10.00')).toBeInTheDocument()
  expect(screen.getByText('$0.00 pending')).toBeInTheDocument()
  expect(within(screen.getByText('Reserved for payout:').parentElement).getByText('$5.00')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test.each([
  ['missing payout balances', data => { delete data.balances }],
  ['duplicate currencies', data => { data.balances = [data.balances[0], data.balances[0]] }],
  ['missing settlement currency', data => { data.balances = [data.balances[0]] }],
  ['unsupported currency', data => { data.balances[0].currency = 'INVALID' }],
  ['nonnumeric balance', data => { data.balances[0].pendingBalance = '1900' }],
])('malformed mixed responses fail closed after %s', async (_, corrupt) => {
  const data = mixedPaymentSummary()
  corrupt(data)
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? data : { appointments: [] })
  renderPage()
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(moneyCard().getByText('—')).toBeInTheDocument()
  expect(screen.queryByText(/2,500\.00|\$50\.00/)).not.toBeInTheDocument()
})

test('bank and pending balances preserve USD while individual LKR payouts retain their currency', async () => {
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? {
    earnings: earnings(75), totalPaidOut: 10, pendingBalance: 65,
    payouts: [
      { _id: 'old', amount: 5, currency: 'USD', reference: 'legacy-usd', status: 'completed', createdAt: '2026-10-20T10:00:00Z' },
      { _id: 'new', amount: 1000, currency: 'LKR', reference: 'current-lkr', status: 'pending', createdAt: '2026-10-20T10:00:00Z' },
    ],
  } : { appointments: [] })
  renderPage()
  const transferred = within(screen.getByText('Transferred to Bank').parentElement)
  expect(await transferred.findByText('$10.00')).toBeInTheDocument()
  expect(screen.getByText('$65.00 pending')).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /legacy-usd/ })).toHaveTextContent('$5.00')
  expect(screen.getByRole('row', { name: /current-lkr/ })).toHaveTextContent(/LKR\s*1,000\.00/)
})

test('shows the doctor payment endpoint net receipts and the full today count, without fee estimates', async () => {
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? { earnings: earnings(75) } : { appointments })
  renderPage()
  expect(await screen.findByText('$75.00')).toBeInTheDocument()
  expect(moneyCard().getByText('$75.00')).toBeInTheDocument()
  expect(screen.getByText('You have 6 appointments scheduled today.')).toBeInTheDocument()
  expect(screen.getAllByText(/Patient \d/)).toHaveLength(5)
  expect(apiFetchJson).toHaveBeenCalledWith('/api/payments/my')
  expect(screen.queryByText(/\$999|\$5,994|estimated/i)).not.toBeInTheDocument()
})

test('completed appointments remain zero earnings when no net payment has been received', async () => {
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? { earnings: earnings(0) } : { appointments })
  renderPage()
  expect(await screen.findAllByText('$0.00')).not.toHaveLength(0)
  expect(moneyCard().getByText('$0.00')).toBeInTheDocument()
  expect(screen.queryByText(/\$999|\$5,994/)).not.toBeInTheDocument()
})

test('returning to an open doctor dashboard refreshes newly completed consultation earnings', async () => {
  let amount = 0
  apiFetchJson.mockImplementation(async url => url.endsWith('/payments/my') ? { earnings: earnings(amount) } : { appointments })
  renderPage()
  expect(await moneyCard().findByText('$0.00')).toBeInTheDocument()
  amount = 125
  fireEvent(window, new Event('focus'))
  expect(await moneyCard().findByText('$125.00')).toBeInTheDocument()
})

test.each([
  ['a failed read', () => Promise.reject(new Error('Unavailable'))],
  ['a missing summary', () => Promise.resolve({})],
  ['a nonnumeric net amount', () => Promise.resolve({ earnings: { ...earnings(0), netReceived: '999' } })],
  ['an estimate instead of receipts', () => Promise.resolve({ earnings: { ...earnings(999), basis: 'estimated_fees' } })],
])('does not invent earnings after %s and retries successfully', async (_, failure) => {
  let failed = true
  apiFetchJson.mockImplementation(url => url.endsWith('/payments/my') ? failed ? failure() : Promise.resolve({ earnings: earnings(15) }) : Promise.resolve({ appointments }))
  renderPage()
  expect(await screen.findByRole('alert')).toHaveTextContent(/couldn’t load your dashboard/i)
  expect(moneyCard().getByText('—')).toBeInTheDocument()
  expect(screen.queryByText(/\$999|\$0\.00/)).not.toBeInTheDocument()
  failed = false
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('$15.00')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
