import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../server.js";
import Review from "../models/Review.js";

describe("Review compound unique index {user, tmdbId}", () => {
  it("is declared unique on the model", async () => {
    await Review.init();
    const indexes = await Review.collection.indexes();
    const compound = indexes.find(
      (index) => index.key.user === 1 && index.key.tmdbId === 1
    );
    expect(compound?.unique).toBe(true);
  });

  it("keeps exactly one review per user per movie under 10 concurrent submissions", async () => {
    const signup = await request(app).post("/api/auth/signup").send({
      username: "reviewracer",
      email: "reviewracer@example.com",
      password: "password-123",
    });
    const cookie = signup.headers["set-cookie"];
    await Review.init();

    const responses = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        request(app)
          .post("/api/reviews")
          .set("Cookie", cookie)
          .send({ tmdbId: 550, movieTitle: "Fight Club", rating: (i % 5) + 1 })
      )
    );

    // Either the upsert succeeded or the unique index rejected the racing insert.
    for (const res of responses) expect([200, 409]).toContain(res.status);
    expect(await Review.countDocuments({ tmdbId: 550 })).toBe(1);
  });
});
