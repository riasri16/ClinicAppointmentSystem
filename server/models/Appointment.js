const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
    {
        // Patient Details
        patientName: {
            type: String,
            trim: true
        },

        patientEmail: {
            type: String,
            lowercase: true,
            trim: true
        },

        patientPhone: {
            type: String,
            trim: true
        },

        // Appointment Timing
        startTime: {
            type: Date,
            required: true
        },

        endTime: {
            type: Date,
            required: true
        },

        // Scheduling Provider
        schedulingProvider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Supporting Providers
        supportingProviders: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],

        // Appointment Status
        status: {
            type: String,
            enum: [
                "Available",
                "Requested",
                "Confirmed",
                "Checked In",
                "Completed",
                "No Show",
                "Cancelled"
            ],
            default: "Available"
        },

        // Archive Information
        isArchived: {
            type: Boolean,
            default: false
        },

        // Cancellation Reason
        cancellationReason: {
            type: String,
            default: null
        },

        // History of Changes
        history: [
            {
                action: {
                    type: String,
                    required: true
                },

                performedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },

                details: {
                    type: String
                },

                timestamp: {
                    type: Date,
                    default: Date.now
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

const Appointment = mongoose.model(
    "Appointment",
    appointmentSchema
);

module.exports = Appointment;