const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
    {
        appointment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            required: true
        },

        message: {
            type: String,
            required: true
        },

        isDismissed: {
            type: Boolean,
            default: false
        },

        dismissedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        dismissedAt: {
            type: Date,
            default: null
        },

        remindAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

const Alert = mongoose.model("Alert", alertSchema);

module.exports = Alert;