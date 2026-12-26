const math = require("mathjs");

const ALLOWED_EXPRESSION = /^[0-9.+*/%^()\-\s]+$/;

function evaluateCalculatorExpression(expression) {
  if (typeof expression !== "string" || !expression.trim()) {
    return { ok: false, error: "Enter an expression first." };
  }

  const normalized = expression.trim();
  if (normalized.length > 80 || !ALLOWED_EXPRESSION.test(normalized)) {
    return { ok: false, error: "Only numbers and basic operators are allowed." };
  }

  try {
    const result = math.evaluate(normalized);
    if (typeof result !== "number" || !Number.isFinite(result)) {
      return { ok: false, error: "That expression did not produce a finite number." };
    }
    return { ok: true, value: String(Number(result.toPrecision(12))) };
  } catch {
    return { ok: false, error: "That expression is invalid. Check your operators and parentheses." };
  }
}

module.exports = { evaluateCalculatorExpression };
