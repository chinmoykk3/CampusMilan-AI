const express = require("express");

const {
    generate,
    rescan,
    getUserMatches,
    getAllMatches,
    reviewMatch,
    verifyMatchCollection,
} = require("./matching.controller");

const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.post(
    "/generate/:reportId",
    authenticate,
    authorize("admin"),
    generate
);

router.post(
    "/rescan",
    authenticate,
    authorize("admin"),
    rescan
);

router.get(
    "/",
    authenticate,
    getUserMatches
);

router.get(
    "/all",
    authenticate,
    authorize("admin"),
    getAllMatches
);

router.patch(
    "/:id",
    authenticate,
    reviewMatch
);

router.post(
    "/:id/verify-collection",
    authenticate,
    verifyMatchCollection
);

module.exports = router;