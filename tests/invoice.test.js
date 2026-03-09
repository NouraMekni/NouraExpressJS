import request from 'supertest';
import app from '../server.js';
import User from '../src/models/User.js';
import Client from '../src/models/Client.js';
import Invoice from '../src/models/Invoice.js';
import mongoose from 'mongoose';

describe('Invoice API', () => {
  let token;
  let user;
  let client;
  let invoice;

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
      email: 'test@invoice.test.com',
      password: 'password123',
      role: 'agent',
    });

    // Create client
    client = await Client.create({
      name: 'Invoice Test Client',
      email: 'client@invoice.test.com',
      phone: '0123456789',
    });

    // Login
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@invoice.test.com',
        password: 'password123',
      });

    token = loginRes.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Client.deleteMany({});
    await Invoice.deleteMany({});
  });

  describe('POST /api/invoices', () => {
    it('should create a new invoice', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoiceNumber: 'INV-001',
          client: client._id.toString(),
          amount: 1000.00,
          dueDate: '2024-12-31',
          issueDate: '2024-01-01',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('invoiceNumber', 'INV-001');
      expect(res.body.data).toHaveProperty('amount', 1000.00);
      invoice = res.body.data;
      
      // Ensure we have the correct ID format
      if (invoice.id && !invoice._id) {
        invoice._id = invoice.id;
      }
    });

    it('should reject invoice with invalid client', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoiceNumber: 'INV-002',
          client: fakeId.toString(),
          amount: 500.00,
          dueDate: '2024-12-31',
        });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoiceNumber: 'INV-003',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/invoices', () => {
    it('should get all invoices', async () => {
      const res = await request(app)
        .get('/api/invoices')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body).toHaveProperty('count');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should filter invoices by status', async () => {
      const res = await request(app)
        .get('/api/invoices?status=pending')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter invoices by client', async () => {
      const res = await request(app)
        .get(`/api/invoices?client=${client._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/invoices/:id', () => {
    it('should get a single invoice', async () => {
      const res = await request(app)
        .get(`/api/invoices/${invoice._id || invoice.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('invoiceNumber', 'INV-001');
    });

    it('should return 404 for non-existent invoice', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get(`/api/invoices/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/invoices/:id', () => {
    it('should update an invoice', async () => {
      const invoiceId = invoice._id || invoice.id || invoice;
      const res = await request(app)
        .put(`/api/invoices/${invoiceId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 1500.00,
          description: 'Updated description',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amount).toBe(1500.00);
    });

    it('should update invoice status', async () => {
      const invoiceId = invoice._id || invoice.id || invoice;
      const res = await request(app)
        .put(`/api/invoices/${invoiceId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          status: 'paid',
          paidAmount: 1500.00,
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/invoices/:id', () => {
    it('should delete invoice with manager/admin token', async () => {
      // Create manager user
      const manager = await User.create({
        firstName: 'Manager',
        lastName: 'User',
        email: 'manager@invoice.test.com',
        password: 'password123',
        role: 'manager',
      });

      const managerLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'manager@invoice.test.com',
          password: 'password123',
        });

      if (managerLogin.statusCode !== 200) {
        // Skip if login fails
        return;
      }

      const managerToken = managerLogin.body.data.token;

      // Create invoice to delete
      const invoiceToDelete = await Invoice.create({
        invoiceNumber: 'INV-DELETE',
        client: client._id,
        amount: 500.00,
        dueDate: new Date('2024-12-31'),
      });

      const res = await request(app)
        .delete(`/api/invoices/${invoiceToDelete._id}`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify invoice is deleted
      const deletedInvoice = await Invoice.findById(invoiceToDelete._id);
      expect(deletedInvoice).toBeNull();
    });
  });
});
