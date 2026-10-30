import { test, expect } from './fixtures.js'
import { writeFile } from 'node:fs/promises'

const headers = { 'X-MedNexus-Request': '1' }
const json = async response => { expect(response.ok(), await response.text()).toBe(true); return response.json() }
const signIn = async (page, role) => json(await page.request.post('/api/auth/login', { headers, data: { email: `${role}@qa.example`, password: 'QA-password-123456' } }))
const snapshot = (page, id = '000000000000000000000000') => page.request.get(`http://127.0.0.1:5001/__qa/contact-state/${id}`).then(json)

test('support enquiry full CRUD uses the UI and persists each operation in the actual database', async ({ page }, testInfo) => {
  const evidence = { device: testInfo.project.name, startedAt: new Date().toISOString(), syntheticOnly: true, productionAccessed: false }
  const subject = `EC4307 synthetic enquiry ${testInfo.project.name}`
  const before = await snapshot(page)
  if (testInfo.project.name === 'mobile') {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    await page.locator('#public-mobile-menu').getByRole('link', { name: 'Contact', exact: true }).click()
    await expect(page).toHaveURL(/\/contact$/)
  } else await page.goto('/contact')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.getByRole('button', { name: 'Send Message', exact: true }).click()
  expect(await page.getByLabel('Full Name', { exact: true }).evaluate(input => input.validity.valueMissing)).toBe(true)
  expect((await snapshot(page)).count).toBe(before.count)
  await page.getByLabel('Full Name', { exact: true }).fill('Evaluation Visitor')
  await page.getByLabel('Email Address', { exact: true }).fill('evaluation@example.test')
  await page.getByLabel('Subject', { exact: true }).fill(subject)
  await page.getByLabel('Message', { exact: true }).fill('Synthetic university support enquiry. This contains no patient information.')
  await page.screenshot({ path: testInfo.outputPath('crud-create.png'), fullPage: true })
  const created = page.waitForResponse(response => new URL(response.url()).pathname === '/api/contact' && response.request().method() === 'POST')
  // Two immediate native submit events exercise the in-flight guard, not only
  // the visual disabled state of the button.
  await page.locator('#contact-page form').evaluate(form => { form.requestSubmit(); form.requestSubmit() })
  expect((await created).status()).toBe(201)
  await expect(page.getByRole('status')).toHaveText('Your message has been received')
  expect((await snapshot(page)).count).toBe(before.count + 1)
  await signIn(page, 'admin')
  const listing = await json(await page.request.get('/api/admin/contact-messages'))
  const record = listing.messages.find(item => item.subject === subject)
  expect(record).toMatchObject({ name: 'Evaluation Visitor', status: 'new' })
  const persisted = await snapshot(page, record._id)
  evidence.create = { httpStatus: 201, beforeCount: before.count, afterCount: persisted.count, document: persisted.document, duplicateSubmissions: 'one persisted document' }
  await page.goto('/admin/messages')
  if (testInfo.project.name === 'mobile') {
    const heading = await page.getByRole('heading', { name: 'Messages', exact: true }).boundingBox()
    const menu = await page.getByRole('button', { name: 'Open navigation menu' }).boundingBox()
    expect(heading.y).toBeGreaterThan(menu.y + menu.height)
  }
  const articles = page.locator('article[data-contact-id]')
  const article = page.locator(`[data-contact-id="${record._id}"]`)
  await expect(article).toContainText(subject)
  await page.getByLabel('Sort enquiries').selectOption('oldest')
  await expect(articles.first()).not.toHaveAttribute('data-contact-id', record._id)
  await page.getByLabel('Sort enquiries').selectOption('newest')
  await expect(articles.first()).toHaveAttribute('data-contact-id', record._id)
  await page.getByLabel('Sort enquiries').selectOption('subject')
  await expect(articles.first()).toHaveAttribute('data-contact-id', record._id)
  await page.getByLabel('Search enquiries').fill('EVALUATION@EXAMPLE.TEST')
  await expect(articles).toHaveCount(1)
  await article.getByRole('button', { name: 'View enquiry', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Enquiry details' })
  await expect(dialog).toContainText(record.message)
  await expect(dialog.getByLabel('Enquiry status')).toHaveValue('new')
  await page.screenshot({ path: testInfo.outputPath('crud-read.png'), fullPage: true })
  await dialog.getByLabel('Enquiry status').selectOption('resolved')
  const updated = page.waitForResponse(response => new URL(response.url()).pathname === `/api/admin/contact-messages/${record._id}/status` && response.request().method() === 'PUT')
  await dialog.getByRole('button', { name: 'Save status', exact: true }).click()
  expect((await updated).status()).toBe(200)
  await expect(page.getByRole('status')).toHaveText('Enquiry status saved.')
  const changed = await snapshot(page, record._id)
  expect(changed.document.status).toBe('resolved')
  expect(changed.document.immutableDigest).toBe(persisted.document.immutableDigest)
  evidence.update = { httpStatus: 200, document: changed.document, originalContentUnchanged: true }
  await dialog.getByRole('button', { name: 'Close enquiry', exact: true }).click()
  await page.reload()
  await expect(article).toContainText('Status: resolved')
  await page.getByLabel('Search enquiries').fill(subject)
  await page.getByLabel('Status filter').selectOption('new')
  await expect(page.getByText('No enquiries match your search or status filter.', { exact: true })).toBeVisible()
  await page.getByLabel('Status filter').selectOption('resolved')
  await expect(article).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('crud-update.png'), fullPage: true })
  page.once('dialog', prompt => prompt.dismiss())
  await article.getByRole('button', { name: 'Delete enquiry', exact: true }).click()
  expect((await snapshot(page, record._id)).document).toEqual(changed.document)
  page.once('dialog', prompt => prompt.accept())
  const removed = page.waitForResponse(response => new URL(response.url()).pathname === `/api/admin/contact-messages/${record._id}` && response.request().method() === 'DELETE')
  await article.getByRole('button', { name: 'Delete enquiry', exact: true }).click()
  expect((await removed).status()).toBe(200)
  const deleted = await snapshot(page, record._id)
  expect(deleted.document).toBeNull()
  expect(deleted.count).toBe(before.count)
  expect(deleted.otherCounts).toEqual(before.otherCounts)
  await page.reload()
  await expect(page.locator(`[data-contact-id="${record._id}"]`)).toHaveCount(0)
  evidence.read = { detailsVisible: true, search: true, statusFilter: true, sortModes: ['oldest', 'newest', 'subject'], reloadPersistence: true }
  evidence.delete = { httpStatus: 200, cancelledDeletePreservedDocument: true, rawMongoDocument: null, afterCount: deleted.count, otherCollectionsUnchanged: true, absenceSurvivesReload: true }
  evidence.fullCrudVerified = true
  evidence.finishedAt = new Date().toISOString()
  await page.screenshot({ path: testInfo.outputPath('crud-delete.png'), fullPage: true })
  await writeFile(testInfo.outputPath('crud-evidence.json'), JSON.stringify(evidence, null, 2))
  await testInfo.attach('MongoDB CRUD evidence', { path: testInfo.outputPath('crud-evidence.json'), contentType: 'application/json' })
})

test('enquiry deletion enforces role access and preserves the UI and database after a failed request', async ({ page, newContext }) => {
  await signIn(page, 'admin')
  const records = await json(await page.request.get('/api/admin/contact-messages'))
  const record = records.messages[0]
  const original = await snapshot(page, record._id)
  const endpoint = `/api/admin/contact-messages/${record._id}`
  const context = await newContext()
  try {
    const other = await context.newPage()
    expect((await other.request.delete(endpoint, { headers })).status()).toBe(401)
    for (const role of ['patient', 'doctor']) {
      await signIn(other, role)
      expect((await other.request.delete(endpoint, { headers })).status()).toBe(403)
    }
  } finally { await context.close() }
  expect((await page.request.delete('/api/admin/contact-messages/invalid', { headers })).status()).toBe(400)
  expect((await page.request.delete('/api/admin/contact-messages/000000000000000000000000', { headers })).status()).toBe(404)
  await page.goto('/admin/messages')
  await page.route(`**${endpoint}`, route => route.request().method() === 'DELETE'
    ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Unable to delete enquiry' }) }) : route.continue())
  page.once('dialog', prompt => prompt.accept())
  const article = page.locator(`[data-contact-id="${record._id}"]`)
  await article.getByRole('button', { name: 'Delete enquiry', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Unable to delete enquiry')
  await expect(article).toBeVisible()
  expect(await snapshot(page, record._id)).toEqual(original)
})
