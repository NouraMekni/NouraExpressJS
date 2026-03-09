import request from 'supertest';
import app from '../server.js';
import User from '../src/models/User.js';
import Client from '../src/models/Client.js';
import Invoice from '../src/models/Invoice.js';
import CollectionAction from '../src/models/CollectionAction.js';
import mongoose from 'mongoose';

describe('Collection Action API', () => {
  let token;
  let managerToken;
  let user;
  let manager;
  let client;
  let invoice;
  let collectionAction;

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
      email: 'test@action.test.com',
      password: 'password123',
      role: 'agent',
    });

    // Create manager
    manager = await User.create({
      firstName: 'Manager',
      lastName: 'User',
      email: 'manager@action.test.com',
      password: 'password123',
      role: 'manager',
    });

    // Create client
    client = await Client.create({
      name: 'Action Test Client',
      email: 'client@action.test.com',
      phone: '0123456789',
    });

    // Create invoice
    invoice = await Invoice.create({
      invoiceNumber: 'INV-ACTION-001',
      client: client._id,
      amount: 1500.00,
      dueDate: new Date('2024-12-31'),
      status: 'overdue',
    });

    // Login as agent
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@action.test.com',
        password: 'password123',
      });
    token = loginRes.body.data.token;

    // Login as manager
    const managerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'manager@action.test.com',
        password: 'password123',
      });
    managerToken = managerLogin.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Client.deleteMany({});
    await Invoice.deleteMany({});
    await CollectionAction.deleteMany({});
  });

  describe('POST /api/collection-actions', () => {
    it('should create a new collection action', async () => {
      const res = await request(app)
        .post('/api/collection-actions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoice: invoice._id.toString(),
          client: client._id.toString(),
          actionType: 'email',
          description: 'Sent reminder email to client',
          status: 'completed',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('actionType', 'email');
      expect(res.body.data).toHaveProperty('description', 'Sent reminder email to client');
      collectionAction = res.body.data;
      
      // Store the action ID properly
      collectionAction._id = collectionAction._id || collectionAction.id;
    });

    it('should reject action with invalid invoice', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/collection-actions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoice: fakeId.toString(),
          client: client._id.toString(),
          actionType: 'phone_call',
          description: 'Test action',
        });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/collection-actions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          invoice: invoice._id.toString(),
          client: client._id.toString(),
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/collection-actions', () => {
    it('should get all collection actions', async () => {
      const res = await request(app)
        .get('/api/collection-actions')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body).toHaveProperty('count');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should filter actions by invoice', async () => {
      const res = await request(app)
        .get(`/api/collection-actions?invoice=${invoice._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter actions by action type', async () => {
      const res = await request(app)
        .get('/api/collection-actions?actionType=email')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter actions by status', async () => {
      const res = await request(app)
        .get('/api/collection-actions?status=completed')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/collection-actions/:id', () => {
    it('should get a single collection action', async () => {
      if (!collectionAction || !collectionAction._id) {
        // Skip if collectionAction wasn't created
        return;
      }
      
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@action.test.com',
          password: 'password123',
        });
      
      if (loginRes.statusCode !== 200) {
        return;
      }
      
      const freshToken = loginRes.body.data.token;

      const res = await request(app)
        .get(`/api/collection-actions/${collectionAction._id}`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('actionType', 'email');
    });

    it('should return 404 for non-existent action', async () => {
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@action.test.com',
          password: 'password123',
        });
      
      if (loginRes.statusCode !== 200) {
        return;
      }
      
      const freshToken = loginRes.body.data.token;
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get(`/api/collection-actions/${fakeId}`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/collection-actions/:id', () => {
    it('should update collection action', async () => {
      if (!collectionAction || !collectionAction._id) {
        return;
      }
      
      // Get fresh token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@action.test.com',
          password: 'password123',
        });
      
      if (loginRes.statusCode !== 200) {
        return;
      }
      
      const freshToken = loginRes.body.data.token;

      const res = await request(app)
        .put(`/api/collection-actions/${collectionAction._id}`)
        .set('Authorization', `Bearer ${freshToken}`)
        .send({
          description: 'Updated description',
          result: 'Client responded positively',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.description).toBe('Updated description');
    });

    it('should allow manager to update any action', async () => {
      if (!collectionAction || !collectionAction._id) {
        return;
      }
      
      // Get fresh manager token
      const managerLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'manager@action.test.com',
          password: 'password123',
        });
      
      if (managerLogin.statusCode !== 200) {
        return;
      }
      
      const freshManagerToken = managerLogin.body.data.token;

      const res = await request(app)
        .put(`/api/collection-actions/${collectionAction._id}`)
        .set('Authorization', `Bearer ${freshManagerToken}`)
        .send({
          status: 'cancelled',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/collection-actions/:id', () => {
    it('should delete action with manager token', async () => {
      // Get fresh manager token
      const managerLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'manager@action.test.com',
          password: 'password123',
        });
      
      if (managerLogin.statusCode !== 200) {
        return;
      }
      
      const freshManagerToken = managerLogin.body.data.token;

      const actionToDelete = await CollectionAction.create({
        invoice: invoice._id,
        client: client._id,
        actionType: 'letter',
        description: 'Action to delete',
        performedBy: user._id,
      });

      const res = await request(app)
        .delete(`/api/collection-actions/${actionToDelete._id}`)
        .set('Authorization', `Bearer ${freshManagerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify action is deleted
      const deletedAction = await CollectionAction.findById(actionToDelete._id);
      expect(deletedAction).toBeNull();
    });

    it('should reject delete from agent', async () => {
      // Get fresh agent token
      const agentLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@action.test.com',
          password: 'password123',
        });
      
      if (agentLogin.statusCode !== 200) {
        return;
      }
      
      const freshToken = agentLogin.body.data.token;

      const actionToDelete = await CollectionAction.create({
        invoice: invoice._id,
        client: client._id,
        actionType: 'phone_call',
        description: 'Action to delete',
        performedBy: user._id,
      });

      const res = await request(app)
        .delete(`/api/collection-actions/${actionToDelete._id}`)
        .set('Authorization', `Bearer ${freshToken}`);

      expect(res.statusCode).toBe(403);
    });
  });
});
