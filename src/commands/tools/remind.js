const Schema = require("../../database/models/reminder");
const { parseReminderDuration, MAX_REMINDER_DURATION } = require("../../utils/reminderUtils");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const time = interaction.options.getString("time", true);
  const text = interaction.options.getString("message", true).trim();
  const duration = parseReminderDuration(time);

  if (!duration) {
    return client.errNormal({
      error: "Choose a valid reminder time between 5 seconds and 30 days (for example: 10m, 2h, or 1d).",
      type: "editreply",
    }, interaction);
  }

  if (!text || text.length > 1500) {
    return client.errNormal({
      error: "Your reminder message must contain between 1 and 1,500 characters.",
      type: "editreply",
    }, interaction);
  }

  const endTime = Date.now() + duration;
  try {
    await Schema.create({
      User: interaction.user.id,
      Text: text,
      endTime,
      Attempts: 0,
      NextAttemptAt: 0,
    });

    return client.succNormal({
      text: "Your reminder has been saved. I'll DM you when it's due.",
      fields: [
        { name: "Due", value: `<t:${Math.floor(endTime / 1000)}:F> · <t:${Math.floor(endTime / 1000)}:R>`, inline: false },
        { name: "Reminder", value: text.slice(0, 1024), inline: false },
      ],
      type: "editreply",
    }, interaction);
  } catch (error) {
    client.emit("errorCreate", error, "tools remind", interaction);
  }
};
