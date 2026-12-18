require('dotenv').config();
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { Task } = require('../src/models/Task');

function getTestMongoUri() {
  const baseUri = process.env.MONGODB_URI;
  if (!baseUri) {
    throw new Error('MONGODB_URI is required to run tests');
  }
  return baseUri.replace('/getfly_todo?', '/getfly_todo_test?');
}

beforeAll(async () => {
  await mongoose.connect(getTestMongoUri());
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Task.deleteMany({})]);
});

afterAll(async () => {
  await Promise.all([User.deleteMany({}), Task.deleteMany({})]);
  await mongoose.connection.close();
});

async function registerUser(name, email, password = 'password123') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  return res.body.data;
}

describe('Getfly Personal To-Do API & Privacy Enforcement', () => {
  test('registers, logs in, updates profile, and changes password', async () => {
    const reg = await registerUser('Alice', 'alice@example.com', 'secret123');
    expect(reg.token).toBeDefined();
    expect(reg.user.email).toBe('alice@example.com');

    const profileUpdate = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${reg.token}`)
      .send({ name: 'Alice Updated' });
    expect(profileUpdate.statusCode).toBe(200);
    expect(profileUpdate.body.data.name).toBe('Alice Updated');

    const pwdChange = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${reg.token}`)
      .send({ currentPassword: 'secret123', newPassword: 'newsecret456' });
    expect(pwdChange.statusCode).toBe(200);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'newsecret456' });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.data.token).toBeDefined();
  });

  test('rejects unauthenticated access to tasks', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.statusCode).toBe(401);
  });

  test('creates, completes, reopens, and computes overview stats', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const overdueRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Submit tax form',
        description: 'Upload PDF before deadline',
        priority: 'High',
        dueDate: pastDate,
      });
    expect(overdueRes.statusCode).toBe(201);

    const upcomingRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Prepare sprint demo',
        priority: 'Medium',
        dueDate: futureDate,
      });
    expect(upcomingRes.statusCode).toBe(201);

    const statsBefore = await request(app)
      .get('/api/tasks/stats')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(statsBefore.body.data).toEqual({
      total: 2,
      pending: 2,
      completed: 0,
      overdue: 1,
      upcoming: 1,
    });

    // Complete one task
    const completeRes = await request(app)
      .patch(`/api/tasks/${overdueRes.body.data._id}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ completed: true });
    expect(completeRes.statusCode).toBe(200);
    expect(completeRes.body.data.completed).toBe(true);
    expect(completeRes.body.data.completedAt).not.toBeNull();

    // Reopen it
    const reopenRes = await request(app)
      .patch(`/api/tasks/${overdueRes.body.data._id}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ completed: false });
    expect(reopenRes.statusCode).toBe(200);
    expect(reopenRes.body.data.completed).toBe(false);
    expect(reopenRes.body.data.completedAt).toBeNull();
  });

  test('strictly isolates tasks per user (User B cannot view, edit, or delete User A tasks)', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const aliceTaskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        title: 'Alice secret task',
        description: 'Private notes',
        priority: 'High',
        dueDate: new Date(Date.now() + 3600 * 1000).toISOString(),
      });
    const taskId = aliceTaskRes.body.data._id;

    // Bob's list must be empty
    const bobList = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobList.statusCode).toBe(200);
    expect(bobList.body.data).toHaveLength(0);

    // Bob cannot view Alice's task by ID
    const bobGet = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobGet.statusCode).toBe(404);

    // Bob cannot edit or complete Alice's task
    const bobPatch = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ completed: true, title: 'Hacked' });
    expect(bobPatch.statusCode).toBe(404);

    // Bob cannot delete Alice's task
    const bobDelete = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobDelete.statusCode).toBe(404);

    // Alice's task remains intact
    const aliceGet = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(aliceGet.statusCode).toBe(200);
    expect(aliceGet.body.data.title).toBe('Alice secret task');
    expect(aliceGet.body.data.completed).toBe(false);
  });
});
