import redis from "../../../shared/redis/redis.js";

const LIMITS = Object.freeze({
    chat: 20,
    coding: 5,
    pdf: 5,
    ppt: 5,
    image: 5,
    search: 5,
});

const WINDOW_SECONDS = 60;
const INCREMENT_RATE_LIMIT_SCRIPT = `
local count = redis.call("INCR", KEYS[1])
if count == 1 or redis.call("TTL", KEYS[1]) < 0 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return { count, redis.call("TTL", KEYS[1]) }
`;

const getRateLimitAgent = (agent) => {
    const normalizedAgent = String(agent || "chat").trim().toLowerCase();
    const aliases = {
        auto: "chat",
        chat: "chat",
        coding: "coding",
        pdf: "pdf",
        pdfrag: "pdf",
        ppt: "ppt",
        image: "image",
        imagegen: "image",
        imageanalyser: "image",
        search: "search",
    };

    return aliases[normalizedAgent] || "chat";
};

const formatRetryAfter = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes > 0) {
        return remainingSeconds > 0
            ? `${minutes}m ${remainingSeconds}s`
            : `${minutes}m`;
    }

    return `${remainingSeconds}s`;
};

export const checkAgentLimit = async (userId, agent) => {
    const normalizedUserId = String(userId || "").trim();
    if (!normalizedUserId) {
        throw new TypeError("A user ID is required to check agent rate limits.");
    }

    const rateLimitAgent = getRateLimitAgent(agent);
    const limit = LIMITS[rateLimitAgent];
    const key = `rate:${normalizedUserId}:${rateLimitAgent}`;
    const [count, ttl] = await redis.eval(
        INCREMENT_RATE_LIMIT_SCRIPT,
        1,
        key,
        WINDOW_SECONDS,
    );

    if (Number(count) <= limit) {
        return;
    }

    const remainingTime = Math.max(1, Number(ttl) || WINDOW_SECONDS);
    const retryAfter = formatRetryAfter(remainingTime);
    const message = `You have reached the ${rateLimitAgent} limit (${limit} requests/minute). Try again in ${retryAfter}.`;
    const error = new Error(message);
    error.status = 429;
    error.data = {
        success: false,
        agent: rateLimitAgent,
        limit,
        remainingTime,
        retryAfter,
        message,
    };
    throw error;
};