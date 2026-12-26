const Discord = require("discord.js");
const voiceSchema = require("../../database/models/voice");

module.exports = async (client, interaction) => {
  const guild = interaction.guild;
  if (!guild) {
    return client.errNormal({ error: "This setup can only be used inside a server.", type: "editreply" }, interaction);
  }

  let category;
  let trigger;
  try {
    const existing = await voiceSchema.findOne({ Guild: guild.id });
    if (existing?.Category) {
      const existingCategory = await guild.channels.fetch(existing.Category).catch(() => null);
      if (existingCategory?.type === Discord.ChannelType.GuildCategory) category = existingCategory;
    }
    if (existing?.Channel) {
      const existingTrigger = await guild.channels.fetch(existing.Channel).catch(() => null);
      if (existingTrigger?.type === Discord.ChannelType.GuildVoice) trigger = existingTrigger;
    }

    if (!category) {
      category = await guild.channels.create({
        name: "Custom voice",
        type: Discord.ChannelType.GuildCategory,
        reason: "Set up Strangle VoiceMaster",
      });
    }

    if (!trigger) {
      trigger = await guild.channels.create({
        name: "➕ Create Voice",
        type: Discord.ChannelType.GuildVoice,
        parent: category.id,
        permissionOverwrites: [{
          id: guild.id,
          deny: [Discord.PermissionFlagsBits.Speak],
        }],
        reason: "Set up Strangle VoiceMaster trigger",
      });
    } else if (trigger.parentId !== category.id) {
      await trigger.setParent(category.id, { lockPermissions: false });
    }

    // Reassert the trigger's no-speaking rule on both new and reused channels.
    await trigger.permissionOverwrites.edit(guild.id, {
      [Discord.PermissionFlagsBits.Speak]: false,
    });

    await voiceSchema.updateOne(
      { Guild: guild.id },
      {
        $set: {
          Category: category.id,
          Channel: trigger.id,
          ChannelName: existing?.ChannelName || "🔊 {channel name}",
        },
        $setOnInsert: { ChannelCount: 0 },
      },
      { upsert: true },
    );

    return client.succNormal({
      text: "VoiceMaster is configured. Join the Create Voice channel to generate your own temporary room.",
      fields: [{ name: "Create Voice trigger", value: `${trigger} (${trigger.name})` }],
      type: "editreply",
    }, interaction);
  } catch (error) {
    console.error("[STRANGLE] VoiceMaster setup failed:", error);
    return client.errNormal({
      error: "I couldn't configure VoiceMaster. Check that Strangle has Manage Channels and View Channels permissions, then try again.",
      type: "editreply",
    }, interaction);
  }
};
