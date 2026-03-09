import request from 'supertest';
import app from '../server.js';
import User from '../src/models/User.js';
import Client from '../src/models/Client.js';
import mongoose from 'mongoose';

describe('Client API', () => {
  let token;
  let user;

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

    user = await User.create({
      firstName: 'Test',
      lastName: 'User',
      email: 'testuser@test.com',
      password: 'password123',
      role: 'agent',
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'testuser@test.com',
        password: 'password123',
      });

    token = loginRes.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Client.deleteMany({});
    // Don't close connection to avoid timeout issues
    // mongoose.connection.close();
  });

  describe('POST /api/clients', () => {
    it('should create a new client', async () => {
      const res = await request(app)
        .post('/api/clients')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Test Client',
          email: 'client@test.com',
          phone: '0123456789',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('name', 'Test Client');
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/clients')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Test Client',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/clients', () => {
    it('should get all clients', async () => {
      const res = await request(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body).toHaveProperty('count');
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/clients/:id', () => {
    it('should get a single client', async () => {
      const client = await Client.create({
        name: 'Single Client',
        email: 'single@test.com',
        phone: '0123456789',
      });

      const res = await request(app)
        .get(`/api/clients/${client._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('name', 'Single Client');
    });
  });
});
