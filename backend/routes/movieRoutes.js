import express from "express";

import {
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  searchMovies,
  naturalLanguageSearch,
  getMovieDetails,
  getMovieVideos,
  getMovieCredits,
  getMovieRecommendations,
} from "../controllers/movieController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/trending", getTrendingMovies);

router.get("/popular", getPopularMovies);

router.get("/top-rated", getTopRatedMovies);

router.get("/upcoming", getUpcomingMovies);

router.get("/search", searchMovies);

router.post("/natural-search", protect, naturalLanguageSearch);

router.get("/:id", getMovieDetails);

router.get("/:id/videos", getMovieVideos);

router.get("/:id/credits", getMovieCredits);

router.get("/:id/recommendations", getMovieRecommendations);

export default router;