const { EmbedBuilder } = require("discord.js");

module.exports = async (client, interaction) => {
  const embed = new EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setAuthor({
      name: "STRANGLE  /  VOICEMASTER",
      iconURL: client.user.displayAvatarURL({ size: 128 })
    })
    .setDescription(
      "Create and manage your own temporary voice room. Join the server's **Create Voice** channel and Strangle will automatically create a room and move you into it. Rooms are removed when everyone leaves.\n\n" +
      "**ROOM SETTINGS**\n" +
      "`/voice rename <name>` — Change your room name\n" +
      "`/voice limit <limit>` — Set the user limit (0 = unlimited)\n\n" +
      "**ACCESS & PRIVACY**\n" +
      "`/voice lock` — Stop new members joining\n" +
      "`/voice unlock` — Allow members to join again\n" +
      "`/voice hide` — Hide the room from @everyone\n" +
      "`/voice show` — Make the room visible again\n" +
      "`/voice permit <user>` — Allow a specific member\n" +
      "`/voice revoke <user>` — Remove a member's custom access\n\n" +
      "**MEMBER MANAGEMENT**\n" +
      "`/voice kick <user>` — Remove a member from your room\n\n" +
      "**ROOM OWNERSHIP**\n" +
      "`/voice transfer <user>` — Give ownership to someone in your room\n" +
      "`/voice claim` — Claim a room with no active owner\n\n" +
      "**HELP**\n" +
      "`/voice help` — Show this command guide"
    )
    .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
    .setFooter({ text: "STRANGLE  /  VOICE MANAGEMENT" })
    .setTimestamp();

  return interaction.editReply({ embeds: [embed] });
};
