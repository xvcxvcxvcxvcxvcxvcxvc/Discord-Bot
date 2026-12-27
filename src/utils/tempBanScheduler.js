const TempBan = require("../database/models/tempban");

const SWEEP_INTERVAL = 15_000;
const BATCH_SIZE = 50;
const CLAIM_DURATION = 120_000;
const BASE_RETRY_DELAY = 30_000;
const MAX_RETRY_DELAY = 60 * 60 * 1000;

function retryDelay(retries) {
  const exponent = Math.max(0, Math.min(10, Number(retries) || 0));
  return Math.min(MAX_RETRY_DELAY, BASE_RETRY_DELAY * (2 ** exponent));
}

function isMissingGuild(error) {
  return Number(error?.code) === 10004 || Number(error?.status) === 404;
}

function isAlreadyUnbanned(error) {
  return Number(error?.code) === 10026 || Number(error?.status) === 404;
}

async function sweepExpiredTempBans(client) {
  if (client._strangleTempBanSweepRunning) return;
  client._strangleTempBanSweepRunning = true;

  try {
    const now = Date.now();
    const due = await TempBan.find({
      expires: { $lte: new Date(now) },
      $and: [
        { $or: [{ retryAt: { $lte: now } }, { retryAt: { $exists: false } }] },
        { $or: [{ processingUntil: { $lte: now } }, { processingUntil: { $exists: false } }] },
      ],
    })
      .sort({ expires: 1 })
      .limit(BATCH_SIZE)
      .lean();

    for (const item of due) {
      const claimTime = Date.now();
      const claimed = await TempBan.findOneAndUpdate(
        {
          _id: item._id,
          expires: { $lte: new Date(claimTime) },
          $and: [
            { $or: [{ retryAt: { $lte: claimTime } }, { retryAt: { $exists: false } }] },
            { $or: [{ processingUntil: { $lte: claimTime } }, { processingUntil: { $exists: false } }] },
          ],
        },
        { $set: { processingUntil: claimTime + CLAIM_DURATION } },
        { new: true },
      ).lean();

      if (!claimed) continue;

      try {
        let guild = client.guilds.cache.get(claimed.guildId);
        if (!guild) {
          try {
            guild = await client.guilds.fetch(claimed.guildId);
          } catch (error) {
            if (isMissingGuild(error)) {
              await TempBan.deleteOne({ _id: claimed._id });
              continue;
            }
            throw error;
          }
        }

        try {
          await guild.members.unban(claimed.userId, "Strangle temporary ban expired");
        } catch (error) {
          if (!isAlreadyUnbanned(error)) throw error;
        }

        await TempBan.deleteOne({ _id: claimed._id });
      } catch (error) {
        const retries = Number(claimed.retries || 0) + 1;
        await TempBan.updateOne(
          { _id: claimed._id },
          {
            $inc: { retries: 1 },
            $set: {
              retryAt: Date.now() + retryDelay(retries),
              processingUntil: 0,
            },
          },
        ).catch((updateError) => {
          console.error("[STRANGLE TEMPBAN] Could not schedule a retry:", updateError);
        });
        console.error(
          `[STRANGLE TEMPBAN] Could not expire ${claimed.userId} in ${claimed.guildId}; retry ${retries} scheduled.`,
          error?.message || error,
        );
      }
    }
  } catch (error) {
    console.error("[STRANGLE TEMPBAN] Expiry sweep failed:", error);
  } finally {
    client._strangleTempBanSweepRunning = false;
  }
}

function shouldRunTempBanScheduler(client) {
  return !client?.shard || client.shard.ids?.[0] === 0;
}

function startTempBanScheduler(client) {
  // All shards load handlers, but one scheduler per sharded cluster is enough.
  if (!shouldRunTempBanScheduler(client) || client._strangleTempBanTimer) return;

  void sweepExpiredTempBans(client);
  client._strangleTempBanTimer = setInterval(
    () => void sweepExpiredTempBans(client),
    SWEEP_INTERVAL,
  );
  client._strangleTempBanTimer.unref?.();
}

module.exports = {
  startTempBanScheduler,
  sweepExpiredTempBans,
  retryDelay,
  shouldRunTempBanScheduler,
};
