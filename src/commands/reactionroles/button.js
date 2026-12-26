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
    const validEntries = [];
    for (const [key, entry] of entries) {
      const roleId = Array.isArray(entry) ? entry[0] : entry;
      const emoji = Array.isArray(entry) ? entry[1]?.raw : null;
      const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
      if (role && emoji) validEntries.push({ key, role, emoji });
    }

    if (!validEntries.length) {
      return client.errNormal(
        { error: "This category has no valid role and emoji pairs.", type: "editreply" },
        interaction,
      );
    }

    if (validEntries.length > 25) {
      return client.errNormal(
        { error: "Discord supports up to 25 buttons in one panel. Split this category into smaller groups.", type: "editreply" },
        interaction,
      );
    }

    const components = await client.buttonReactions(
      "id",
      validEntries.map((entry) => entry.emoji),
    );
    const upper = category.charAt(0).toUpperCase() + category.slice(1);
    const message = await client.embed(
      {
        title: `STRANGLE • ${upper} ROLES`,
        desc: validEntries.map((entry) => `${entry.emoji}  <@&${entry.role.id}>`).join("\n"),
        components,
      },
      channel,
    );

    if (!message) {
      return client.errNormal(
        { error: "I couldn't send the role panel. Check my channel permissions.", type: "editreply" },
        interaction,
      );
    }

    data.Message = message.id;
    await data.save();

    return client.succNormal(
      { text: "Reaction-role button panel created successfully.", type: "ephemeraledit" },
      interaction,
    );
  } catch (error) {
    client.emit("errorCreate", error, "reactionroles-button", interaction);
  }
};
