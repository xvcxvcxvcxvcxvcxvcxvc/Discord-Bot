const Discord = require("discord.js");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const text = interaction.options.getString("text", true).trim();
  if (!text || text.length > 1500) {
    return client.errNormal({
      error: "Enter text or a URL up to 1,500 characters long.",
      type: "editreply",
    }, interaction);
  }

  const imageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=1024x1024&data=${encodeURIComponent(text)}`;
  const embed = new Discord.EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setTitle("QR code")
    .setDescription("Your QR code is ready.")
    .setImage(imageUrl);

  return interaction.editReply({ embeds: [embed] });
};
