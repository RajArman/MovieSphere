import { describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../services/geminiService.js", () => ({
  getMovieNamesFromPrompt: vi.fn(),
}));

import { getMovieNamesFromPrompt } from "../services/geminiService.js";
import app from "../server.js";

const validUser = {
  username: "aitestuser",
  email: "aitest@example.com",
  password: "correct-password-123",
};

describe("POST /api/ai/recommend failure handling", () => {
  it("returns 503 with the fallback payload when the AI call fails, instead of a disguised 200", async () => {
    getMovieNamesFromPrompt.mockRejectedValueOnce(new Error("Gemini is down"));

    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    const cookie = signupRes.headers["set-cookie"];

    const res = await request(app)
      .post("/api/ai/recommend")
      .set("Cookie", cookie)
      .send({ prompt: "mind-bending thriller" });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(true);
    expect(res.body.fallback).toBe(true);
    expect(res.body.movies.length).toBeGreaterThan(0);
  });
});
