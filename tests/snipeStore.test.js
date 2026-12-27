const test = require("node:test");
const assert = require("node:assert/strict");
const snipes = require("../src/utils/snipeStore");

test("snipe store keeps deleted, edited, and removed reaction entries per channel", () => {
  snipes.clear();
  const message = {
    id: "message-1", guildId: "guild-1", channelId: "channel-1", content: "before",
    author: { id: "author-1", tag: "Author#0001" }, attachments: new Map(),
    url: "https://discord.com/channels/guild-1/channel-1/message-1",
  };
  snipes.saveDeleted(message);
  snipes.saveEdited(message, { ...message, content: "after" });
  snipes.saveReaction(message, { id: "reactor-1", tag: "Reactor#0001" }, { emoji: { toString: () => "🔥" } });
  assert.equal(snipes.get("deleted", "guild-1", "channel-1").content, "before");
  assert.equal(snipes.get("edited", "guild-1", "channel-1").after, "after");
  assert.equal(snipes.get("reaction", "guild-1", "channel-1").emoji, "🔥");
  assert.equal(snipes.get("deleted", "guild-1", "other-channel"), null);
  snipes.clear();
});
