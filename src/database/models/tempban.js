const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  expires: { type: Date, required: true, index: true },
  retries: { type: Number, default: 0 },
  retryAt: { type: Number, default: 0, index: true },
  processingUntil: { type: Number, default: 0, index: true },
}, { timestamps: true });

schema.index({ expires: 1, retryAt: 1, processingUntil: 1 });

module.exports = mongoose.models.tempban || mongoose.model("tempban", schema);
