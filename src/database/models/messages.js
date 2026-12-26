const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  Guild: { type: String, required: true },
  User: { type: String, required: true },
  Messages: { type: Number, default: 0 },
});

schema.index({ Guild: 1, User: 1 });

module.exports = mongoose.models.messages || mongoose.model("messages", schema);
