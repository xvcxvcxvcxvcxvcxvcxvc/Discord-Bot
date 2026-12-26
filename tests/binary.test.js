const test = require("node:test");
const assert = require("node:assert/strict");
const { decodeBinary } = require("../src/utils/binary");

test("decodes valid binary groups", () => {
  assert.equal(decodeBinary("01001000 01101001"), "Hi");
});

test("rejects malformed or excessive binary input", () => {
  assert.equal(decodeBinary("102010"), null);
  assert.equal(decodeBinary("010x"), null);
  assert.equal(decodeBinary(""), null);
  assert.equal(decodeBinary("1 ".repeat(61)), null);
  assert.equal(decodeBinary(null), null);
});
