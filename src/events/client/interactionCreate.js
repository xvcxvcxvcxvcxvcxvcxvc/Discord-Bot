const Discord = require("discord.js");
const Captcha = require("@haileybot/captcha-generator");

const reactionSchema = require("../../database/models/reactionRoles");
const banSchema = require("../../database/models/userBans");
const verify = require("../../database/models/verify");
const Commands = require("../../database/models/customCommand");
const CommandsSchema = require("../../database/models/customCommandAdvanced");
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
          .map((option) => `\`\`${option.name}\`\` — ${option.description}`)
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

  // Verify system
  if (interaction.isButton() && interaction.customId == "Bot_verify") {
    const data = await verify
      .findOne({ Guild: interaction.guild.id, Channel: interaction.channel.id })
      .lean();
    if (data) {
      let captcha = new Captcha();

      try {
        var image = new Discord.AttachmentBuilder(captcha.JPEGStream, {
          name: "captcha.jpeg",
        });

        interaction
          .reply({ files: [image], withResponse: true })
          .then(function (msg) {
            const filter = (s) => s.author.id == interaction.user.id;

            interaction.channel
              .awaitMessages({ filter, max: 1 })
              .then((response) => {
                if (response.first().content === captcha.value) {
                  response.first().delete();
                  msg.resource.message.delete();

                  client
                    .succNormal(
                      {
                        text: "You have been successfully verified!",
                      },
                      interaction.user,
                    )
                    .catch((error) => {});

                  var verifyUser = interaction.guild.members.cache.get(
                    interaction.user.id,
                  );
                  verifyUser.roles.add(data.Role);
                } else {
                  response.first().delete();
                  msg.resource.message.delete();

                  client
                    .errNormal(
                      {
                        error: "You have answered the captcha incorrectly!",
                        type: "editreply",
                      },
                      interaction,
                    )
                    .then((msgError) => {
                      setTimeout(() => {
                        msgError.delete();
                      }, 2000);
                    });
                }
              });
          });
      } catch (error) {
        console.log(error);
      }
    } else {
      client.errNormal(
        {
          error:
            "Verify is disabled in this server! Or you are using the wrong channel!",
          type: "ephemeral",
        },
        interaction,
      );
    }
  }

  // Reaction roles button
  if (interaction.isButton()) {
    var buttonID = interaction.customId.split("-");

    if (buttonID[0] == "reaction_button") {
      reactionSchema
        .findOne({ Message: interaction.message.id })
        .lean()
        .then(async (data) => {
          if (!data) return;

          const [roleid] = data.Roles[buttonID[1]];

          if (interaction.member.roles.cache.get(roleid)) {
            interaction.guild.members.cache
              .get(interaction.user.id)
              .roles.remove(roleid)
              .catch((error) => {});

            interaction.reply({
              content: `<@&${roleid}> was removed!`,
              flags: Discord.MessageFlags.Ephemeral,
            });
          } else {
            interaction.guild.members.cache
              .get(interaction.user.id)
              .roles.add(roleid)
              .catch((error) => {});

            interaction.reply({
              content: `<@&${roleid}> was added!`,
              flags: Discord.MessageFlags.Ephemeral,
            });
          }
        });
    }
  }

  // Reaction roles select
  if (interaction.isStringSelectMenu()) {
    if (interaction.customId == "reaction_select") {
      reactionSchema
        .findOne({ Message: interaction.message.id })
        .lean()
        .then(async (data) => {
          if (!data) return;

          let roles = "";

          for (let i = 0; i < interaction.values.length; i++) {
            const [roleid] = data.Roles[interaction.values[i]];

            roles += `<@&${roleid}> `;

            if (interaction.member.roles.cache.get(roleid)) {
              interaction.guild.members.cache
                .get(interaction.user.id)
                .roles.remove(roleid)
                .catch((error) => {});
            } else {
              interaction.guild.members.cache
                .get(interaction.user.id)
                .roles.add(roleid)
                .catch((error) => {});
            }

            if (i + 1 === interaction.values.length) {
              interaction.reply({
                content: `I have updated the following roles for you: ${roles}`,
                flags: Discord.MessageFlags.Ephemeral,
              });
            }
          }
        });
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
