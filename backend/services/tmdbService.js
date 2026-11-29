import axios from "axios";
import https from "https";

const TMDB_BASE_URL = "https://api.tmdb.org/3";

const tmdbApi = axios.create({
  baseURL: TMDB_BASE_URL,
  timeout: 30000,
  headers: {
    Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
    Accept: "application/json",
  },
  httpsAgent: new https.Agent({ family: 4 }),
});

export const fetchTrendingMovies = async (page = 1) => {
  const response = await tmdbApi.get("/trending/movie/day", {
    params: { page },
  });

  return response.data;
};

export const fetchPopularMovies = async (page = 1) => {
  const response = await tmdbApi.get("/movie/popular", {
    params: { page },
  });

  return response.data;
};

export const fetchTopRatedMovies = async (page = 1) => {
  const response = await tmdbApi.get("/movie/top_rated", {
    params: { page },
  });

  return response.data;
};

export const fetchUpcomingMovies = async (page = 1) => {
  const response = await tmdbApi.get("/movie/upcoming", {
    params: { page },
  });

  return response.data;
};

export const searchMoviesFromTMDB = async (query, page = 1) => {
  const response = await tmdbApi.get("/search/movie", {
    params: { query, page },
  });

  return response.data;
};

export const fetchMovieGenres = async () => {
  const response = await tmdbApi.get("/genre/movie/list");
  return response.data;
};

export const discoverMoviesFromTMDB = async ({
  genreIds = [],
  yearFrom,
  yearTo,
  minRating,
  minRuntime,
  maxRuntime,
  sortBy = "popularity.desc",
  page = 1,
}) => {
  const params = {
    include_adult: false,
    sort_by: sortBy,
    "vote_count.gte": 50,
    page,
  };

  if (genreIds.length > 0) {
    params.with_genres = genreIds.join(",");
  }

  if (yearFrom) {
    params["primary_release_date.gte"] = `${yearFrom}-01-01`;
  }

  if (yearTo) {
    params["primary_release_date.lte"] = `${yearTo}-12-31`;
  }

  if (minRating) {
    params["vote_average.gte"] = minRating;
  }

  if (minRuntime) {
    params["with_runtime.gte"] = minRuntime;
  }

  if (maxRuntime) {
    params["with_runtime.lte"] = maxRuntime;
  }

  const response = await tmdbApi.get("/discover/movie", {
    params,
  });

  return response.data;
};

export const fetchMovieDetails = async (movieId) => {
  const response = await tmdbApi.get(`/movie/${movieId}`);
  return response.data;
};

export const fetchMovieVideos = async (movieId) => {
  const response = await tmdbApi.get(`/movie/${movieId}/videos`);
  return response.data;
};

export const fetchMovieCredits = async (movieId) => {
  const response = await tmdbApi.get(`/movie/${movieId}/credits`);
  return response.data;
};

export const fetchMovieRecommendations = async (movieId, page = 1) => {
  const response = await tmdbApi.get(`/movie/${movieId}/recommendations`, {
    params: { page },
  });
  return response.data;
};
