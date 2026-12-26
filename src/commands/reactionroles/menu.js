const Discord = require("discord.js");
const Schema = require("../../database/models/reactionRoles");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  try {
    const category = interaction.options.getString("category");
    const channel = interaction.options.getChannel("channel") || interaction.channel;
    const data = await Schema.findOne({
      Guild: interaction.guild.id,
      Category: category,
    });

    if (!data?.Roles) {
      return client.errNormal(
        { error: "No reaction roles were found for that category.", type: "editreply" },
        interaction,
      );
    }

    const entries = Object.entries(data.Roles);
    const options = [];

    for (const [key, entry] of entries) {
      const roleId = Array.isArray(entry) ? entry[0] : entry;
      const emojiRaw = Array.isArray(entry) ? entry[1]?.raw : null;
      const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
      if (!role) continue;

      const parsedEmoji = emojiRaw ? Discord.parseEmoji(emojiRaw) : null;
      options.push({
        label: role.name.slice(0, 100),
        description: `Toggle the ${role.name}`.slice(0, 100),
        value: key.slice(0, 100),
        ...(parsedEmoji
          ? {
              emoji: parsedEmoji.id
                ? { id: parsedEmoji.id, name: parsedEmoji.name, animated: parsedEmoji.animated }
                : { name: emojiRaw },
            }
          : {}),
      });
    }

    if (!options.length) {
      return client.errNormal(
        { error: "This category has no valid roles. Check that the roles still exist.", type: "editreply" },
        interaction,
      );
    }

    if (options.length > 25) {
      return client.errNormal(
        { error: "Discord menus support up to 25 roles. Remove some roles from this category and try again.", type: "editreply" },
        interaction,
      );
    }

    const menu = new Discord.StringSelectMenuBuilder()
      .setCustomId("reaction_select")
      .setPlaceholder("Select roles to toggle")
      .setMinValues(1)
      .setMaxValues(options.length)
      .addOptions(options);

    const row = new Discord.ActionRowBuilder().addComponents(menu);
    const upper = category.charAt(0).toUpperCase() + category.slice(1);
    const message = await client.embed(
      {
        title: `STRANGLE • ${upper} ROLES`,
        desc: "Select one or more roles below. Selecting a role toggles it on or off.",
        components: [row],
      },
      channel,
    );

    if (!message) {
      return client.errNormal(
        { error: "I couldn't send the role menu. Check my channel permissions.", type: "editreply" },
        interaction,
      );
    }

    data.Message = message.id;
    await data.save();

    return client.succNormal(
      { text: "Reaction-role menu created successfully.", type: "ephemeraledit" },
      interaction,
    );
  } catch (error) {
    client.emit("errorCreate", error, "reactionroles-menu", interaction);
  }
};
