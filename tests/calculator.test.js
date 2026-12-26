const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluateCalculatorExpression } = require("../src/utils/calculator");

test("evaluates ordinary arithmetic safely", () => {
  assert.deepEqual(evaluateCalculatorExpression("2 + 2"), { ok: true, value: "4" });
  assert.deepEqual(evaluateCalculatorExpression("10 / 4"), { ok: true, value: "2.5" });
  assert.deepEqual(evaluateCalculatorExpression("(3 + 5) * 2"), { ok: true, value: "16" });
});

test("rejects empty, oversized, non-arithmetic, and non-finite expressions", () => {
  assert.equal(evaluateCalculatorExpression("").ok, false);
  assert.equal(evaluateCalculatorExpression("2 + process.exit()").ok, false);
  assert.equal(evaluateCalculatorExpression("1 / 0").ok, false);
  assert.equal(evaluateCalculatorExpression("1".repeat(81)).ok, false);
});
