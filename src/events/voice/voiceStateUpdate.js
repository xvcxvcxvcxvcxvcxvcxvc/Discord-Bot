const Discord = require("discord.js");
const voiceSchema = require("../../database/models/voice");
const channelSchema = require("../../database/models/voiceChannels");

module.exports = async (client, oldState, newState) => {
  const guild = newState.guild || oldState.guild;
  if (!guild || oldState.channelId === newState.channelId) return;

  try {
    try {
      const member = newState.member || oldState.member;
      const logsChannel = await client.getLogs(guild.id);
      if (logsChannel) {
        const from = oldState.channelId ? `<#${oldState.channelId}>` : "No voice channel";
        const to = newState.channelId ? `<#${newState.channelId}>` : "Disconnected";
        await client.embed({
          title: "Voice activity",
          desc: `<@${newState.id}> ${oldState.channelId ? "moved from" : "joined"} ${from} ${newState.channelId ? "to" : "and left"} ${to}.`,
          fields: [
            { name: "Member", value: `${member?.user?.tag || newState.id} (${newState.id})`, inline: true },
            { name: "From", value: from, inline: true },
            { name: "To", value: to, inline: true },
          ],
        }, logsChannel);
      }
    } catch (logError) {
      console.error("[STRANGLE LOGGING] Voice activity log failed:", logError);
    }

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
