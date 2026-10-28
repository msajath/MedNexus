export const phoneIssue = value => {
  if (typeof value !== 'string' || value.length > 40) return 'Enter a phone number using 7 to 15 digits, or leave it blank.'
  const number = value.trim()
  if (!number) return ''
  const digits = number.replace(/[^0-9]/g, '')
  return /^\+?[0-9 ()-]+$/.test(number) && digits.length >= 7 && digits.length <= 15
    ? '' : 'Enter a phone number using 7 to 15 digits and an optional leading +. Spaces, parentheses and hyphens are allowed.'
}
