const INVITE_PATTERN = /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/[a-z0-9-]+/i;
const LINK_PATTERN = /(?:https?:\/\/|www\.)[^\s<>()]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>()]*)?/i;
const ZERO_WIDTH_PATTERN = /[\u200B-\u200D\uFEFF]/g;

function normalizeText(value) {
  return String(value || "").replace(ZERO_WIDTH_PATTERN, "").trim();
}

function detectAutoModViolation(content, settings) {
  if (!settings || typeof content !== "string") return null;
  const normalized = normalizeText(content);
  if (!normalized) return null;

  if (settings.AntiInvite === true && INVITE_PATTERN.test(normalized)) return "invite";
  if (settings.AntiLinks === true && LINK_PATTERN.test(normalized)) return "link";
  return null;
}

function containsBlockedWord(content, words) {
  const normalized = normalizeText(content);
  if (!normalized || !Array.isArray(words)) return false;

  return words.some((entry) => {
    const word = normalizeText(entry);
    if (!word) return false;
    const escaped = word.replace(/[.*+?$^{}()|[\]\\]/g, "\\$&");
    const leftBoundary = /^[\p{L}\p{N}_]/u.test(word) ? "\\b" : "";
    const rightBoundary = /[\p{L}\p{N}_]$/u.test(word) ? "\\b" : "";
    return new RegExp(leftBoundary + escaped + rightBoundary, "iu").test(normalized);
  });
}

module.exports = { detectAutoModViolation, containsBlockedWord, normalizeText };
