function decodeBinary(input) {
  if (typeof input !== "string") return null;
  const normalized = input.trim();
  if (!normalized) return null;

  const parts = normalized.split(/\s+/);
  if (parts.length > 60 || parts.some((part) => !/^[01]{1,16}$/.test(part))) {
    return null;
  }

  return parts.map((part) => String.fromCharCode(Number.parseInt(part, 2))).join("");
}

module.exports = { decodeBinary };
