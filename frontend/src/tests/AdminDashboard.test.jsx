import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import AdminDashboard from '../pages/AdminDashboard'
import { apiFetch } from '../config'

vi.mock('../config', () => ({ API_BASE: '', apiFetch: vi.fn() }))
vi.mock('../components/Sidebar', () => ({ default: () => null }))
vi.mock('../components/Footer', () => ({ default: () => null }))
const response = (data, ok = true) => ({ ok, json: async () => data })

beforeEach(() => { apiFetch.mockReset() })
afterEach(cleanup)

test('mixed hospital and doctor amounts remain separate through refunds and payout reservations', async () => {
  const balances = [
    { currency: 'LKR', receivedAmount: 2500, refundedAmount: 0, netReceived: 2500, totalPaidOut: 500, reservedPayouts: 100, pendingBalance: 1900 },
    { currency: 'USD', receivedAmount: 75, refundedAmount: 25, netReceived: 50, totalPaidOut: 10, reservedPayouts: 5, pendingBalance: 35 },
  ]
  apiFetch.mockImplementation(async url => {
    if (url.endsWith('/earnings')) return response({
      earnings: { currency: null, netReceived: null, receivedAmount: null, refundedAmount: null, byCurrency: balances },
      balances, doctors: [{ doctorId: 'mixed', name: 'Dr. Mixed', currency: null, netReceived: null, balances }],
    })
    if (url.endsWith('/recent-activity')) return response({ activity: [] })
    return response({ stats: { totalDoctors: 1, totalPatients: 1, monthlyAppointments: 1 } })
  })
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
  const revenue = await within(screen.getByText('Total Hospital Revenue').parentElement).findByText(/LKR\s*2,500\.00 \/ \$50\.00/)
  expect(revenue).toBeInTheDocument()
  const cells = within(screen.getByRole('row', { name: /Dr. Mixed/ })).getAllByRole('cell')
  expect(cells[2]).toHaveTextContent(/LKR\s*2,500\.00 \/ \$75\.00/)
  expect(cells[3]).toHaveTextContent(/LKR\s*0\.00 \/ \$25\.00/)
  expect(cells[4]).toHaveTextContent(/LKR\s*2,500\.00 \/ \$50\.00/)
  expect(cells[5]).toHaveTextContent(/LKR\s*500\.00 \/ \$10\.00/)
  expect(cells[6]).toHaveTextContent(/LKR\s*100\.00 \/ \$5\.00/)
  expect(cells[7]).toHaveTextContent(/LKR\s*1,900\.00 \/ \$35\.00/)
  expect(screen.queryByText(/2,550\.00/)).not.toBeInTheDocument()
})

test('historical hospital and doctor receipts keep their USD currency', async () => {
  apiFetch.mockImplementation(async url => {
    if (url.endsWith('/earnings')) return response({
      earnings: { receivedAmount: 150, refundedAmount: 25, netReceived: 125, currency: 'USD' },
      doctors: [{ doctorId: 'usd-doctor', name: 'Dr. Historical', currency: 'USD', receivedAmount: 150,
        refundedAmount: 25, netReceived: 125, totalPaidOut: 10, pendingBalance: 115 }],
    })
    if (url.endsWith('/recent-activity')) return response({ activity: [] })
    return response({ stats: { totalDoctors: 1, totalPatients: 1, monthlyAppointments: 1 } })
  })
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
  expect(await within(screen.getByText('Total Hospital Revenue').parentElement).findByText('$125.00')).toBeInTheDocument()
  const row = screen.getByRole('row', { name: /Dr. Historical/ })
  for (const amount of ['$150.00', '$25.00', '$125.00', '$10.00', '$115.00']) expect(within(row).getByText(amount)).toBeInTheDocument()
  expect(row).not.toHaveTextContent('LKR')
})

test('shows operational counts and receipt-based net earnings for every doctor', async () => {
  apiFetch.mockImplementation(async url => {
    if (url.endsWith('/ready')) return response({})
    if (url.endsWith('/recent-activity')) return response({ activity: [] })
    if (url.endsWith('/earnings')) return response({ earnings: { receivedAmount: 150, refundedAmount: 25, netReceived: 125, receivedPayments: 2, basis: 'recorded_payments' }, doctors: [
      { doctorId: 'one', name: 'Dr. Ada', specialty: 'Cardiology', completedAppointments: 2, receivedAmount: 150, refundedAmount: 25, netReceived: 125, receivedPayments: 2 },
      { doctorId: 'two', name: 'Dr. Zero', specialty: 'Neurology', completedAppointments: 10, receivedAmount: 0, refundedAmount: 0, netReceived: 0, receivedPayments: 0, isActive: false },
    ] })
    return response({ stats: { totalDoctors: '2', totalPatients: '50', monthlyAppointments: '25', pendingApprovals: '0' }, appointmentSummary: { total: 8, pending: 1, confirmed: 2, completed: 3, cancelled: 2, rescheduled: 1 } })
  })
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
  expect(await screen.findByText('Dr. Zero')).toBeInTheDocument()
  const summary = screen.getByRole('region', { name: 'Appointment Summary' })
  expect(within(summary).getByText('8')).toBeInTheDocument()
  expect(within(summary).getByText(/^rescheduled$/i)).toBeInTheDocument()
  expect(within(summary).getByText(/also counted under their current status/i)).toBeInTheDocument()
  const row = screen.getByRole('row', { name: /Dr. Ada/ })
  expect(within(row).getAllByText(/125\.00/).length).toBeGreaterThan(0)
  expect(within(row).getByText(/150\.00/)).toBeInTheDocument()
  expect(within(row).getByText(/(^|\s)25\.00/)).toBeInTheDocument()
  expect(screen.getByText(/historical consultation fees do not count as payment/i)).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /Dr. Zero/ })).toHaveTextContent(/0\.00/)
  expect(screen.getByRole('link', { name: /review leave requests/i })).toHaveAttribute('href', '/admin/leaves')
  expect(within(screen.getByText('Total Hospital Revenue').parentElement).getByText(/125\.00/)).toBeInTheDocument()
  expect(screen.queryByText(/medical records|total revenue|15%/i)).not.toBeInTheDocument()
})

test('an open hospital dashboard refreshes revenue and each doctor when the tab regains focus', async () => {
  let amount = 0
  apiFetch.mockImplementation(async url => {
    if (url.endsWith('/earnings')) return response({ earnings: { netReceived: amount }, doctors: [
      { doctorId: 'one', name: 'Dr. Ada', netReceived: amount },
    ] })
    if (url.endsWith('/recent-activity')) return response({ activity: [] })
    return response({ stats: { totalDoctors: 1, totalPatients: 1, monthlyAppointments: 1 } })
  })
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
  const card = () => within(screen.getByText('Total Hospital Revenue').parentElement)
  expect(await card().findByText(/0\.00/)).toBeInTheDocument()
  amount = 125
  fireEvent(window, new Event('focus'))
  expect(await card().findByText(/125\.00/)).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /Dr. Ada/ })).toHaveTextContent(/125\.00/)
})

test('reports failed stats without presenting zero estimates as real data and permits retry', async () => {
  apiFetch.mockRejectedValue(new Error('Dashboard unavailable'))
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
  expect(await screen.findByRole('alert')).toHaveTextContent('Dashboard unavailable')
  expect(screen.getByRole('button', { name: /download operations report/i })).toBeDisabled()
  expect(screen.queryByText(/0\.00/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /try again/i }))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Dashboard unavailable'))
  expect(apiFetch.mock.calls.length).toBe(8)
})

test('adding a doctor sends the chosen login and explains a rejected password', async () => {
  let attempts = 0
  apiFetch.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return ++attempts === 1
      ? response({ errors: [{ msg: 'Choose a less common password', path: 'password' }] }, false)
      : response({ success: true, user: { id: 'u9' } })
    return response({ stats: {}, earnings: {}, doctors: [], activity: [] })
  })
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button', { name: /Add Doctor/ }))
  fireEvent.change(screen.getByPlaceholderText('Dr. John Doe'), { target: { value: 'Dr. New' } })
  fireEvent.change(screen.getByLabelText('Login Email'), { target: { value: 'new@example.test' } })
  const password = screen.getByLabelText('Login Password')
  expect(password).toHaveAttribute('type', 'password')
  expect(password).toBeRequired()
  fireEvent.change(password, { target: { value: 'QA-password-123456' } })
  fireEvent.click(screen.getByRole('button', { name: 'Create Doctor Profile' }))
  expect(await screen.findByText('Choose a less common password')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Create Doctor Profile' }))
  expect(await screen.findByText('Doctor Created!')).toBeInTheDocument()
  const [, options] = apiFetch.mock.calls.findLast(([, options]) => options?.method === 'POST')
  expect(JSON.parse(options.body)).toMatchObject({ name: 'Dr. New', email: 'new@example.test', password: 'QA-password-123456' })
  expect(screen.queryByText('QA-password-123456')).not.toBeInTheDocument()
})
