import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import MovieCard from "../components/MovieCard";
import Loader from "../components/Loader";
import { getFavorites } from "../services/userMovieApi";
import type { MovieCardMovie } from "../types/movie";

function Favorites() {
  const [movies, setMovies] = useState<MovieCardMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadFavorites = async () => {
      try {
        setLoading(true);
        setError(false);

        const data = await getFavorites();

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
        toast.error("Failed to load your favorites. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadFavorites();
  }, []);

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">My Favorites</h1>
        <p className="page-subtitle">Movies you love</p>
      </div>

      {loading ? (
        <Loader text="Loading your favorites..." />
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <h2 className="empty-state-title">Couldn't load your favorites</h2>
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
          <div className="empty-state-icon">❤️</div>
          <h2 className="empty-state-title">No favorites yet</h2>
          <p>Mark movies as favorites to build your personal collection</p>
        </div>
      )}
    </div>
  );
}

export default Favorites;
