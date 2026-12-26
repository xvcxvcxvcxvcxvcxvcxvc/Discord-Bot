const mongoose = require("mongoose");

const Schema = new mongoose.Schema({
  User: { type: String, required: true, unique: true, index: true },
  Username: { type: String, default: "Unknown" },
  NoticeSentAt: { type: Date, default: null },
  LastMessageAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("dmContacts", Schema);
