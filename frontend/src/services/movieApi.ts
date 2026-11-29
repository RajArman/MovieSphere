import api from "./api";
import type {
  TmdbSearchResponse,
  TmdbMovie,
  TmdbVideosResponse,
  TmdbCreditsResponse,
  NaturalLanguageSearchResponse,
} from "../types/movie";

export const getTrendingMovies = async (
  page = 1
): Promise<TmdbSearchResponse> => {
  const res = await api.get(`/movies/trending?page=${page}`);
  return res.data;
};

export const getPopularMovies = async (
  page = 1
): Promise<TmdbSearchResponse> => {
  const res = await api.get(`/movies/popular?page=${page}`);
  return res.data;
};

export const getTopRatedMovies = async (
  page = 1
): Promise<TmdbSearchResponse> => {
  const res = await api.get(`/movies/top-rated?page=${page}`);
  return res.data;
};

export const getUpcomingMovies = async (
  page = 1
): Promise<TmdbSearchResponse> => {
  const res = await api.get(`/movies/upcoming?page=${page}`);
  return res.data;
};

export const searchMovies = async (
  query: string,
  page = 1
): Promise<TmdbSearchResponse> => {
  const res = await api.get(
    `/movies/search?query=${encodeURIComponent(query)}&page=${page}`
  );
  return res.data;
};

export const naturalLanguageSearch = async (
  prompt: string,
  page = 1
): Promise<NaturalLanguageSearchResponse> => {
  const res = await api.post(
    `/movies/natural-search?page=${page}`,
    {
      prompt,
    }
  );

  return res.data;
};

export const getMovieDetails = async (id: string | number): Promise<TmdbMovie> => {
  const res = await api.get(`/movies/${id}`);
  return res.data;
};

export const getMovieVideos = async (
  id: string | number
): Promise<TmdbVideosResponse> => {
  const res = await api.get(`/movies/${id}/videos`);
  return res.data;
};

export const getMovieCredits = async (
  id: string | number
): Promise<TmdbCreditsResponse> => {
  const res = await api.get(`/movies/${id}/credits`);
  return res.data;
};

export const getMovieRecommendations = async (
  id: string | number
): Promise<TmdbSearchResponse> => {
  const res = await api.get(`/movies/${id}/recommendations`);
  return res.data;
};
