const Discord = require("discord.js");
const Schema = require("../../database/models/verify");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  try {
    const perms = await client.checkUserPerms(
      {
        flags: [Discord.PermissionsBitField.Flags.ManageMessages],
        perms: [Discord.PermissionsBitField.Flags.ManageMessages],
      },
      interaction,
    );
    if (perms === false) return;

    const enabled = interaction.options.getBoolean("enable");
    const channel = interaction.options.getChannel("channel");
    const role = interaction.options.getRole("role");

    if (!enabled) {
      await Schema.deleteOne({ Guild: interaction.guild.id });
      return client.succNormal(
        {
          text: "Server verification has been disabled.",
          type: "editreply",
        },
        interaction,
      );
    }

    if (!channel || !role) {
      return client.errNormal(
        {
          error: "Choose both a text channel and a role when enabling verification.",
          type: "editreply",
        },
        interaction,
      );
    }

    if (role.managed || role.id === interaction.guild.id) {
      return client.errNormal(
        {
          error: "That role cannot be assigned by the verification system. Choose a normal server role.",
          type: "editreply",
        },
        interaction,
      );
    }

    await Schema.findOneAndUpdate(
      { Guild: interaction.guild.id },
      {
        Guild: interaction.guild.id,
        Channel: channel.id,
        Role: role.id,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const row = new Discord.ActionRowBuilder().addComponents(
      new Discord.ButtonBuilder()
        .setCustomId("Bot_verify")
        .setEmoji("✅")
        .setLabel("Verify")
        .setStyle(Discord.ButtonStyle.Secondary),
    );

    const panel = await client.embed(
      {
        title: `STRANGLE • ${interaction.guild.name} VERIFICATION`,
        desc: "Complete the CAPTCHA to receive access to this server.",
        components: [row],
      },
      channel,
    );

    if (!panel) {
      return client.errNormal(
        {
          error: "The settings were saved, but I couldn't post the verification panel. Check my permissions in that channel.",
          type: "editreply",
        },
        interaction,
      );
    }

    return client.succNormal(
      {
        text: "Verification is enabled and the panel has been posted.",
        fields: [
          { name: "Channel", value: `${channel}`, inline: true },
          { name: "Role", value: `${role}`, inline: true },
        ],
        type: "editreply",
      },
      interaction,
    );
  } catch (error) {
    client.emit("errorCreate", error, "config-setverify", interaction);
  }
};
