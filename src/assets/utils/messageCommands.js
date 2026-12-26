// Runs the slash commands from a chat message (".ban @user reason") by building
// an object that behaves like the interaction the command files expect.
const banSchema = require("../../database/models/userBans");

const DEFAULT_PREFIX = "!";
const SUBCOMMAND = 1;
const GROUP = 2;
// Which category wins when several have a subcommand with the same name.
const PRIORITY = ["moderation", "music"];
const LAST = ["developers"];

function rank(name) {
  if (PRIORITY.includes(name)) return PRIORITY.indexOf(name);
  return LAST.includes(name) ? PRIORITY.length + 1 : PRIORITY.length;
}

// Splits on whitespace and keeps "quoted text" together.
function tokenize(input) {
  const tokens = [];
  const pattern = /"([^"]*)"(?=\s|$)|(\S+)/g;
  let match;
  while ((match = pattern.exec(input))) {
    tokens.push({ value: match[1] ?? match[2], start: match.index });
  }
  return tokens;
}

function slashCommands(client) {
  const commands = new Map();
  for (const [name, command] of client.commands) {
    const json = command.data.toJSON();
    // Context menu entries (types 2 and 3) can't be typed.
    if (json.type === undefined || json.type === 1) commands.set(name, json);
  }
  return commands;
}

// Finds the command named by the first tokens.
function resolve(client, tokens) {
  const commands = slashCommands(client);
  const name = tokens[0]?.value.toLowerCase();
  if (!name) return null;

  const find = (options, type, token) =>
    options.find((o) => o.type === type && o.name === token?.value.toLowerCase());

  const top = commands.get(name);
  if (top) {
    const options = top.options || [];
    if (!options.some((o) => o.type === SUBCOMMAND || o.type === GROUP)) {
      return { commandName: name, options, used: 1, path: name };
    }
    const group = find(options, GROUP, tokens[1]);
    const index = group ? 2 : 1;
    const sub = find(group ? group.options : options, SUBCOMMAND, tokens[index]);
    const path = group ? `${name} ${group.name}` : name;
    if (!sub) {
      const names = (group ? group.options : options).map((o) => o.name);
      return { commandName: name, path, choose: names };
    }
    return {
      commandName: name,
      group: group?.name,
      sub: sub.name,
      options: sub.options || [],
      used: index + 1,
      path: `${path} ${sub.name}`,
    };
  }

  if (name === "help") return null;
  // A subcommand typed on its own: direct ones first, then those in groups.
  const direct = [];
  const grouped = [];
  const ordered = [...commands.values()].sort((a, b) => rank(a.name) - rank(b.name));
  for (const command of ordered) {
    for (const option of command.options || []) {
      if (option.type === SUBCOMMAND && option.name === name) {
        direct.push({ command, sub: option });
      }
      if (option.type === GROUP) {
        const sub = find(option.options, SUBCOMMAND, tokens[0]);
        if (sub) grouped.push({ command, group: option.name, sub });
      }
    }
  }
  const match = direct[0] || grouped[0];
  if (!match) return null;
  return {
    commandName: match.command.name,
    group: match.group,
    sub: match.sub.name,
    options: match.sub.options || [],
    used: 1,
    path: match.sub.name,
  };
}

// Turns one word into the value of an option, or undefined if it doesn't fit.
async function convert(option, token, guild, client, message) {
  if (option.choices?.length) {
    const lower = token.toLowerCase();
    const choice = option.choices.find(
      (c) => c.name.toLowerCase() === lower || String(c.value).toLowerCase() === lower,
    );
    return choice && { value: choice.value };
  }

  const id = token.match(/^(?:<(?:@[!&]?|#))?(\d{16,21})>?$/)?.[1];

  switch (option.type) {
    case 3:
      return { value: token };
    case 4:
    case 10: {
      const number = Number(token);
      if (!Number.isFinite(number)) return;
      if (option.type === 4 && !Number.isInteger(number)) return;
      if (option.min_value !== undefined && number < option.min_value) return;
      if (option.max_value !== undefined && number > option.max_value) return;
      return { value: number };
    }
    case 5:
      if (/^(true|yes|on)$/i.test(token)) return { value: true };
      if (/^(false|no|off)$/i.test(token)) return { value: false };
      return;
    case 6: {
      if (!id || /^<(#|@&)/.test(token)) return;
      const user = await client.users.fetch(id).catch(() => null);
      if (!user) return;
      const member = await guild.members.fetch(id).catch(() => null);
      return { value: id, user, member };
    }
    case 7: {
      const channel = id
        ? guild.channels.cache.get(id)
        : guild.channels.cache.find(
            (c) => c.name.toLowerCase() === token.replace(/^#/, "").toLowerCase(),
          );
      if (!channel) return;
      if (option.channel_types && !option.channel_types.includes(channel.type)) return;
      return { value: channel.id, channel };
    }
    case 8: {
      const role = id
        ? guild.roles.cache.get(id)
        : guild.roles.cache.find(
            (r) => r.name.toLowerCase() === token.replace(/^@/, "").toLowerCase(),
          );
      return role && { value: role.id, role };
    }
    case 9: {
      const role = id ? guild.roles.cache.get(id) : null;
      if (role) return { value: role.id, role };
      if (!id) return;
      const user = await client.users.fetch(id).catch(() => null);
      if (!user) return;
      const member = await guild.members.fetch(id).catch(() => null);
      return { value: id, user, member };
    }
    case 11: {
      const attachment = message.attachments.first();
      return attachment ? { value: attachment.id, attachment } : undefined;
    }
  }
}

// Returns the parsed options, or null when the input doesn't match them.
async function parseOptions(definitions, tokens, input, message, client) {
  const parsed = [];
  let next = 0;
  for (const [index, option] of definitions.entries()) {
    const token = tokens[next];
    if (option.type === 11) {
      const attachment = message.attachments.first();
      if (!attachment) {
        if (option.required) return null;
      } else {
        parsed.push({ name: option.name, type: option.type, value: attachment.id, attachment });
      }
      continue;
    }
    if (!token) {
      if (option.required) return null;
      continue;
    }
    // A final text option takes everything that is left.
    const takesRest =
      option.type === 3 && !option.choices?.length && index === definitions.length - 1;
    let result;
    if (takesRest) {
      let rest = input.slice(token.start).trim();
      if (
        rest.length >= 2 &&
        ((rest.startsWith('"') && rest.endsWith('"')) ||
          (rest.startsWith("'") && rest.endsWith("'")))
      ) {
        rest = rest.slice(1, -1);
      }
      result = { value: rest };
      next = tokens.length;
    } else {
      result = await convert(option, token.value, message.guild, client, message);
      if (result) next++;
    }
    if (!result) {
      if (option.required) return null;
      continue;
    }
    parsed.push({ name: option.name, type: option.type, ...result });
  }
  return next < tokens.length ? null : parsed;
}

function createInteraction(client, message, target, parsed) {
  const get = (name, key = "value") =>
    parsed.find((o) => o.name === name)?.[key] ?? null;

  let response = null;
  let queue = Promise.resolve();

  const clean = (payload) => {
    const data = typeof payload === "string" ? { content: payload } : { ...payload };
    delete data.withResponse;
    delete data.fetchReply;
    delete data.ephemeral;
    delete data.flags;
    data.allowedMentions ??= {
      ...client.options?.allowedMentions,
      repliedUser: false,
    };
    return data;
  };

  // The first answer replies to the message, later ones edit that reply.
  const respond = (payload) => {
    const result = queue.then(async () => {
      const data = clean(payload);
      if (response) {
        response = await response.edit(data);
      } else {
        // The message may be gone already, for example after ".clear".
        response = await message.reply(data).catch(() => message.channel.send(data));
      }
      response.resource = { message: response };
      return response;
    });
    queue = result.catch(() => {});
    return result;
  };

  return {
    id: message.id,
    client,
    guild: message.guild,
    guildId: message.guild.id,
    channel: message.channel,
    channelId: message.channel.id,
    user: message.author,
    member: message.member,
    commandName: target.commandName,
    createdTimestamp: message.createdTimestamp,
    isCommand: () => true,
    isUserContextMenuCommand: () => false,
    options: {
      _group: target.group ?? null,
      _subcommand: target.sub ?? null,
      _hoistedOptions: parsed,
      getSubcommand: () => target.sub ?? null,
      getSubcommandGroup: () => target.group ?? null,
      getString: (name) => get(name),
      getNumber: (name) => get(name),
      getInteger: (name) => get(name),
      getBoolean: (name) => get(name),
      getUser: (name) => get(name, "user"),
      getChannel: (name) => get(name, "channel"),
      getRole: (name) => get(name, "role"),
      getMentionable: (name) => get(name, "user") || get(name, "role"),
      getAttachment: (name) => get(name, "attachment"),
    },
    deferReply: async () => {
      await message.channel.sendTyping().catch(() => {});
    },
    deferUpdate: async () => {},
    reply: respond,
    editReply: respond,
    editreply: respond,
    followUp: (payload) => message.channel.send(clean(payload)),
  };
}

function usage(prefix, target, definitions) {
  if (target.choose) return `${prefix}${target.path} <${target.choose.join(" | ")}>`;
  const options = definitions.map((o) => {
    const label = o.choices?.length ? o.choices.map((c) => c.name).join("|") : o.name;
    return o.required ? `<${label}>` : `[${label}]`;
  });
  return [`${prefix}${target.path}`, ...options].join(" ");
}

// input is the message without its prefix.
async function runMessageCommand(client, message, input, prefix) {
  const tokens = tokenize(input);
  const target = resolve(client, tokens);
  if (!target) return false;
  if (client.logCommand) {
    await client.logCommand({
      command: `${prefix}${target.path}`,
      user: message.author,
      guild: message.guild,
      channel: message.channel,
      source: "Message command",
    });
  }

  const interaction = createInteraction(client, message, target, []);

  if (await banSchema.findOne({ User: message.author.id })) {
    await client.errNormal(
      {
        error: "You have been banned by the developers of this bot",
        type: "reply",
      },
      interaction,
    );
    return true;
  }

  if (target.sub === "help") {
    const list = client.commands
      .get(target.commandName)
      .data.toJSON()
      .options.map((o) => `\`${o.name}\` - ${o.description}`)
      .join("\n");
    await client.embed(
      {
        title: "❓ Help",
        desc: `Get help with the commands in \`${target.commandName}\` \n\n${list}`,
        type: "reply",
      },
      interaction,
    );
    return true;
  }

  const parsed =
    !target.choose &&
    (await parseOptions(target.options, tokens.slice(target.used), input, message, client));
  if (!parsed) {
    await client.errUsage(
      { usage: usage(prefix, target, target.options), type: "reply" },
      interaction,
    );
    return true;
  }

  const command = client.commands.get(target.commandName);
  const full = createInteraction(client, message, target, parsed);
  await command
    .run(client, full, parsed)
    .catch((err) => client.emit("errorCreate", err, target.commandName, full));
  return true;
}

function resolveMessagePrefix(guildSettings, configuredPrefix) {
  return [
    guildSettings?.CommandPrefix,
    guildSettings?.Prefix,
    configuredPrefix,
    DEFAULT_PREFIX,
  ].find((prefix) => typeof prefix === "string" && prefix.length > 0);
}

module.exports = {
  DEFAULT_PREFIX,
  resolveMessagePrefix,
  runMessageCommand,
  resolve,
  tokenize,
};
