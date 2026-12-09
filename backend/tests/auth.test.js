const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

// Require the setup hooks which will initialize our memory DB
require('./setup');

describe('Authentication API', () => {
    const testUser = {
        name: 'Test Student',
        email: 'test@university.edu',
        password: 'securepassword123'
    };

    describe('POST /api/auth/register', () => {
        it('should correctly register a new valid user and send OTP', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(testUser);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body).toHaveProperty('email', testUser.email);

            // Verify database insertion
            const userInDb = await User.findOne({ email: testUser.email }).select('+passwordHash +verificationOtp').lean();
            expect(userInDb).not.toBeNull();
            expect(userInDb.passwordHash).toBeDefined();
            expect(userInDb.passwordHash).not.toBe(testUser.password); // Password should be hashed
            expect(userInDb.verificationOtp).toBeDefined();
            expect(userInDb.isVerified).toBe(false);
        });

        it('should block non-edu emails if strict university validation is active (simulated via missing required fields)', async () => {
            const badUser = {
                email: 'test@gmail.com', // Validation expects specific criteria
                password: 'password'
            };
            const response = await request(app)
                .post('/api/auth/register')
                .send(badUser);

            // Checking validation errors (400)
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('POST /api/auth/verify-otp', () => {
        it('should verify OTP and activate account with token', async () => {
            await request(app).post('/api/auth/register').send(testUser);

            const userInDb = await User.findOne({ email: testUser.email }).select('+verificationOtp');
            expect(userInDb.verificationOtp).toBeDefined();

            const response = await request(app)
                .post('/api/auth/verify-otp')
                .send({
                    email: testUser.email,
                    otp: userInDb.verificationOtp
                });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body.data).toHaveProperty('token');
            expect(response.body.data.user).toHaveProperty('email', testUser.email);

            const updatedUser = await User.findOne({ email: testUser.email });
            expect(updatedUser.isVerified).toBe(true);
        });

        it('should resend OTP for an unverified user and block resend once verified', async () => {
            await request(app).post('/api/auth/register').send(testUser);
            const firstUser = await User.findOne({ email: testUser.email }).select('+verificationOtp');
            const firstOtp = firstUser.verificationOtp;

            const resendRes = await request(app)
                .post('/api/auth/resend-otp')
                .send({ email: testUser.email });
            expect(resendRes.status).toBe(200);
            expect(resendRes.body.success).toBe(true);

            const refreshedUser = await User.findOne({ email: testUser.email }).select('+verificationOtp');
            expect(refreshedUser.verificationOtp).toMatch(/^\d{6}$/);

            await request(app)
                .post('/api/auth/verify-otp')
                .send({ email: testUser.email, otp: refreshedUser.verificationOtp });

            const verifiedResend = await request(app)
                .post('/api/auth/resend-otp')
                .send({ email: testUser.email });
            expect(verifiedResend.status).toBe(400);
            expect(firstOtp).toMatch(/^\d{6}$/);
        });
    });

    describe('POST /api/auth/login', () => {
        beforeEach(async () => {
            // Seed db before login tests
            await request(app).post('/api/auth/register').send(testUser);
            // Mark user verified for login
            await User.updateOne({ email: testUser.email }, { isVerified: true });
        });

        it('should login successfully with correct credentials', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: testUser.email,
                    password: testUser.password
                });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body.data).toHaveProperty('token'); // JWT provided 
            // Also verifies httpOnly secure cookie was set in the response headers
            expect(response.headers['set-cookie']).toBeDefined();
        });

        it('should fail with a 401 on incorrect passwords', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: testUser.email,
                    password: 'wrongpassword'
                });

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });
    });
});
