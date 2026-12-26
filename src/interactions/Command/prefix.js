const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const Functions = require("../../database/models/functions");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("prefix")
    .setDescription("Change this server's message-command prefix.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("new")
        .setDescription("New prefix (1–5 characters, no spaces)")
        .setRequired(true)
        .setMaxLength(5),
    ),

  run: async (client, interaction) => {
    await interaction.deferReply({ ephemeral: true });

    const perms = await client.checkUserPerms(
      {
        flags: [PermissionFlagsBits.ManageGuild],
        perms: [PermissionFlagsBits.ManageGuild],
      },
      interaction,
    );
    if (perms === false) return;

    const prefix = interaction.options.getString("new", true).trim();
    if (!/^[^\s/<@#]{1,5}$/.test(prefix)) {
      return client.errNormal(
        {
          error: "The prefix must be 1–5 characters and cannot contain spaces, /, <, @ or #.",
          type: "editreply",
        },
        interaction,
      );
    }

    if (!interaction.guild) {
      return client.errNormal(
        { error: "This command can only be used in a server.", type: "editreply" },
        interaction,
      );
    }

    await Functions.updateOne(
      { Guild: interaction.guild.id },
      { $set: { CommandPrefix: prefix } },
      { upsert: true },
    );

    return client.succNormal(
      {
        text: "The server's message-command prefix has been updated. It takes effect immediately.",
        fields: [{ name: "New prefix", value: "`" + prefix + "`", inline: true }],
        type: "editreply",
      },
      interaction,
    );
  },
};
