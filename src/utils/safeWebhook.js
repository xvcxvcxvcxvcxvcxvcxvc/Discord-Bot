/**
 * Wrap an optional Discord webhook so logging outages never create
 * unhandled promise rejections or interrupt bot startup.
 */
module.exports = function safeWebhook(webhook, label = "webhook") {
  return {
    async send(payload) {
      if (!webhook?.send) return null;

      try {
        return await webhook.send(payload);
      } catch (error) {
        console.warn("[STRANGLE " + label + "] Webhook delivery failed:", error?.message || error);
        return null;
      }
    },
  };
};
