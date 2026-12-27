const Discord = require("discord.js");
const Captcha = require("@haileybot/captcha-generator");

const reactionSchema = require("../../database/models/reactionRoles");
const banSchema = require("../../database/models/userBans");
const verify = require("../../database/models/verify");
const Commands = require("../../database/models/customCommand");
const CommandsSchema = require("../../database/models/customCommandAdvanced");
const { isPersonalCommandAllowed } = require("../../config/personalCommands");
/**
 * 
 * @param {import('../../typings.d').Client} client 
 * @param {Discord.Interaction} interaction
 * @returns 
 */
module.exports = async (client, interaction) => {
  // Slash commands and context-menu commands
  if (interaction.isChatInputCommand() || interaction.isUserContextMenuCommand()) {
    try {
      const banned = await banSchema.findOne({ User: interaction.user.id }).lean();
      if (banned) {
        return client.errNormal(
          {
            error: "You have been banned by the developers of Strangle.",
            type: "ephemeral",
          },
          interaction,
        );
      }

      const cmd = client.commands.get(interaction.commandName);

      // Restrict personal-install contexts to handlers explicitly audited for DMs.
      if (!interaction.guildId) {
        const subcommand = interaction.isChatInputCommand()
          ? interaction.options.getSubcommand(false)
          : null;
        if (!isPersonalCommandAllowed(interaction.commandName, subcommand)) {
          return interaction.reply({
            content: "That command needs a server. Use it in a server where Strangle is installed.",
            flags: Discord.MessageFlags.Ephemeral,
          });
        }
      }
      if (cmd && client.logCommand) {
        const subcommand = interaction.isChatInputCommand()
          ? interaction.options.getSubcommand(false)
          : null;
        void client.logCommand({
          command: "/" + interaction.commandName + (subcommand ? " " + subcommand : ""),
          user: interaction.user,
          guild: interaction.guild,
          channel: interaction.channel,
          source: "Slash command",
        }).catch((error) => {
          console.warn("[STRANGLE LOGGING] Slash-command logger failed:", error?.message || error);
        });
      }

      // Custom commands are guild-only. Never assume a DM interaction has a guild.
      if (!cmd && interaction.guildId) {
        const custom = await Commands.findOne({
          Guild: interaction.guildId,
          Name: interaction.commandName,
        })
          .lean()
          .cache("60 seconds")
          .exec();

        if (custom) {
          void client.logCommand?.({
            command: `/${interaction.commandName}`,
            user: interaction.user,
            guild: interaction.guild,
            channel: interaction.channel,
            source: "Custom slash command",
          });
          return interaction.reply({
            content: String(custom.Responce ?? "").slice(0, 2000),
          });
        }

        const advanced = await CommandsSchema.findOne({
          Guild: interaction.guildId,
          Name: interaction.commandName,
        })
          .lean()
          .cache("60 seconds")
          .exec();

        if (advanced) {
          await client.logCommand?.({
            command: `/${interaction.commandName}`,
            user: interaction.user,
            guild: interaction.guild,
            channel: interaction.channel,
            source: "Advanced custom slash command",
          });
          if (advanced.Action === "Normal") {
            return interaction.reply({
              content: String(advanced.Responce ?? "").slice(0, 2000),
            });
          }

          if (advanced.Action === "Embed") {
            return client.simpleEmbed(
              {
                desc: String(advanced.Responce ?? ""),
                type: "reply",
              },
              interaction,
            );
          }

          if (advanced.Action === "DM") {
            await interaction.deferReply({
              flags: Discord.MessageFlags.Ephemeral,
            });

            try {
              await interaction.user.send({
                content: String(advanced.Responce ?? "").slice(0, 2000),
              });
              return interaction.editReply({
                content: "I've sent you a direct message.",
              });
            } catch {
              return interaction.editReply({
                content: "I couldn't DM you. Check your server privacy settings and try again.",
              });
            }
          }
        }
      }

      // Use the public options API rather than discord.js internal properties.
      if (
        interaction.isChatInputCommand() &&
        interaction.options.getSubcommand(false) === "help"
      ) {
        const command = client.commands.get(interaction.commandName);
        const commands = (command?.data.options ?? [])
          .filter((option) => option.type === Discord.ApplicationCommandOptionType.Subcommand)
          .map((option) => `/${option.name} — ${option.description}`)
          .join("\n");

        return client.embed(
          {
            title: "STRANGLE  •  COMMAND GUIDE",
            desc: `Explore the available commands in **/${interaction.commandName}**.\n\n${commands || "No subcommands are listed for this command."}`,
            type: "reply",
          },
          interaction,
        );
      }

      if (cmd) {
        try {
          return await cmd.run(
            client,
            interaction,
            interaction.options?._hoistedOptions ?? [],
          );
        } catch (error) {
          client.emit("errorCreate", error, interaction.commandName, interaction);
          return;
        }
      }
    } catch (error) {
      client.emit("errorCreate", error, interaction.commandName, interaction);
    }
  }

  // Main /help panel: handle every option exposed by the help select menu.
  if (interaction.isStringSelectMenu() && interaction.customId === "Bot-helppanel") {
    try {
      const choice = interaction.values?.[0];
      const embed = new Discord.EmbedBuilder()
        .setColor(client.config.colors.normal)
        .setAuthor({
          name: "STRANGLE  /  COMMAND CENTER",
          iconURL: client.user.displayAvatarURL({ size: 256 }),
        })
        .setTimestamp();

      if (choice === "commands-Bothelp") {
        const commands = [...client.commands.values()]
          .map((command) => command?.data?.toJSON?.() ?? command?.data)
          .filter((command) => command?.name)
          .sort((a, b) => a.name.localeCompare(b.name));

        const lines = commands.map((command) => {
          const description = String(command.description || "No description available").replace(/\\s+/g, " ").trim();
          return `**/${command.name}** — ${description}`;
        });

        const description = lines.join("\n").slice(0, 4000);
        embed
          .setTitle("COMMAND DIRECTORY")
          .setDescription(description || "No commands are currently loaded.")
          .setFooter({ text: `${commands.length} commands available  /  STRANGLE` });
      } else if (choice === "invite-Bothelp") {
        const invite = client.config.discord.botInvite;
        embed
          .setTitle("ADD STRANGLE")
          .setDescription(
            invite
              ? `Bring Strangle into your server and keep everything under control.\n\n[**Add Strangle to your server**](${invite})\n\n[**Add Strangle to My Apps**](${client.config.discord.personalInvite}) — use supported slash commands in DMs and private channels.`
              : "The invite link is not configured yet. Please contact the bot administrator.",
          );
      } else if (choice === "changelogs-Bothelp") {
        embed
          .setTitle("WHAT'S NEW")
          .setDescription("**STRANGLE  /  LATEST UPDATES**\n\n• Improved command handling and interaction reliability.\n• Updated help and server-management experience.\n• Ongoing performance and stability improvements.");
      } else {
        embed
          .setTitle("COMMAND CENTER")
          .setDescription("Choose a section from the menu to continue.");
      }

      return interaction.update({ embeds: [embed], components: interaction.message.components });
    } catch (error) {
      client.emit("errorCreate", error, "help-panel", interaction);
      if (!interaction.replied && !interaction.deferred) {
        return interaction.reply({
          content: "I couldn't load that help section. Please try again.",
          flags: Discord.MessageFlags.Ephemeral,
        }).catch(() => null);
      }
      return;
    }
  }

  // Verification: expire unanswered CAPTCHAs and handle API/database failures.
  if (interaction.isButton() && interaction.customId === "Bot_verify") {
    if (!interaction.inGuild() || !interaction.guild || !interaction.channel) {
      return interaction.reply({
        content: "Verification can only be completed inside a server.",
        flags: Discord.MessageFlags.Ephemeral,
      });
    }

    try {
      const data = await verify
        .findOne({ Guild: interaction.guildId, Channel: interaction.channelId })
        .lean();

      if (!data || !data.Role) {
        return interaction.reply({
          content: "Verification is not configured in this channel.",
          flags: Discord.MessageFlags.Ephemeral,
        });
      }

      await interaction.deferReply({ flags: Discord.MessageFlags.Ephemeral });

      const captcha = new Captcha();
      const image = new Discord.AttachmentBuilder(captcha.JPEGStream, {
        name: "captcha.jpeg",
      });
      const prompt = await interaction.channel.send({
        content: `${interaction.user}, solve this CAPTCHA within 60 seconds by sending the text in this channel.`,
        files: [image],
      });

      try {
        const collected = await interaction.channel.awaitMessages({
          filter: (message) => message.author.id === interaction.user.id,
          max: 1,
          time: 60_000,
        });
        if (!collected.size) {
          await prompt.delete().catch(() => null);
          return interaction.editReply({
            content: "Verification timed out. Press the button when you're ready to try again.",
          });
        }
        const answer = collected.first();
        await answer.delete().catch(() => null);
        await prompt.delete().catch(() => null);

        if (answer.content.trim() !== String(captcha.value).trim()) {
          return interaction.editReply({
            content: "CAPTCHA incorrect. Press the verification button to try again.",
          });
        }

        const member = await interaction.guild.members.fetch(interaction.user.id);
        const role = await interaction.guild.roles.fetch(data.Role);
        if (!role) {
          return interaction.editReply({
            content: "The verification role no longer exists. Please contact a server administrator.",
          });
        }

        await member.roles.add(role, "Completed Strangle server verification");
        return interaction.editReply({
          content: "Verification complete. You're all set.",
        });
      } catch (error) {
        await prompt.delete().catch(() => null);
        throw error;
      }
    } catch (error) {
      client.emit("errorCreate", error, "verification", interaction);
      return;
    }
  }

  // Reaction-role buttons: use fetched members and await role changes.
  if (interaction.isButton() && interaction.customId.startsWith("reaction_button-")) {
    try {
      await interaction.deferReply({ flags: Discord.MessageFlags.Ephemeral });
      if (!interaction.inGuild()) {
        return interaction.editReply({ content: "Reaction roles only work inside a server." });
      }

      const data = await reactionSchema.findOne({
        Message: interaction.message.id,
        Guild: interaction.guildId,
      }).lean();
      const key = interaction.customId.slice("reaction_button-".length);
      const roleEntry = data?.Roles?.[key];
      const roleId = Array.isArray(roleEntry) ? roleEntry[0] : roleEntry;
      if (!roleId) {
        return interaction.editReply({ content: "That reaction role is no longer configured." });
      }

      const [member, role] = await Promise.all([
        interaction.guild.members.fetch(interaction.user.id),
        interaction.guild.roles.fetch(roleId),
      ]);
      if (!role) {
        return interaction.editReply({ content: "That role no longer exists. Please contact a server administrator." });
      }

      const hasRole = member.roles.cache.has(roleId);
      await (hasRole ? member.roles.remove(role, "Reaction role toggle") : member.roles.add(role, "Reaction role toggle"));
      return interaction.editReply({
        content: hasRole ? `Removed <@&${roleId}>.` : `Added <@&${roleId}>.`,
      });
    } catch (error) {
      client.emit("errorCreate", error, "reaction-role-button", interaction);
      return;
    }
  }

  // Reaction-role select menus: toggle each selected role and report actual results.
  if (interaction.isStringSelectMenu() && interaction.customId === "reaction_select") {
    try {
      await interaction.deferReply({ flags: Discord.MessageFlags.Ephemeral });
      if (!interaction.inGuild()) {
        return interaction.editReply({ content: "Reaction roles only work inside a server." });
      }

      const data = await reactionSchema.findOne({
        Message: interaction.message.id,
        Guild: interaction.guildId,
      }).lean();
      if (!data?.Roles) {
        return interaction.editReply({ content: "These reaction roles are no longer configured." });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);
      const changed = [];
      const unavailable = [];

      for (const value of interaction.values) {
        const roleEntry = data.Roles[value];
        const roleId = Array.isArray(roleEntry) ? roleEntry[0] : roleEntry;
        if (!roleId) continue;

        const role = await interaction.guild.roles.fetch(roleId);
        if (!role) {
          unavailable.push(roleId);
          continue;
        }

        const hasRole = member.roles.cache.has(roleId);
        await (hasRole ? member.roles.remove(role, "Reaction role menu toggle") : member.roles.add(role, "Reaction role menu toggle"));
        changed.push(`${hasRole ? "−" : "+"} <@&${roleId}>`);
      }

      const summary = changed.length
        ? `Updated your roles:\n${changed.join("\n")}`
        : "No roles were changed.";
      const missing = unavailable.length
        ? `\n\nUnavailable roles: ${unavailable.map((id) => `<@&${id}>`).join(", ")}`
        : "";
      return interaction.editReply({ content: summary + missing });
    } catch (error) {
      client.emit("errorCreate", error, "reaction-role-select", interaction);
      return;
    }
  }

  // Tickets
  if (interaction.customId == "Bot_openticket") {
    return require(`${process.cwd()}/src/commands/tickets/create.js`)(
      client,
      interaction,
    );
  }

  if (interaction.customId == "Bot_closeticket") {
    return require(`${process.cwd()}/src/commands/tickets/close.js`)(
      client,
      interaction,
    );
  }

  if (interaction.customId == "Bot_claimTicket") {
    return require(`${process.cwd()}/src/commands/tickets/claim.js`)(
      client,
      interaction,
    );
  }

  if (interaction.customId == "Bot_transcriptTicket") {
    return require(`${process.cwd()}/src/commands/tickets/transcript.js`)(
      client,
      interaction,
    );
  }

  if (interaction.customId == "Bot_openTicket") {
    return require(`${process.cwd()}/src/commands/tickets/open.js`)(
      client,
      interaction,
    );
  }

  if (interaction.customId == "Bot_deleteTicket") {
    return require(`${process.cwd()}/src/commands/tickets/delete.js`)(
      client,
      interaction,
    );
  }

  if (interaction.customId == "Bot_noticeTicket") {
    return require(`${process.cwd()}/src/commands/tickets/notice.js`)(
      client,
      interaction,
    );
  }
};
