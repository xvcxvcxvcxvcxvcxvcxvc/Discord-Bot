const { PermissionFlagsBits } = require("discord.js");

module.exports = async (client, interaction) => {
  if (!interaction.member?.permissions?.has(PermissionFlagsBits.ManageGuild)) {
    return client.errMissingPerms(
      { perms: ["Manage Server"], type: "editreply" },
      interaction,
    );
  }

  const user = interaction.options.getUser("user", true);
  const content = interaction.options.getString("message", true).trim();
  if (!content || content.length > 1900) {
    return client.errNormal(
      { error: "Your message must be between 1 and 1,900 characters.", type: "editreply" },
      interaction,
    );
  }

  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  if (!member) {
    return client.errNormal(
      { error: "That user must be a member of this server before you can message them with this command.", type: "editreply" },
      interaction,
    );
  }

  try {
    await user.send({
      content,
      allowedMentions: { parse: [], repliedUser: false },
    });
    return client.succNormal(
      {
        text: "Your direct message was sent.",
        fields: [
          { name: "Recipient", value: `${user.tag} (${user.id})`, inline: true },
          { name: "Sent by", value: interaction.user.tag, inline: true },
        ],
        type: "editreply",
      },
      interaction,
    );
  } catch {
    return client.errNormal(
      { error: "I couldn't DM that member. They may have server DMs disabled or may have blocked the bot.", type: "editreply" },
      interaction,
    );
  }
};
