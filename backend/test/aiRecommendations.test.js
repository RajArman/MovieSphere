import { describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../services/geminiService.js", () => ({
  getMovieNamesFromPrompt: vi.fn(),
  parseNaturalLanguageMovieSearch: vi.fn(),
}));

vi.mock("../services/tmdbService.js", async (importOriginal) => ({
  ...(await importOriginal()),
  searchMoviesFromTMDB: vi.fn(),
}));

import { getMovieNamesFromPrompt } from "../services/geminiService.js";
import { searchMoviesFromTMDB } from "../services/tmdbService.js";
import app from "../server.js";

const TMDB = {
  Inception: { id: 27205, title: "Inception" },
  Arrival: { id: 329865, title: "Arrival" },
  Interstellar: { id: 157336, title: "Interstellar" },
  Tenet: { id: 577922, title: "Tenet" },
  "Fight Club": { id: 550, title: "Fight Club" },
};

const signupAs = async (name) => {
  const res = await request(app).post("/api/auth/signup").send({
    username: name,
    email: `${name}@example.com`,
    password: "password-123",
  });
  return res.headers["set-cookie"];
};

describe("POST /api/ai/recommend preference signals", () => {
  it("sends favorites, watchlist and ratings to Gemini and never returns a movie the user already has", async () => {
    const cookie = await signupAs("signaluser");

    await request(app).post("/api/favorites").set("Cookie", cookie)
      .send({ tmdbId: 27205, title: "Inception", posterPath: null });
    await request(app).post("/api/watchlist").set("Cookie", cookie)
      .send({ tmdbId: 329865, title: "Arrival", posterPath: null });
    await request(app).post("/api/reviews").set("Cookie", cookie)
      .send({ tmdbId: 157336, movieTitle: "Interstellar", rating: 5 });
    await request(app).post("/api/reviews").set("Cookie", cookie)
      .send({ tmdbId: 550, movieTitle: "Fight Club", rating: 1 });

    // Gemini ignores the instruction and echoes movies the user already knows.
    getMovieNamesFromPrompt.mockResolvedValueOnce([
      "Inception", "Arrival", "Interstellar", "Tenet", "Tenet",
    ]);
    searchMoviesFromTMDB.mockImplementation(async (name) => ({
      results: TMDB[name] ? [TMDB[name]] : [],
    }));

    const res = await request(app)
      .post("/api/ai/recommend")
      .set("Cookie", cookie)
      .send({ prompt: "cerebral sci-fi" });

    expect(res.status).toBe(200);
    expect(getMovieNamesFromPrompt).toHaveBeenCalledWith(
      "cerebral sci-fi",
      ["Inception"],
      ["Arrival"],
      ["Interstellar"],
      ["Fight Club"]
    );
    expect(res.body.movies.map((m) => m.id)).toEqual([577922]);
    expect(res.body.signals).toEqual({ favorites: 1, watchlist: 1, ratings: 2 });
  });

  it("treats a 3-star rating as neither liked nor disliked, but still excludes it", async () => {
    const cookie = await signupAs("neutraluser");
    await request(app).post("/api/reviews").set("Cookie", cookie)
      .send({ tmdbId: 577922, movieTitle: "Tenet", rating: 3 });

    getMovieNamesFromPrompt.mockResolvedValueOnce(["Tenet", "Inception"]);
    searchMoviesFromTMDB.mockImplementation(async (name) => ({ results: [TMDB[name]] }));

    const res = await request(app)
      .post("/api/ai/recommend")
      .set("Cookie", cookie)
      .send({ prompt: "anything" });

    expect(res.status).toBe(200);
    expect(getMovieNamesFromPrompt).toHaveBeenLastCalledWith("anything", [], [], [], []);
    expect(res.body.movies.map((m) => m.id)).toEqual([27205]);
  });
});
