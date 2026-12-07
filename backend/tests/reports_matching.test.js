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

    it('supports kiosk found-item lookup, 100-locker assignment, occupancy conflicts, and lost-owner notifications', async () => {
        const lostRes = await request(app)
            .post('/api/reports')
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({
                type: 'lost',
                itemName: 'Silver Dell XPS',
                categoryId: category._id.toString(),
                locationId: location._id.toString(),
                description: 'Silver Dell XPS laptop lost near Main Library study tables',
                identifyingCharacteristics: ['silver', 'Dell XPS'],
                date: '2026-12-01',
                time: '10:00',
            });

        expect(lostRes.status).toBe(201);
        expect(lostRes.body.data.report.foundCode).toBeNull();

        const foundRes1 = await request(app)
            .post('/api/reports')
            .set('Authorization', `Bearer ${ownerFound.token}`)
            .send({
                type: 'found',
                itemName: 'Silver Dell XPS',
                categoryId: category._id.toString(),
                locationId: location._id.toString(),
                description: 'Silver Dell XPS laptop found near Main Library study tables',
                identifyingCharacteristics: ['silver', 'Dell XPS'],
                date: '2026-12-01',
                time: '10:30',
            });

        expect(foundRes1.status).toBe(201);
        const found1 = foundRes1.body.data.report;
        expect(found1.foundCode).toMatch(/^FND-[A-F0-9]{6}$/);

        // Lost report ID cannot be used on found-item kiosk
        const lostLookup = await request(app).get(`/api/reports/kiosk/${lostRes.body.data.report._id}`);
        expect(lostLookup.status).toBe(400);

        // Kiosk lookup works without auth and exposes no PII (userId absent)
        const kioskRes = await request(app).get(`/api/reports/kiosk/${found1.foundCode}`);
        expect(kioskRes.status).toBe(200);
        expect(kioskRes.body.data.report.foundCode).toBe(found1.foundCode);
        expect(kioskRes.body.data.report.userId).toBeUndefined();
        expect(kioskRes.body.data.totalLockers).toBe(100);
        expect(kioskRes.body.data.suggestedLocker).toBe(1);

        // Assign Locker #17 via kiosk -> notifies matched lost owner
        const assignRes = await request(app)
            .post(`/api/reports/kiosk/${found1.foundCode}/assign-locker`)
            .send({ lockerNumber: 17 });
        expect(assignRes.status).toBe(200);
        expect(assignRes.body.data.report.lockerNumber).toBe(17);

        const lockerNotifs = await Notification.find({
            userId: ownerLost.user._id,
            title: 'Item Placed in Locker #17',
        }).lean();
        expect(lockerNotifs).toHaveLength(1);
        expect(lockerNotifs[0].message).toContain('Shelf / Locker #17');

        // Second found item cannot take already occupied Locker #17
        const foundRes2 = await request(app)
            .post('/api/reports')
            .set('Authorization', `Bearer ${outsider.token}`)
            .send({
                type: 'found',
                itemName: 'Blue Water Bottle',
                categoryId: category._id.toString(),
                locationId: location._id.toString(),
                description: 'Insulated blue bottle found near Main Library desk',
                date: '2026-12-01',
            });
        expect(foundRes2.status).toBe(201);
        const found2 = foundRes2.body.data.report;

        const conflictRes = await request(app)
            .post(`/api/reports/kiosk/${found2._id}/assign-locker`)
            .send({ lockerNumber: 17 });
        expect(conflictRes.status).toBe(409);

        // Next auto-suggested open locker can be assigned
        const autoAssignRes = await request(app)
            .post(`/api/reports/kiosk/${found2.foundCode}/assign-locker`)
            .send({});
        expect(autoAssignRes.status).toBe(200);
        expect(autoAssignRes.body.data.report.lockerNumber).toBe(1);

        // Before confirmation: pickupCode must NOT be visible even to lost owner
        const unconfirmedMatchesRes = await request(app)
            .get('/api/matching')
            .set('Authorization', `Bearer ${ownerLost.token}`);
        expect(unconfirmedMatchesRes.status).toBe(200);
        const potentialMatch = unconfirmedMatchesRes.body.data.find(
            (m) => m.foundReportId._id === found1._id
        );
        expect(potentialMatch).toBeDefined();
        expect(potentialMatch.status).toBe('potential');
        expect(potentialMatch.pickupCode).toBeUndefined();

        // Lost owner confirms match -> pickupCode becomes visible ONLY to lost owner (still hidden from finder)
        const confirmMatchRes = await request(app)
            .patch(`/api/matching/${potentialMatch._id}`)
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({ status: 'confirmed' });
        expect(confirmMatchRes.status).toBe(200);
        expect(confirmMatchRes.body.data.status).toBe('confirmed');

        const lostMatchesRes = await request(app)
            .get('/api/matching')
            .set('Authorization', `Bearer ${ownerLost.token}`);
        expect(lostMatchesRes.status).toBe(200);
        const targetMatch = lostMatchesRes.body.data.find(
            (m) => m.foundReportId._id === found1._id
        );
        expect(targetMatch).toBeDefined();
        expect(targetMatch.pickupCode).toMatch(/^\d{6}$/);

        const finderMatchesRes = await request(app)
            .get('/api/matching')
            .set('Authorization', `Bearer ${ownerFound.token}`);
        expect(finderMatchesRes.status).toBe(200);
        const finderView = finderMatchesRes.body.data.find(
            (m) => m.foundReportId._id === found1._id
        );
        expect(finderView.pickupCode).toBeUndefined();

        // Wrong confirmation code at kiosk is rejected
        const wrongCodeRes = await request(app)
            .post('/api/reports/kiosk/verify-collection')
            .send({ identifier: '17', confirmationCode: '000000' });
        expect(wrongCodeRes.status).toBe(403);

        // Correct confirmation code verifies pickup and frees Locker #17
        const verifyRes = await request(app)
            .post('/api/reports/kiosk/verify-collection')
            .send({ identifier: '17', confirmationCode: targetMatch.pickupCode });
        expect(verifyRes.status).toBe(200);
        expect(verifyRes.body.data.freedLocker).toBe(17);
        expect(verifyRes.body.data.availableLockersCount).toBe(99); // Locker 1 is still used by found2

        const updatedFound1 = await Report.findById(found1._id).lean();
        const updatedLost = await Report.findById(lostRes.body.data.report._id).lean();
        expect(updatedFound1.status).toBe('resolved');
        expect(updatedFound1.lockerNumber).toBeNull();
        expect(updatedFound1.collectedFromLocker).toBe(17);
        expect(updatedLost.status).toBe('resolved');

        // Locker #17 is now available again for new found items
        const reuseLockerRes = await request(app)
            .post(`/api/reports/kiosk/${found2.foundCode}/assign-locker`)
            .send({ lockerNumber: 17 });
        expect(reuseLockerRes.status).toBe(200);
        expect(reuseLockerRes.body.data.report.lockerNumber).toBe(17);

        // Unconfirmed potential match cannot verify collection; confirmed match can (except outsider -> 403)
        const matchForFound2 = await Match.findOneAndUpdate(
            {
                lostReportId: lostRes.body.data.report._id,
                foundReportId: found2._id,
            },
            {
                $set: {
                    scores: { overall: 0.9 },
                    status: 'potential',
                    pickupCode: '654321',
                },
            },
            { upsert: true, new: true }
        );
        const unconfirmedVerify = await request(app)
            .post(`/api/matching/${matchForFound2._id}/verify-collection`)
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({ confirmationCode: '654321' });
        expect(unconfirmedVerify.status).toBe(400);

        const outsiderVerify = await request(app)
            .post(`/api/matching/${matchForFound2._id}/verify-collection`)
            .set('Authorization', `Bearer ${outsider.token}`)
            .send({ confirmationCode: '654321' });
        expect(outsiderVerify.status).toBe(403);

        await Match.findByIdAndUpdate(matchForFound2._id, { status: 'confirmed' });
        const ownerVerify = await request(app)
            .post(`/api/matching/${matchForFound2._id}/verify-collection`)
            .set('Authorization', `Bearer ${ownerLost.token}`)
            .send({ confirmationCode: '654321' });
        expect(ownerVerify.status).toBe(200);
        expect(ownerVerify.body.data.freedLocker).toBe(17);
        expect(ownerVerify.body.data.availableLockersCount).toBe(100);
    });
});
