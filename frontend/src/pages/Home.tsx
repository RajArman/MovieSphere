import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SearchBar from "../components/SearchBar";
import MovieCard from "../components/MovieCard";
import {
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
} from "../services/movieApi";
import type { MovieCardMovie, TmdbMovie } from "../types/movie";
import "./Home.css";

function Home() {
  const [trendingMovies, setTrendingMovies] = useState<MovieCardMovie[]>([]);
  const [popularMovies, setPopularMovies] = useState<MovieCardMovie[]>([]);
  const [topRatedMovies, setTopRatedMovies] = useState<MovieCardMovie[]>([]);
  const [upcomingMovies, setUpcomingMovies] = useState<MovieCardMovie[]>([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  const handleSearch = (query: string) => {
    if (!query.trim()) return;

    navigate(`/search?query=${encodeURIComponent(query)}`);
  };

  const formatMovies = (movies: TmdbMovie[] = []): MovieCardMovie[] => {
    return movies.map((movie) => ({
      id: movie.id,
      title: movie.title,
      posterPath: movie.poster_path
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : null,
      releaseYear: movie.release_date
        ? movie.release_date.substring(0, 4)
        : "N/A",
      rating: movie.vote_average
        ? movie.vote_average.toFixed(1)
        : "N/A",
    }));
  };

  useEffect(() => {
    const loadMovies = async () => {
      try {
        const [
          trendingData,
          popularData,
          topRatedData,
          upcomingData,
        ] = await Promise.all([
          getTrendingMovies(),
          getPopularMovies(),
          getTopRatedMovies(),
          getUpcomingMovies(),
        ]);

        setTrendingMovies(formatMovies(trendingData.results));
        setPopularMovies(formatMovies(popularData.results));
        setTopRatedMovies(formatMovies(topRatedData.results));
        setUpcomingMovies(formatMovies(upcomingData.results));
      } catch (error) {
        console.error("Error loading movies:", error);
      } finally {
        setLoading(false);
      }
    };

    loadMovies();
  }, []);

  const renderMovieSection = (
    title: string,
    movies: MovieCardMovie[],
    category: string
  ) => (
    <section className="section">
      <div className="section-header">
        <h2 className="section-title">{title}</h2>

        <Link
          to={`/search?category=${category}`}
          className="section-link"
        >
          View all →
        </Link>
      </div>

      {loading ? (
        <h3>Loading Movies...</h3>
      ) : (
        <div className="grid-movies">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="page home-page">
      <section className="hero">
        <span className="hero-badge">
          Discover Your Next Favorite
        </span>

        <h1 className="hero-title">
          Explore Movies with{" "}
          <span className="hero-title-accent">
            MovieSphere
          </span>
        </h1>

        <p className="hero-subtitle">
          Search, track and explore movies from around the world.
        </p>

        <div className="hero-search">
          <SearchBar
            onSearch={handleSearch}
            placeholder="Search Movies..."
          />
        </div>
      </section>

      {renderMovieSection(
        "🔥 Trending Now",
        trendingMovies,
        "trending"
      )}

      {renderMovieSection(
        "⭐ Popular Movies",
        popularMovies,
        "popular"
      )}

      {renderMovieSection(
        "🏆 Top Rated",
        topRatedMovies,
        "top-rated"
      )}

      {renderMovieSection(
        "🎬 Upcoming Movies",
        upcomingMovies,
        "upcoming"
      )}
    </div>
  );
}

export default Home;
