const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("voice")
    .setDescription("Manage your VoiceMaster temporary voice channel.")
    .addSubcommand((s) => s.setName("help").setDescription("Show VoiceMaster commands"))
    .addSubcommand((s) => s.setName("limit").setDescription("Set the user limit").addIntegerOption((o) => o.setName("limit").setDescription("0 means unlimited").setMinValue(0).setMaxValue(99).setRequired(true)))
    .addSubcommand((s) => s.setName("lock").setDescription("Prevent new members from joining"))
    .addSubcommand((s) => s.setName("unlock").setDescription("Allow members to join"))
    .addSubcommand((s) => s.setName("hide").setDescription("Hide your room from @everyone"))
    .addSubcommand((s) => s.setName("show").setDescription("Show your room to @everyone"))
    .addSubcommand((s) => s.setName("rename").setDescription("Rename your room").addStringOption((o) => o.setName("name").setDescription("New room name").setMaxLength(100).setRequired(true)))
    .addSubcommand((s) => s.setName("claim").setDescription("Claim an ownerless temporary room"))
    .addSubcommand((s) => s.setName("transfer").setDescription("Transfer ownership").addUserOption((o) => o.setName("user").setDescription("New room owner").setRequired(true)))
    .addSubcommand((s) => s.setName("permit").setDescription("Allow a member to join your locked room").addUserOption((o) => o.setName("user").setDescription("Member to allow").setRequired(true)))
    .addSubcommand((s) => s.setName("revoke").setDescription("Remove a member's room access").addUserOption((o) => o.setName("user").setDescription("Member to remove").setRequired(true)))
    .addSubcommand((s) => s.setName("kick").setDescription("Move a member out of your room").addUserOption((o) => o.setName("user").setDescription("Member to move").setRequired(true))),
  run: async (client, interaction, args) => {
    await interaction.deferReply({ withResponse: true });
    client.loadSubcommands(client, interaction, args);
  },
};
