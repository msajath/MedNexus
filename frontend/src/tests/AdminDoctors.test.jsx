import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import AdminDoctors from '../pages/AdminDoctors'
import { apiFetch } from '../config'

vi.mock('../config', () => ({ API_BASE: '', apiFetch: vi.fn() }))
vi.mock('../components/Sidebar', () => ({ default: () => null }))
vi.mock('../components/Footer', () => ({ default: () => null }))
const response = (data, ok = true) => ({ ok, json: async () => data })
beforeEach(() => { apiFetch.mockReset() })
afterEach(cleanup)

test('mixed currency salary requests require a currency and cannot spend another balance', async () => {
  const balances = [
    { currency: 'LKR', receivedAmount: 2500, refundedAmount: 0, netReceived: 2500, totalPaidOut: 500, reservedPayouts: 100, pendingBalance: 1900, hospitalRetained: 2000 },
    { currency: 'USD', receivedAmount: 75, refundedAmount: 25, netReceived: 50, totalPaidOut: 10, reservedPayouts: 5, pendingBalance: 35, hospitalRetained: 40 },
  ]
  const doctor = { _id: 'd1', name: 'Dr. Mixed', fee: 2500,
    bankDetails: { bankName: 'Synthetic Bank', accountNumber: '0000012345', accountHolderName: 'Synthetic Doctor' } }
  apiFetch.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return response({ message: 'Request captured' }, false)
    if (url.endsWith('/earnings')) return response({ earnings: { currency: null, netReceived: null, byCurrency: balances }, balances,
      totalDoctorPayouts: null, hospitalRetained: null, doctors: [{ doctorId: 'd1', name: doctor.name, balances }] })
    if (url.endsWith('/payouts')) return response({ payouts: [] })
    return response({ doctors: [doctor] })
  })
  const { container } = render(<AdminDoctors />)
  const revenue = await screen.findByText('Total Hospital Revenue')
  expect(await within(revenue.parentElement).findByText(/LKR\s*2,500\.00 \/ \$50\.00/)).toBeInTheDocument()
  expect(within(screen.getByText('Total Paid to Doctors (Salary)').parentElement).getByText(/LKR\s*500\.00 \/ \$10\.00/)).toBeInTheDocument()
  expect(within(screen.getByText('Hospital Retained Profit').parentElement).getByText(/LKR\s*2,000\.00 \/ \$40\.00/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Prepare Payout/ }))
  const form = container.querySelector('form')
  const currency = within(form).getByLabelText('Payout Currency')
  const amount = within(form).getByRole('spinbutton')
  expect(currency).toHaveValue('')
  expect(amount).toHaveValue(null)
  fireEvent.submit(form)
  expect(within(form).getByText('Select a currency with an available earnings balance.')).toBeInTheDocument()
  expect(apiFetch.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(0)
  fireEvent.change(currency, { target: { value: 'USD' } })
  expect(within(form).getByText('$35.00')).toBeInTheDocument()
  fireEvent.change(amount, { target: { value: '36' } })
  fireEvent.submit(form)
  expect(within(form).getByText('Payout exceeds the available USD earnings balance.')).toBeInTheDocument()
  expect(apiFetch.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(0)
  fireEvent.change(amount, { target: { value: '35' } })
  fireEvent.submit(form)
  expect(await screen.findByText('Request captured')).toBeInTheDocument()
  let calls = apiFetch.mock.calls.filter(([, options]) => options?.method === 'POST')
  expect(JSON.parse(calls[0][1].body)).toMatchObject({ currency: 'USD', amount: 35 })
  fireEvent.change(currency, { target: { value: 'LKR' } })
  expect(amount).toHaveValue(null)
  fireEvent.click(within(form).getByRole('button', { name: /Use available balance/ }))
  expect(amount).toHaveValue(1900)
  fireEvent.submit(form)
  expect(await screen.findByText('Request captured')).toBeInTheDocument()
  calls = apiFetch.mock.calls.filter(([, options]) => options?.method === 'POST')
  expect(JSON.parse(calls[1][1].body)).toMatchObject({ currency: 'LKR', amount: 1900 })
  expect(screen.queryByText(/2,550\.00/)).not.toBeInTheDocument()
})

test('earnings, payout history and salary requests use the recorded currency', async () => {
  const doctor = { _id: 'd1', userId: 'u1', name: 'Dr. Historical', email: 'historical@example.test', fee: 2500,
    bankDetails: { bankName: 'Synthetic Bank', accountNumber: '0000012345', accountHolderName: 'Synthetic Doctor' } }
  apiFetch.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return response({ message: 'Request captured' }, false)
    if (url.endsWith('/earnings')) return response({ earnings: { netReceived: 125, currency: 'USD' }, totalDoctorPayouts: 25,
      hospitalRetained: 100, doctors: [{ doctorId: 'd1', name: doctor.name, currency: 'USD', netReceived: 125, totalPaidOut: 25, pendingBalance: 100 }] })
    if (url.endsWith('/payouts')) return response({ payouts: [
      { _id: 'legacy', amount: 12.34, currency: 'USD', reference: 'legacy-usd', status: 'completed', createdAt: '2026-10-20T10:00:00Z' },
      { _id: 'current', amount: 4567, currency: 'LKR', reference: 'current-lkr', status: 'pending', createdAt: '2026-10-20T10:00:00Z' },
    ] })
    return response({ doctors: [doctor] })
  })
  const { container } = render(<AdminDoctors />)
  const revenueLabel = await screen.findByText('Total Hospital Revenue')
  expect(await within(revenueLabel.parentElement).findByText('$125.00')).toBeInTheDocument()
  const row = screen.getByRole('row', { name: /Dr. Historical/ })
  expect(within(row).getByText('$125.00')).toBeInTheDocument()
  expect(within(row).getByText('$25.00')).toBeInTheDocument()
  expect(within(row).getByText('$100.00')).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /legacy-usd/ })).toHaveTextContent('$12.34')
  expect(screen.getByRole('row', { name: /current-lkr/ })).toHaveTextContent(/LKR\s*4,567\.00/)
  fireEvent.click(within(row).getByRole('button', { name: /Prepare Payout/ }))
  const form = container.querySelector('form')
  expect(within(form).getByText('Payout Amount (USD)')).toBeInTheDocument()
  expect(within(form).getByText('$100.00')).toBeInTheDocument()
  fireEvent.click(within(form).getByRole('button', { name: /Save Payout Request/ }))
  expect(await screen.findByText('Request captured')).toBeInTheDocument()
  const [, options] = apiFetch.mock.calls.find(([, options]) => options?.method === 'POST')
  expect(JSON.parse(options.body)).toMatchObject({ doctorId: 'd1', amount: 100, currency: 'USD' })
})

test('lists zero-earning and inactive doctors using received payments less refunds', async () => {
  apiFetch.mockImplementation(async (url) => {
    if (url.endsWith('/earnings')) {
      return response({ earnings: { receivedAmount: 100, refundedAmount: 20, netReceived: 80, receivedPayments: 1 }, doctors: [
        { doctorId: 'd1', userId: 'u1', name: 'Dr. Active', specialty: 'Cardiology', completedAppointments: 2, netReceived: 80, totalPaidOut: 50, pendingBalance: 30, isActive: true },
        { doctorId: 'd2', userId: 'u2', name: 'Dr. Inactive', specialty: 'Dermatology', completedAppointments: 20, netReceived: 0, totalPaidOut: 0, pendingBalance: 0, isActive: false },
      ] })
    }
    if (url.endsWith('/payouts')) {
      return response({ payouts: [] })
    }
    return response({ doctors: [{ _id: 'd1', userId: 'u1', name: 'Dr. Active', email: 'active@example.com', specialty: 'Cardiology', fee: 150, isVerified: true }] })
  })
  render(<AdminDoctors />)
  const inactive = await screen.findByRole('row', { name: /Dr. Inactive/ })
  expect(within(inactive).getByText('Deactivated')).toBeInTheDocument()
  expect(within(inactive).getAllByText(/0\.00/).length).toBeGreaterThanOrEqual(1)
  const active = screen.getByRole('row', { name: /Dr. Active/ })
  expect(within(active).getByText(/80\.00/)).toBeInTheDocument()
  expect(within(active).getByText(/50\.00/)).toBeInTheDocument()
  expect(within(active).getByText(/30\.00/)).toBeInTheDocument()
  expect(screen.getByText(/Revenue, Doctor Income & Bank Salary Management/i)).toBeInTheDocument()
})

test('shows a failed earnings load instead of silently showing an empty successful dashboard', async () => {
  apiFetch.mockResolvedValue(response({ message: 'Unable to read earnings' }, false))
  render(<AdminDoctors />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to read earnings')
  expect(screen.getByRole('button', { name: 'Reload data' })).toBeInTheDocument()
})

test('only confirmed completed transfers count as paid while all payout requests remain in history', async () => {
  const payouts = ['completed', 'pending', 'processing', 'failed', 'unverified', 'cancelled'].map((status, index) => ({
    _id: `payout-${index}`, status, amount: 10, createdAt: '2026-10-20T10:00:00Z',
  }))
  apiFetch.mockImplementation(async url => {
    if (url.endsWith('/payouts')) return response({ payouts })
    if (url.endsWith('/earnings')) return response({ earnings: { netReceived: 100 }, totalDoctorPayouts: 10, hospitalRetained: 90, doctors: [] })
    return response({ doctors: [] })
  })
  render(<AdminDoctors />)
  expect(await screen.findByText('Confirmed bank transfers: 1')).toBeInTheDocument()
  expect(screen.getByText('6 payout records')).toBeInTheDocument()
  expect(screen.queryByText('6 bank transfers completed')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Cancel payout request' })).toBeInTheDocument()
})

const setupPortal = mutation => {
  const doctor = { _id: 'd1', userId: 'u1', name: 'Dr. Active', email: 'active@example.test', specialty: 'Cardiology', fee: 150, isVerified: true }
  apiFetch.mockImplementation(async (url, options) => {
    if (options?.method) return mutation(url, options)
    if (url.endsWith('/doctors-detail')) return response({ doctors: [doctor] })
    if (url.endsWith('/earnings')) return response({ earnings: { netReceived: 200 }, doctors: [{ doctorId: 'd1', name: doctor.name, netReceived: 200, pendingBalance: 200 }] })
    return response({ payouts: [] })
  })
}
test('admin edits a consultation fee, retries a rejected save and preserves a zero charge', async () => {
  let attempts = 0
  setupPortal(async () => ++attempts === 1 ? response({ message: 'Fee changed; please retry' }, false) : response({ success: true }))
  render(<AdminDoctors />)
  fireEvent.click((await screen.findAllByText('active@example.test'))[0])
  fireEvent.click(screen.getByRole('button', { name: /Fix Charge/ }))
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: /Save Charge/ }))
  expect(await screen.findByText('Fee changed; please retry')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Save Charge/ }))
  expect(await screen.findByText('Fee successfully updated to Rs. 0.')).toBeInTheDocument()
  expect(apiFetch).toHaveBeenCalledWith('/api/admin/doctors/d1/fee', expect.objectContaining({ method: 'PUT', body: JSON.stringify({ fee: 0 }) }))
})
test('salary portal saves an explicit pending request without claiming money was sent', async () => {
  setupPortal(async () => response({ success: true, message: 'Payout request saved. No money has been transferred.', payout: { status: 'pending' } }))
  const { container } = render(<AdminDoctors />)
  fireEvent.click(await screen.findByRole('button', { name: /Prepare Payout/ }))
  const form = container.querySelector('form')
  const input = label => within(form).getByText(label, { selector: 'label' }).parentElement.querySelector('input')
  fireEvent.change(input('Bank Name *'), { target: { value: 'Sample Bank' } })
  fireEvent.change(input('Account Number *'), { target: { value: '0000012345' } })
  fireEvent.change(input('Account Holder Name *'), { target: { value: 'Sample Doctor' } })
  fireEvent.change(input('Routing / IFSC Code'), { target: { value: 'SAMPLE' } })
  fireEvent.change(input('Payment Reference / Salary Note'), { target: { value: 'Salary request' } })
  fireEvent.click(within(form).getByRole('button', { name: /Save Payout Request/ }))
  expect(await screen.findByText('Payout request saved. No money has been transferred.')).toBeInTheDocument()
  const call = apiFetch.mock.calls.find(([, options]) => options?.method === 'POST')
  expect(call[0]).toBe('/api/admin/payouts')
  expect(JSON.parse(call[1].body)).toMatchObject({ amount: 200, doctorId: 'd1' })
  expect(screen.queryByText(/Successfully sent/)).not.toBeInTheDocument()
})
test('failed payout history cannot be displayed as a successful empty list', async () => {
  setupPortal(async () => response({ success: true }))
  const original = apiFetch.getMockImplementation()
  apiFetch.mockImplementation((url, options) => url.endsWith('/payouts') ? Promise.resolve(response({ message: 'History unavailable' }, false)) : original(url, options))
  render(<AdminDoctors />)
  await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
})
test('admin sets a new login for a listed doctor and sees a rejected save', async () => {
  let attempts = 0
  setupPortal(async () => ++attempts === 1
    ? response({ message: 'Email is already in use by another account' }, false)
    : response({ success: true, message: 'Login updated.', user: { email: 'renamed@example.test' } }))
  render(<AdminDoctors />)
  fireEvent.click((await screen.findAllByText('active@example.test'))[0])
  fireEvent.click(screen.getByRole('button', { name: /Set login email/ }))
  fireEvent.change(screen.getByLabelText('Login Email'), { target: { value: 'renamed@example.test' } })
  fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'QA-password-654321' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save Login' }))
  expect(await screen.findByText('Email is already in use by another account')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Save Login' }))
  expect(await screen.findByText('Login updated.')).toBeInTheDocument()
  expect(screen.getAllByText('renamed@example.test').length).toBeGreaterThan(1)
  expect(apiFetch).toHaveBeenCalledWith('/api/admin/doctors/u1/credentials', expect.objectContaining({
    method: 'PUT', body: JSON.stringify({ email: 'renamed@example.test', password: 'QA-password-654321' }),
  }))
})
