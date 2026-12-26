const Discord = require("discord.js");
const BlackList = require("../../database/models/blacklist");
const { containsBlockedWord } = require("../../utils/autoMod");

async function checkMessage(message) {
  if (!message?.guild || !message.author || message.author.bot || message.webhookId) return;
  if (!message.deletable) return;

  try {
    const data = await BlackList.findOne({ Guild: message.guild.id }).lean();
    if (!containsBlockedWord(message.content, data?.Words)) return;
    await message.delete().catch((error) => {
      console.warn("[STRANGLE BLACKLIST] Could not remove a blocked message:", error?.message || error);
    });
  } catch (error) {
    console.error("[STRANGLE BLACKLIST] Word filter failed:", error);
  }
}

module.exports = (client) => {
  client.on(Discord.Events.MessageCreate, (message) => {
    if (message.partial) return;
    void checkMessage(message);
  });

  client.on(Discord.Events.MessageUpdate, async (oldMessage, newMessage) => {
    try {
      if (!newMessage || oldMessage?.content === newMessage.content) return;
      if (newMessage.partial) newMessage = await newMessage.fetch().catch(() => newMessage);
      if (newMessage.partial) return;
      await checkMessage(newMessage);
    } catch (error) {
      console.error("[STRANGLE BLACKLIST] Edited-message filter failed:", error);
    }
  });
};
