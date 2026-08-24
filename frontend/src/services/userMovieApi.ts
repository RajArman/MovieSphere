import api from "./api";
import type {
  SavedMovie,
  SavedMovieInput,
  SavedMoviesResponse,
} from "../types/movie";

export const getWatchlist = async (): Promise<SavedMovie[]> => {
  const res = await api.get("/watchlist");
  return res.data;
};

export const addToWatchlist = async (
  movie: SavedMovieInput
): Promise<SavedMoviesResponse> => {
  const res = await api.post("/watchlist", movie);
  return res.data;
};

export const removeFromWatchlist = async (
  tmdbId: string | number
): Promise<SavedMoviesResponse> => {
  const res = await api.delete(`/watchlist/${tmdbId}`);
  return res.data;
};

export const getFavorites = async (): Promise<SavedMovie[]> => {
  const res = await api.get("/favorites");
  return res.data;
};

export const addToFavorites = async (
  movie: SavedMovieInput
): Promise<SavedMoviesResponse> => {
  const res = await api.post("/favorites", movie);
  return res.data;
};

export const removeFromFavorites = async (
  tmdbId: string | number
): Promise<SavedMoviesResponse> => {
  const res = await api.delete(`/favorites/${tmdbId}`);
  return res.data;
};
