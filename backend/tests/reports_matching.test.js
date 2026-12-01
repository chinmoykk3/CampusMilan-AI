const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Location = require('../src/models/Location');
const Report = require('../src/models/Report');
const Match = require('../src/models/Match');
const Notification = require('../src/models/Notification');

require('./setup');

const createVerifiedUser = async ({ name, email, role = 'student' }) => {
    const passwordHash = await bcrypt.hash('password123', 4);
    const user = await User.create({
        name,
        email,
        passwordHash,
        role,
        isVerified: true,
        isActive: true,
    });
    const token = jwt.sign(
        { userId: user._id.toString(), role: user.role },
        env.jwtSecret,
        { expiresIn: '1h' }
    );
    return { user, token };
};

describe('Reports, Matching & Notifications API', () => {
    let category;
    let location;
    let ownerLost;
    let ownerFound;
    let outsider;
    let admin;

    beforeEach(async () => {
        category = await Category.create({ name: 'Electronics', slug: 'electronics' });
        location = await Location.create({ name: 'Main Library', building: 'Main Library' });

        ownerLost = await createVerifiedUser({ name: 'Alice', email: 'alice@university.edu' });
        ownerFound = await createVerifiedUser({ name: 'Bob', email: 'bob@university.edu' });
        outsider = await createVerifiedUser({ name: 'Charlie', email: 'charlie@university.edu' });
        admin = await createVerifiedUser({ name: 'Admin', email: 'admin@university.edu', role: 'admin' });
    });

    it('creates reports with comma-separated identifyingCharacteristics and exposes active ones on /public', async () => {
        const res = await request(app)
            .post('/api/reports')
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({
                type: 'lost',
                itemName: 'Black Lenovo ThinkPad',
                categoryId: category._id.toString(),
                locationId: location._id.toString(),
                description: 'Black laptop with matte finish and Linux sticker on top lid',
                identifyingCharacteristics: 'matte black, Linux sticker, silver hinge',
                date: '2026-11-30',
                time: '14:00',
            });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.report.identifyingCharacteristics).toEqual([
            'matte black',
            'Linux sticker',
            'silver hinge',
        ]);

        const publicRes = await request(app).get('/api/reports/public');
        expect(publicRes.status).toBe(200);
        expect(publicRes.body.data).toHaveLength(1);
        expect(publicRes.body.data[0].itemName).toBe('Black Lenovo ThinkPad');
    });

    it('allows owner to view their own resolved report but blocks non-owners', async () => {
        const report = await Report.create({
            userId: ownerLost.user._id,
            type: 'lost',
            itemName: 'Blue Backpack',
            categoryId: category._id,
            locationId: location._id,
            description: 'Blue canvas backpack with water bottle pocket',
            date: new Date('2026-11-30'),
            status: 'resolved',
            resolvedAt: new Date(),
        });

        const ownerRes = await request(app)
            .get(`/api/reports/${report._id}`)
            .set('Authorization', `Bearer ${ownerLost.token}`);
        expect(ownerRes.status).toBe(200);
        expect(ownerRes.body.data.report._id).toBe(report._id.toString());

        const outsiderRes = await request(app)
            .get(`/api/reports/${report._id}`)
            .set('Authorization', `Bearer ${outsider.token}`);
        expect(outsiderRes.status).toBe(404);
    });

    it('generates a potential match, persists a Notification, and enforces match review authorization', async () => {
        await request(app)
            .post('/api/reports')
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({
                type: 'lost',
                itemName: 'Black Lenovo ThinkPad',
                categoryId: category._id.toString(),
                locationId: location._id.toString(),
                description: 'Black Lenovo ThinkPad laptop with Linux sticker in Main Library',
                identifyingCharacteristics: ['matte black', 'Linux sticker'],
                date: '2026-11-30',
                time: '14:00',
            });

        const foundRes = await request(app)
            .post('/api/reports')
            .set('Authorization', `Bearer ${ownerFound.token}`)
            .send({
                type: 'found',
                itemName: 'Black Lenovo ThinkPad',
                categoryId: category._id.toString(),
                locationId: location._id.toString(),
                description: 'Black Lenovo ThinkPad laptop with Linux sticker in Main Library',
                identifyingCharacteristics: ['matte black', 'Linux sticker'],
                date: '2026-11-30',
                time: '14:15',
            });

        expect(foundRes.status).toBe(201);
        expect(foundRes.body.data.matching.matchesGenerated).toBeGreaterThanOrEqual(1);

        const match = await Match.findOne();
        expect(match).not.toBeNull();
        expect(match.status).toBe('potential');

        // Verify persisted DB notification for the lost item owner
        const notifRes = await request(app)
            .get('/api/notifications')
            .set('Authorization', `Bearer ${ownerLost.token}`);
        expect(notifRes.status).toBe(200);
        expect(notifRes.body.data.unreadCount).toBe(1);
        expect(notifRes.body.data.notifications[0].type).toBe('potential_match');

        const notifId = notifRes.body.data.notifications[0]._id;
        const readRes = await request(app)
            .put(`/api/notifications/${notifId}/read`)
            .set('Authorization', `Bearer ${ownerLost.token}`);
        expect(readRes.status).toBe(200);
        expect(readRes.body.data.isRead).toBe(true);

        // Outsider cannot review someone else's match
        const forbiddenRes = await request(app)
            .patch(`/api/matching/${match._id}`)
            .set('Authorization', `Bearer ${outsider.token}`)
            .send({ status: 'confirmed' });
        expect(forbiddenRes.status).toBe(403);

        // Invalid match ID returns 400
        const invalidRes = await request(app)
            .patch('/api/matching/not-an-id')
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ status: 'confirmed' });
        expect(invalidRes.status).toBe(400);

        // Owner can confirm the match
        const confirmRes = await request(app)
            .patch(`/api/matching/${match._id}`)
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({ status: 'confirmed' });
        expect(confirmRes.status).toBe(200);
        expect(confirmRes.body.data.status).toBe('confirmed');
    });
});
