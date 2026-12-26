const Discord = require("discord.js");
const { evaluateCalculatorExpression } = require("../../utils/calculator");

const KEYS = [
  ["(", ")", "^", "%", "AC"],
  ["7", "8", "9", "÷", "DC"],
  ["4", "5", "6", "x", "⌫"],
  ["1", "2", "3", "-", " "],
  [".", "0", "=", "+", " "],
];
const PREFIX = "strangle-calculator:";
const MAX_EXPRESSION_LENGTH = 80;
const COLLECTOR_DURATION = 5 * 60 * 1000;

function makeRows(disabled = false) {
  return KEYS.map((keys, rowIndex) => {
    const row = new Discord.ActionRowBuilder();
    for (const [keyIndex, key] of keys.entries()) {
      const blank = key === " ";
      let style = Discord.ButtonStyle.Secondary;
      if (["AC", "DC", "⌫"].includes(key)) style = Discord.ButtonStyle.Danger;
      else if (key === "=") style = Discord.ButtonStyle.Success;
      else if (["(", ")", "^", "%", "÷", "x", "-", "+", "."].includes(key)) {
        style = Discord.ButtonStyle.Primary;
      }

      const button = new Discord.ButtonBuilder()
        .setCustomId(PREFIX + (blank ? `blank:${rowIndex}:${keyIndex}` : key))
        .setLabel(blank ? "\u200b" : key)
        .setStyle(style)
        .setDisabled(disabled || blank);
      row.addComponents(button);
    }
    return row;
  });
}

function displayEmbed(screen, expired = false) {
  return new Discord.EmbedBuilder()
    .setColor(Discord.Colors.Greyple)
    .setTitle("STRANGLE  /  CALCULATOR")
    .setDescription(String(screen || "0").slice(0, 180))
    .setFooter({
      text: expired
        ? "Session ended · Run /tools calculator to start again"
        : "Private session · Controls expire after 5 minutes",
    });
}

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  let expression = "";
  let screen = "0";
  let justEvaluated = false;

  const message = await client.embed({
    title: "STRANGLE  /  CALCULATOR",
    desc: "0",
    components: makeRows(),
    type: "editreply",
  }, interaction);

  if (!message?.edit || !interaction.channel?.createMessageComponentCollector) {
    return;
  }

  const render = async (expired = false) => {
    await message.edit({
      embeds: [displayEmbed(screen, expired)],
      components: expired ? makeRows(true) : makeRows(),
    }).catch(() => null);
  };

  const collector = interaction.channel.createMessageComponentCollector({
    componentType: Discord.ComponentType.Button,
    time: COLLECTOR_DURATION,
    filter: (component) => component.message.id === message.id
      && component.customId.startsWith(PREFIX),
  });

  collector.on("collect", async (component) => {
    if (component.user.id !== interaction.user.id) {
      return component.reply({
        content: "This calculator belongs to the person who opened it.",
        flags: Discord.MessageFlags.Ephemeral,
      }).catch(() => null);
    }

    await component.deferUpdate().catch(() => null);
    const key = component.customId.slice(PREFIX.length);

    if (key === "AC") {
      expression = "";
      screen = "0";
      justEvaluated = false;
    } else if (key === "DC") {
      collector.stop("disabled");
      return;
    } else if (key === "⌫") {
      expression = expression.slice(0, -1);
      screen = expression || "0";
      justEvaluated = false;
    } else if (key === "=") {
      const result = evaluateCalculatorExpression(expression);
      if (!result.ok) {
        screen = result.error;
      } else {
        expression = result.value;
        screen = result.value;
        justEvaluated = true;
      }
    } else {
      const value = key === "x" ? "*" : key === "÷" ? "/" : key;
      if (justEvaluated && /^[0-9.]$/.test(value)) expression = "";
      justEvaluated = false;

      if (expression.length >= MAX_EXPRESSION_LENGTH) {
        screen = "Expression limit reached. Press AC to clear.";
      } else {
        expression += value;
        screen = expression;
      }
    }

    await render();
  });

  collector.on("end", () => {
    void render(true);
  });
};
