const express = require("express");
const router = express.Router();

const {
    createSlot,
    bookAppointment,
    confirmAppointment,
    checkInAppointment,
    completeAppointment,
    markNoShow,
    cancelAppointment,
    editSlot,
    archiveSlot,
    restoreSlot,
    addSupportingProvider,
    removeSupportingProvider,
    getProviderAppointments,
    getAllAppointments,
    createBulkAvailability,
    getDashboard,
    exportDailyAppointments,
    getAlerts,
    dismissAlert
} = require("../controllers/appointmentController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// Create appointment slot (Provider only)
router.post(
    "/slots",
    protect,
    authorize("provider"),
    createSlot
);
// Create Bulk Availability (Provider only)
router.post(
    "/bulk-availability",
    protect,
    authorize("provider"),
    createBulkAvailability
);

// Edit appointment slot (Provider only)
router.patch(
    "/slots/:id",
    protect,
    authorize("provider"),
    editSlot
);
// Archive appointment slot (Provider only)
router.patch(
    "/slots/:id/archive",
    protect,
    authorize("provider"),
    archiveSlot
);
// Restore appointment slot (Provider only)
router.patch(
    "/slots/:id/restore",
    protect,
    authorize("provider"),
    restoreSlot
);
// Book an available slot (Front desk only)
router.post(
    "/slots/:id/book",
    protect,
    authorize("frontdesk"),
    bookAppointment
);

// Confirm appointment (Front desk only)
router.patch(
    "/:id/confirm",
    protect,
    authorize("frontdesk"),
    confirmAppointment
);

// Check-in appointment (Front desk only)
router.patch(
    "/:id/check-in",
    protect,
    authorize("frontdesk"),
    checkInAppointment
);
// Complete appointment (Provider only)
router.patch(
    "/:id/complete",
    protect,
    authorize("provider"),
    completeAppointment
);
// Mark appointment as No Show (Front desk only)
router.patch(
    "/:id/no-show",
    protect,
    authorize("frontdesk"),
    markNoShow
);
// Cancel appointment (Front desk only)
router.patch(
    "/:id/cancel",
    protect,
    authorize("frontdesk"),
    cancelAppointment
);
// Add Supporting Provider
router.patch(
    "/:id/supporting-providers/add",
    protect,
    authorize("provider"),
    addSupportingProvider
);
// Remove Supporting Provider
router.patch(
    "/:id/supporting-providers/remove",
    protect,
    authorize("provider"),
    removeSupportingProvider
);
// Get Provider Appointments
router.get(
    "/provider/my-appointments",
    protect,
    authorize("provider"),
    getProviderAppointments
);
// Get all appointments with filters
router.get(
    "/",
    protect,
    authorize("frontdesk"),
    getAllAppointments
);
// Dashboard API (Front Desk)
router.get(
    "/dashboard",
    protect,
    authorize("frontdesk"),
    getDashboard
);

// Export Daily Appointments CSV (Front Desk)
router.get(
    "/export/csv",
    protect,
    authorize("frontdesk"),
    exportDailyAppointments
);

// Get Unconfirmed Alerts (Front Desk)
router.get(
    "/alerts",
    protect,
    authorize("frontdesk"),
    getAlerts
);

// Dismiss Alert (Front Desk)
router.patch(
    "/alerts/:id/dismiss",
    protect,
    authorize("frontdesk"),
    dismissAlert
);
module.exports = router;