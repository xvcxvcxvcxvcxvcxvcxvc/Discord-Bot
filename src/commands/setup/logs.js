const logs = require("../../database/models/logChannels");
const boostLogs = require("../../database/models/boostChannels");
const levelLogs = require("../../database/models/levelChannels");

module.exports = async (client, interaction) => {
  const choice = interaction.options.getString("setup");
  const channel = interaction.options.getChannel("channel");
  if (!channel?.isTextBased?.()) {
    return client.errNormal({ error: "Choose a text channel for logs.", type: "editreply" }, interaction);
  }

  const update = { Guild: interaction.guild.id, Channel: channel.id };
  if (choice === "messages") update.MessageChannel = channel.id;
  if (choice === "voice") update.VoiceChannel = channel.id;
  if (choice === "members") update.MemberChannel = channel.id;
  if (choice === "all") {
    update.MessageChannel = channel.id;
    update.VoiceChannel = channel.id;
    update.MemberChannel = channel.id;
  }

  try {
    if (["messages", "voice", "members", "all"].includes(choice)) {
      await logs.findOneAndUpdate(
        { Guild: interaction.guild.id },
        { $set: update },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
      );
      return client.succNormal({
        text: choice === "all"
          ? `Message, voice, and member logs are now being sent to ${channel}.`
          : `${choice[0].toUpperCase() + choice.slice(1)} logs are now being sent to ${channel}.`,
        type: "editreply",
      }, interaction);
    }

    const legacyChoices = { serverLogs: logs, levelLogs, boostLogs };
    const schema = legacyChoices[choice];
    if (!schema) {
      return client.errNormal({ error: "That logging category is not supported.", type: "editreply" }, interaction);
    }
    return client.createChannelSetup(schema, channel, interaction);
  } catch (error) {
    console.error("[STRANGLE SETUP] Could not save log channel:", error);
    return client.errNormal({ error: "I couldn't save that log channel. Please try again.", type: "editreply" }, interaction);
  }
};
