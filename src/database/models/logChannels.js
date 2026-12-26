const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  Guild: { type: String, required: true },
  Channel: { type: String, required: true },
});

schema.index({ Guild: 1 });

module.exports = mongoose.models.logChannels || mongoose.model("logChannels", schema);
