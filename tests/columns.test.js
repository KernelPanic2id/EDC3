import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Column } from '../src/models/Column.js';
import { createTestUser, getAuthToken, createTestColumn } from './helpers.js';
import './setup.js';
const app = createApp();
describe('Columns Routes', () => {
    let authToken;
    beforeEach(async () => {
        const user = await createTestUser(`test-${Date.now()}@example.com`);
        authToken = getAuthToken(user);
    });
    describe('GET /api/columns', () => {
        it('should return 401 without authentication token', async () => {
            await request(app).get('/api/columns').expect(401);
        });
        it('should return an empty array when no columns exist', async () => {
            const response = await request(app)
                .get('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);
            expect(response.body).toHaveProperty('message', 'Columns retrieved successfully');
            expect(response.body.data).toEqual([]);
        });
        it('should return all columns ordered by position', async () => {
            await createTestColumn('To Do', 0);
            await createTestColumn('In Progress', 1);
            await createTestColumn('Done', 2);
            const response = await request(app)
                .get('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);
            expect(response.body.data).toHaveLength(3);
            expect(response.body.data[0]).toHaveProperty('name', 'To Do');
            expect(response.body.data[1]).toHaveProperty('name', 'In Progress');
            expect(response.body.data[2]).toHaveProperty('name', 'Done');
        });
    });
    describe('POST /api/columns', () => {
        it('should return 401 without authentication token', async () => {
            await request(app).post('/api/columns').send({ name: 'To Do' }).expect(401);
        });
        it('should create a new column and return 201 with the created data', async () => {
            const response = await request(app)
                .post('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ name: 'To Do' })
                .expect(201);
            expect(response.body).toHaveProperty('message', 'Column created successfully');
            expect(response.body.data).toHaveProperty('name', 'To Do');
            expect(response.body.data).toHaveProperty('position', 0);
            expect(response.body.data).toHaveProperty('_id');
        });
        it('should persist the column in the database', async () => {
            await request(app)
                .post('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ name: 'To Do' })
                .expect(201);
            const columnsInDb = await Column.find();
            expect(columnsInDb).toHaveLength(1);
            expect(columnsInDb[0]).toHaveProperty('name', 'To Do');
        });
        it('should auto-increment position based on existing columns', async () => {
            await createTestColumn('To Do', 0);
            await createTestColumn('In Progress', 1);
            const response = await request(app)
                .post('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ name: 'Done' })
                .expect(201);
            expect(response.body.data).toHaveProperty('position', 2);
        });
        it('should return 400 when name is missing', async () => {
            const response = await request(app)
                .post('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .send({})
                .expect(400);
            expect(response.body).toHaveProperty('error');
        });
        it('should return an error when creating a column with a duplicate name', async () => {
            await createTestColumn('To Do', 0);
            const response = await request(app)
                .post('/api/columns')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ name: 'To Do' });
            expect(response.status).toBeGreaterThanOrEqual(400);
            const columnsInDb = await Column.find({ name: 'To Do' });
            expect(columnsInDb).toHaveLength(1);
        });
    });
});
//# sourceMappingURL=columns.test.js.map