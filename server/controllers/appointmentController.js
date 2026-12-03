
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const Alert = require("../models/Alert");
const mongoose = require("mongoose");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

// Validate MongoDB ObjectId
const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// Add appointment history
const addHistory = (appointment, action, performedBy, details) => {
    appointment.history.push({
        action,
        performedBy,
        details,
        timestamp: new Date()
    });
};

// Validate date
const isValidDate = (date) => {
    return date instanceof Date && !isNaN(date.getTime());
};


// ==========================================
// CREATE APPOINTMENT SLOT
// Provider creates an available time slot
// ==========================================

const createSlot = async (req, res) => {
    try {
        const { startTime, endTime } = req.body;

        // Check required fields
        if (!startTime || !endTime) {
            return res.status(400).json({
                message: "Start time and end time are required"
            });
        }

        // Convert values into Date objects
        const start = new Date(startTime);
        const end = new Date(endTime);

        // Validate dates
        if (!isValidDate(start) || !isValidDate(end)) {
            return res.status(400).json({
                message: "Please provide valid start and end times"
            });
        }

        // End time must be after start time
        if (start >= end) {
            return res.status(400).json({
                message: "End time must be after start time"
            });
        }

        // Check whether provider has overlapping appointments
        const overlappingSlot = await Appointment.findOne({
            schedulingProvider: req.user._id,
            isArchived: false,
            status: { $ne: "Cancelled" },

            startTime: { $lt: end },
            endTime: { $gt: start }
        });

        if (overlappingSlot) {
            return res.status(409).json({
                message: "This time slot overlaps with an existing appointment"
            });
        }

        // Create appointment slot
        const appointment = await Appointment.create({
            startTime: start,
            endTime: end,
            schedulingProvider: req.user._id,
            status: "Available",
            isArchived: false,

            history: [{
                action: "Slot Created",
                performedBy: req.user._id,
                details: "Provider created an appointment slot",
                timestamp: new Date()
            }]
        });

        return res.status(201).json({
            message: "Appointment slot created successfully",
            appointment
        });

    } catch (error) {
        console.error("Create Slot Error:", error);

        return res.status(500).json({
            message: "Failed to create appointment slot"
        });
    }
};

// ==========================================
// BOOK APPOINTMENT
// Front Desk books an available appointment
// ==========================================

const bookAppointment = async (req, res) => {
    try {
        const {
            patientName,
            patientEmail,
            patientPhone
        } = req.body;

        // Check required patient details
        if (
            typeof patientName !== "string" ||
            typeof patientEmail !== "string" ||
            typeof patientPhone !== "string" ||
            !patientName.trim() ||
            !patientEmail.trim() ||
            !patientPhone.trim()
        ) {
            return res.status(400).json({
                message: "Patient name, email and phone are required"
            });
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(patientEmail.trim())) {
            return res.status(400).json({
                message: "Please enter a valid patient email"
            });
        }

        // Validate appointment ID
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Atomically book only an available, non-archived slot.
        // This prevents two users from booking the same slot.
        const appointment = await Appointment.findOneAndUpdate(
            {
                _id: id,
                status: "Available",
                isArchived: false
            },
            {
                $set: {
                    patientName: patientName.trim(),
                    patientEmail: patientEmail.trim().toLowerCase(),
                    patientPhone: patientPhone.trim(),
                    status: "Requested"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        // Slot may not exist or may already be booked
        if (!appointment) {
            return res.status(404).json({
                message: "Appointment slot not available"
            });
        }

        // Record booking history
        addHistory(
            appointment,
            "Appointment Requested",
            req.user._id,
            "Front Desk booked an appointment for the patient"
        );

        await appointment.save();

        // Create appointment reminder alert
        const remindAt = new Date(
            appointment.startTime.getTime() - 24 * 60 * 60 * 1000
        );

        await Alert.findOneAndUpdate(
            {
                appointment: appointment._id
            },
            {
                $set: {
                    appointment: appointment._id,
                    message: `Appointment reminder for ${appointment.patientName}`,
                    remindAt,
                    isDismissed: false,
                    dismissedBy: null,
                    dismissedAt: null
                }
            },
            {
                upsert: true,
                new: true,
                runValidators: true
            }
        );

        return res.status(200).json({
            message: "Appointment booked successfully and sent for confirmation",
            appointment
        });

    } catch (error) {
        console.error("Book Appointment Error:", error);

        return res.status(500).json({
            message: "Failed to book appointment"
        });
    }
};


// ==========================================
// CONFIRM APPOINTMENT
// Front Desk confirms a requested appointment
// ==========================================

const confirmAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only requested appointments can be confirmed
        if (appointment.status !== "Requested") {
            return res.status(400).json({
                message: "Only requested appointments can be confirmed"
            });
        }

        // Update appointment status
        appointment.status = "Confirmed";

        // Record history
        addHistory(
            appointment,
            "Appointment Confirmed",
            req.user._id,
            "Front Desk confirmed the appointment"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Appointment confirmed successfully",
            appointment
        });

    } catch (error) {
        console.error("Confirm Appointment Error:", error);

        return res.status(500).json({
            message: "Failed to confirm appointment"
        });
    }
};

// ==========================================
// CHECK IN APPOINTMENT
// Front Desk checks in the patient
// ==========================================

const checkInAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only confirmed appointments can be checked in
        if (appointment.status !== "Confirmed") {
            return res.status(400).json({
                message: "Only confirmed appointments can be checked in"
            });
        }

        // Update status
        appointment.status = "Checked In";

        // Add history
        addHistory(
            appointment,
            "Patient Checked In",
            req.user._id,
            "Front Desk checked in the patient"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Patient checked in successfully",
            appointment
        });

    } catch (error) {
        console.error("Check In Error:", error);

        return res.status(500).json({
            message: "Failed to check in patient"
        });
    }
};


// ==========================================
// COMPLETE APPOINTMENT
// Provider completes the appointment
// ==========================================

const completeAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only checked-in appointments can be completed
        if (appointment.status !== "Checked In") {
            return res.status(400).json({
                message: "Only checked-in appointments can be completed"
            });
        }

        // Provider must belong to the appointment care team
        const providerId = req.user._id.toString();

        const isCareTeamMember =
            appointment.schedulingProvider.toString() === providerId ||
            appointment.supportingProviders.some(
                provider => provider.toString() === providerId
            );

        if (!isCareTeamMember) {
            return res.status(403).json({
                message: "You are not part of this appointment's care team"
            });
        }

        // Update appointment status
        appointment.status = "Completed";

        // Add history
        addHistory(
            appointment,
            "Appointment Completed",
            req.user._id,
            "Provider completed the appointment"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Appointment completed successfully",
            appointment
        });

    } catch (error) {
        console.error("Complete Appointment Error:", error);

        return res.status(500).json({
            message: "Failed to complete appointment"
        });
    }
};


// ==========================================
// MARK APPOINTMENT AS NO SHOW
// Front Desk marks patient as absent
// ==========================================

const markNoShow = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only confirmed appointments can be marked as no-show
        if (appointment.status !== "Confirmed") {
            return res.status(400).json({
                message: "Only confirmed appointments can be marked as no-show"
            });
        }

        // Appointment time must have started
        if (new Date() < appointment.startTime) {
            return res.status(400).json({
                message: "Appointment cannot be marked as no-show before its start time"
            });
        }

        // Update status
        appointment.status = "No Show";

        // Add history
        addHistory(
            appointment,
            "Marked as No Show",
            req.user._id,
            "Patient did not attend the appointment"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Appointment marked as no-show",
            appointment
        });

    } catch (error) {
        console.error("Mark No Show Error:", error);

        return res.status(500).json({
            message: "Failed to mark appointment as no-show"
        });
    }
};


// ==========================================
// CANCEL APPOINTMENT
// Front Desk cancels an appointment
// ==========================================

const cancelAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Validate cancellation reason
        if (
            typeof reason !== "string" ||
            !reason.trim()
        ) {
            return res.status(400).json({
                message: "Cancellation reason is required"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only requested or confirmed appointments can be cancelled
        if (
            !["Requested", "Confirmed"].includes(appointment.status)
        ) {
            return res.status(400).json({
                message: "Only requested or confirmed appointments can be cancelled"
            });
        }

        // Update appointment
        appointment.status = "Cancelled";
        appointment.cancellationReason = reason.trim();

        // Add history
        addHistory(
            appointment,
            "Appointment Cancelled",
            req.user._id,
            `Cancellation reason: ${reason.trim()}`
        );

        await appointment.save();

        // Dismiss any pending reminder for this appointment
        await Alert.updateMany(
            {
                appointment: appointment._id
            },
            {
                $set: {
                    isDismissed: true,
                    dismissedBy: req.user._id,
                    dismissedAt: new Date()
                }
            }
        );

        return res.status(200).json({
            message: "Appointment cancelled successfully",
            appointment
        });

    } catch (error) {
        console.error("Cancel Appointment Error:", error);

        return res.status(500).json({
            message: "Failed to cancel appointment"
        });
    }
};

// ==========================================
// EDIT APPOINTMENT SLOT
// Provider can edit an available slot
// ==========================================

const editSlot = async (req, res) => {
    try {
        const { id } = req.params;
        const { startTime, endTime } = req.body;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Check required fields
        if (!startTime || !endTime) {
            return res.status(400).json({
                message: "Start time and end time are required"
            });
        }

        // Convert dates
        const start = new Date(startTime);
        const end = new Date(endTime);

        // Validate dates
        if (
            isNaN(start.getTime()) ||
            isNaN(end.getTime())
        ) {
            return res.status(400).json({
                message: "Please provide valid dates"
            });
        }

        if (start >= end) {
            return res.status(400).json({
                message: "End time must be after start time"
            });
        }

        // Find slot
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment slot not found"
            });
        }

        // Only available slots can be edited
        if (appointment.status !== "Available") {
            return res.status(400).json({
                message: "Only available slots can be edited"
            });
        }

        // Only scheduling provider can edit the slot
        if (
            appointment.schedulingProvider.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You can only edit your own appointment slots"
            });
        }

        // Check overlapping slots, excluding current slot
        const overlappingSlot = await Appointment.findOne({
            _id: { $ne: id },
            schedulingProvider: req.user._id,
            isArchived: false,
            status: { $ne: "Cancelled" },
            startTime: { $lt: end },
            endTime: { $gt: start }
        });

        if (overlappingSlot) {
            return res.status(409).json({
                message: "This time slot overlaps with another appointment"
            });
        }

        // Update slot timing
        appointment.startTime = start;
        appointment.endTime = end;

        // Add history
        addHistory(
            appointment,
            "Slot Updated",
            req.user._id,
            "Provider updated appointment slot timing"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Appointment slot updated successfully",
            appointment
        });

    } catch (error) {
        console.error("Edit Slot Error:", error);

        return res.status(500).json({
            message: "Failed to update appointment slot"
        });
    }
};


// ==========================================
// ARCHIVE APPOINTMENT SLOT
// Provider archives an available slot
// ==========================================

const archiveSlot = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment slot not found"
            });
        }

        // Check whether already archived
        if (appointment.isArchived) {
            return res.status(400).json({
                message: "Appointment slot is already archived"
            });
        }

        // Only available slots can be archived
        if (appointment.status !== "Available") {
            return res.status(400).json({
                message: "Only available slots can be archived"
            });
        }

        // Only owner can archive
        if (
            appointment.schedulingProvider.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You can only archive your own slots"
            });
        }

        appointment.isArchived = true;

        // Add history
        addHistory(
            appointment,
            "Slot Archived",
            req.user._id,
            "Provider archived the appointment slot"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Appointment slot archived successfully",
            appointment
        });

    } catch (error) {
        console.error("Archive Slot Error:", error);

        return res.status(500).json({
            message: "Failed to archive appointment slot"
        });
    }
};


// ==========================================
// RESTORE APPOINTMENT SLOT
// Provider restores an archived slot
// ==========================================

const restoreSlot = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment slot not found"
            });
        }

        // Check whether slot is archived
        if (!appointment.isArchived) {
            return res.status(400).json({
                message: "Appointment slot is not archived"
            });
        }

        // Only available slots can be restored
        if (appointment.status !== "Available") {
            return res.status(400).json({
                message: "Only available slots can be restored"
            });
        }

        // Only owner can restore
        if (
            appointment.schedulingProvider.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You can only restore your own slots"
            });
        }

        // Check for overlapping appointments
        const overlappingSlot = await Appointment.findOne({
            _id: { $ne: id },
            schedulingProvider: req.user._id,
            isArchived: false,
            status: { $ne: "Cancelled" },
            startTime: { $lt: appointment.endTime },
            endTime: { $gt: appointment.startTime }
        });

        if (overlappingSlot) {
            return res.status(409).json({
                message: "Cannot restore slot because it overlaps with another appointment"
            });
        }

        appointment.isArchived = false;

        // Add history
        addHistory(
            appointment,
            "Slot Restored",
            req.user._id,
            "Provider restored the archived appointment slot"
        );

        await appointment.save();

        return res.status(200).json({
            message: "Appointment slot restored successfully",
            appointment
        });

    } catch (error) {
        console.error("Restore Slot Error:", error);

        return res.status(500).json({
            message: "Failed to restore appointment slot"
        });
    }
};


// ==========================================
// ADD SUPPORTING PROVIDER
// Scheduling provider adds another provider
// ==========================================

const addSupportingProvider = async (req, res) => {
    try {
        const { id } = req.params;
        const { providerId } = req.body;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Validate provider ID
        if (!providerId || !isValidId(providerId)) {
            return res.status(400).json({
                message: "Valid provider ID is required"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only scheduling provider can manage supporting providers
        if (
            appointment.schedulingProvider.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Only the scheduling provider can manage supporting providers"
            });
        }

        // Find selected user
        const provider = await User.findById(providerId);

        if (!provider || provider.role !== "provider") {
            return res.status(404).json({
                message: "Provider not found"
            });
        }

        // Prevent adding scheduling provider again
        if (
            appointment.schedulingProvider.toString() ===
            providerId.toString()
        ) {
            return res.status(400).json({
                message: "Scheduling provider is already assigned"
            });
        }

        // Check whether already added
        const alreadyAdded = appointment.supportingProviders.some(
            id => id.toString() === providerId.toString()
        );

        if (alreadyAdded) {
            return res.status(409).json({
                message: "Provider is already assigned to this appointment"
            });
        }

        appointment.supportingProviders.push(providerId);

        // Add history
        addHistory(
            appointment,
            "Supporting Provider Added",
            req.user._id,
            `Supporting provider ${provider.name} was added`
        );

        await appointment.save();

        return res.status(200).json({
            message: "Supporting provider added successfully",
            appointment
        });

    } catch (error) {
        console.error("Add Supporting Provider Error:", error);

        return res.status(500).json({
            message: "Failed to add supporting provider"
        });
    }
};


// ==========================================
// REMOVE SUPPORTING PROVIDER
// Scheduling provider removes another provider
// ==========================================

const removeSupportingProvider = async (req, res) => {
    try {
        const { id } = req.params;
        const { providerId } = req.body;

        // Validate appointment ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Validate provider ID
        if (!providerId || !isValidId(providerId)) {
            return res.status(400).json({
                message: "Valid provider ID is required"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(id);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Only scheduling provider can manage supporting providers
        if (
            appointment.schedulingProvider.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Only the scheduling provider can manage supporting providers"
            });
        }

        // Check whether provider is assigned
        const providerExists = appointment.supportingProviders.some(
            id => id.toString() === providerId.toString()
        );

        if (!providerExists) {
            return res.status(404).json({
                message: "Supporting provider is not assigned to this appointment"
            });
        }

        // Remove supporting provider
        appointment.supportingProviders =
            appointment.supportingProviders.filter(
                id => id.toString() !== providerId.toString()
            );

        // Add history
        addHistory(
            appointment,
            "Supporting Provider Removed",
            req.user._id,
            `Supporting provider ${providerId} was removed`
        );

        await appointment.save();

        return res.status(200).json({
            message: "Supporting provider removed successfully",
            appointment
        });

    } catch (error) {
        console.error("Remove Supporting Provider Error:", error);

        return res.status(500).json({
            message: "Failed to remove supporting provider"
        });
    }
};

// ==========================================
// GET PROVIDER APPOINTMENTS
// Get appointments where logged-in provider
// is scheduling or supporting provider
// ==========================================

const getProviderAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({
            isArchived: false,
            $or: [
                { schedulingProvider: req.user._id },
                { supportingProviders: req.user._id }
            ]
        })
            .populate("schedulingProvider", "name email")
            .populate("supportingProviders", "name email")
            .sort({ startTime: 1 });

        return res.status(200).json({
            count: appointments.length,
            appointments
        });

    } catch (error) {
        console.error("Get Provider Appointments Error:", error);

        return res.status(500).json({
            message: "Failed to fetch provider appointments"
        });
    }
};


// ==========================================
// GET ALL APPOINTMENTS
// Search, filter, sort and paginate
// Front desk can view all appointments
// ==========================================

const getAllAppointments = async (req, res) => {
    try {
        const {
            search,
            status,
            providerId,
            startDate,
            endDate,
            page = 1,
            limit = 10,
            sortBy = "startTime",
            order = "asc"
        } = req.query;

        // Base filter: exclude archived appointments
        const filter = {
            isArchived: false
        };

        // Search by patient name
        if (search) {
            const safeSearch = String(search).replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.patientName = {
                $regex: safeSearch,
                $options: "i"
            };
        }

        // Validate and filter by status
        const allowedStatuses = [
            "Available",
            "Requested",
            "Confirmed",
            "Checked In",
            "Completed",
            "No Show",
            "Cancelled"
        ];

        if (status) {
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid appointment status"
                });
            }

            filter.status = status;
        }

        // Validate and filter by provider
        if (providerId) {
            if (!isValidId(providerId)) {
                return res.status(400).json({
                    message: "Invalid provider ID"
                });
            }

            filter.$or = [
                { schedulingProvider: providerId },
                { supportingProviders: providerId }
            ];
        }

        // Filter by date range
        if (startDate || endDate) {
            filter.startTime = {};

            if (startDate) {
                const parsedStartDate = new Date(startDate);

                if (isNaN(parsedStartDate.getTime())) {
                    return res.status(400).json({
                        message: "Invalid startDate"
                    });
                }

                filter.startTime.$gte = parsedStartDate;
            }

            if (endDate) {
                const parsedEndDate = new Date(endDate);

                if (isNaN(parsedEndDate.getTime())) {
                    return res.status(400).json({
                        message: "Invalid endDate"
                    });
                }

                filter.startTime.$lte = parsedEndDate;
            }

            if (
                filter.startTime.$gte &&
                filter.startTime.$lte &&
                filter.startTime.$gte > filter.startTime.$lte
            ) {
                return res.status(400).json({
                    message: "startDate cannot be after endDate"
                });
            }
        }

        // Validate pagination values
        const requestedPage = Number(page);
        const requestedLimit = Number(limit);

        if (
            !Number.isInteger(requestedPage) ||
            requestedPage < 1 ||
            !Number.isInteger(requestedLimit) ||
            requestedLimit < 1
        ) {
            return res.status(400).json({
                message: "page and limit must be positive integers"
            });
        }

        const pageNumber = requestedPage;
        const pageLimit = Math.min(100, requestedLimit);

        // Allow only supported sorting fields
        const allowedSortFields = [
            "startTime",
            "endTime",
            "patientName",
            "createdAt"
        ];

        const sortField = allowedSortFields.includes(sortBy)
            ? sortBy
            : "startTime";

        const sortOrder = order === "desc" ? -1 : 1;

        // Get total matching appointments
        const total = await Appointment.countDocuments(filter);

        // Fetch current page
        const appointments = await Appointment.find(filter)
            .populate("schedulingProvider", "name email")
            .populate("supportingProviders", "name email")
            .sort({ [sortField]: sortOrder })
            .skip((pageNumber - 1) * pageLimit)
            .limit(pageLimit);

        return res.status(200).json({
            total,
            page: pageNumber,
            limit: pageLimit,
            totalPages: Math.ceil(total / pageLimit),
            appointments
        });

    } catch (error) {
        console.error("Get All Appointments Error:", error);

        return res.status(500).json({
            message: "Failed to fetch appointments"
        });
    }
};


// ==========================================
// CREATE BULK AVAILABILITY
// Provider can create multiple slots
// for selected weekdays and date range
// ==========================================

const createBulkAvailability = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            startTime,
            endTime,
            weekdays
        } = req.body;

        // Check required fields
        if (
            !startDate ||
            !endDate ||
            !startTime ||
            !endTime ||
            !Array.isArray(weekdays) ||
            weekdays.length === 0
        ) {
            return res.status(400).json({
                message: "Please provide all required fields"
            });
        }

        // Validate date format
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;

        if (
            !datePattern.test(startDate) ||
            !datePattern.test(endDate)
        ) {
            return res.status(400).json({
                message: "Dates must be in YYYY-MM-DD format"
            });
        }

        const start = new Date(`${startDate}T00:00:00`);
        const end = new Date(`${endDate}T00:00:00`);

        // Validate actual dates
        if (
            isNaN(start.getTime()) ||
            isNaN(end.getTime()) ||
            start.toISOString().slice(0, 10) !== startDate ||
            end.toISOString().slice(0, 10) !== endDate ||
            start > end
        ) {
            return res.status(400).json({
                message: "Please provide a valid date range"
            });
        }

        // Validate time format and actual hour/minute values
        const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

        if (
            !timePattern.test(startTime) ||
            !timePattern.test(endTime) ||
            startTime >= endTime
        ) {
            return res.status(400).json({
                message: "Please provide valid start and end times"
            });
        }

        // Weekdays: Sunday = 0, Monday = 1 ... Saturday = 6
        if (
            weekdays.some(
                day =>
                    !Number.isInteger(day) ||
                    day < 0 ||
                    day > 6
            ) ||
            new Set(weekdays).size !== weekdays.length
        ) {
            return res.status(400).json({
                message: "Weekdays must be unique numbers between 0 and 6"
            });
        }

        const created = [];
        const skipped = [];

        const [sh, sm] = startTime.split(":").map(Number);
        const [eh, em] = endTime.split(":").map(Number);

        // Generate slots for selected weekdays
        for (
            let date = new Date(start);
            date <= end;
            date.setDate(date.getDate() + 1)
        ) {
            // Skip days not selected by provider
            if (!weekdays.includes(date.getDay())) {
                continue;
            }

            const slotStart = new Date(date);
            const slotEnd = new Date(date);

            slotStart.setHours(sh, sm, 0, 0);
            slotEnd.setHours(eh, em, 0, 0);

            // Check for overlapping slots
            const collision = await Appointment.findOne({
                isArchived: false,
                schedulingProvider: req.user._id,
                status: { $ne: "Cancelled" },
                startTime: { $lt: slotEnd },
                endTime: { $gt: slotStart }
            });

            if (collision) {
                skipped.push({
                    date: slotStart,
                    reason: "Time slot collision"
                });

                continue;
            }

            // Create available slot
            const slot = await Appointment.create({
                startTime: slotStart,
                endTime: slotEnd,
                schedulingProvider: req.user._id,
                status: "Available",
                history: [
                    {
                        action: "Slot Created",
                        performedBy: req.user._id,
                        details: "Provider created a slot through bulk availability",
                        timestamp: new Date()
                    }
                ]
            });

            created.push(slot);
        }

        return res.status(201).json({
            message: "Bulk availability processed",
            createdCount: created.length,
            skippedCount: skipped.length,
            created,
            skipped
        });

    } catch (error) {
        console.error("Bulk Availability Error:", error);

        return res.status(500).json({
            message: "Failed to create bulk availability"
        });
    }
};


// ==========================================
// GET DASHBOARD
// Provides appointment statistics
// for the front desk dashboard
// ==========================================

const getDashboard = async (req, res) => {
    try {
        const now = new Date();

        // Today's date range
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);

        const todayEnd = new Date(todayStart);
        todayEnd.setDate(todayEnd.getDate() + 1);

        // Start of current week (Monday)
        const weekStart = new Date(todayStart);
        const day = weekStart.getDay();

        weekStart.setDate(
            weekStart.getDate() - (day === 0 ? 6 : day - 1)
        );

        // Fetch dashboard statistics
        const [
            todayAppointments,
            checkedIn,
            noShowsThisWeek,
            upcomingConfirmed,
            statusBreakdown,
            providerBreakdown
        ] = await Promise.all([
            // Total appointments scheduled today
            Appointment.countDocuments({
                isArchived: false,
                startTime: {
                    $gte: todayStart,
                    $lt: todayEnd
                }
            }),

            // Patients checked in today
            Appointment.countDocuments({
                isArchived: false,
                status: "Checked In",
                startTime: {
                    $gte: todayStart,
                    $lt: todayEnd
                }
            }),

            // No-shows this week
            Appointment.countDocuments({
                isArchived: false,
                status: "No Show",
                startTime: {
                    $gte: weekStart,
                    $lt: todayEnd
                }
            }),

            // Future confirmed appointments
            Appointment.countDocuments({
                isArchived: false,
                status: "Confirmed",
                startTime: {
                    $gte: now
                }
            }),

            // Count appointments by status
            Appointment.aggregate([
                {
                    $match: {
                        isArchived: false
                    }
                },
                {
                    $group: {
                        _id: "$status",
                        count: {
                            $sum: 1
                        }
                    }
                }
            ]),

            // Count appointments by scheduling provider
            Appointment.aggregate([
                {
                    $match: {
                        isArchived: false
                    }
                },
                {
                    $group: {
                        _id: "$schedulingProvider",
                        count: {
                            $sum: 1
                        }
                    }
                }
            ])
        ]);

        // Find provider names for dashboard
        const providerIds = providerBreakdown.map(
            item => item._id
        );

        const providers = await User.find({
            _id: {
                $in: providerIds
            }
        }).select("name");

        const providerCounts = providerBreakdown.map(item => {
            const provider = providers.find(
                p => p._id.toString() === item._id.toString()
            );

            return {
                providerName: provider ? provider.name : "Unknown",
                count: item.count
            };
        });

        // Calculate no-show statistics for the last 8 weeks
        const weeklyNoShowRate = [];

        for (let i = 7; i >= 0; i--) {
            const weekStartDate = new Date(weekStart);

            weekStartDate.setDate(
                weekStartDate.getDate() - (i * 7)
            );

            const weekEndDate = new Date(weekStartDate);
            weekEndDate.setDate(weekEndDate.getDate() + 7);

            const total = await Appointment.countDocuments({
                isArchived: false,
                startTime: {
                    $gte: weekStartDate,
                    $lt: weekEndDate
                }
            });

            const noShows = await Appointment.countDocuments({
                isArchived: false,
                status: "No Show",
                startTime: {
                    $gte: weekStartDate,
                    $lt: weekEndDate
                }
            });

            weeklyNoShowRate.push({
                week: weekStartDate.toISOString().slice(0, 10),
                totalAppointments: total,
                noShows,
                noShowRate: total
                    ? Number(((noShows / total) * 100).toFixed(2))
                    : 0
            });
        }

        return res.status(200).json({
            todayAppointments,
            checkedIn,
            noShowsThisWeek,
            upcomingConfirmed,
            statusBreakdown,
            providerBreakdown: providerCounts,
            weeklyNoShowRate
        });

    } catch (error) {
        console.error("Dashboard Error:", error);

        return res.status(500).json({
            message: "Failed to load dashboard"
        });
    }
};


// ==========================================
// EXPORT DAILY APPOINTMENTS AS CSV
// Front desk can download appointments
// for a selected date
// ==========================================

const exportDailyAppointments = async (req, res) => {
    try {
        const { date } = req.query;

        // Validate date format
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                message: "Please provide date in YYYY-MM-DD format"
            });
        }

        const start = new Date(`${date}T00:00:00`);

        if (
            isNaN(start.getTime()) ||
            start.toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                message: "Please provide a valid date in YYYY-MM-DD format"
            });
        }

        const end = new Date(start);
        end.setDate(end.getDate() + 1);

        // Fetch appointments for selected date
        const appointments = await Appointment.find({
            isArchived: false,
            startTime: {
                $gte: start,
                $lt: end
            }
        })
            .populate("schedulingProvider", "name")
            .sort({ startTime: 1 });

        // Escape CSV values safely
        const escapeCSV = value => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
        };

        // CSV header and rows
        const rows = [
            [
                "Patient Name",
                "Patient Email",
                "Patient Phone",
                "Start Time",
                "End Time",
                "Provider",
                "Status"
            ],
            ...appointments.map(a => [
                a.patientName || "",
                a.patientEmail || "",
                a.patientPhone || "",
                a.startTime.toISOString(),
                a.endTime.toISOString(),
                a.schedulingProvider?.name || "",
                a.status
            ])
        ];

        const csv = rows
            .map(row => row.map(escapeCSV).join(","))
            .join("\n");

        // Set download headers
        res.setHeader("Content-Type", "text/csv");

        res.setHeader(
            "Content-Disposition",
            `attachment; filename=appointments-${date}.csv`
        );

        return res.status(200).send(csv);

    } catch (error) {
        console.error("Export Appointments Error:", error);

        return res.status(500).json({
            message: "Failed to export appointments"
        });
    }
};


// ==========================================
// GET UNCONFIRMED ALERTS
// Fetch reminders for appointments
// waiting for front-desk confirmation
// ==========================================

const getAlerts = async (req, res) => {
    try {
        const now = new Date();

        // Find alerts whose reminder time has arrived
        const alerts = await Alert.find({
            remindAt: {
                $lte: now
            }
        })
            .populate({
                path: "appointment",
                match: {
                    status: "Requested",
                    isArchived: false
                }
            })
            .sort({ remindAt: 1 });

        const visibleAlerts = [];

        for (const alert of alerts) {
            // Ignore alerts for appointments that are no longer requested
            if (!alert.appointment) {
                continue;
            }

            // Reactivate dismissed alerts when reminder time arrives
            if (alert.isDismissed) {
                alert.isDismissed = false;
                alert.dismissedBy = null;
                alert.dismissedAt = null;

                await alert.save();
            }

            visibleAlerts.push(alert);
        }

        return res.status(200).json({
            count: visibleAlerts.length,
            alerts: visibleAlerts
        });

    } catch (error) {
        console.error("Get Alerts Error:", error);

        return res.status(500).json({
            message: "Failed to fetch alerts"
        });
    }
};


// ==========================================
// DISMISS ALERT
// Front desk can dismiss an alert
// It will be shown again one hour before
// the appointment if still unconfirmed
// ==========================================

const dismissAlert = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate alert ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid alert ID"
            });
        }

        // Find alert and its appointment
        const alert = await Alert.findById(id)
            .populate("appointment");

        if (!alert || !alert.appointment) {
            return res.status(404).json({
                message: "Alert not found"
            });
        }

        // Only requested appointments can have this alert dismissed
        if (
            alert.appointment.status !== "Requested" ||
            alert.appointment.isArchived
        ) {
            return res.status(400).json({
                message: "This appointment is no longer awaiting confirmation"
            });
        }

        alert.isDismissed = true;
        alert.dismissedBy = req.user._id;
        alert.dismissedAt = new Date();

        // Show alert again one hour before appointment
        alert.remindAt = new Date(
            alert.appointment.startTime.getTime() - 60 * 60 * 1000
        );

        await alert.save();

        return res.status(200).json({
            message: "Alert dismissed successfully",
            alert
        });

    } catch (error) {
        console.error("Dismiss Alert Error:", error);

        return res.status(500).json({
            message: "Failed to dismiss alert"
        });
    }
};


// ==========================================
// EXPORT ALL CONTROLLERS
// Keep this at the very bottom of the file
// ==========================================

module.exports = {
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
};
