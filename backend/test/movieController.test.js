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
}));

import {
  fetchTrendingMovies,
  searchMoviesFromTMDB,
  fetchMovieDetails,
} from "../services/tmdbService.js";
import app from "../server.js";

describe("GET /api/movies/trending", () => {
  it("passes through the TMDB response shape on success", async () => {
    fetchTrendingMovies.mockResolvedValueOnce({
      page: 1,
      results: [
        {
          id: 157336,
          title: "Interstellar",
          poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
          release_date: "2014-11-05",
          vote_average: 8.5,
        },
      ],
      total_pages: 20,
      total_results: 400,
    });

    const res = await request(app).get("/api/movies/trending");

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0]).toMatchObject({
      id: 157336,
      title: "Interstellar",
      poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    });
    expect(fetchTrendingMovies).toHaveBeenCalledWith(1);
  });
});

describe("GET /api/movies/search", () => {
  it("rejects a missing query without ever calling TMDB", async () => {
    const res = await request(app).get("/api/movies/search");

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      message: "Search query is required",
    });
    expect(searchMoviesFromTMDB).not.toHaveBeenCalled();
  });
});

describe("POST /api/movies/natural-search", () => {
  it("requires authentication, unlike the plain search endpoint", async () => {
    const res = await request(app)
      .post("/api/movies/natural-search")
      .send({ prompt: "dark thriller after 2015" });

    expect(res.status).toBe(401);
  });
});

describe("GET /api/movies/:id", () => {
  it("forwards a genuine TMDB 404 for an invalid movie id instead of a raw 500", async () => {
    fetchMovieDetails.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 404,
        data: {
          status_message: "The resource you requested could not be found.",
        },
      },
    });

    const res = await request(app).get("/api/movies/999999999");

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      message: "The resource you requested could not be found.",
    });
  });
});
