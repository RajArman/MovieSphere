import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../server.js";

const validUser = {
  username: "favoritestestuser",
  email: "favoritestest@example.com",
  password: "correct-password-123",
};

describe("POST /api/favorites concurrency", () => {
  it("stores the same movie exactly once even when added concurrently", async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    const cookie = signupRes.headers["set-cookie"];

    const movie = {
      tmdbId: 99,
      title: "Arrival",
      posterPath: "/poster.jpg",
    };

    const attempt = () =>
      request(app).post("/api/favorites").set("Cookie", cookie).send(movie);

    await Promise.all([attempt(), attempt(), attempt(), attempt(), attempt()]);

    const getRes = await request(app)
      .get("/api/favorites")
      .set("Cookie", cookie);

    const matches = getRes.body.filter((m) => m.tmdbId === movie.tmdbId);
    expect(matches.length).toBe(1);
  });
});
