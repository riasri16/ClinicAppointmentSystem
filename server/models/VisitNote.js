const mongoose = require("mongoose");

const visitNoteSchema = new mongoose.Schema(
    {
        // Link to Appointment
        appointment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            required: true,
            unique: true
        },

        // Provider who wrote the note
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Visit Details
        notes: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const VisitNote = mongoose.model("VisitNote", visitNoteSchema);

module.exports = VisitNote;