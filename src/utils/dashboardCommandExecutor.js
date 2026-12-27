const Discord = require("discord.js");

const OPTION_TYPES = Discord.ApplicationCommandOptionType;

function jsonSafe(value) {
    if (value == null) return value;
    if (Array.isArray(value)) return value.map(jsonSafe);
    if (typeof value !== "object") return value;
    if (typeof value.toJSON === "function") return jsonSafe(value.toJSON());
    const output = {};
    for (const [key, entry] of Object.entries(value)) {
        if (typeof entry === "function" || key === "data") continue;
        if (entry == null || ["string", "number", "boolean"].includes(typeof entry)) output[key] = entry;
        else if (Array.isArray(entry)) output[key] = entry.map(jsonSafe);
        else if (typeof entry === "object" && typeof entry.toJSON === "function") output[key] = jsonSafe(entry.toJSON());
    }
    return output;
}

module.exports = function installDashboardCommandExecutor(client) {
    return async function executeDashboardCommand({ guildId, userId, commandName, options = {}, channelId }) {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) throw new Error("Strangle is not connected to that server right now.");

        const [member, botMember] = await Promise.all([
            guild.members.fetch(userId).catch(() => null),
            guild.members.fetchMe().catch(() => guild.members.me),
        ]);
        if (!member) throw new Error("Your Discord account is no longer a member of this server.");
        if (!member.permissions.has(Discord.PermissionFlagsBits.Administrator) && guild.ownerId !== userId) {
            throw new Error("Administrator permission is required to run commands from the dashboard.");
        }
        if (!botMember) throw new Error("Strangle could not verify its server permissions. Try again in a moment.");

        const command = client.commands.get(commandName);
        if (!command?.data || typeof command.run !== "function") {
            throw new Error("That command is not currently loaded by Strangle.");
        }

        const definition = command.data.toJSON();
        const definitions = definition.options || [];
        const subcommandDefinition = definitions.find((option) =>
            option.type === OPTION_TYPES.Subcommand && option.name === options.subcommand
        );
        const subcommandGroup = definitions.find((option) =>
            option.type === OPTION_TYPES.SubcommandGroup && option.name === options.subcommandGroup
        );
        const selectedDefinitions = subcommandGroup
            ? (subcommandGroup.options || []).find((option) =>
                option.type === OPTION_TYPES.Subcommand && option.name === options.subcommand
            )?.options || []
            : subcommandDefinition?.options || definitions.filter((option) =>
                ![OPTION_TYPES.Subcommand, OPTION_TYPES.SubcommandGroup].includes(option.type)
            );

        const hasSubcommands = definitions.some((option) =>
            [OPTION_TYPES.Subcommand, OPTION_TYPES.SubcommandGroup].includes(option.type)
        );
        if (hasSubcommands && !subcommandDefinition && !subcommandGroup) {
            throw new Error("Choose a subcommand before running this command.");
        }
        if (subcommandGroup && !selectedDefinitions.length) {
            throw new Error("That subcommand group or subcommand is not available.");
        }

        const supplied = options.values && typeof options.values === "object" ? options.values : {};
        const allowedNames = new Set(selectedDefinitions.map((option) => option.name));
        for (const name of Object.keys(supplied)) {
            if (!allowedNames.has(name)) throw new Error("An unknown option was supplied: " + name);
        }
        for (const option of selectedDefinitions) {
            if (option.required && (supplied[option.name] === undefined || supplied[option.name] === null || supplied[option.name] === "")) {
                throw new Error("The " + option.name + " option is required.");
            }
        }

        const channel = channelId
            ? await guild.channels.fetch(channelId).catch(() => null)
            : guild.systemChannel || guild.channels.cache.find((item) => item.isTextBased() && item.permissionsFor(botMember)?.has(Discord.PermissionFlagsBits.SendMessages));
        if (channelId && (!channel || channel.guildId !== guildId)) {
            throw new Error("Choose a valid channel from this server.");
        }

        const resolved = new Map();
        for (const option of selectedDefinitions) {
            const raw = supplied[option.name];
            if (raw === undefined || raw === null || raw === "") continue;
            if (option.type === OPTION_TYPES.User) {
                const user = await client.users.fetch(String(raw)).catch(() => null);
                if (!user) throw new Error("Could not find the selected Discord user for " + option.name + ".");
                const targetMember = await guild.members.fetch(user.id).catch(() => null);
                resolved.set(option.name, { user, member: targetMember, role: null });
            } else if (option.type === OPTION_TYPES.Mentionable) {
                const user = await client.users.fetch(String(raw)).catch(() => null);
                if (user) {
                    const targetMember = await guild.members.fetch(user.id).catch(() => null);
                    resolved.set(option.name, { user, member: targetMember, role: null });
                } else {
                    const role = await guild.roles.fetch(String(raw)).catch(() => null);
                    if (!role) throw new Error("Choose a valid user or role for " + option.name + ".");
                    resolved.set(option.name, { role });
                }
            } else if (option.type === OPTION_TYPES.Channel) {
                const target = await guild.channels.fetch(String(raw)).catch(() => null);
                if (!target || target.guildId !== guildId) throw new Error("Choose a channel from this server for " + option.name + ".");
                resolved.set(option.name, { channel: target });
            } else if (option.type === OPTION_TYPES.Role) {
                const role = await guild.roles.fetch(String(raw)).catch(() => null);
                if (!role) throw new Error("Choose a role from this server for " + option.name + ".");
                resolved.set(option.name, { role });
            }
        }

        const getValue = (name) => supplied[name] ?? null;
        const optionApi = {
            _hoistedOptions: selectedDefinitions.filter((option) => supplied[option.name] !== undefined).map((option) => ({
                name: option.name, type: option.type, value: supplied[option.name],
            })),
            getSubcommand: (required = true) => {
                if (options.subcommand) return options.subcommand;
                if (required) throw new Error("A subcommand is required.");
                return null;
            },
            getSubcommandGroup: (required = false) => {
                if (options.subcommandGroup) return options.subcommandGroup;
                if (required) throw new Error("A subcommand group is required.");
                return null;
            },
            getString: (name) => getValue(name),
            getInteger: (name) => getValue(name),
            getNumber: (name) => getValue(name),
            getBoolean: (name) => getValue(name),
            getUser: (name) => resolved.get(name)?.user || null,
            getMember: (name) => resolved.get(name)?.member || null,
            getChannel: (name) => resolved.get(name)?.channel || null,
            getRole: (name) => resolved.get(name)?.role || null,
            getMentionable: (name) => resolved.get(name)?.user || resolved.get(name)?.role || null,
            getAttachment: () => null,
        };

        const captured = { content: "", embeds: [], components: [], ephemeral: false };
        let responseMessage = null;
        let deliveryError = null;
        const savePayload = async (payload = {}, followUp = false) => {
            if (typeof payload === "string") payload = { content: payload };
            if (payload.content !== undefined) captured.content = String(payload.content ?? "").slice(0, 4000);
            if (payload.embeds !== undefined) captured.embeds = jsonSafe(payload.embeds).slice(0, 10);
            if (payload.components !== undefined) captured.components = jsonSafe(payload.components).slice(0, 5);
            if (payload.ephemeral !== undefined || payload.flags !== undefined) {
                captured.ephemeral = Boolean(payload.ephemeral || (Number(payload.flags) & Discord.MessageFlags.Ephemeral));
            }
            if (channel?.isTextBased?.() && typeof channel.send === "function" && !captured.ephemeral) {
                const outgoing = { allowedMentions: { parse: [] } };
                if (captured.content) outgoing.content = captured.content;
                if (captured.embeds.length) outgoing.embeds = captured.embeds;
                if (captured.components.length) outgoing.components = captured.components;
                if (outgoing.content || outgoing.embeds?.length || outgoing.components?.length) {
                    try {
                        if (followUp || !responseMessage) {
                            responseMessage = await channel.send(outgoing);
                        } else {
                            await responseMessage.edit(outgoing);
                        }
                    } catch (error) {
                        deliveryError = "The command ran, but Strangle couldn't post its response in the selected channel. Check the bot's Send Messages and Embed Links permissions.";
                        console.warn("[STRANGLE DASHBOARD API] Command response delivery failed:", error?.message || error);
                    }
                }
            }
            return { id: responseMessage?.id || "dashboard-command-result", ...captured };
        };
        const interaction = {
            id: "dashboard-" + Date.now(),
            applicationId: client.application?.id,
            commandName,
            guildId,
            guild,
            channelId: channel?.id || null,
            channel,
            user: member.user,
            member,
            memberPermissions: member.permissions,
            appPermissions: channel?.permissionsFor(botMember) || botMember.permissions,
            options: optionApi,
            deferred: false,
            replied: false,
            isChatInputCommand: () => true,
            inGuild: () => true,
            isRepliable: () => true,
            isButton: () => false,
            isStringSelectMenu: () => false,
            deferReply: async (payload = {}) => {
                interaction.deferred = true;
                captured.ephemeral = Boolean(payload.ephemeral || (Number(payload.flags) & Discord.MessageFlags.Ephemeral));
                return { id: "dashboard-command-result" };
            },
            reply: async (payload) => {
                interaction.replied = true;
                return savePayload(payload);
            },
            editReply: async (payload) => {
                interaction.replied = true;
                return savePayload(payload);
            },
            followUp: async (payload) => savePayload(payload, true),
            fetchReply: async () => ({ id: "dashboard-command-result", ...captured }),
            deleteReply: async () => { captured.content = ""; captured.embeds = []; captured.components = []; },
        };

        const requiredPermissions = definition.default_member_permissions;
        if (requiredPermissions && !member.permissions.has(BigInt(requiredPermissions)) && guild.ownerId !== userId) {
            throw new Error("Your server permissions do not allow this command.");
        }

        const commandLabel = "/" + commandName + (options.subcommand ? " " + options.subcommand : "");
        await command.run(client, interaction, optionApi._hoistedOptions);
        if (typeof client.logCommand === "function") {
            await client.logCommand({
                command: commandLabel,
                user: member.user,
                guild,
                channel,
                source: "Dashboard command",
            }).catch((error) => {
                console.warn("[STRANGLE DASHBOARD API] Command logging failed:", error?.message || error);
            });
        }
        return {
            success: true,
            command: "/" + commandName + (options.subcommand ? " " + options.subcommand : ""),
            result: captured,
            note: deliveryError || (captured.content || captured.embeds.length
                ? null
                : "The command ran, but it did not return a message that can be displayed in the dashboard. Check Discord for its result."),
        };
    };
};
