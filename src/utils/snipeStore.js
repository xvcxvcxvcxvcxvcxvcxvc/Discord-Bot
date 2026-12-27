const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CHANNEL_BUCKETS = 5000;
const buckets = new Map();
const key = (guildId, channelId) => `${guildId}:${channelId}`;

function put(type, message, details = {}) {
  if (!message?.guildId || !message?.channelId) return null;
  const id = key(message.guildId, message.channelId);
  const bucket = buckets.get(id) || {};
  bucket[type] = {
    guildId: message.guildId, channelId: message.channelId, messageId: message.id,
    authorId: message.author?.id || null, authorTag: message.author?.tag || message.author?.username || "Unknown user",
    content: String(message.content || "").slice(0, 4000),
    attachments: [...(message.attachments?.values?.() || [])].slice(0, 5).map(file => file.url),
    url: message.url || `https://discord.com/channels/${message.guildId}/${message.channelId}/${message.id}`,
    timestamp: Date.now(), ...details,
  };
  // Keep a hard cap so high-volume servers cannot grow this cache indefinitely.
  buckets.delete(id);
  buckets.set(id, bucket);
  if (buckets.size > MAX_CHANNEL_BUCKETS) buckets.delete(buckets.keys().next().value);
  return bucket[type];
}
function get(type, guildId, channelId) {
  const bucket = buckets.get(key(guildId, channelId));
  const entry = bucket?.[type];
  if (!entry) return null;
  if (Date.now() - entry.timestamp > MAX_AGE_MS) { delete bucket[type]; return null; }
  return entry;
}
module.exports = {
  saveDeleted: message => put("deleted", message),
  saveEdited: (oldMessage, newMessage) => put("edited", oldMessage, {
    after: String(newMessage?.content || "").slice(0, 4000), editorId: newMessage?.author?.id || null,
    messageId: newMessage?.id, url: newMessage?.url,
  }),
  saveReaction: (message, user, reaction) => put("reaction", message, {
    reactorId: user?.id || null, reactorTag: user?.tag || user?.username || "Unknown user",
    emoji: reaction?.emoji?.toString?.() || reaction?.emoji?.name || "Unknown emoji",
  }),
  get,
  clear: () => buckets.clear(),
};
