const { decodeBinary } = require("../../utils/binary");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const code = interaction.options.getString("code", true);
  const decoded = decodeBinary(code);

  if (decoded === null) {
    return client.errNormal({
      error: "Enter up to 60 binary values separated by spaces. Each value must contain only 1–16 bits (0 or 1).",
      type: "editreply",
    }, interaction);
  }

  return client.embed({
    title: "Binary decoder",
    desc: "Decoded text",
    fields: [
      { name: "Input", value: code.slice(0, 1024), inline: false },
      { name: "Output", value: decoded || "(empty)", inline: false },
    ],
    type: "editreply",
  }, interaction);
};
