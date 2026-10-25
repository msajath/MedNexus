const http = require('node:http');
const express = require('express');
const { validateRequest } = require('../middleware/security');

describe('Security audit: streamed request ingress', () => {
  let server;
  beforeAll(async () => {
    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use(validateRequest);
    app.post('/', (req, res) => res.json({ accepted: true, value: req.body?.value }));
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
  });
  afterAll(() => new Promise(resolve => server.close(resolve)));

  const send = (headers, chunks = []) => new Promise((resolve, reject) => {
    const request = http.request({ hostname: '127.0.0.1', port: server.address().port,
      path: '/', method: 'POST', headers }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { body += chunk; });
      response.once('end', () => resolve({ status: response.statusCode, body }));
    });
    request.once('error', reject);
    chunks.forEach(chunk => request.write(chunk));
    request.end();
  });

  test('rejects non-JSON chunks even when Content-Length is absent', async () => {
    const result = await send({ 'Transfer-Encoding': 'chunked', 'Content-Type': 'text/plain' }, ['value=', 'private-test-marker']);
    expect(result.status).toBe(415);
    expect(result.body).not.toContain('private-test-marker');
  });
  test('accepts valid streamed JSON with cookie request protection', async () => {
    const result = await send({ 'Transfer-Encoding': 'chunked', 'Content-Type': 'application/json',
      Cookie: 'mednexus_session=synthetic', 'X-MedNexus-Request': '1' }, ['{"value":', '"ok"}']);
    expect(result.status).toBe(200);
    expect(JSON.parse(result.body)).toEqual({ accepted: true, value: 'ok' });
  });
  test('streamed JSON does not bypass cookie mutation protection', async () => {
    const result = await send({ 'Transfer-Encoding': 'chunked', 'Content-Type': 'application/json',
      Cookie: 'mednexus_session=synthetic' }, ['{}']);
    expect(result.status).toBe(403);
  });
  test('preserves bodyless mutation requests', async () => {
    const result = await send({ 'Content-Length': '0' });
    expect(result.status).toBe(200);
  });
});
