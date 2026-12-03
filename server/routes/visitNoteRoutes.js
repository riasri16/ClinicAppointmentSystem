const express = require("express");
const router = express.Router();

const {
    createVisitNote,
    updateVisitNote,
    getVisitNote
} = require("../controllers/visitNoteController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// Create visit note (Provider only)
router.post(
    "/",
    protect,
    authorize("provider"),
    createVisitNote
);

// Update visit note (Provider only)
router.patch(
    "/:id",
    protect,
    authorize("provider"),
    updateVisitNote
);

// Get visit note by appointment ID (Provider only)
router.get(
    "/appointment/:appointmentId",
    protect,
    authorize("provider"),
    getVisitNote
);

module.exports = router;