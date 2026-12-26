const { PermissionFlagsBits } = require("discord.js");
const DmOptIns = require("../../database/models/dmOptIns");

const MAX_RECIPIENTS = 500;
const SEND_INTERVAL_MS = 1100;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = async (client, interaction) => {
  if (!interaction.guild) {
    return interaction.editReply({ content: "This command can only be used inside a server." });
  }

  if (!interaction.member?.permissions?.has(PermissionFlagsBits.ManageGuild)) {
    return client.errMissingPerms(
      { perms: ["Manage Server"], type: "editreply" },
      interaction,
    );
  }

  const content = interaction.options.getString("message", true).trim();
  const confirmed = interaction.options.getBoolean("confirm", true);

  if (!content || content.length > 1900) {
    return interaction.editReply({
      content: "Your announcement must be between 1 and 1,900 characters.",
    });
  }

  const optedIn = await DmOptIns.find({
    Guild: interaction.guild.id,
    Enabled: true,
  })
    .select("User")
    .lean()
    .exec();

  const memberIds = [...new Set(optedIn.map((entry) => entry.User).filter(Boolean))];
  if (!memberIds.length) {
    return interaction.editReply({
      content: "Nobody has opted in to announcement DMs yet. Members can opt in with `/dm optin enabled:true`.",
    });
  }

  const eligibleIds = memberIds.filter((id) => id !== client.user.id);
  const total = eligibleIds.length;
  const sendCount = Math.min(total, MAX_RECIPIENTS);

  if (!confirmed) {
    return interaction.editReply({
      content:
        `**Announcement preview**\n${content}\n\n` +
        `Opted-in members: **${total}**\n` +
        `Maximum recipients this run: **${MAX_RECIPIENTS}**\n\n` +
        "Nothing has been sent. Run the command again with `confirm:true` to send it. Only members who explicitly opted in will receive it.",
    });
  }

  await interaction.editReply({
    content: `Starting announcement delivery to **${sendCount}** opted-in members. This may take a while; please don't run it again while it is processing.`,
  });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const userId of eligibleIds.slice(0, MAX_RECIPIENTS)) {
    try {
      const member = await interaction.guild.members.fetch(userId).catch(() => null);
      if (!member || member.user.bot) {
        skipped++;
      } else {
        await member.user.send({
          content,
          allowedMentions: { parse: [], repliedUser: false },
        });
        sent++;
      }
    } catch {
      failed++;
    }

    const processed = sent + failed + skipped;
    if (processed % 10 === 0 || processed === sendCount) {
      await interaction.editReply({
        content:
          `Sending announcement DMs… **${processed}/${sendCount}** processed.\n` +
          `Sent: **${sent}** · Failed: **${failed}** · Skipped: **${skipped}**`,
      }).catch(() => {});
    }

    if (processed < sendCount) await sleep(SEND_INTERVAL_MS);
  }

  const notProcessed = Math.max(0, total - sendCount);
  return interaction.editReply({
    content:
      `**Announcement delivery finished**\n` +
      `Sent: **${sent}**\nFailed (closed DMs/blocked bot/other delivery errors): **${failed}**\n` +
      `Skipped (left server or bot account): **${skipped}**\n` +
      (notProcessed ? `Not included in this run (500-recipient safety limit): **${notProcessed}**\n` : "") +
      "\nOnly members who opted in were contacted. Members can opt out with `/dm optin enabled:false`.",
  });
};
