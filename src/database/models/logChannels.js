const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  Guild: { type: String, required: true },
  // Channel remains the backwards-compatible default for existing setups.
  Channel: { type: String, required: true },
  MessageChannel: { type: String, default: null },
  VoiceChannel: { type: String, default: null },
  MemberChannel: { type: String, default: null },
});

schema.index({ Guild: 1 }, { unique: true });

module.exports = mongoose.models.logChannels || mongoose.model("logChannels", schema);
