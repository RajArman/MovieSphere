import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../server.js";

// Lives in its own file so it gets a fresh module graph (Vitest isolates
// test files), meaning its own untouched rate-limit counter - independent
// of how many signup/login requests auth.test.js makes in its own run.
describe("auth rate limiting", () => {
  it("blocks login attempts once the request limit is exceeded", async () => {
    const attempt = () =>
      request(app).post("/api/auth/login").send({
        email: "nobody@example.com",
        password: "irrelevant-password",
      });

    let lastRes;
    for (let i = 0; i < 30; i++) {
      lastRes = await attempt();
    }

    // The first 30 requests are handled normally (invalid credentials,
    // not rate limited).
    expect(lastRes.status).toBe(401);

    // Simplest practical check that helmet() is active: Express's default
    // fingerprinting header should be gone from every response.
    expect(lastRes.headers["x-powered-by"]).toBeUndefined();

    // The 31st request in the same window is rejected by the limiter
    // before it ever reaches the login handler.
    const blockedRes = await attempt();
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.success).toBe(false);
  });
});
