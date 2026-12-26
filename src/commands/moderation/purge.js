const Discord = require("discord.js");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const perms = await client.checkPerms(
    {
      flags: [Discord.PermissionsBitField.Flags.ManageMessages],
      perms: [Discord.PermissionsBitField.Flags.ManageMessages],
    },
    interaction,
  );

  if (perms === false) return;

  const amount = interaction.options.getInteger("amount", true);
  if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
    return client.errNormal(
      {
        error: "Choose a number between 1 and 100.",
        type: "editreply",
      },
      interaction,
    );
  }

  const channel = interaction.channel;
  if (!channel?.isTextBased?.() || typeof channel.bulkDelete !== "function") {
    return client.errNormal(
      {
        error: "Purge is only available in standard text channels and supported threads.",
        type: "editreply",
      },
      interaction,
    );
  }

  try {
    // Discord cannot bulk-delete messages older than 14 days. Filter them out
    // and report the actual number removed rather than claiming all were deleted.
    const deleted = await channel.bulkDelete(amount, true);
    const removed = deleted.size;
    const skipped = amount - removed;

    return client.succNormal(
      {
        text: removed
          ? `Successfully purged **${removed}** message${removed === 1 ? "" : "s"}.`
          : "No eligible recent messages were found to purge.",
        fields: [
          {
            name: "🧹 Deleted",
            value: `${removed}`,
            inline: true,
          },
          {
            name: "⏭️ Not deleted",
            value: `${skipped}`,
            inline: true,
          },
        ],
        type: "ephemeraledit",
      },
      interaction,
    );
  } catch (error) {
    client.errNormal(
      {
        error: "I couldn't purge messages. Check my Manage Messages permission and channel access.",
        type: "editreply",
      },
      interaction,
    );
    client.logger?.error?.("Purge command failed", {
      guildId: interaction.guildId,
      channelId: interaction.channelId,
      userId: interaction.user?.id,
      error: error?.stack || error?.message || String(error),
    });
  }
};
