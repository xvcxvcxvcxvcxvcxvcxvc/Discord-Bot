const test = require("node:test");
const assert = require("node:assert/strict");
const {
  DEFAULT_PREFIX,
  resolveMessagePrefix,
} = require("../src/assets/utils/messageCommands");

test("default message prefix matches the bot configuration", () => {
  assert.equal(DEFAULT_PREFIX, "!");
  assert.equal(resolveMessagePrefix(null, "!"), "!");
});

test("uses the configured command prefix first", () => {
  assert.equal(
    resolveMessagePrefix({ CommandPrefix: "?", Prefix: "!" }, "!"),
    "?",
  );
});

test("falls back to the legacy guild prefix", () => {
  assert.equal(resolveMessagePrefix({ Prefix: "$" }, "!"), "$");
});

test("falls back to the bot configuration when guild prefix is empty", () => {
  assert.equal(resolveMessagePrefix({ CommandPrefix: "" }, "!"), "!");
});
