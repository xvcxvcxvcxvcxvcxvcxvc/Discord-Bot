const mongoose = require("mongoose");

const Schema = new mongoose.Schema({
  Guild: { type: String, required: true, index: true },
  Channel: { type: String, required: true, unique: true },
  Owner: { type: String, default: null },
  CreatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("voiceChannels", Schema);
