import api from "./api";

export const getTrendingMovies = async (page = 1) => {
  const res = await api.get(`/movies/trending?page=${page}`);
  return res.data;
};

export const getPopularMovies = async (page = 1) => {
  const res = await api.get(`/movies/popular?page=${page}`);
  return res.data;
};

export const getTopRatedMovies = async (page = 1) => {
  const res = await api.get(`/movies/top-rated?page=${page}`);
  return res.data;
};

export const getUpcomingMovies = async (page = 1) => {
  const res = await api.get(`/movies/upcoming?page=${page}`);
  return res.data;
};

export const searchMovies = async (query, page = 1) => {
  const res = await api.get(
    `/movies/search?query=${encodeURIComponent(query)}&page=${page}`
  );
  return res.data;
};

export const naturalLanguageSearch = async (prompt, page = 1) => {
  const res = await api.post(
    `/movies/natural-search?page=${page}`,
    {
      prompt,
    }
  );

  return res.data;
};

export const getMovieDetails = async (id) => {
  const res = await api.get(`/movies/${id}`);
  return res.data;
};

export const getMovieVideos = async (id) => {
  const res = await api.get(`/movies/${id}/videos`);
  return res.data;
};