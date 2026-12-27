const Discord = require("discord.js");
const voiceSchema = require("../../database/models/voice");
const channelSchema = require("../../database/models/voiceChannels");

const creatingRooms = new Set();

module.exports = async (client, oldState, newState) => {
  const guild = newState.guild || oldState.guild;
  if (!guild) return;

  const channelChanged = oldState.channelId !== newState.channelId;
  const voiceChanges = [
    ["Server mute", oldState.serverMute, newState.serverMute],
    ["Server deaf", oldState.serverDeaf, newState.serverDeaf],
    ["Self mute", oldState.selfMute, newState.selfMute],
    ["Self deaf", oldState.selfDeaf, newState.selfDeaf],
    ["Video", oldState.selfVideo, newState.selfVideo],
    ["Streaming", oldState.streaming, newState.streaming],
  ].filter(([, before, after]) => before !== after);

  if (!channelChanged && !voiceChanges.length) return;

  // Logging must never prevent temporary-room creation or cleanup.
  try {
    const logsChannel = await client.getLogs(guild.id, "voice");
    if (logsChannel) {
      const fields = [{
        name: "Member",
        value: `${newState.member?.user?.tag || newState.id} (${newState.id})`,
        inline: true,
      }];
      if (channelChanged) {
        fields.push(
          { name: "From", value: oldState.channelId ? `<#${oldState.channelId}>` : "Not connected", inline: true },
          { name: "To", value: newState.channelId ? `<#${newState.channelId}>` : "Disconnected", inline: true },
        );
      }
      if (voiceChanges.length) {
        fields.push({
          name: "Voice settings",
          value: voiceChanges.map(([label, before, after]) => `${label}: ${before ? "On" : "Off"} → ${after ? "On" : "Off"}`).join("\n").slice(0, 1000),
        });
      }
      await client.embed({
        title: "Voice activity",
        desc: channelChanged
          ? `<@${newState.id}> ${oldState.channelId ? "moved from" : "joined"} ${oldState.channelId ? `<#${oldState.channelId}>` : "voice"} ${newState.channelId ? "to" : "and left"} ${newState.channelId ? `<#${newState.channelId}>` : "voice"}.`
          : `Voice settings changed for <@${newState.id}>.`,
        fields,
      }, logsChannel);
    }
  } catch (error) {
    console.error("[STRANGLE LOGGING] Voice activity log failed:", error);
  }

  if (!channelChanged) return;

  // Clean up tracked temporary rooms even if this guild's trigger settings were removed.
  if (oldState.channelId) {
    try {
      const tracked = await channelSchema.findOne({
        Guild: guild.id,
        Channel: oldState.channelId,
      });
      if (tracked) {
        const oldChannel = oldState.channel || await guild.channels.fetch(oldState.channelId).catch(() => null);
        if (!oldChannel) {
          await channelSchema.deleteOne({ Guild: guild.id, Channel: oldState.channelId });
        } else {
          const remainingHumans = oldChannel.members.filter((member) => !member.user.bot);
          if (remainingHumans.size === 0) {
            await oldChannel.delete("Temporary voice channel has no human members");
            await channelSchema.deleteOne({ Guild: guild.id, Channel: oldState.channelId });
          } else if (tracked.Owner === oldState.id) {
            // Keep the room manageable when its owner disconnects or leaves.
            const nextOwner = remainingHumans.first();
            await oldChannel.permissionOverwrites.edit(nextOwner.id, {
              ViewChannel: true,
              Connect: true,
              ManageChannels: true,
              MoveMembers: true,
            });
            await oldChannel.permissionOverwrites.edit(oldState.id, {
              ManageChannels: null,
              MoveMembers: null,
            }).catch(() => {});
            tracked.Owner = nextOwner.id;
            await tracked.save();
          }
        }
      }
    } catch (error) {
      // Keep the DB record if Discord refused deletion; a later event can retry.
      console.error("[STRANGLE] Could not clean up an empty temporary voice channel:", error);
    }
  }

  if (!newState.channelId) return;

  let settings;
  try {
    settings = await voiceSchema.findOne({ Guild: guild.id }).lean().exec();
  } catch (error) {
    console.error("[STRANGLE] Could not load VoiceMaster settings:", error);
    return;
  }
  if (!settings || newState.channelId !== settings.Channel) return;

  const lockKey = `${guild.id}:${newState.id}`;
  if (creatingRooms.has(lockKey)) return;
  creatingRooms.add(lockKey);

  let room;
  try {
    const member = newState.member || await guild.members.fetch(newState.id);
    // Ignore stale gateway updates if the member has already left the trigger.
    if (member.voice.channelId !== settings.Channel) return;

    const me = guild.members.me || await guild.members.fetchMe();
    if (!me.permissions.has([
      Discord.PermissionFlagsBits.ManageChannels,
      Discord.PermissionFlagsBits.MoveMembers,
    ])) {
      throw new Error("Strangle needs Manage Channels and Move Members permissions to create temporary voice rooms.");
    }

    const category = settings.Category
      ? await guild.channels.fetch(settings.Category).catch(() => null)
      : null;
    const updatedSettings = await voiceSchema.findOneAndUpdate(
      { Guild: guild.id },
      { $inc: { ChannelCount: 1 } },
      { new: true },
    ).lean().exec();
    const count = Number(updatedSettings?.ChannelCount) || 1;

    const name = String(settings.ChannelName || "🔊 Voice {channel count}")
      .replaceAll("{emoji}", "🔊")
      .replaceAll("{channel name}", `Voice ${count}`)
      .replaceAll("{channel count}", String(count))
      .replaceAll("{member}", member.user.username)
      .replaceAll("{member tag}", member.user.tag || member.user.username)
      .slice(0, 100);

    room = await guild.channels.create({
      name,
      type: Discord.ChannelType.GuildVoice,
      parent: category?.type === Discord.ChannelType.GuildCategory ? category.id : null,
      permissionOverwrites: [{
        id: member.id,
        allow: [
          Discord.PermissionFlagsBits.ViewChannel,
          Discord.PermissionFlagsBits.Connect,
          Discord.PermissionFlagsBits.ManageChannels,
          Discord.PermissionFlagsBits.MoveMembers,
        ],
      }],
      reason: `Temporary voice room for ${member.user.tag || member.id}`,
    });

    await channelSchema.create({
      Guild: guild.id,
      Channel: room.id,
      Owner: member.id,
    });

    try {
      await member.voice.setChannel(room, "Move member into their temporary voice room");
    } catch (moveError) {
      await channelSchema.deleteOne({ Guild: guild.id, Channel: room.id }).catch(() => {});
      await room.delete("Could not move owner into temporary voice channel").catch(() => {});
      room = null;
      throw moveError;
    }
  } catch (error) {
    console.error("[STRANGLE] VoiceMaster room creation failed:", error);
    const member = newState.member;
    if (member?.user) {
      await member.send(
        "I couldn't create your temporary voice room. Please ask a server administrator to check that Strangle has **Manage Channels** and **Move Members** permissions.",
      ).catch(() => {});
    }
  } finally {
    creatingRooms.delete(lockKey);
  }
};
