import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import Messages from '../pages/Messages'
const auth = vi.hoisted(() => ({ role: 'patient' }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { name: 'QA user', role: auth.role } }) }))
beforeEach(() => { auth.role = 'patient' })
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
test('marks a message read using its ID', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ messages: [{ _id: 'message-123', senderName: 'Clinic', subject: 'Welcome', body: 'Welcome', read: false }] }) })
  vi.stubGlobal('fetch', fetch)
  render(<MemoryRouter><Messages /></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button', { name: /Clinic/ }))
  await waitFor(() => expect(screen.getByText('You have 0 unread messages')).toBeInTheDocument())
  expect(fetch.mock.calls[1][0]).toBe('/api/messages/message-123/read')
  expect(fetch.mock.calls[1][1].headers.get('X-MedNexus-Request')).toBe('1')
})

const enquiries = [
  { _id: 'one', name: 'Visitor Alpha', email: 'alpha@example.test', subject: 'Zebra enquiry', message: 'Original immutable message', status: 'new', createdAt: '2026-10-01T10:00:00Z' },
  { _id: 'two', name: 'Visitor Beta', email: 'beta@example.test', subject: 'Alpha enquiry', message: 'Second support message', status: 'resolved', createdAt: '2026-10-02T10:00:00Z' },
]
const reply = (data, ok = true) => ({ ok, json: async () => data })
const openAdmin = fetch => {
  auth.role = 'admin'
  vi.stubGlobal('fetch', fetch)
  return render(<MemoryRouter><Messages /></MemoryRouter>)
}

test('admin searches, filters and sorts actual enquiry cards and can inspect original details', async () => {
  const { container } = openAdmin(vi.fn().mockResolvedValue(reply({ messages: enquiries })))
  await screen.findByText('Zebra enquiry')
  const ids = () => [...container.querySelectorAll('[data-contact-id]')].map(item => item.dataset.contactId)
  expect(ids()).toEqual(['two', 'one'])
  fireEvent.change(screen.getByLabelText('Sort enquiries'), { target: { value: 'oldest' } })
  expect(ids()).toEqual(['one', 'two'])
  fireEvent.change(screen.getByLabelText('Sort enquiries'), { target: { value: 'subject' } })
  expect(ids()).toEqual(['two', 'one'])
  fireEvent.change(screen.getByLabelText('Search enquiries'), { target: { value: 'ALPHA@EXAMPLE.TEST' } })
  expect(ids()).toEqual(['one'])
  fireEvent.change(screen.getByLabelText('Status filter'), { target: { value: 'resolved' } })
  expect(screen.getByText('No enquiries match your search or status filter.')).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Status filter'), { target: { value: 'new' } })
  fireEvent.click(screen.getByRole('button', { name: 'View enquiry' }))
  const detail = within(screen.getByRole('dialog', { name: 'Enquiry details' }))
  expect(detail.getByText('Original immutable message')).toBeInTheDocument()
  expect(detail.getByLabelText('Enquiry status')).toHaveValue('new')
})

test('admin explicitly edits only processing status and uses the saved response', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply({ messages: [enquiries[0]] }))
    .mockResolvedValueOnce(reply({ message: { ...enquiries[0], status: 'resolved' } }))
  openAdmin(fetch)
  fireEvent.click(await screen.findByRole('button', { name: 'View enquiry' }))
  fireEvent.change(screen.getByLabelText('Enquiry status'), { target: { value: 'resolved' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save status' }))
  expect(await screen.findByText('Enquiry status saved.')).toBeInTheDocument()
  expect(screen.getByText('Status: resolved')).toBeInTheDocument()
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ status: 'resolved' })
  expect(fetch.mock.calls[1][0]).toBe('/api/admin/contact-messages/one/status')
})

test('cancelled or failed deletion keeps the card; only a successful response removes it', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply({ messages: [enquiries[0]] }))
    .mockResolvedValueOnce(reply({ message: 'Unable to delete enquiry' }, false))
    .mockResolvedValueOnce(reply({ success: true }))
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  openAdmin(fetch)
  const button = await screen.findByRole('button', { name: 'Delete enquiry' })
  fireEvent.click(button)
  expect(fetch).toHaveBeenCalledTimes(1)
  confirm.mockReturnValue(true)
  fireEvent.click(button)
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to delete enquiry')
  expect(screen.getByText('Zebra enquiry')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Delete enquiry' }))
  expect(await screen.findByText('Enquiry deleted.')).toBeInTheDocument()
  expect(screen.queryByText('Zebra enquiry')).not.toBeInTheDocument()
  expect(fetch.mock.calls[2][1].method).toBe('DELETE')
})
