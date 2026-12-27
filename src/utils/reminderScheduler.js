const Discord = require("discord.js");
const Reminder = require("../database/models/reminder");

const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 25;
const RETRY_DELAY = 30 * 60 * 1000;

async function deliverDueReminders(client) {
  if (client._strangleReminderSweepRunning) return;
  client._strangleReminderSweepRunning = true;

  try {
    const now = Date.now();
    const due = await Reminder.find({
      endTime: { $lte: now },
      $and: [
        {
          $or: [
            { NextAttemptAt: { $lte: now } },
            { NextAttemptAt: { $exists: false } },
          ],
        },
        {
          $or: [
            { Attempts: { $lt: MAX_ATTEMPTS } },
            { Attempts: { $exists: false } },
          ],
        },
      ],
    })
      .sort({ endTime: 1 })
      .limit(BATCH_SIZE)
      .lean();

    for (const item of due) {
      // Claim this reminder for the current sweep before sending. This keeps
      // overlapping worker instances from immediately delivering it twice.
      const claimed = await Reminder.findOneAndUpdate(
        {
          _id: item._id,
          endTime: { $lte: Date.now() },
          $and: [
            {
              $or: [
                { NextAttemptAt: { $lte: Date.now() } },
                { NextAttemptAt: { $exists: false } },
              ],
            },
            {
              $or: [
                { Attempts: { $lt: MAX_ATTEMPTS } },
                { Attempts: { $exists: false } },
              ],
            },
          ],
        },
        {
          $inc: { Attempts: 1 },
          $set: { NextAttemptAt: Date.now() + RETRY_DELAY },
        },
        { new: true },
      ).lean();

      if (!claimed) continue;

      try {
        const user = await client.users.fetch(claimed.User);
        const embed = new Discord.EmbedBuilder()
          .setColor(client.config.colors.normal)
          .setTitle("STRANGLE  /  REMINDER")
          .setDescription(String(claimed.Text).slice(0, 4000))
          .addFields({
            name: "Scheduled for",
            value: `<t:${Math.floor(claimed.endTime / 1000)}:F>`,
            inline: true,
          })
          .setTimestamp();

        await user.send({
          embeds: [embed],
          allowedMentions: { parse: [] },
        });
        await Reminder.deleteOne({ _id: claimed._id });
      } catch (error) {
        if (claimed.Attempts >= MAX_ATTEMPTS) {
          await Reminder.deleteOne({ _id: claimed._id });
          console.warn(`[STRANGLE REMINDERS] Delivery abandoned for user ${claimed.User} after ${MAX_ATTEMPTS} attempts.`);
        } else {
          await Reminder.updateOne(
            { _id: claimed._id },
            { $set: { NextAttemptAt: Date.now() + RETRY_DELAY } },
          );
          console.warn(`[STRANGLE REMINDERS] Delivery attempt ${claimed.Attempts} failed for user ${claimed.User}.`, error?.message || error);
        }
      }
    }
  } catch (error) {
    console.error("[STRANGLE REMINDERS] Scheduler sweep failed:", error);
  } finally {
    client._strangleReminderSweepRunning = false;
  }
}

function shouldRunReminderScheduler(client) {
  return !client?.shard || client.shard.ids?.[0] === 0;
}

function startReminderScheduler(client) {
  // One worker for the whole sharded bot avoids every shard competing for the
  // same pending reminders. Due reminders are persisted in MongoDB.
  if (!shouldRunReminderScheduler(client) || client._strangleReminderTimer) return;

  deliverDueReminders(client);
  client._strangleReminderTimer = setInterval(
    () => deliverDueReminders(client),
    15_000,
  );
  client._strangleReminderTimer.unref?.();
}

module.exports = { startReminderScheduler, deliverDueReminders, shouldRunReminderScheduler };
