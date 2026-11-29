import { describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../services/tmdbService.js", () => ({
  fetchTrendingMovies: vi.fn(),
  fetchPopularMovies: vi.fn(),
  fetchTopRatedMovies: vi.fn(),
  fetchUpcomingMovies: vi.fn(),
  searchMoviesFromTMDB: vi.fn(),
  fetchMovieGenres: vi.fn(),
  discoverMoviesFromTMDB: vi.fn(),
  fetchMovieDetails: vi.fn(),
  fetchMovieVideos: vi.fn(),
  fetchMovieCredits: vi.fn(),
  fetchMovieRecommendations: vi.fn(),
}));

vi.mock("../services/geminiService.js", () => ({
  getMovieNamesFromPrompt: vi.fn(),
  parseNaturalLanguageMovieSearch: vi.fn(),
}));

import {
  fetchMovieCredits,
  fetchMovieRecommendations,
  fetchMovieVideos,
  fetchMovieGenres,
  discoverMoviesFromTMDB,
  searchMoviesFromTMDB,
} from "../services/tmdbService.js";
import { parseNaturalLanguageMovieSearch } from "../services/geminiService.js";
import app from "../server.js";

describe("GET /api/movies/:id/credits", () => {
  it("returns the billed cast (max 12) and the directors only", async () => {
    fetchMovieCredits.mockResolvedValueOnce({
      id: 27205,
      cast: Array.from({ length: 20 }, (_, i) => ({
        id: i,
        name: `Actor ${i}`,
        character: `Role ${i}`,
        profile_path: null,
        popularity: 1,
      })),
      crew: [
        { id: 525, name: "Christopher Nolan", job: "Director" },
        { id: 1, name: "Someone", job: "Editor" },
      ],
    });

    const res = await request(app).get("/api/movies/27205/credits");

    expect(res.status).toBe(200);
    expect(fetchMovieCredits).toHaveBeenCalledWith("27205");
    expect(res.body.cast).toHaveLength(12);
    expect(res.body.cast[0]).toEqual({
      id: 0,
      name: "Actor 0",
      character: "Role 0",
      profile_path: null,
    });
    expect(res.body.directors).toEqual([{ id: 525, name: "Christopher Nolan" }]);
  });
});

describe("GET /api/movies/:id/recommendations", () => {
  it("passes the TMDB list through with the page number", async () => {
    fetchMovieRecommendations.mockResolvedValueOnce({
      page: 2,
      results: [{ id: 155, title: "The Dark Knight" }],
      total_pages: 3,
      total_results: 50,
    });

    const res = await request(app).get("/api/movies/27205/recommendations?page=2");

    expect(res.status).toBe(200);
    expect(fetchMovieRecommendations).toHaveBeenCalledWith("27205", 2);
    expect(res.body.results[0].title).toBe("The Dark Knight");
  });
});

describe("GET /api/movies/:id/videos", () => {
  it("returns the videos used to embed the YouTube trailer", async () => {
    fetchMovieVideos.mockResolvedValueOnce({
      id: 27205,
      results: [{ id: "v1", key: "YoHD9XEInc0", site: "YouTube", type: "Trailer" }],
    });

    const res = await request(app).get("/api/movies/27205/videos");

    expect(res.status).toBe(200);
    expect(res.body.results[0]).toMatchObject({ site: "YouTube", type: "Trailer" });
  });
});

describe("GET /api/movies/search", () => {
  it("forwards query and page to TMDB", async () => {
    searchMoviesFromTMDB.mockResolvedValueOnce({ page: 3, results: [], total_pages: 3, total_results: 0 });

    const res = await request(app).get("/api/movies/search?query=matrix&page=3");

    expect(res.status).toBe(200);
    expect(searchMoviesFromTMDB).toHaveBeenCalledWith("matrix", 3);
  });
});

describe("POST /api/movies/natural-search (Gemini)", () => {
  it("turns Gemini's filters into a multi-parameter TMDB discover call", async () => {
    const signup = await request(app).post("/api/auth/signup").send({
      username: "nlsearcher",
      email: "nlsearcher@example.com",
      password: "password-123",
    });
    const cookie = signup.headers["set-cookie"];

    parseNaturalLanguageMovieSearch.mockResolvedValueOnce({
      genres: ["Science Fiction", "thriller", "Not A Genre"],
      yearFrom: 2010,
      yearTo: 2019,
      minRating: 7,
      minRuntime: null,
      maxRuntime: 150,
      sortBy: "vote_average.desc",
    });
    fetchMovieGenres.mockResolvedValueOnce({
      genres: [
        { id: 878, name: "Science Fiction" },
        { id: 53, name: "Thriller" },
      ],
    });
    discoverMoviesFromTMDB.mockResolvedValueOnce({
      page: 1,
      results: [{ id: 27205, title: "Inception" }],
      total_pages: 1,
      total_results: 1,
    });

    const res = await request(app)
      .post("/api/movies/natural-search")
      .set("Cookie", cookie)
      .send({ prompt: "smart sci-fi thrillers from the 2010s under 2.5 hours" });

    expect(res.status).toBe(200);
    expect(parseNaturalLanguageMovieSearch).toHaveBeenCalledWith(
      "smart sci-fi thrillers from the 2010s under 2.5 hours"
    );
    expect(discoverMoviesFromTMDB).toHaveBeenCalledWith({
      genreIds: [878, 53],
      yearFrom: 2010,
      yearTo: 2019,
      minRating: 7,
      minRuntime: null,
      maxRuntime: 150,
      sortBy: "vote_average.desc",
      page: 1,
    });
    expect(res.body.results[0].title).toBe("Inception");
    expect(res.body.filters.genres).toContain("Science Fiction");
  });
});
