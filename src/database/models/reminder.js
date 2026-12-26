const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    User: { type: String, required: true, index: true },
    Text: { type: String, required: true, maxlength: 1500 },
    endTime: { type: Number, required: true, index: true },
    Attempts: { type: Number, default: 0 },
    NextAttemptAt: { type: Number, default: 0 },
  },
  { timestamps: true },
);

reminderSchema.index({ endTime: 1, NextAttemptAt: 1 });

module.exports = mongoose.models.reminder || mongoose.model("reminder", reminderSchema);
