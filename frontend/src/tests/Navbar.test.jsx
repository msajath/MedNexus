import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import Navbar from '../components/Navbar'
const auth = vi.hoisted(() => ({ user: null, isAuthenticated: false, logout: vi.fn() }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('framer-motion', () => ({ motion: {
  nav: ({ children, className, id }) => <nav className={className} id={id}>{children}</nav>,
  span: ({ children, className }) => <span className={className}>{children}</span>,
} }))
beforeEach(() => { auth.user = null; auth.isAuthenticated = false })
afterEach(cleanup)
const open = () => render(<MemoryRouter><Navbar /></MemoryRouter>)

test('mobile navigation exposes public links and closes after navigation', () => {
  const { container } = open()
  const toggle = screen.getByRole('button', { name: 'Open navigation menu' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(toggle)
  const menu = within(container.querySelector('#public-mobile-menu'))
  expect(menu.getByRole('link', { name: 'All doctors' })).toHaveAttribute('href', '/doctors')
  fireEvent.click(menu.getByRole('link', { name: 'Contact', exact: true }))
  expect(container.querySelector('#public-mobile-menu')).toBeNull()
})

test('account control is a button and sends the admin to the admin appointment page', () => {
  auth.user = { name: 'Evaluation Admin', email: 'admin@example.test', role: 'admin' }
  auth.isAuthenticated = true
  open()
  const button = screen.getByRole('button', { name: 'Open account menu' })
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('link', { name: /My Appointments/ })).toHaveAttribute('href', '/admin/appointments')
})
