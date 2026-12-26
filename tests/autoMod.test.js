const test = require("node:test");
const assert = require("node:assert/strict");
const { detectAutoModViolation, containsBlockedWord } = require("../src/utils/autoMod");

test("detects Discord invites and ordinary links independently", () => {
  assert.equal(detectAutoModViolation("Join discord.gg/example", { AntiInvite: true }), "invite");
  assert.equal(detectAutoModViolation("https://discord.com/invite/example", { AntiInvite: true }), "invite");
  assert.equal(detectAutoModViolation("https://example.com", { AntiLinks: true }), "link");
  assert.equal(detectAutoModViolation("discord.gg/example", { AntiInvite: false, AntiLinks: true }), "link");
});

test("respects disabled filters and removes zero-width characters", () => {
  assert.equal(detectAutoModViolation("https://example.com", { AntiLinks: false }), null);
  assert.equal(detectAutoModViolation("discord.\u200bgg/example", { AntiInvite: true }), "invite");
});

test("matches blocked words and phrases without regex injection or substring false positives", () => {
  assert.equal(containsBlockedWord("This is a BAD word!", ["bad word"]), true);
  assert.equal(containsBlockedWord("badwording is not a whole word", ["badword"]), false);
  assert.equal(containsBlockedWord("literal [bad] token", ["[bad]"]), true);
  assert.equal(containsBlockedWord("clean text", ["spam"]), false);
});
