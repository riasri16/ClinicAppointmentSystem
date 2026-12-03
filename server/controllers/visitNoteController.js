
const mongoose = require("mongoose");

const VisitNote = require("../models/VisitNote");
const Appointment = require("../models/Appointment");


// ==========================================
// HELPER FUNCTION
// Validate MongoDB ObjectId
// ==========================================

const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};


// ==========================================
// HELPER FUNCTION
// Check whether provider belongs to care team
// ==========================================

const isCareTeamMember = (appointment, providerId) => {

    const currentProviderId = providerId.toString();

    // Check main scheduling provider
    const isMainProvider =
        appointment.schedulingProvider.toString() === currentProviderId;

    // Check supporting providers
    const isSupportingProvider =
        appointment.supportingProviders.some(
            id => id.toString() === currentProviderId
        );

    return isMainProvider || isSupportingProvider;
};


// ==========================================
// CREATE VISIT NOTE
// Provider can create one note after completion
// ==========================================

const createVisitNote = async (req, res) => {
    try {

        const { appointmentId, notes } = req.body;

        // Check required fields
        if (!appointmentId || !notes) {
            return res.status(400).json({
                message: "Appointment ID and notes are required"
            });
        }

        // Validate appointment ID
        if (!isValidId(appointmentId)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Validate notes
        if (
            typeof notes !== "string" ||
            !notes.trim()
        ) {
            return res.status(400).json({
                message: "Visit notes cannot be empty"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(appointmentId);

        // Check appointment exists
        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Note can only be created after appointment completion
        if (appointment.status !== "Completed") {
            return res.status(400).json({
                message: "Visit note can only be created after appointment completion"
            });
        }

        // Check whether provider belongs to appointment care team
        const providerId = req.user._id;

        if (!isCareTeamMember(appointment, providerId)) {
            return res.status(403).json({
                message: "You are not part of this appointment's care team"
            });
        }

        // Check whether a note already exists
        const existingNote = await VisitNote.findOne({
            appointment: appointmentId
        });

        if (existingNote) {
            return res.status(409).json({
                message: "A visit note already exists for this appointment"
            });
        }

        // Create visit note
        const visitNote = await VisitNote.create({
            appointment: appointmentId,
            provider: providerId,
            notes: notes.trim()
        });

        return res.status(201).json({
            message: "Visit note created successfully",
            visitNote
        });

    } catch (error) {

        // Handle duplicate note creation
        // The unique appointment field prevents duplicate notes
        if (error.code === 11000) {
            return res.status(409).json({
                message: "A visit note already exists for this appointment"
            });
        }

        console.error("Create Visit Note Error:", error);

        return res.status(500).json({
            message: "Failed to create visit note"
        });
    }
};


// ==========================================
// UPDATE VISIT NOTE
// Only the note creator can edit it
// ==========================================

const updateVisitNote = async (req, res) => {
    try {

        const { notes } = req.body;
        const { id } = req.params;

        // Validate visit note ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid visit note ID"
            });
        }

        // Validate notes
        if (
            typeof notes !== "string" ||
            !notes.trim()
        ) {
            return res.status(400).json({
                message: "Visit notes cannot be empty"
            });
        }

        // Find visit note
        const visitNote = await VisitNote.findById(id);

        if (!visitNote) {
            return res.status(404).json({
                message: "Visit note not found"
            });
        }

        // Only note creator can update it
        if (
            visitNote.provider.toString() !==
            req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You can only edit your own visit notes"
            });
        }

        // Update notes
        visitNote.notes = notes.trim();

        await visitNote.save();

        return res.status(200).json({
            message: "Visit note updated successfully",
            visitNote
        });

    } catch (error) {

        console.error("Update Visit Note Error:", error);

        return res.status(500).json({
            message: "Failed to update visit note"
        });
    }
};


// ==========================================
// GET VISIT NOTE
// Only appointment care-team providers
// can view the visit note
// ==========================================

const getVisitNote = async (req, res) => {
    try {

        const { appointmentId } = req.params;

        // Validate appointment ID
        if (!isValidId(appointmentId)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Find appointment
        const appointment = await Appointment.findById(appointmentId);

        if (!appointment || appointment.isArchived) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Check provider care-team membership
        if (!isCareTeamMember(appointment, req.user._id)) {
            return res.status(403).json({
                message: "You are not part of this appointment's care team"
            });
        }

        // Find visit note
        const visitNote = await VisitNote.findOne({
            appointment: appointmentId
        }).populate("provider", "name email");

        if (!visitNote) {
            return res.status(404).json({
                message: "Visit note not found"
            });
        }

        return res.status(200).json({
            message: "Visit note fetched successfully",
            visitNote
        });

    } catch (error) {

        console.error("Get Visit Note Error:", error);

        return res.status(500).json({
            message: "Failed to fetch visit note"
        });
    }
};


// ==========================================
// EXPORT FUNCTIONS
// ==========================================

module.exports = {
    createVisitNote,
    updateVisitNote,
    getVisitNote
};
