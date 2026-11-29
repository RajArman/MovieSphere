import { getMovieNamesFromPrompt } from "../services/geminiService.js";
import { searchMoviesFromTMDB } from "../services/tmdbService.js";
import Favorites from "../models/Favorites.js";
import Watchlist from "../models/Watchlist.js";
import Review from "../models/Review.js";

export const getAiMovieRecommendations = async (req, res, next) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    // Three preference signals: favorites, watchlist and the user's ratings.
    const [favorites, watchlist, reviews] = await Promise.all([
      Favorites.findOne({ user: req.user._id }),
      Watchlist.findOne({ user: req.user._id }),
      Review.find({ user: req.user._id }).select("tmdbId movieTitle rating"),
    ]);

    const favoriteMovies =
      favorites?.movies?.map((movie) => movie.title) || [];

    const watchlistMovies =
      watchlist?.movies?.map((movie) => movie.title) || [];

    const likedRatedMovies = reviews
      .filter((review) => review.rating >= 4)
      .map((review) => review.movieTitle);

    const dislikedRatedMovies = reviews
      .filter((review) => review.rating <= 2)
      .map((review) => review.movieTitle);

    // Movies the user already knows are never recommended back, whatever Gemini says.
    const knownIds = new Set([
      ...(favorites?.movies || []).map((movie) => Number(movie.tmdbId)),
      ...(watchlist?.movies || []).map((movie) => Number(movie.tmdbId)),
      ...reviews.map((review) => Number(review.tmdbId)),
    ]);

    const movieNames = await getMovieNamesFromPrompt(
      prompt,
      favoriteMovies,
      watchlistMovies,
      likedRatedMovies,
      dislikedRatedMovies
    );

    // Resolve Gemini's titles on TMDB in parallel.
    const lookups = await Promise.all(
      movieNames.map(async (movieName) => {
        try {
          const tmdbData = await searchMoviesFromTMDB(movieName);
          return tmdbData.results?.[0] || null;
        } catch (err) {
          console.error(`TMDB search failed for ${movieName}:`, err.message);
          return null;
        }
      })
    );

    const movieResults = [];
    for (const movie of lookups) {
      if (!movie || knownIds.has(Number(movie.id))) continue;
      knownIds.add(Number(movie.id)); // also drops duplicates
      movieResults.push(movie);
    }

    res.json({
      success: true,
      movies: movieResults,
      signals: {
        favorites: favoriteMovies.length,
        watchlist: watchlistMovies.length,
        ratings: reviews.length,
      },
    });
  } catch (error) {
    console.error("AI Recommendation Full Error:", error);
    console.error("Error message:", error.message);
    console.error("Error response:", error.response?.data);

    res.status(200).json({
      success: true,
      fallback: true,
      movies: [
        {
          id: 157336,
          title: "Interstellar",
          poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
          release_date: "2014-11-05",
          vote_average: 8.5,
        },
        {
          id: 27205,
          title: "Inception",
          poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
          release_date: "2010-07-15",
          vote_average: 8.4,
        },
        {
          id: 329865,
          title: "Arrival",
          poster_path: "/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg",
          release_date: "2016-11-10",
          vote_average: 7.6,
        },
        {
          id: 78,
          title: "Blade Runner 2049",
          poster_path: "/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg",
          release_date: "2017-10-04",
          vote_average: 7.6,
        },
        {
          id: 286217,
          title: "The Martian",
          poster_path: "/3ndAx3weG6KDkJIRMCi5vXX6Dyb.jpg",
          release_date: "2015-09-30",
          vote_average: 7.7,
        },
      ],
      message: "AI service unavailable, showing fallback recommendations.",
    });
  }
};