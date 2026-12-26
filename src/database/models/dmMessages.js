const mongoose = require("mongoose");

const Schema = new mongoose.Schema({
  User: { type: String, required: true, index: true },
  Username: { type: String, default: "Unknown" },
  Content: { type: String, default: "" },
  Attachments: { type: [String], default: [] },
  CreatedAt: { type: Date, default: Date.now, index: true },
});

Schema.index({ User: 1, CreatedAt: -1 });

module.exports = mongoose.model("dmMessages", Schema);
