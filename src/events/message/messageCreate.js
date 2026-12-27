const Discord = require("discord.js");
const createWebhook = require("../../utils/webhook");

const Functions = require("../../database/models/functions");
const afk = require("../../database/models/afk");
const chatBotSchema = require("../../database/models/chatbot-channel");
const messagesSchema = require("../../database/models/messages");
const messageSchema = require("../../database/models/levelMessages");
const messageRewards = require("../../database/models/messageRewards");
const Schema = require("../../database/models/stickymessages");
const levelRewards = require("../../database/models/levelRewards");
const levelLogs = require("../../database/models/levelChannels");
const Commands = require("../../database/models/customCommand");
const CommandsSchema = require("../../database/models/customCommandAdvanced");
const DmMessages = require("../../database/models/dmMessages");
const DmContacts = require("../../database/models/dmContacts");
const fetch = require("node-fetch");
const {
  resolveMessagePrefix,
  runMessageCommand,
} = require("../../assets/utils/messageCommands");

async function addRewardRole(guild, userId, roleId, rewardName) {
  try {
    const member = guild.members.cache.get(userId)
      || await guild.members.fetch(userId);
    if (!member.roles.cache.has(roleId)) {
      await member.roles.add(roleId, rewardName || "Strangle activity reward");
    }
    return true;
  } catch (error) {
    console.warn("[STRANGLE REWARDS] Could not assign a reward role:", error?.message || error);
    return false;
  }
}

/**
 *
 * @param {Discord.Client} client
 * @param {Discord.Message} message
 * @returns
 */
module.exports = async (client, message) => {
  if (message.author.bot) return;

  try {
  if (message.channel.type === Discord.ChannelType.DM) {
    const dmlog = createWebhook(client.webhooks.dmLogs);
    const attachments = [...message.attachments.values()]
      .slice(0, 10)
      .map((attachment) => attachment.url);

    await DmMessages.create({
      User: message.author.id,
      Username: message.author.tag || message.author.username,
      Content: String(message.content || "").slice(0, 4000),
      Attachments: attachments,
      CreatedAt: message.createdAt || new Date(),
    });

    const contact = await DmContacts.findOneAndUpdate(
      { User: message.author.id },
      {
        $set: {
          Username: message.author.tag || message.author.username,
          LastMessageAt: new Date(),
        },
        $setOnInsert: { NoticeSentAt: null },
      },
      { new: true, upsert: true },
    ).lean();

    // Tell users clearly that messages sent to the bot are stored for staff support review.
    if (!contact?.NoticeSentAt) {
      await message.author.send({
        content:
          "Thanks for contacting Strangle. Messages you send directly to this bot are stored and may be reviewed by authorized server staff for support and moderation. Please don't send passwords, payment details, or other sensitive information.",
        allowedMentions: { parse: [] },
      }).then(() =>
        DmContacts.updateOne(
          { User: message.author.id },
          { $set: { NoticeSentAt: new Date() } },
        ),
      ).catch(() => {});
    }

    const embedLogs = new Discord.EmbedBuilder()
      .setTitle("New Strangle DM")
      .setDescription("A user sent a message directly to Strangle.")
      .addFields(
        {
          name: "Sender",
          value: `${message.author.tag || message.author.username} (${message.author.id})`.slice(0, 1024),
          inline: true,
        },
        {
          name: "Message",
          value: String(message.content || "[No text content]").slice(0, 1024),
          inline: false,
        },
      )
      .setColor(client.config.colors.normal)
      .setTimestamp();

    if (attachments.length) {
      embedLogs.addFields({
        name: "Attachments",
        value: attachments.map((url, index) => `[File ${index + 1}](${url})`).join("\n").slice(0, 1024),
        inline: false,
      });
    }

    await dmlog.send({
      username: "Strangle DM",
      embeds: [embedLogs],
    }).catch(() => null);
    return;
  }

  const guildId = message.guild.id;
  const userId = message.author.id;

  // Reading settings should not write to MongoDB on every message. The
  // configured default prefix is applied at read time when the guild has not
  // customized it yet.
  const guildSettings = await Functions.findOne({ Guild: guildId })
    .lean()
    .cache("30 seconds")
    .exec();
  const prefix = resolveMessagePrefix(guildSettings, client.config.discord.prefix);

  // Levels
  if (guildSettings?.Levels === true) {
    const randomXP = Math.floor(Math.random() * 9) + 1;
    const hasLeveledUp = await client.addXP(userId, guildId, randomXP);

    if (hasLeveledUp) {
      const user = await client.fetchLevels(userId, guildId);

      const [levelData, messageData] = await Promise.all([
        levelLogs.findOne({ Guild: guildId }).lean().cache("60 seconds").exec(),
        messageSchema
          .findOne({ Guild: guildId })
          .lean()
          .exec(),
      ]);

      if (messageData) {
        var levelMessage = messageData.Message;
        levelMessage = levelMessage.replace(
          `{user:username}`,
          message.author.username,
        );
        levelMessage = levelMessage.replace(
          `{user:discriminator}`,
          message.author.discriminator,
        );
        levelMessage = levelMessage.replace(`{user:tag}`, message.author.tag);
        levelMessage = levelMessage.replace(`{user:mention}`, message.author);

        levelMessage = levelMessage.replace(`{user:level}`, user.level);
        levelMessage = levelMessage.replace(`{user:xp}`, user.xp);

        try {
          if (levelData) {
            await client.channels.cache
              .get(levelData.Channel)
              .send({ content: levelMessage })
              .catch(() => {});
          } else {
            await message.channel.send({ content: levelMessage });
          }
        } catch {
          await message.channel.send({ content: levelMessage });
        }
      } else {
        try {
          if (levelData) {
            await client.channels.cache
              .get(levelData.Channel)
              .send({
                content: `**GG** <@!${userId}>, you are now level **${user.level}**`,
              })
              .catch(() => {});
          } else {
            message.channel.send({
              content: `**GG** <@!${userId}>, you are now level **${user.level}**`,
            });
          }
        } catch {
          message.channel.send({
            content: `**GG** <@!${userId}>, you are now level **${user.level}**`,
          });
        }
      }

      levelRewards
        .findOne({ Guild: guildId, Level: user.level })
        .lean()
        .cache("60 seconds")
        .exec()
        .then(async (data) => {
          if (data) {
            await addRewardRole(message.guild, userId, data.Role, "Strangle level reward");
          }
        })
        .catch((error) => {
          console.warn("[STRANGLE REWARDS] Level reward lookup failed:", error?.message || error);
        });
    }
  }

  // Message tracker system
  // One atomic upsert replaces the previous read-then-create/update
  // sequence, avoiding lost counts when a member sends messages concurrently.
  const updatedMessageCounter = await messagesSchema.findOneAndUpdate(
    { Guild: guildId, User: userId },
    {
      $inc: { Messages: 1 },
      $setOnInsert: { Guild: guildId, User: userId },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).exec();

  if (updatedMessageCounter) {
    messageRewards
      .findOne({ Guild: guildId, Messages: updatedMessageCounter.Messages })
      .lean()
      .cache("60 seconds")
      .exec()
      .then(async (reward) => {
        if (reward) {
          await addRewardRole(message.guild, userId, reward.Role, "Strangle message milestone reward");
        }
      })
      .catch((error) => {
        console.warn("[STRANGLE REWARDS] Message reward lookup failed:", error?.message || error);
      });
  }

  // AFK system
  afk.findOneAndDelete({ Guild: guildId, User: userId })
    .then(async (data) => {
      if (!data) return;

      const notice = await client.simpleEmbed(
        { desc: message.author.toString() + " is no longer AFK!" },
        message.channel,
      ).catch(() => null);

      if (notice) {
        const timer = setTimeout(() => notice.delete().catch(() => null), 5_000);
        timer.unref?.();
      }

      const displayName = message.member?.displayName || "";
      if (displayName.startsWith("[AFK] ")) {
        await message.member.setNickname(displayName.slice(6)).catch(() => {});
      }
    })
    .catch((error) => {
      console.error("[STRANGLE AFK] Could not clear the user's AFK state:", error);
    });

  if (
    !message.content.includes("@here") &&
    !message.content.includes("@everyone") &&
    message.mentions.users.size > 0
  ) {
    const mentionedUserIds = [...message.mentions.users.keys()];

    afk
      .find({ Guild: guildId, User: { $in: mentionedUserIds } })
      .lean()
      .exec()
      .then(async (afkUsers) => {
        if (!afkUsers?.length) return;

        for (const afkUser of afkUsers) {
          const user = message.mentions.users.get(afkUser.User);
          if (!user) continue;

          await client.simpleEmbed(
            { desc: user.toString() + " is currently AFK! **Reason:** " + String(afkUser.Message || "Not provided").slice(0, 500) },
            message.channel,
          ).catch(() => null);
        }
      })
      .catch((error) => {
        console.error("[STRANGLE AFK] Could not check mentioned users:", error);
      });
  }

  // Chat bot: handle API and network failures without interrupting command handling.
  chatBotSchema
    .findOne({ Guild: guildId })
    .lean()
    .cache("60 seconds")
    .exec()
    .then(async (settings) => {
      if (!settings || message.channel.id !== settings.Channel || !process.env.OPENAI) return;

      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        timeout: 15_000,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + process.env.OPENAI,
        },
        body: JSON.stringify({
          model: process.env.STRANGLE_CHAT_MODEL || "gpt-3.5-turbo",
          messages: [{ role: "user", content: String(message.content || "").slice(0, 4000) }],
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error("Chat API returned HTTP " + response.status + ": " + String(payload?.error?.message || "request failed").slice(0, 300));
      }

      const answer = String(payload?.choices?.[0]?.message?.content || "").trim();
      if (!answer) return;

      await message.reply({
        content: answer.slice(0, 2000),
        allowedMentions: { parse: [] },
      });
    })
    .catch((error) => {
      console.warn("[STRANGLE CHATBOT] Request failed:", error?.message || error);
    });

  // Sticky messages: if the previous post was removed manually, recreate it.
  void (async () => {
    const data = await Schema.findOne({
      Guild: guildId,
      Channel: message.channel.id,
    });

    if (!data) return;

    if (data.LastMessage) {
      const previous = await message.channel.messages.fetch(data.LastMessage).catch(() => null);
      if (previous) await previous.delete().catch(() => null);
    }

    const newMessage = await client.simpleEmbed(
      { desc: String(data.Content || "").slice(0, 4000) },
      message.channel,
    );
    if (!newMessage?.id) return;

    await Schema.updateOne(
      { _id: data._id },
      { $set: { LastMessage: newMessage.id } },
    );
  })().catch((error) => {
    console.error("[STRANGLE STICKY] Could not refresh sticky message:", error);
  });

  // Prefix
  const commandPrefix = prefix;
  const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const prefixRegex = new RegExp(
    `^(<@!?${client.user.id}>|${escapeRegex(commandPrefix)})\\s*`,
    "i",
  );

  if (!prefixRegex.test(message.content)) return;
  const [, matchedPrefix] = message.content.match(prefixRegex);

  const commandInput = message.content.slice(matchedPrefix.length).trim();
  const args = commandInput ? commandInput.split(/ +/g) : [];
  const command = (args.shift() || "").toLowerCase();

  if (
    message.mentions.users.first() &&
    message.mentions.users.first().id == client.user.id &&
    command.length === 0
  ) {
    let row = new Discord.ActionRowBuilder().addComponents(
      new Discord.ButtonBuilder()
        .setLabel("Invite")
        .setURL(client.config.discord.botInvite)
        .setStyle(Discord.ButtonStyle.Link),
    );

    client
      .embed(
        {
          title: "👋 Hi, I'm Strangle",
          desc: `Type \`${commandPrefix}help\` or \`/help\` to see everything I can do.`,
          components: [row],
        },
        message.channel,
      )
      .catch(() => {});
  }

  // Give real bot commands priority so a custom command cannot shadow a built-in.
  try {
    const handled = await runMessageCommand(
      client,
      message,
      commandInput,
      commandPrefix,
    );
    if (handled) {
      void client.logCommand?.({
        command: commandPrefix + command,
        user: message.author,
        guild: message.guild,
        channel: message.channel,
        source: "Prefix command",
      }).catch((error) => {
        console.warn("[STRANGLE LOGGING] Prefix-command logger failed:", error?.message || error);
      });
      return;
    }
  } catch (error) {
    client.emit("errorCreate", error, "message-command", message);
    await message.reply("That command ran into an error. Please try again.").catch(() => null);
    return;
  }

  const cmd = await Commands.findOne({
    Guild: message.guild.id,
    Name: command,
  })
    .lean()
    .cache("60 seconds")
    .exec();
  if (cmd) {
    void client.logCommand?.({
      command: commandPrefix + command,
      user: message.author,
      guild: message.guild,
      channel: message.channel,
      source: "Custom prefix command",
    }).catch(() => {});
    return message.channel.send({ content: String(cmd.Responce || "").slice(0, 2000) });
  }

  const cmdx = await CommandsSchema.findOne({
    Guild: message.guild.id,
    Name: command,
  })
    .lean()
    .cache("60 seconds")
    .exec();
  if (cmdx) {
    void client.logCommand?.({
      command: commandPrefix + command,
      user: message.author,
      guild: message.guild,
      channel: message.channel,
      source: "Advanced custom prefix command",
    }).catch(() => {});

    if (cmdx.Action == "Normal") {
      return message.channel.send({ content: cmdx.Responce });
    } else if (cmdx.Action == "Embed") {
      return client.simpleEmbed(
        {
          desc: `${cmdx.Responce}`,
        },
        message.channel,
      );
    } else if (cmdx.Action == "DM") {
      return message.author.send({ content: cmdx.Responce }).catch((e) => {
        client.errNormal(
          {
            error: "I can't DM you, maybe you have DM turned off!",
          },
          message.channel,
        );
      });
    }
  }

  } catch (error) {
    console.error("[STRANGLE MESSAGE] Message processing failed:", error?.message || error);
  }

};
