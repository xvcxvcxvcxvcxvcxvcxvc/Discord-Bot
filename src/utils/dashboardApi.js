const http = require("node:http");
const crypto = require("node:crypto");

const MAX_BODY_BYTES = 64 * 1024;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const requestCounts = new Map();

function send(response, status, payload) {
    const body = JSON.stringify(payload);
    response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(body),
    });
    response.end(body);
}

function authorized(request, secret) {
    const header = request.headers.authorization || "";
    const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
    const expected = Buffer.from(secret);
    const actual = Buffer.from(supplied);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function allowRequest(request) {
    const now = Date.now();
    const key = request.socket.remoteAddress || "unknown";
    const current = requestCounts.get(key);
    if (!current || now - current.startedAt >= WINDOW_MS) {
        requestCounts.set(key, { startedAt: now, count: 1 });
        return true;
    }
    current.count += 1;
    return current.count <= MAX_REQUESTS_PER_WINDOW;
}

async function readJson(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) throw new Error("Request body is too large.");
        chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

module.exports = function startDashboardApi(manager) {
    const secret = process.env.DASHBOARD_API_SECRET;
    if (!secret || secret.length < 32) {
        console.warn("[STRANGLE DASHBOARD API] Disabled. Set DASHBOARD_API_SECRET (at least 32 characters) in Railway.");
        return null;
    }

    const server = http.createServer(async (request, response) => {
        const url = new URL(request.url || "/", "http://localhost");
        if (request.method === "GET" && url.pathname === "/health") {
            return send(response, 200, { ok: true, service: "strangle-dashboard-api" });
        }
        if (request.method !== "POST" || url.pathname !== "/v1/commands/execute") {
            return send(response, 404, { error: "Not found." });
        }
        if (!authorized(request, secret)) {
            return send(response, 401, { error: "Unauthorized." });
        }
        if (!allowRequest(request)) {
            return send(response, 429, { error: "Too many dashboard requests. Wait a minute and try again." });
        }

        let payload;
        try {
            payload = await readJson(request);
        } catch (error) {
            return send(response, 400, { error: error.message === "Request body is too large." ? error.message : "Send valid JSON." });
        }

        const { guildId, userId, commandName, options = {}, channelId } = payload || {};
        if (!/^\d{17,20}$/.test(String(guildId || "")) ||
            !/^\d{17,20}$/.test(String(userId || "")) ||
            !/^[a-z0-9_-]{1,32}$/i.test(String(commandName || "")) ||
            (channelId && !/^\d{17,20}$/.test(String(channelId)))) {
            return send(response, 400, { error: "The server, user, command, or channel selection is invalid." });
        }
        if (!options || typeof options !== "object" || Array.isArray(options)) {
            return send(response, 400, { error: "Command options must be an object." });
        }

        try {
            const results = await manager.broadcastEval(async (client, context) => {
                if (!client.guilds.cache.has(context.guildId)) return null;
                if (typeof client.executeDashboardCommand !== "function") {
                    throw new Error("Dashboard command execution is not initialized on this shard.");
                }
                return client.executeDashboardCommand(context);
            }, { context: { guildId, userId, commandName, options, channelId } });

            const result = results.find((entry) => entry !== null && entry !== undefined);
            if (!result) return send(response, 404, { error: "Strangle could not find that server on an active shard." });
            return send(response, 200, result);
        } catch (error) {
            console.error("[STRANGLE DASHBOARD API] Command execution failed:", error?.stack || error);
            return send(response, 400, { error: error?.message || "The command could not be executed." });
        }
    });

    // Railway public networking is configured to forward to target port 8787.
    // Bind explicitly to that same port instead of allowing an unrelated PORT
    // environment variable to silently move the listener away from the domain target.
    const port = 8787;
    server.listen(port, "0.0.0.0", () => {
        console.log("[STRANGLE DASHBOARD API] Listening on port " + port + ".");
        if (process.env.PORT && Number(process.env.PORT) !== port) {
            console.warn("[STRANGLE DASHBOARD API] Railway PORT is " + process.env.PORT + "; public networking target must remain 8787.");
        }
    });
    server.on("error", (error) => {
        console.error("[STRANGLE DASHBOARD API] Server error:", error);
    });
    return server;
};
