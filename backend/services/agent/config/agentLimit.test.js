import test from "node:test";
import assert from "node:assert/strict";
import redis from "../../../shared/redis/redis.js";
import { checkAgentLimit } from "./agentLimit.js";

test.before(() => {
    redis.disconnect();
});

test("increments the per-user agent key with a one-minute window", async (t) => {
    const evalMock = t.mock.method(redis, "eval", async () => [1, 60]);

    await checkAgentLimit("user-1", "coding");

    assert.equal(evalMock.mock.calls.length, 1);
    assert.equal(evalMock.mock.calls[0].arguments[1], 1);
    assert.equal(evalMock.mock.calls[0].arguments[2], "rate:user-1:coding");
    assert.equal(evalMock.mock.calls[0].arguments[3], 60);
});

test("normalizes generated image agents to the image quota", async (t) => {
    const evalMock = t.mock.method(redis, "eval", async () => [1, 60]);

    await checkAgentLimit("user-2", "imageGen");

    assert.equal(evalMock.mock.calls[0].arguments[2], "rate:user-2:image");
});

test("returns a retryable 429 error when the limit is exceeded", async (t) => {
    t.mock.method(redis, "eval", async () => [6, 25]);

    await assert.rejects(checkAgentLimit("user-3", "coding"), (error) => {
        assert.equal(error.status, 429);
        assert.deepEqual(error.data, {
            success: false,
            agent: "coding",
            limit: 5,
            remainingTime: 25,
            retryAfter: "25s",
            message:
                "You have reached the coding limit (5 requests/minute). Try again in 25s.",
        });
        return true;
    });
});
