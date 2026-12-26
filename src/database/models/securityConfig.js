const mongoose = require("mongoose");

const Schema = new mongoose.Schema({
  Guild: { type: String, required: true, unique: true, index: true },
  AntiNuke: { type: Boolean, default: false },
  AntiNukeThreshold: { type: Number, default: 3, min: 2, max: 10 },
  AntiNukeWindow: { type: Number, default: 10, min: 5, max: 60 },
  SecurityLogChannel: { type: String, default: null },
}, { timestamps: true });

module.exports = mongoose.model("securityConfig", Schema);
