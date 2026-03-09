import request from 'supertest';
import app from '../server.js';
import User from '../src/models/User.js';
import Client from '../src/models/Client.js';
import Invoice from '../src/models/Invoice.js';
import Payment from '../src/models/Payment.js';
import CollectionAction from '../src/models/CollectionAction.js';
import mongoose from 'mongoose';

describe('Statistics API', () => {
  let token;
  let user;
  let client;
  let invoice1;
  let invoice2;
  let payment;

  beforeAll(async () => {
    // Connect to database if not already connected
    if (mongoose.connection.readyState === 0) {
      const testDbUri = process.env.MONGODB_URI_TEST || process.env.MONGODB_URI;
      if (testDbUri) {
        await mongoose.connect(testDbUri);
      } else {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/recouvra');
      }
    }

    // Create user
    user = await User.create({
      firstName: 'Test',
      lastName: 'User',
      email: 'test@stats.test.com',
      password: 'password123',
      role: 'agent',
    });

    // Create client
    client = await Client.create({
      name: 'Stats Test Client',
      email: 'client@stats.test.com',
      phone: '0123456789',
    });

    // Create invoices
    invoice1 = await Invoice.create({
      invoiceNumber: 'INV-STATS-001',
      client: client._id,
      amount: 1000.00,
      dueDate: new Date('2024-12-31'),
      status: 'pending',
    });

    invoice2 = await Invoice.create({
      invoiceNumber: 'INV-STATS-002',
      client: client._id,
      amount: 2000.00,
      dueDate: new Date('2024-11-30'),
      status: 'overdue',
      paidAmount: 500.00,
    });

    // Create payment
    payment = await Payment.create({
      invoice: invoice2._id,
      amount: 500.00,
      recordedBy: user._id,
    });

    // Create collection action
    await CollectionAction.create({
      invoice: invoice2._id,
      client: client._id,
      actionType: 'email',
      description: 'Sent reminder email',
      performedBy: user._id,
    });

    // Login
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@stats.test.com',
        password: 'password123',
      });

    token = loginRes.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Client.deleteMany({});
    await Invoice.deleteMany({});
    await Payment.deleteMany({});
    await CollectionAction.deleteMany({});
  });

  describe('GET /api/statistics', () => {
    it('should get statistics', async () => {
      const res = await request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('invoices');
      expect(res.body.data).toHaveProperty('amounts');
      expect(res.body.data).toHaveProperty('payments');
      expect(res.body.data).toHaveProperty('collectionActions');
      expect(res.body.data).toHaveProperty('clients');
    });

    it('should return invoice statistics', async () => {
      const res = await request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.invoices).toHaveProperty('total');
      expect(res.body.data.invoices).toHaveProperty('pending');
      expect(res.body.data.invoices).toHaveProperty('overdue');
      expect(res.body.data.invoices).toHaveProperty('paid');
      expect(typeof res.body.data.invoices.total).toBe('number');
    });

    it('should return amount statistics', async () => {
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@stats.test.com',
          password: 'password123',
        });
      const freshToken = loginRes.body.data.token;

      const res = await request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.amounts).toHaveProperty('total');
      expect(res.body.data.amounts).toHaveProperty('paid');
      expect(res.body.data.amounts).toHaveProperty('outstanding');
      expect(res.body.data.amounts.total).toBeGreaterThanOrEqual(0);
    });

    it('should return payment statistics', async () => {
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@stats.test.com',
          password: 'password123',
        });
      const freshToken = loginRes.body.data.token;

      const res = await request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.payments).toHaveProperty('total');
      expect(res.body.data.payments).toHaveProperty('totalAmount');
      expect(typeof res.body.data.payments.total).toBe('number');
    });

    it('should return collection action statistics', async () => {
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@stats.test.com',
          password: 'password123',
        });
      const freshToken = loginRes.body.data.token;

      const res = await request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.collectionActions).toHaveProperty('total');
      expect(res.body.data.collectionActions).toHaveProperty('byType');
      expect(typeof res.body.data.collectionActions.total).toBe('number');
    });

    it('should return client statistics', async () => {
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@stats.test.com',
          password: 'password123',
        });
      const freshToken = loginRes.body.data.token;

      const res = await request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.clients).toHaveProperty('total');
      expect(res.body.data.clients).toHaveProperty('active');
      expect(typeof res.body.data.clients.total).toBe('number');
    });

    it('should filter statistics by date range', async () => {
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@stats.test.com',
          password: 'password123',
        });
      const freshToken = loginRes.body.data.token;

      const startDate = new Date('2024-01-01').toISOString().split('T')[0];
      const endDate = new Date('2024-12-31').toISOString().split('T')[0];

      const res = await request(app)
        .get(`/api/statistics?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('invoices');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/statistics');

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
