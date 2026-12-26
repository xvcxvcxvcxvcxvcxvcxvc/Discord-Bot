const test = require("node:test");
const assert = require("node:assert/strict");
const { retryDelay } = require("../src/utils/tempBanScheduler");

test("temporary-ban retries use bounded exponential backoff", () => {
  assert.equal(retryDelay(0), 30_000);
  assert.equal(retryDelay(1), 60_000);
  assert.equal(retryDelay(2), 120_000);
  assert.equal(retryDelay(20), 60 * 60 * 1000);
  assert.equal(retryDelay(-1), 30_000);
});
