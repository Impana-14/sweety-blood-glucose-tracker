
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

describe('Sweety API', () => {
    test('GET /api/health should return API status', async () => {
        const response = await request(app).get('/api/health');

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            'Sweety API is running successfully!'
        );
    });

    test('GET an unknown route should return 404', async () => {
        const response = await request(app).get('/api/unknown');

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('API route not found');
    });

    test('POST /api/auth/login should reject missing credentials', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({});

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            'Email and password are required.'
        );
    });

    test('POST /api/auth/login should reject incorrect password', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'demo@sweety.local',
                password: 'WrongPassword@123',
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            'Invalid email or password.'
        );
    });

    test('GET /api/readings should reject unauthenticated requests', async () => {
        const response = await request(app).get('/api/readings');

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
    });
});
afterAll(async () => {
    await pool.end();
});
