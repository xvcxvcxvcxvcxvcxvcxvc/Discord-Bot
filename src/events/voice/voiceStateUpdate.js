const Discord = require("discord.js");
const voiceSchema = require("../../database/models/voice");
const channelSchema = require("../../database/models/voiceChannels");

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

  try {
    try {
      const member = newState.member || oldState.member;
      const logsChannel = await client.getLogs(guild.id);
      if (logsChannel) {
        const from = oldState.channelId ? `<#${oldState.channelId}>` : "Not connected";
        const to = newState.channelId ? `<#${newState.channelId}>` : "Disconnected";
        const fields = [
          { name: "Member", value: `${member?.user?.tag || newState.id} (${newState.id})`, inline: true },
        ];
        if (channelChanged) {
          fields.push(
            { name: "From", value: from, inline: true },
            { name: "To", value: to, inline: true },
          );
        }
        if (voiceChanges.length) {
          fields.push({
            name: "Voice settings",
            value: voiceChanges.map(([label, before, after]) => `${label}: ${before ? "On" : "Off"} → ${after ? "On" : "Off"}`).join("\\n").slice(0, 1000),
          });
        }
        const description = channelChanged
          ? `<@${newState.id}> ${oldState.channelId ? "moved from" : "joined"} ${from} ${newState.channelId ? "to" : "and left"} ${to}.`
          : `Voice settings changed for <@${newState.id}>.`;
        await client.embed({
          title: "Voice activity",
          desc: description,
          fields,
        }, logsChannel);
      }
    } catch (logError) {
      console.error("[STRANGLE LOGGING] Voice activity log failed:", logError);
    }

    if (!channelChanged) return;

    const settings = await voiceSchema.findOne({ Guild: guild.id });
    if (!settings) return;

    // Delete an empty temporary room after its last member leaves.
    if (oldState.channelId) {
      const tracked = await channelSchema.findOne({ Guild: guild.id, Channel: oldState.channelId });
      const oldChannel = oldState.channel || await guild.channels.fetch(oldState.channelId).catch(() => null);
      if (tracked && oldChannel && oldChannel.members.size === 0) {
        await channelSchema.deleteOne({ Guild: guild.id, Channel: oldState.channelId });
        await oldChannel.delete("Temporary voice channel is empty").catch(() => {});
      }
    }

    // Joining the configured trigger creates a private room owned by the member.
    if (newState.channelId && newState.channelId === settings.Channel) {
      const member = newState.member || await guild.members.fetch(newState.id);
      const category = settings.Category ? await guild.channels.fetch(settings.Category).catch(() => null) : null;
      const count = (settings.ChannelCount || 0) + 1;
      settings.ChannelCount = count;
      await settings.save();

      let name = (settings.ChannelName || "🔊 Voice {channel count}")
        .replaceAll("{emoji}", "🔊")
        .replaceAll("{channel name}", `Voice ${count}`)
        .replaceAll("{channel count}", String(count))
        .replaceAll("{member}", member.user.username)
        .replaceAll("{member tag}", member.user.tag || member.user.username)
        .slice(0, 100);

      const room = await guild.channels.create({
        name,
        type: Discord.ChannelType.GuildVoice,
        parent: category?.type === Discord.ChannelType.GuildCategory ? category.id : null,
        permissionOverwrites: [
          { id: member.id, allow: [Discord.PermissionFlagsBits.Connect, Discord.PermissionFlagsBits.ManageChannels, Discord.PermissionFlagsBits.MoveMembers] }
        ],
        reason: `Temporary voice room for ${member.user.tag || member.id}`
      });

      await channelSchema.create({ Guild: guild.id, Channel: room.id, Owner: member.id });
      await member.voice.setChannel(room).catch(async () => {
        await channelSchema.deleteOne({ Guild: guild.id, Channel: room.id });
        await room.delete("Could not move owner into temporary voice channel").catch(() => {});
      });
    }
  } catch (error) {
    console.error("[STRANGLE] VoiceMaster handler error:", error);
  }
};
