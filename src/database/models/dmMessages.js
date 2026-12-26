const mongoose = require("mongoose");

const Schema = new mongoose.Schema({
  User: { type: String, required: true, index: true },
  Username: { type: String, default: "Unknown" },
  Content: { type: String, default: "" },
  Attachments: { type: [String], default: [] },
  CreatedAt: { type: Date, default: Date.now, index: true },
});

Schema.index({ User: 1, CreatedAt: -1 });
// Keep the support inbox useful without retaining private user-to-bot messages forever.
Schema.index({ CreatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = mongoose.model("dmMessages", Schema);
