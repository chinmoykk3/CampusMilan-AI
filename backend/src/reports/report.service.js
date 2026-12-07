const crypto = require("crypto");
const mongoose = require("mongoose");

const Report = require("../models/Report");
const Category = require("../models/Category");
const Location = require("../models/Location");
const AuditLog = require("../models/AuditLog");
const Match = require("../models/Match");
const Notification = require("../models/Notification");
const {
    sendLockerPlacementEmail,
    sendCollectionReceiptEmail,
} = require("../utils/mailer");

const TOTAL_LOCKERS = 100;
const generateSixDigitCode = () => String(crypto.randomInt(100000, 1000000));

const generateUniqueFoundCode = async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
        const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        const code = `FND-${suffix}`;
        const existing = await Report.exists({ foundCode: code });
        if (!existing) return code;
    }
    return `FND-${Date.now().toString(36).toUpperCase().slice(-6)}`;
};

const getLockerOccupancy = async (excludeReportId = null) => {
    const query = {
        type: "found",
        status: "active",
        lockerNumber: { $gte: 1, $lte: TOTAL_LOCKERS },
    };
    if (excludeReportId) {
        query._id = { $ne: excludeReportId };
    }

    const docs = await Report.find(query).select("lockerNumber").lean();
    const occupiedSet = new Set(docs.map((d) => d.lockerNumber));
    const occupiedLockers = Array.from(occupiedSet).sort((a, b) => a - b);

    let suggestedLocker = null;
    for (let num = 1; num <= TOTAL_LOCKERS; num++) {
        if (!occupiedSet.has(num)) {
            suggestedLocker = num;
            break;
        }
    }

    return { occupiedLockers, suggestedLocker, occupiedSet };
};

const notifyMatchesForLockerPlacement = async (foundReport) => {
    if (!foundReport?.lockerNumber) return;

    try {
        const matches = await Match.find({
            foundReportId: foundReport._id,
            status: { $in: ["potential", "confirmed"] },
        }).populate({
            path: "lostReportId",
            select: "itemName userId",
            populate: { path: "userId", select: "email" },
        });

        const effectiveCode =
            foundReport.foundCode ||
            `FND-${foundReport._id.toString().slice(-6).toUpperCase()}`;

        for (const match of matches) {
            const isConfirmed = match.status === "confirmed";
            if (isConfirmed && !match.pickupCode) {
                match.pickupCode = generateSixDigitCode();
                await match.save();
            }

            const lostReport = match.lostReportId;
            const lostOwner = lostReport?.userId;
            if (!lostOwner?._id) continue;

            const codeNote = isConfirmed && match.pickupCode ? ` Confirmation Code: ${match.pickupCode}.` : " Confirm the match to get your pickup confirmation code.";

            await Notification.create({
                userId: lostOwner._id,
                type: "potential_match",
                title: `Item Placed in Locker #${foundReport.lockerNumber}`,
                message: `Your matched "${lostReport.itemName}" (${foundReport.itemName}) is in Shelf / Locker #${foundReport.lockerNumber} in the Lost & Found Room.${codeNote}`,
                relatedReportId: lostReport._id,
                relatedMatchId: match._id,
            });

            if (lostOwner.email) {
                sendLockerPlacementEmail(lostOwner.email, {
                    lostItemName: lostReport.itemName,
                    foundItemName: foundReport.itemName,
                    lockerNumber: foundReport.lockerNumber,
                    foundCode: effectiveCode,
                    score: match.scores?.overall ?? null,
                    pickupCode: isConfirmed ? match.pickupCode : null,
                }).catch(console.error);
            }
        }
    } catch (err) {
        console.error("Locker placement notification error:", err.message);
    }
};

const validateObjectId = (id, fieldName) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error(
            `Invalid ${fieldName}.`
        );

        error.statusCode = 400;
        throw error;
    }
};

const normalizeCharacteristics = (value) => {
    if (Array.isArray(value)) {
        return value
            .flatMap((item) => String(item).split(","))
            .map((item) => item.trim())
            .filter(Boolean);
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return [];
        if (trimmed.startsWith("[")) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    return parsed.map((item) => String(item).trim()).filter(Boolean);
                }
            } catch {
                // Fall back to comma splitting below
            }
        }
        return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
    }
    return [];
};

const createReport = async ({
    userId,
    type,
    itemName,
    categoryId,
    description,
    identifyingCharacteristics,
    locationId,
    latitude,
    longitude,
    date,
    time,
    images = [],   // ← accept uploaded image metadata from the controller
}) => {
    if (!["lost", "found"].includes(type)) {
        const error = new Error(
            'Report type must be either "lost" or "found".'
        );

        error.statusCode = 400;
        throw error;
    }

    validateObjectId(categoryId, "category ID");
    validateObjectId(locationId, "location ID");

    const category = await Category.findOne({
        _id: categoryId,
        isActive: true,
    });

    if (!category) {
        const error = new Error(
            "Category not found or inactive."
        );

        error.statusCode = 400;
        throw error;
    }

    const location = await Location.findOne({
        _id: locationId,
        isActive: true,
    });

    if (!location) {
        const error = new Error(
            "Location not found or inactive."
        );

        error.statusCode = 400;
        throw error;
    }

    const reportData = {
        userId,
        type,
        itemName: itemName.trim(),
        categoryId,
        description: description.trim(),
        identifyingCharacteristics: normalizeCharacteristics(identifyingCharacteristics),
        locationId,
        date,
        time: time || null,
        images: Array.isArray(images) ? images : [],
        status: "active",
    };

    if (type === "found") {
        reportData.foundCode = await generateUniqueFoundCode();
        reportData.collectionCode = generateSixDigitCode();
    }

    if (latitude !== undefined && longitude !== undefined) {
        reportData.geoCoordinates = {
            type: "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
        };
    }

    const report = await Report.create(reportData);

    return Report.findById(report._id)
        .populate("categoryId", "name slug")
        .populate(
            "locationId",
            "name building area"
        )
        .populate("userId", "name email")
        .lean();
};

const listReports = async ({
    userId,
    role,
    type,
    categoryId,
    locationId,
    status,
    search,
    page = 1,
    limit = 20,
}) => {
    const currentPage = Math.max(
        Number(page) || 1,
        1
    );

    const currentLimit = Math.min(
        Math.max(Number(limit) || 20, 1),
        100
    );

    const filter = {};

    /*
     * Clients (students) are strictly isolated to their own records.
     * Admins can fetch across all user spaces and filter by status.
     */
    if (role !== "admin") {
        filter.userId = userId;
    } else if (status) {
        filter.status = status;
    }

    if (
        type &&
        ["lost", "found"].includes(type)
    ) {
        filter.type = type;
    }

    if (categoryId) {
        validateObjectId(
            categoryId,
            "category ID"
        );

        filter.categoryId = categoryId;
    }

    if (locationId) {
        validateObjectId(
            locationId,
            "location ID"
        );

        filter.locationId = locationId;
    }

    if (search?.trim()) {
        filter.$or = [
            {
                itemName: {
                    $regex: search.trim(),
                    $options: "i",
                },
            },
            {
                description: {
                    $regex: search.trim(),
                    $options: "i",
                },
            },
        ];
    }

    const skip =
        (currentPage - 1) * currentLimit;

    const [reports, total] =
        await Promise.all([
            Report.find(filter)
                .select(role === "admin" ? "+collectionCode" : undefined)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(currentLimit)
                .populate(
                    "categoryId",
                    "name slug"
                )
                .populate(
                    "locationId",
                    "name building area"
                )
                .populate(
                    "userId",
                    "name email"
                )
                .lean(),

            Report.countDocuments(filter),
        ]);

    return {
        reports,
        pagination: {
            page: currentPage,
            limit: currentLimit,
            total,
            totalPages: Math.ceil(
                total / currentLimit
            ),
        },
    };
};

const getReportById = async ({
    reportId,
    userId,
    role,
}) => {
    validateObjectId(reportId, "report ID");

    const report = await Report.findById(
        reportId
    )
        .select(role === "admin" ? "+collectionCode" : undefined)
        .populate(
            "categoryId",
            "name slug description"
        )
        .populate(
            "locationId",
            "name building area description"
        )
        .populate(
            "userId",
            "name email profileImage"
        )
        .lean();

    if (!report) {
        const error = new Error(
            "Report not found."
        );

        error.statusCode = 404;
        throw error;
    }

    /*
     * Students cannot access removed reports, or non-active reports
     * belonging to other users.
     */
    const isOwner =
        report.userId?._id?.toString() === userId?.toString();

    if (
        role !== "admin" &&
        (report.status === "removed" || (!isOwner && report.status !== "active"))
    ) {
        const error = new Error(
            "Report not found."
        );

        error.statusCode = 404;
        throw error;
    }

    return report;
};

const updateReport = async ({
    reportId,
    userId,
    role,
    updates,
}) => {
    validateObjectId(reportId, "report ID");

    const report = await Report.findById(
        reportId
    )
        .select(role === "admin" ? "+collectionCode" : undefined);

    if (!report) {
        const error = new Error(
            "Report not found."
        );

        error.statusCode = 404;
        throw error;
    }

    const isOwner =
        report.userId.toString() ===
        userId.toString();

    if (role !== "admin" && !isOwner) {
        const error = new Error(
            "You can only update your own reports."
        );

        error.statusCode = 403;
        throw error;
    }

    if (
        role !== "admin" &&
        report.status !== "active"
    ) {
        const error = new Error(
            "This report can no longer be modified."
        );

        error.statusCode = 400;
        throw error;
    }

    const allowedFields = [
        "itemName",
        "description",
        "identifyingCharacteristics",
        "date",
        "time",
    ];

    for (const field of allowedFields) {
        if (
            updates[field] !== undefined
        ) {
            report[field] =
                field === "identifyingCharacteristics"
                    ? normalizeCharacteristics(updates[field])
                    : updates[field];
        }
    }

    if (updates.categoryId !== undefined) {
        validateObjectId(
            updates.categoryId,
            "category ID"
        );

        const category =
            await Category.findOne({
                _id: updates.categoryId,
                isActive: true,
            });

        if (!category) {
            const error = new Error(
                "Category not found or inactive."
            );

            error.statusCode = 400;
            throw error;
        }

        report.categoryId =
            updates.categoryId;
    }

    if (updates.locationId !== undefined) {
        validateObjectId(
            updates.locationId,
            "location ID"
        );

        const location =
            await Location.findOne({
                _id: updates.locationId,
                isActive: true,
            });

        if (!location) {
            const error = new Error(
                "Location not found or inactive."
            );

            error.statusCode = 400;
            throw error;
        }

        report.locationId =
            updates.locationId;
    }

    /*
     * Only admins can change report status.
     */
    if (
        role === "admin" &&
        updates.status !== undefined
    ) {
        const validStatuses = [
            "active",
            "resolved",
            "closed",
            "removed",
        ];

        if (
            !validStatuses.includes(
                updates.status
            )
        ) {
            const error = new Error(
                "Invalid report status."
            );

            error.statusCode = 400;
            throw error;
        }

        report.status = updates.status;

        // Stamp resolvedAt when case is first resolved so the
        // 24-hour photo cleanup job knows when to purge images.
        if (updates.status === "resolved" && !report.resolvedAt) {
            report.resolvedAt = new Date();
        }
        // Release locker shelf when case leaves active status
        if (updates.status !== "active" && report.lockerNumber) {
            report.collectedFromLocker = report.lockerNumber;
            report.lockerNumber = null;
            if (!report.collectedAt && updates.status === "resolved") {
                report.collectedAt = new Date();
            }
        }
        // If admin reopens the case, clear the resolvedAt stamp
        if (updates.status === "active") {
            report.resolvedAt = null;
        }
    }

    let lockerChanged = false;
    if (
        role === "admin" &&
        report.type === "found" &&
        updates.lockerNumber !== undefined
    ) {
        if (updates.lockerNumber === null || updates.lockerNumber === "") {
            report.lockerNumber = null;
            report.lockerAssignedAt = null;
        } else {
            const parsedLocker = Number(updates.lockerNumber);
            if (!Number.isInteger(parsedLocker) || parsedLocker < 1 || parsedLocker > TOTAL_LOCKERS) {
                const error = new Error(`Locker number must be an integer between 1 and ${TOTAL_LOCKERS}.`);
                error.statusCode = 400;
                throw error;
            }
            const { occupiedSet } = await getLockerOccupancy(report._id);
            if (occupiedSet.has(parsedLocker)) {
                const error = new Error(`Locker #${parsedLocker} is currently occupied by another active found item.`);
                error.statusCode = 409;
                throw error;
            }
            lockerChanged = report.lockerNumber !== parsedLocker;
            report.lockerNumber = parsedLocker;
            report.lockerAssignedAt = new Date();
        }
    }

    await report.save();

    if (lockerChanged) {
        await notifyMatchesForLockerPlacement(report);
    }

    return Report.findById(report._id)
        .populate(
            "categoryId",
            "name slug"
        )
        .populate(
            "locationId",
            "name building area"
        )
        .populate(
            "userId",
            "name email"
        )
        .lean();
};

const deleteReport = async ({
    reportId,
    userId,
    role,
    ipAddress,
    userAgent,
}) => {
    validateObjectId(reportId, "report ID");

    const report = await Report.findById(
        reportId
    )
        .select(role === "admin" ? "+collectionCode" : undefined);

    if (!report) {
        const error = new Error(
            "Report not found."
        );

        error.statusCode = 404;
        throw error;
    }

    const isOwner =
        report.userId.toString() ===
        userId.toString();

    if (role !== "admin" && !isOwner) {
        const error = new Error(
            "You can only delete your own reports."
        );

        error.statusCode = 403;
        throw error;
    }

    /*
     * We soft-delete reports instead of
     * immediately destroying the document.
     */
    report.status = "removed";

    await report.save();

    await AuditLog.create({
        actorUserId: userId,
        action:
            role === "admin"
                ? "ADMIN_REMOVED_REPORT"
                : "USER_REMOVED_REPORT",
        entityType: "report",
        entityId: report._id,
        details: {
            itemName: report.itemName,
            reportType: report.type,
        },
        ipAddress,
        userAgent,
    });

    return {
        id: report._id,
        status: report.status,
    };
};

const formatKioskReport = (report) => ({
    _id: report._id,
    foundCode:
        report.foundCode ||
        `FND-${report._id.toString().slice(-6).toUpperCase()}`,
    type: report.type,
    itemName: report.itemName,
    categoryName: report.categoryId?.name || null,
    locationId: report.locationId
        ? {
              _id: report.locationId._id,
              name: report.locationId.name,
              building: report.locationId.building || null,
              area: report.locationId.area || null,
          }
        : null,
    date: report.date,
    status: report.status,
    lockerNumber: report.lockerNumber || null,
    lockerAssignedAt: report.lockerAssignedAt || null,
});

const resolveFoundReportByCode = async (rawCode) => {
    const trimmed = String(rawCode || "").trim();
    if (!trimmed) {
        const error = new Error("Please enter a Found Item ID.");
        error.statusCode = 400;
        throw error;
    }

    const upper = trimmed.toUpperCase();
    const withPrefix = upper.startsWith("FND-") ? upper : `FND-${upper}`;
    const hexPart = upper.replace(/^FND-/, "");

    let report = null;

    if (/^[a-fA-F0-9]{24}$/.test(trimmed)) {
        report = await Report.findById(trimmed)
            .populate("categoryId", "name")
            .populate("locationId", "name building area");
    } else {
        report = await Report.findOne({
            $or: [{ foundCode: withPrefix }, { foundCode: upper }],
        })
            .populate("categoryId", "name")
            .populate("locationId", "name building area");

        if (!report && /^[A-F0-9]{6,23}$/.test(hexPart)) {
            const tail = hexPart.toLowerCase();
            const candidates = await Report.find({
                type: "found",
                status: "active",
            })
                .populate("categoryId", "name")
                .populate("locationId", "name building area");

            const matches = candidates.filter((doc) =>
                doc._id.toString().toLowerCase().endsWith(tail)
            );
            if (matches.length === 1) {
                report = matches[0];
            } else if (matches.length > 1) {
                const error = new Error(
                    "Multiple found items match that short ID. Please enter the full Found Item ID."
                );
                error.statusCode = 409;
                throw error;
            }
        }
    }

    if (!report) {
        const error = new Error("No Found item report matched that ID.");
        error.statusCode = 404;
        throw error;
    }

    if (report.type !== "found") {
        const error = new Error("Only Found item reports can print a locker QR tag.");
        error.statusCode = 400;
        throw error;
    }

    if (report.status !== "active") {
        const error = new Error(`This Found item report is already ${report.status}.`);
        error.statusCode = 400;
        throw error;
    }

    return report;
};

const getKioskFoundReport = async (code) => {
    const report = await resolveFoundReportByCode(code);
    const { occupiedLockers, suggestedLocker } = await getLockerOccupancy(report._id);

    return {
        report: formatKioskReport(report),
        occupiedLockers,
        suggestedLocker,
        totalLockers: TOTAL_LOCKERS,
    };
};

const assignKioskLocker = async (code, requestedLockerNumber) => {
    const report = await resolveFoundReportByCode(code);
    const { occupiedLockers, suggestedLocker, occupiedSet } = await getLockerOccupancy(report._id);

    let targetLocker;
    if (
        requestedLockerNumber === undefined ||
        requestedLockerNumber === null ||
        requestedLockerNumber === ""
    ) {
        targetLocker = report.lockerNumber || suggestedLocker;
    } else {
        targetLocker = Number(requestedLockerNumber);
    }

    if (!targetLocker || !Number.isInteger(targetLocker) || targetLocker < 1 || targetLocker > TOTAL_LOCKERS) {
        const error = new Error(
            suggestedLocker === null
                ? `All ${TOTAL_LOCKERS} lockers are currently occupied.`
                : `Locker number must be between 1 and ${TOTAL_LOCKERS}.`
        );
        error.statusCode = suggestedLocker === null ? 409 : 400;
        throw error;
    }

    if (occupiedSet.has(targetLocker)) {
        const error = new Error(
            `Locker #${targetLocker} is already occupied.${suggestedLocker ? ` Try Locker #${suggestedLocker} instead.` : ""}`
        );
        error.statusCode = 409;
        throw error;
    }

    const previousLocker = report.lockerNumber || null;

    if (!report.foundCode) {
        report.foundCode = `FND-${report._id.toString().slice(-6).toUpperCase()}`;
    }
    if (!report.collectionCode) {
        report.collectionCode = generateSixDigitCode();
    }
    report.lockerNumber = targetLocker;
    report.lockerAssignedAt = new Date();
    await report.save();

    if (previousLocker !== targetLocker) {
        await notifyMatchesForLockerPlacement(report);
    }

    const updatedOccupancy = await getLockerOccupancy(report._id);

    return {
        report: formatKioskReport(report),
        occupiedLockers: updatedOccupancy.occupiedLockers,
        suggestedLocker: updatedOccupancy.suggestedLocker,
        totalLockers: TOTAL_LOCKERS,
    };
};

const verifyCollectionAndReleaseLocker = async ({
    identifier,
    confirmationCode,
    actorUserId = null,
    ipAddress = null,
    userAgent = null,
}) => {
    const trimmedIdentifier = String(identifier || "").trim();
    const normalizedCode = String(confirmationCode || "").trim().toUpperCase();

    if (!trimmedIdentifier || !normalizedCode) {
        const error = new Error(
            "Both Found Item ID (or Locker #) and Confirmation Code are required."
        );
        error.statusCode = 400;
        throw error;
    }

    let report = null;
    if (/^\d+$/.test(trimmedIdentifier)) {
        const lockerNum = Number(trimmedIdentifier);
        if (lockerNum < 1 || lockerNum > TOTAL_LOCKERS) {
            const error = new Error(
                `Locker number must be between 1 and ${TOTAL_LOCKERS}.`
            );
            error.statusCode = 400;
            throw error;
        }
        report = await Report.findOne({
            type: "found",
            status: "active",
            lockerNumber: lockerNum,
        })
            .select("+collectionCode")
            .populate("categoryId", "name")
            .populate("locationId", "name building area")
            .populate("userId", "name email");

        if (!report) {
            const error = new Error(
                `No active item is currently stored in Locker #${lockerNum}.`
            );
            error.statusCode = 404;
            throw error;
        }
    } else {
        const resolved = await resolveFoundReportByCode(trimmedIdentifier);
        report = await Report.findById(resolved._id)
            .select("+collectionCode")
            .populate("categoryId", "name")
            .populate("locationId", "name building area")
            .populate("userId", "name email");
    }

    const activeMatches = await Match.find({
        foundReportId: report._id,
        status: { $in: ["potential", "confirmed"] },
    }).populate({
        path: "lostReportId",
        select: "itemName userId status",
        populate: { path: "userId", select: "name email" },
    });

    const matchedByCode = activeMatches.find(
        (m) => m.status === "confirmed" && m.pickupCode && m.pickupCode.toUpperCase() === normalizedCode
    );
    const matchesMasterCode =
        Boolean(report.collectionCode) &&
        report.collectionCode.toUpperCase() === normalizedCode;

    if (!matchedByCode && !matchesMasterCode) {
        const error = new Error(
            "Invalid confirmation code or match not confirmed yet. Confirm the match first to receive your pickup code."
        );
        error.statusCode = 403;
        throw error;
    }

    const freedLocker = report.lockerNumber || null;
    const now = new Date();
    const effectiveFoundCode =
        report.foundCode ||
        `FND-${report._id.toString().slice(-6).toUpperCase()}`;

    report.foundCode = effectiveFoundCode;
    report.collectedFromLocker = freedLocker;
    report.lockerNumber = null;
    report.status = "resolved";
    report.resolvedAt = report.resolvedAt || now;
    report.collectedAt = now;
    await report.save();

    const targetMatch = matchedByCode || activeMatches.find((m) => m.status === "confirmed") || null;

    if (targetMatch) {
        targetMatch.status = "confirmed";
        targetMatch.collectedAt = now;
        await targetMatch.save();

        await Match.updateMany(
            {
                foundReportId: report._id,
                _id: { $ne: targetMatch._id },
                status: "potential",
            },
            { $set: { status: "rejected" } }
        );

        if (targetMatch.lostReportId?._id) {
            await Report.findByIdAndUpdate(targetMatch.lostReportId._id, {
                $set: {
                    status: "resolved",
                    resolvedAt: now,
                },
            });
        }
    }

    const notifications = [];
    if (report.userId?._id) {
        notifications.push({
            userId: report.userId._id,
            type: "report_update",
            title: "Found Item Collected!",
            message: `"${report.itemName}" (${effectiveFoundCode}) was verified as collected${freedLocker ? ` from Shelf / Locker #${freedLocker}` : ""}. Thank you for helping campus!`,
            relatedReportId: report._id,
            relatedMatchId: targetMatch?._id || null,
        });
    }

    const lostOwner = targetMatch?.lostReportId?.userId;
    if (lostOwner?._id) {
        notifications.push({
            userId: lostOwner._id,
            type: "report_update",
            title: "Collection Verified",
            message: `Your pickup of "${report.itemName}" is verified${freedLocker ? ` and Shelf / Locker #${freedLocker} has been released` : ""}.`,
            relatedReportId: targetMatch.lostReportId._id,
            relatedMatchId: targetMatch._id,
        });
    }

    if (notifications.length > 0) {
        await Notification.insertMany(notifications);
    }

    const receiptEmails = [report.userId?.email, lostOwner?.email];
    sendCollectionReceiptEmail(receiptEmails, {
        itemName: report.itemName,
        foundCode: effectiveFoundCode,
        freedLocker,
    }).catch(console.error);

    const auditActorId = actorUserId || lostOwner?._id || report.userId?._id;
    if (auditActorId) {
        await AuditLog.create({
            actorUserId: auditActorId,
            action: "COLLECTION_VERIFIED",
            entityType: "report",
            entityId: report._id,
            details: {
                foundCode: effectiveFoundCode,
                freedLocker,
                matchId: targetMatch?._id || null,
            },
            ipAddress,
            userAgent,
        });
    }

    const occupancy = await getLockerOccupancy();

    return {
        report: formatKioskReport(report),
        freedLocker,
        collectedAt: now,
        occupiedLockers: occupancy.occupiedLockers,
        availableLockersCount: TOTAL_LOCKERS - occupancy.occupiedLockers.length,
        totalLockers: TOTAL_LOCKERS,
    };
};

module.exports = {
    createReport,
    listReports,
    getReportById,
    updateReport,
    deleteReport,
    getKioskFoundReport,
    assignKioskLocker,
    verifyCollectionAndReleaseLocker,
};