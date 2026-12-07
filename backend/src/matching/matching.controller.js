const crypto = require("crypto");
const mongoose = require("mongoose");
const {
    generateMatches,
    rescanAllActiveReports,
} = require("./matching.service");
const Match = require("../models/Match");
const Report = require("../models/Report");
const { sendMatchHandoffEmail, sendPickupCodeEmail } = require("../utils/mailer");
const { verifyCollectionAndReleaseLocker } = require("../reports/report.service");

const generatePickupCode = () => String(crypto.randomInt(100000, 1000000));

const generate = async (req, res, next) => {
    try {
        const matches =
            await generateMatches(
                req.params.reportId
            );

        res.status(200).json({
            success: true,
            message:
                "Potential matches generated successfully.",
            data: {
                matches,
            },
        });
    } catch (error) {
        next(error);
    }
};

const getUserMatches = async (req, res, next) => {
    try {
        const userReports = await Report.find({ userId: req.user.id }).select("_id").lean();
        const reportIds = userReports.map(r => r._id);

        const matches = await Match.find({
            $or: [
                { lostReportId: { $in: reportIds } },
                { foundReportId: { $in: reportIds } }
            ]
        })
            .populate({ path: "lostReportId", populate: { path: "userId", select: "name email" } })
            .populate({ path: "foundReportId", populate: { path: "userId", select: "name email" } })
            .sort({ "scores.overall": -1 })
            .lean();

        const isAdmin = req.user.role === "admin";
        const sanitizedMatches = matches.map((m) => {
            const lostOwnerId = m.lostReportId?.userId?._id?.toString();
            const canSeeCode = m.status === "confirmed" && (isAdmin || lostOwnerId === req.user.id);
            if (canSeeCode) return m;
            const { pickupCode: _hidden, ...rest } = m;
            return rest;
        });

        res.status(200).json({ success: true, data: sanitizedMatches });
    } catch (error) {
        next(error);
    }
};

const getAllMatches = async (req, res, next) => {
    try {
        const matches = await Match.find()
            .populate("lostReportId")
            .populate("foundReportId")
            .sort({ "scores.overall": -1 })
            .lean();
        const sanitized = matches.map((m) => {
            if (m.status === "confirmed") return m;
            const { pickupCode: _hidden, ...rest } = m;
            return rest;
        });
        res.status(200).json({ success: true, data: sanitized });
    } catch (error) {
        next(error);
    }
};

const reviewMatch = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid match ID." });
        }

        const { status } = req.body;
        if (!["confirmed", "rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Status must be confirmed or rejected" });
        }

        const match = await Match.findById(req.params.id)
            .populate({ path: "lostReportId", populate: { path: "userId", select: "name email" } })
            .populate({ path: "foundReportId", populate: { path: "userId", select: "name email" } });

        if (!match) {
            return res.status(404).json({ success: false, message: "Match not found" });
        }

        const isAdmin = req.user.role === "admin";
        const lostOwnerId = match.lostReportId?.userId?._id?.toString();
        const foundOwnerId = match.foundReportId?.userId?._id?.toString();
        const isParticipant = lostOwnerId === req.user.id || foundOwnerId === req.user.id;

        if (!isAdmin && !isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to review this match.",
            });
        }

        match.status = status;
        if (status === "confirmed" && !match.pickupCode) {
            match.pickupCode = generatePickupCode();
        }
        await match.save();

        // If confirmed, trigger the mutual handshake email + private pickup code for lost owner!
        if (status === "confirmed") {
            const resolvedFoundCode =
                match.foundReportId?.foundCode ||
                (match.foundReportId?._id
                    ? `FND-${match.foundReportId._id.toString().slice(-6).toUpperCase()}`
                    : null);
            const lostData = {
                itemName: match.lostReportId?.itemName,
                email: match.lostReportId?.userId?.email,
            };
            const foundData = {
                itemName: match.foundReportId?.itemName,
                email: match.foundReportId?.userId?.email,
                lockerNumber: match.foundReportId?.lockerNumber || null,
                foundCode: resolvedFoundCode,
            };

            if (lostData.email && foundData.email) {
                sendMatchHandoffEmail(lostData, foundData).catch(console.error);
            }
            if (lostData.email && match.pickupCode) {
                sendPickupCodeEmail(lostData.email, {
                    lostItemName: lostData.itemName,
                    foundItemName: foundData.itemName,
                    lockerNumber: foundData.lockerNumber,
                    foundCode: resolvedFoundCode,
                    pickupCode: match.pickupCode,
                }).catch(console.error);
            }
        }

        res.status(200).json({ success: true, data: match });
    } catch (error) {
        next(error);
    }
};

const rescan = async (req, res, next) => {
    try {
        const summary = await rescanAllActiveReports();
        res.status(200).json({
            success: true,
            message: "Multimodal image & semantic matching completed.",
            data: summary,
        });
    } catch (error) {
        next(error);
    }
};

const verifyMatchCollection = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid match ID." });
        }

        const match = await Match.findById(req.params.id)
            .populate({ path: "lostReportId", select: "userId" })
            .populate({ path: "foundReportId", select: "_id" })
            .lean();

        if (!match || !match.foundReportId?._id) {
            return res.status(404).json({ success: false, message: "Match not found." });
        }

        const isAdmin = req.user.role === "admin";
        const lostOwnerId = match.lostReportId?.userId?.toString();
        if (!isAdmin && lostOwnerId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Only the lost item owner or an admin can verify collection.",
            });
        }

        if (match.status !== "confirmed") {
            return res.status(400).json({
                success: false,
                message: "Match must be confirmed before verifying collection.",
            });
        }

        const result = await verifyCollectionAndReleaseLocker({
            identifier: match.foundReportId._id.toString(),
            confirmationCode: req.body?.confirmationCode,
            actorUserId: req.user.id,
            ipAddress: req.ip,
            userAgent: req.get("user-agent"),
        });

        res.status(200).json({
            success: true,
            message: result.freedLocker
                ? `Collection verified. Shelf / Locker #${result.freedLocker} is now available again.`
                : "Collection verified.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    generate,
    rescan,
    getUserMatches,
    getAllMatches,
    reviewMatch,
    verifyMatchCollection,
};