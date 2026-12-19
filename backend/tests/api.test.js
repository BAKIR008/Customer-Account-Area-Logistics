const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = ':memory:';
process.env.TURSO_DATABASE_URL = '';
process.env.TURSO_AUTH_TOKEN = '';
process.env.JWT_SECRET = 'test-secret-key-for-caa-logistics-tests-2026';

const { resetDbConnection } = require('../config/database');
const { ensureSeeded, DEMO_EMAIL, DEMO_PASSWORD } = require('../config/seed');
const { createApp, resetReadyState } = require('../server');

describe('CAA Logistics Backend API & libSQL Integration', () => {
  let app;
  let demoToken;

  before(async () => {
    resetReadyState();
    await resetDbConnection(':memory:');
    await ensureSeeded();
    app = createApp();
  });

  after(async () => {
    await resetDbConnection();
  });

  it('GET /api/health returns healthy database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.body.data.database, 'sqlite-memory');
  });

  it('blocks protected routes without JWT', async () => {
    const res = await request(app).get('/api/portal');
    assert.equal(res.status, 401);
  });

  it('authenticates demo user and returns complete portal data', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);
    assert.equal(loginRes.body.data.user.passwordHash, undefined);
    demoToken = loginRes.body.data.token;

    const portalRes = await request(app)
      .get('/api/portal')
      .set('Authorization', `Bearer ${demoToken}`);
    assert.equal(portalRes.status, 200);
    assert.equal(portalRes.body.data.shipments.length, 6);
    assert.equal(portalRes.body.data.invoices.length, 5);
    assert.equal(portalRes.body.data.tickets.length, 3);
    assert.equal(portalRes.body.data.notifications.length, 3);
    assert.ok(portalRes.body.data.shipments[0].timeline.length > 0);
  });

  it('books a new shipment atomically with timeline, invoice, and notification', async () => {
    const createRes = await request(app)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({
        recipient: 'Clara Kent',
        recipientEmail: 'clara@example.com',
        address: '400 Congress Ave',
        city: 'Austin, TX 78701',
        service: 'Express',
        packages: 2,
        weight: '5.5 kg',
        notes: 'Deliver to suite 400',
      });

    assert.equal(createRes.status, 201);
    const created = createRes.body.data.shipment;
    assert.equal(created.status, 'Booked');
    assert.equal(created.timeline.length, 3);

    const patchRes = await request(app)
      .patch(`/api/shipments/${created.id}`)
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ notes: 'Updated gate code 4412' });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.shipment.notes, 'Updated gate code 4412');

    const invRes = await request(app)
      .get('/api/invoices')
      .set('Authorization', `Bearer ${demoToken}`);
    assert.equal(invRes.body.data.invoices.length, 6);
  });

  it('downloads and pays an invoice', async () => {
    const dlRes = await request(app)
      .get('/api/invoices/inv_1094/download')
      .set('Authorization', `Bearer ${demoToken}`);
    assert.equal(dlRes.status, 200);
    assert.ok(dlRes.text.includes('INV-2026-1094'));

    const payRes = await request(app)
      .post('/api/invoices/inv_1094/pay')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ paymentMethod: 'Corporate ACH' });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.body.data.invoice.status, 'Paid');
  });

  it('creates support ticket, adds reply, and resolves status', async () => {
    const createRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({
        subject: 'Gate access code',
        description: 'Please use access code #8812 at the south gate.',
        category: 'Delivery issue',
        priority: 'High',
        orderReference: 'CAA-8241',
      });
    assert.equal(createRes.status, 201);
    const ticketId = createRes.body.data.ticket.id;

    const replyRes = await request(app)
      .post(`/api/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ message: 'Also contact reception upon arrival.' });
    assert.equal(replyRes.status, 201);
    assert.equal(replyRes.body.data.ticket.messages.length, 2);

    const resolveRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ status: 'Resolved' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.data.ticket.status, 'Resolved');
  });

  it('registers a new customer account with isolated workspace and updates profile', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Liam Carter',
      email: 'liam@carterfreight.example',
      password: 'Password123!',
      company: 'Carter Freight',
    });
    assert.equal(regRes.status, 201);
    const newToken = regRes.body.data.token;

    const shipRes = await request(app)
      .get('/api/shipments')
      .set('Authorization', `Bearer ${newToken}`);
    assert.equal(shipRes.status, 200);
    assert.equal(shipRes.body.data.shipments.length, 0);

    const profRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${newToken}`)
      .send({
        phone: '+1 (512) 555-0199',
        notifications: { serviceNews: true },
      });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.data.user.phone, '+1 (512) 555-0199');
    assert.equal(profRes.body.data.user.notifications.serviceNews, true);
  });
});
