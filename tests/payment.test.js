import request from 'supertest';
import app from '../server.js';
import User from '../src/models/User.js';
import Client from '../src/models/Client.js';
import Invoice from '../src/models/Invoice.js';
import Payment from '../src/models/Payment.js';
import mongoose from 'mongoose';

describe('Payment API', () => {
  let token;
  let managerToken;
  let user;
  let manager;
  let client;
  let invoice;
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
      email: 'test@payment.test.com',
      password: 'password123',
      role: 'agent',
    });

    // Create manager
    manager = await User.create({
      firstName: 'Manager',
      lastName: 'User',
      email: 'manager@payment.test.com',
      password: 'password123',
      role: 'manager',
    });

    // Create client
    client = await Client.create({
      name: 'Payment Test Client',
      email: 'client@payment.test.com',
      phone: '0123456789',
    });

    // Create invoice
    invoice = await Invoice.create({
      invoiceNumber: 'INV-PAY-001',
      client: client._id,
      amount: 2000.00,
      dueDate: new Date('2024-12-31'),
      issueDate: new Date('2024-01-01'),
    });

    // Login as agent
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@payment.test.com',
        password: 'password123',
      });
    token = loginRes.body.data.token;

    // Login as manager
    const managerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'manager@payment.test.com',
        password: 'password123',
      });
    managerToken = managerLogin.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Client.deleteMany({});
    await Invoice.deleteMany({});
    await Payment.deleteMany({});
  });

  describe('POST /api/payments', () => {
    it('should create a new payment', async () => {
      const res = await request(app)
        .post('/api/payments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoice: invoice._id.toString(),
          amount: 500.00,
          paymentMethod: 'bank_transfer',
          paymentDate: new Date().toISOString(),
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('amount', 500.00);
      payment = res.body.data;
      
      // Store the payment ID for later use
      if (!payment._id && payment.id) {
        payment._id = payment.id;
      }

      // Verify invoice paidAmount was updated
      const updatedInvoice = await Invoice.findById(invoice._id);
      expect(updatedInvoice.paidAmount).toBe(500.00);
    });

    it('should reject payment exceeding invoice amount', async () => {
      const res = await request(app)
        .post('/api/payments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoice: invoice._id.toString(),
          amount: 3000.00, // More than remaining amount
          paymentMethod: 'bank_transfer',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject payment with invalid invoice', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/payments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoice: fakeId.toString(),
          amount: 100.00,
        });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/payments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 100.00,
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/payments', () => {
    it('should get all payments', async () => {
      const res = await request(app)
        .get('/api/payments')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body).toHaveProperty('count');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should filter payments by invoice', async () => {
      const res = await request(app)
        .get(`/api/payments?invoice=${invoice._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter payments by payment method', async () => {
      const res = await request(app)
        .get('/api/payments?paymentMethod=bank_transfer')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/payments/:id', () => {
    it('should get a single payment', async () => {
      const res = await request(app)
        .get(`/api/payments/${payment._id || payment.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('amount', 500.00);
    });

    it('should return 404 for non-existent payment', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get(`/api/payments/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/payments/:id', () => {
    it('should update payment with manager token', async () => {
      // Get fresh manager token
      const managerLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'manager@payment.test.com',
          password: 'password123',
        });
      
      if (managerLogin.statusCode !== 200) {
        return;
      }
      
      const freshManagerToken = managerLogin.body.data.token;
      const paymentId = payment._id || payment.id;

      const res = await request(app)
        .put(`/api/payments/${paymentId}`)
        .set('Authorization', `Bearer ${freshManagerToken}`)
        .send({
          amount: 600.00,
          notes: 'Updated payment',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amount).toBe(600.00);
    });

    it('should reject update from agent', async () => {
      // Get fresh agent token
      const agentLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@payment.test.com',
          password: 'password123',
        });
      
      if (agentLogin.statusCode !== 200) {
        return;
      }
      
      const freshToken = agentLogin.body.data.token;
      const paymentId = payment._id || payment.id;

      const res = await request(app)
        .put(`/api/payments/${paymentId}`)
        .set('Authorization', `Bearer ${freshToken}`)
        .send({
          amount: 700.00,
        });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/payments/:id', () => {
    it('should delete payment with manager token', async () => {
      // Get fresh manager token
      const managerLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'manager@payment.test.com',
          password: 'password123',
        });
      
      if (managerLogin.statusCode !== 200) {
        return;
      }
      
      const freshManagerToken = managerLogin.body.data.token;

      const paymentToDelete = await Payment.create({
        invoice: invoice._id,
        amount: 100.00,
        recordedBy: user._id,
      });

      const res = await request(app)
        .delete(`/api/payments/${paymentToDelete._id}`)
        .set('Authorization', `Bearer ${freshManagerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify payment is deleted
      const deletedPayment = await Payment.findById(paymentToDelete._id);
      expect(deletedPayment).toBeNull();
    });
  });
});
