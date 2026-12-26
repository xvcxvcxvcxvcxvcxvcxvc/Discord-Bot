module.exports = async (client, interaction) => {
  return client.succNormal({
    title: "VoiceMaster • Quick guide",
    text: [
      "Join the server's configured **Create Voice** channel and Strangle will make a temporary room for you.",
      "",
      "**Owner controls**",
      "`/voice rename` • Rename your room",
      "`/voice limit` • Set or remove the user limit",
      "`/voice lock` / `/voice unlock` • Control who can join",
      "`/voice hide` / `/voice show` • Hide or show your room",
      "`/voice permit` / `/voice revoke` • Manage a member's access",
      "`/voice kick` • Remove someone from your room",
      "`/voice transfer` • Transfer room ownership",
      "`/voice claim` • Claim an ownerless room",
      "",
      "Empty temporary rooms are automatically deleted."
    ].join("\n"),
    type: "editreply"
  }, interaction);
};