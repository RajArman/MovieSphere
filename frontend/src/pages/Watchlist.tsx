import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import MovieCard from "../components/MovieCard";
import Loader from "../components/Loader";
import { getWatchlist } from "../services/userMovieApi";
import type { MovieCardMovie } from "../types/movie";

function Watchlist() {
  const [movies, setMovies] = useState<MovieCardMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadWatchlist = async () => {
      try {
        setLoading(true);
        setError(false);

        const data = await getWatchlist();

        const formatted = data.map((movie) => ({
          id: movie.tmdbId,
          title: movie.title,
          posterPath: movie.posterPath
            ? `https://image.tmdb.org/t/p/w500${movie.posterPath}`
            : null,
        }));

        setMovies(formatted);
      } catch {
        setError(true);
        toast.error("Failed to load your watchlist. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadWatchlist();
  }, []);

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">My Watchlist</h1>
        <p className="page-subtitle">Movies you plan to watch</p>
      </div>

      {loading ? (
        <Loader text="Loading your watchlist..." />
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <h2 className="empty-state-title">Couldn't load your watchlist</h2>
          <p>Please check your connection and try again.</p>
        </div>
      ) : movies.length > 0 ? (
        <div className="grid-movies">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h2 className="empty-state-title">Your watchlist is empty</h2>
          <p>Add movies to your watchlist to keep track of what you want to see</p>
        </div>
      )}
    </div>
  );
}

export default Watchlist;
