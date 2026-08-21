import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../server.js";

const validUser = {
  username: "reviewtestuser",
  email: "reviewtest@example.com",
  password: "correct-password-123",
};

describe("POST /api/reviews", () => {
  it("returns 400 with a clean validation message for an out-of-range rating, not a raw 500", async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    const cookie = signupRes.headers["set-cookie"];

    const res = await request(app)
      .post("/api/reviews")
      .set("Cookie", cookie)
      .send({
        tmdbId: 12345,
        movieTitle: "Some Movie",
        rating: 10,
        comment: "Way out of range",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/rating/i);
  });
});
