const mongoose = require("mongoose");
const {
    generateMatches,
    rescanAllActiveReports,
} = require("./matching.service");
const Match = require("../models/Match");
const Report = require("../models/Report");
const { sendMatchHandoffEmail } = require("../utils/mailer");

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

        res.status(200).json({ success: true, data: matches });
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
        res.status(200).json({ success: true, data: matches });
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
        await match.save();

        // If confirmed, trigger the mutual handshake email!
        if (status === "confirmed") {
            const lostData = {
                itemName: match.lostReportId?.itemName,
                email: match.lostReportId?.userId?.email,
            };
            const foundData = {
                itemName: match.foundReportId?.itemName,
                email: match.foundReportId?.userId?.email,
                lockerNumber: match.foundReportId?.lockerNumber || null,
                foundCode:
                    match.foundReportId?.foundCode ||
                    (match.foundReportId?._id
                        ? `FND-${match.foundReportId._id.toString().slice(-6).toUpperCase()}`
                        : null),
            };

            if (lostData.email && foundData.email) {
                sendMatchHandoffEmail(lostData, foundData).catch(console.error);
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

module.exports = {
    generate,
    rescan,
    getUserMatches,
    getAllMatches,
    reviewMatch,
};