import request from 'supertest';
import app from '../server.js';
import User from '../src/models/User.js';
import mongoose from 'mongoose';

describe('User API', () => {
  let adminToken;
  let managerToken;
  let agentToken;
  let adminUser;
  let managerUser;
  let agentUser;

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

    // Create admin user
    adminUser = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@user.test.com',
      password: 'password123',
      role: 'admin',
    });

    // Create manager user
    managerUser = await User.create({
      firstName: 'Manager',
      lastName: 'User',
      email: 'manager@user.test.com',
      password: 'password123',
      role: 'manager',
    });

    // Create agent user
    agentUser = await User.create({
      firstName: 'Agent',
      lastName: 'User',
      email: 'agent@user.test.com',
      password: 'password123',
      role: 'agent',
    });

    // Login as admin
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@user.test.com',
        password: 'password123',
      });
    adminToken = adminLogin.body.data.token;

    // Login as manager
    const managerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'manager@user.test.com',
        password: 'password123',
      });
    managerToken = managerLogin.body.data.token;

    // Login as agent
    const agentLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'agent@user.test.com',
        password: 'password123',
      });
    agentToken = agentLogin.body.data.token;
  });

  afterAll(async () => {
    await User.deleteMany({});
  });

  describe('GET /api/users', () => {
    it('should get all users with manager token', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body).toHaveProperty('count');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should get all users with admin token', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject request from agent (insufficient permissions)', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should filter users by role', async () => {
      const res = await request(app)
        .get('/api/users?role=admin')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(user => {
        expect(user.role).toBe('admin');
      });
    });
  });

  describe('GET /api/users/:id', () => {
    it('should get a single user with manager token', async () => {
      const res = await request(app)
        .get(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('email', 'admin@user.test.com');
    });

    it('should return 404 for non-existent user', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get(`/api/users/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should update user with admin token', async () => {
      const res = await request(app)
        .put(`/api/users/${agentUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Updated',
          role: 'manager',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.firstName).toBe('Updated');
      expect(res.body.data.role).toBe('manager');
    });

    it('should allow manager to update user (manager has permission)', async () => {
      // Note: According to routes, manager can update users
      // This test verifies that manager can update (which is the actual behavior)
      const res = await request(app)
        .put(`/api/users/${agentUser._id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          firstName: 'UpdatedByManager',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('should delete user with admin token', async () => {
      const userToDelete = await User.create({
        firstName: 'ToDelete',
        lastName: 'User',
        email: 'todelete@test.com',
        password: 'password123',
        role: 'agent',
      });

      const res = await request(app)
        .delete(`/api/users/${userToDelete._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify user is deleted
      const deletedUser = await User.findById(userToDelete._id);
      expect(deletedUser).toBeNull();
    });

    it('should reject delete from non-admin', async () => {
      const res = await request(app)
        .delete(`/api/users/${agentUser._id}`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.statusCode).toBe(403);
    });
  });
});
