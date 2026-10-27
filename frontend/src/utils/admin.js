export const appointmentStatuses = ['total', 'pending', 'confirmed', 'completed', 'cancelled', 'rescheduled']

export function hasRescheduleHistory(appointment) {
  return appointment.rescheduled === true || (Array.isArray(appointment.rescheduleHistory) && appointment.rescheduleHistory.length > 0)
}

export function summarizeAppointments(appointments) {
  const summary = Object.fromEntries(appointmentStatuses.map(status => [status, 0]))
  summary.total = appointments.length
  for (const appointment of appointments) {
    if (Object.hasOwn(summary, appointment.status) && appointment.status !== 'total' && appointment.status !== 'rescheduled') summary[appointment.status] += 1
    if (hasRescheduleHistory(appointment)) summary.rescheduled += 1
  }
  return summary
}

export function formatMoney(value, currency = 'LKR') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Fee unavailable'
  const effectiveCurrency = currency || 'LKR'
  const locale = effectiveCurrency === 'USD' ? 'en-US' : 'en-LK'
  return new Intl.NumberFormat(locale, { style: 'currency', currency: effectiveCurrency }).format(value)
}

export function currencyBalances(summary) {
  if (!summary || typeof summary !== 'object') return []
  if (Array.isArray(summary.balances)) return summary.balances
  if (Array.isArray(summary.byCurrency)) return summary.byCurrency
  // Older single-currency responses remain readable during a rolling deploy.
  // A mixed response must provide its balances instead of a fabricated total.
  if (summary.currency === null) return []
  return [{
    ...summary,
    currency: summary.currency || 'LKR',
    receivedAmount: summary.receivedAmount ?? summary.netReceived,
    refundedAmount: summary.refundedAmount ?? 0,
    totalPaidOut: summary.totalPaidOut ?? 0,
    reservedPayouts: summary.reservedPayouts ?? 0,
    pendingBalance: summary.pendingBalance ?? summary.netReceived,
  }]
}

export function formatBalances(summary, field) {
  const balances = currencyBalances(summary)
  if (!balances.length) return 'Balance unavailable'
  return balances.map(balance => formatMoney(balance[field], balance.currency)).join(' / ')
}
