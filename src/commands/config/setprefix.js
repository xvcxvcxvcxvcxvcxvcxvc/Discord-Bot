const Discord = require("discord.js");

const Schema = require("../../database/models/functions");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction, args) => {
  const perms = await client.checkUserPerms(
    {
      flags: [Discord.PermissionsBitField.Flags.ManageGuild],
      perms: [Discord.PermissionsBitField.Flags.ManageGuild],
    },
    interaction,
  );

  if (perms == false) return;

  const prefix = interaction.options.getString("prefix");

  if (!/^[^\s/<@#]{1,5}$/.test(prefix))
    return client.errNormal(
      {
        error:
          "The prefix must be 1 to 5 characters, without spaces, /, <, @ or #",
        type: "editreply",
      },
      interaction,
    );

  await Schema.updateOne(
    { Guild: interaction.guild.id },
    { $set: { CommandPrefix: prefix } },
    { upsert: true },
  );

  client.succNormal(
    {
      text: `The prefix for message commands has been changed`,
      fields: [
        {
          name: `⌨️┆New prefix`,
          value: `\`${prefix}\``,
          inline: true,
        },
      ],
      type: "editreply",
    },
    interaction,
  );
};
