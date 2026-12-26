const Discord = require("discord.js");
const TempSchema = require("../../database/models/tempban");

const MAX_DURATION_MINUTES = 525_600;

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const hasPermissions = await client.checkPerms({
    flags: [Discord.PermissionsBitField.Flags.BanMembers],
  }, interaction);
  if (hasPermissions === false) return;

  const guild = interaction.guild;
  const target = interaction.options.getUser("user", true);
  const time = interaction.options.getNumber("time", true);
  const reason = (interaction.options.getString("reason") || "Not given").trim().slice(0, 500);

  if (!Number.isFinite(time) || time < 1 || time > MAX_DURATION_MINUTES) {
    return client.errNormal({
      error: "Choose a duration between 1 minute and 365 days.",
      type: "editreply",
    }, interaction);
  }

  if (target.id === interaction.user.id || target.id === guild.ownerId || target.id === client.user.id) {
    return client.errNormal({
      error: "You cannot temp-ban yourself, the server owner, or Strangle.",
      type: "editreply",
    }, interaction);
  }

  let member = await guild.members.fetch(target.id).catch(() => null);
  const actor = await guild.members.fetch(interaction.user.id).catch(() => null);
  if (!actor) {
    return client.errNormal({ error: "I couldn't verify your server role hierarchy. Please try again.", type: "editreply" }, interaction);
  }
  const actorIsOwner = interaction.user.id === guild.ownerId;
  const actorIsAdmin = actor.permissions.has(Discord.PermissionFlagsBits.Administrator);

  if (member && !actorIsOwner && !actorIsAdmin) {
    if (actor?.roles?.highest?.comparePositionTo(member.roles.highest) <= 0) {
      return client.errNormal({
        error: "Your highest role must be above the target's highest role to temp-ban them.",
        type: "editreply",
      }, interaction);
    }
  }

  if (member && !member.bannable) {
    return client.errNormal({
      error: "I cannot ban that member. Check my Ban Members permission and make sure my highest role is above theirs.",
      type: "editreply",
    }, interaction);
  }

  const expires = new Date(Date.now() + Math.floor(time * 60_000));
  const record = {
    guildId: guild.id,
    userId: target.id,
  };

  try {
    // Persist the expiry before issuing the ban so a successful ban can never
    // be left permanent because the database write happened afterward.
    await TempSchema.findOneAndUpdate(
      record,
      {
        $set: {
          expires,
          retries: 0,
          retryAt: 0,
          processingUntil: 0,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    return client.errNormal({
      error: "I couldn't save the temporary-ban expiry, so no ban was applied. Please try again.",
      type: "editreply",
    }, interaction);
  }

  try {
    if (member) {
      await member.ban({ reason: \`Temporary ban by \${interaction.user.tag}: \${reason}\` });
    } else {
      await guild.members.ban(target.id, {
        reason: \`Temporary ban by \${interaction.user.tag}: \${reason}\`,
      });
    }
  } catch (error) {
    await TempSchema.deleteMany(record).catch(() => {});
    return client.errNormal({
      error: "Discord rejected the ban. Check role hierarchy and the bot's Ban Members permission; no temporary-ban record was kept.",
      type: "editreply",
    }, interaction);
  }

  let notified = false;
  try {
    await target.send({
      embeds: [
        client.templateEmbed()
          .setTitle("Temporary server ban")
          .setDescription(\`You were temporarily banned from **\${guild.name}**.\`)
          .addFields(
            { name: "Reason", value: reason || "Not given", inline: false },
            { name: "Expires", value: \`<t:\${Math.floor(expires.getTime() / 1000)}:F>\`, inline: false },
          ),
      ],
      allowedMentions: { parse: [] },
    });
    notified = true;
  } catch {
    // A closed DM does not undo a successful moderation action.
  }

  return client.succNormal({
    text: \`Successfully temp-banned **\${target.tag || target.username}**.\`,
    fields: [
      { name: "Expires", value: \`<t:\${Math.floor(expires.getTime() / 1000)}:F>\`, inline: true },
      { name: "Notification", value: notified ? "DM delivered" : "DM could not be delivered", inline: true },
      { name: "Reason", value: reason || "Not given", inline: false },
    ],
    type: "editreply",
  }, interaction);
};
