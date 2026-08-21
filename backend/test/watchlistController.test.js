import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../server.js";

const validUser = {
  username: "watchlisttestuser",
  email: "watchlisttest@example.com",
  password: "correct-password-123",
};

describe("POST /api/watchlist concurrency", () => {
  it("stores the same movie exactly once even when added concurrently", async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    const cookie = signupRes.headers["set-cookie"];

    const movie = {
      tmdbId: 42,
      title: "The Hitchhiker's Guide",
      posterPath: "/poster.jpg",
    };

    const attempt = () =>
      request(app).post("/api/watchlist").set("Cookie", cookie).send(movie);

    await Promise.all([attempt(), attempt(), attempt(), attempt(), attempt()]);

    const getRes = await request(app)
      .get("/api/watchlist")
      .set("Cookie", cookie);

    const matches = getRes.body.filter((m) => m.tmdbId === movie.tmdbId);
    expect(matches.length).toBe(1);
  });
});
