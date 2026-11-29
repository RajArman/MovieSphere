// Raw movie shape as returned by TMDB (via the backend proxy endpoints
// and used directly in MovieDetails.jsx).
export interface TmdbMovie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
  overview?: string;
  runtime?: number;
}

// Normalized/display shape consumed by MovieCard. Produced by the
// formatMovies() helpers (Home.jsx, AiRecommendations.jsx, Search.jsx) with
// releaseYear/rating, and by the simpler Favorites/Watchlist formatters
// (id, title, posterPath only) — MovieCard already renders both fields
// conditionally, so they're optional here to match every real caller.
export interface MovieCardMovie {
  id: number;
  title: string;
  posterPath: string | null;
  releaseYear?: string;
  rating?: string;
}

// Raw TMDB list/search response shape (movies/trending, popular, top-rated,
// upcoming, search) as returned directly by the backend.
export interface TmdbSearchResponse {
  page: number;
  results: TmdbMovie[];
  total_pages: number;
  total_results: number;
}

// Video entry from TMDB's /movie/:id/videos (used to locate the trailer).
export interface TmdbVideo {
  id: string;
  key: string;
  site: string;
  type: string;
  name?: string;
}

// Trimmed /movie/:id/credits response from the backend.
export interface TmdbCastMember {
  id: number;
  name: string;
  character?: string;
  profile_path: string | null;
}

export interface TmdbCreditsResponse {
  id: number;
  cast: TmdbCastMember[];
  directors: { id: number; name: string }[];
}

export interface TmdbVideosResponse {
  id: number;
  results: TmdbVideo[];
}

// Filters extracted by the backend's Gemini natural-language parsing step.
export interface MovieSearchFilters {
  genres?: string[];
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  minRuntime?: number;
  maxRuntime?: number;
  sortBy?: string;
}

export interface NaturalLanguageSearchResponse {
  success: boolean;
  filters: MovieSearchFilters;
  results: TmdbMovie[];
  page: number;
  total_pages: number;
  total_results: number;
}

// Response from /ai/recommend, including the fallback-recommendations path.
export interface AiRecommendationsResponse {
  success: boolean;
  movies: TmdbMovie[];
  fallback?: boolean;
  message?: string;
}

// A movie saved to a user's watchlist/favorites (Favorites/Watchlist models).
export interface SavedMovie {
  tmdbId: number;
  title: string;
  posterPath: string;
  addedAt?: string;
}

// Payload sent when adding a movie to the watchlist/favorites.
export interface SavedMovieInput {
  tmdbId: number;
  title: string;
  posterPath: string | null;
}

export interface SavedMoviesResponse {
  success: boolean;
  message: string;
  movies: SavedMovie[];
}
