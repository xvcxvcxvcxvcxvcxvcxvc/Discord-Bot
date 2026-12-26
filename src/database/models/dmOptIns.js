const mongoose = require("mongoose");

const Schema = new mongoose.Schema({
  Guild: { type: String, required: true },
  User: { type: String, required: true },
  Enabled: { type: Boolean, default: true },
  UpdatedAt: { type: Date, default: Date.now },
});

Schema.index({ Guild: 1, User: 1 }, { unique: true });
Schema.index({ Guild: 1, Enabled: 1 });

module.exports = mongoose.model("dmOptIns", Schema);
