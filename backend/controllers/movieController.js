import {
  fetchTrendingMovies,
  fetchPopularMovies,
  fetchTopRatedMovies,
  fetchUpcomingMovies,
  searchMoviesFromTMDB,
  fetchMovieDetails,
  fetchMovieVideos,
  fetchMovieGenres,
  discoverMoviesFromTMDB,
  fetchMovieCredits,
  fetchMovieRecommendations,
} from "../services/tmdbService.js";

import { parseNaturalLanguageMovieSearch } from "../services/geminiService.js";

export const getTrendingMovies = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const data = await fetchTrendingMovies(page);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getPopularMovies = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const data = await fetchPopularMovies(page);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getTopRatedMovies = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const data = await fetchTopRatedMovies(page);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getUpcomingMovies = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const data = await fetchUpcomingMovies(page);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const searchMovies = async (req, res, next) => {
  try {
    const { query } = req.query;
    const page = Number(req.query.page) || 1;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const data = await searchMoviesFromTMDB(query, page);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const naturalLanguageSearch = async (req, res, next) => {
  try {
    const { prompt } = req.body;
    const page = Number(req.query.page) || 1;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Search prompt is required",
      });
    }

    const filters = await parseNaturalLanguageMovieSearch(prompt);

    const genreData = await fetchMovieGenres();

    const genreIds = (filters.genres || [])
      .map((genreName) => {
        const genre = genreData.genres.find(
          (item) =>
            item.name.toLowerCase() === genreName.toLowerCase()
        );

        return genre?.id;
      })
      .filter(Boolean);

    const data = await discoverMoviesFromTMDB({
      genreIds,
      yearFrom: filters.yearFrom,
      yearTo: filters.yearTo,
      minRating: filters.minRating,
      minRuntime: filters.minRuntime,
      maxRuntime: filters.maxRuntime,
      sortBy: filters.sortBy,
      page,
    });

    res.json({
      success: true,
      filters,
      results: data.results,
      page: data.page,
      total_pages: data.total_pages,
      total_results: data.total_results,
    });
  } catch (error) {
    console.error("Natural Language Search Error:", error);
    next(error);
  }
};

export const getMovieDetails = async (req, res, next) => {
  try {
    const data = await fetchMovieDetails(req.params.id);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getMovieVideos = async (req, res, next) => {
  try {
    const data = await fetchMovieVideos(req.params.id);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getMovieCredits = async (req, res, next) => {
  try {
    const data = await fetchMovieCredits(req.params.id);
    // The detail page only needs the billed cast and the directors.
    res.json({
      id: data.id,
      cast: (data.cast || []).slice(0, 12).map(
        ({ id, name, character, profile_path }) => ({ id, name, character, profile_path })
      ),
      directors: (data.crew || [])
        .filter((member) => member.job === "Director")
        .map(({ id, name }) => ({ id, name })),
    });
  } catch (error) {
    next(error);
  }
};

export const getMovieRecommendations = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const data = await fetchMovieRecommendations(req.params.id, page);
    res.json(data);
  } catch (error) {
    next(error);
  }
};
