const express = require("express");

const {
    create,
    getReports,
    getReport,
    update,
    remove,
    kioskLookup,
    kioskAssignLocker,
    kioskVerifyCollection,
} = require("./report.controller");

const authenticate = require("../middleware/authenticate");
const upload = require("../middleware/upload");

const router = express.Router();

const Report = require("../models/Report"); // Required for manual mongoose query

router.get("/public", async (req, res, next) => {
    try {
        const publicReports = await Report.find({ status: "active" })
            .select("type itemName description identifyingCharacteristics date time images createdAt foundCode lockerNumber")
            .populate("categoryId", "name icon")
            .populate("locationId", "name building area")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();
        res.status(200).json({ success: true, data: publicReports });
    } catch (error) { next(error); }
});

// Lost & Found Room Kiosk endpoints (strictly non-PII active found-item lookup & shelf assignment)
router.get("/kiosk/:code", kioskLookup);
router.post("/kiosk/verify-collection", kioskVerifyCollection);
router.post("/kiosk/:code/assign-locker", kioskAssignLocker);

router.use(authenticate);

// Parse 'image' field for single file uploads
router.post("/", upload.single("image"), create);

router.get("/", getReports);

router.get("/:id", getReport);

router.patch("/:id", update);

router.delete("/:id", remove);

module.exports = router;