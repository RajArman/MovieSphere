import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import SearchBar from "../components/SearchBar";
import MovieCard from "../components/MovieCard";
import {
  searchMovies,
  naturalLanguageSearch,
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
} from "../services/movieApi";
import Loader from "../components/Loader";
import type { MovieCardMovie, TmdbMovie, TmdbSearchResponse } from "../types/movie";
import "./Search.css";

type SearchMode = "normal" | "ai";

function Search() {
  const [movies, setMovies] = useState<MovieCardMovie[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchMode, setSearchMode] = useState<SearchMode>("normal");
  const [error, setError] = useState("");
  const [categoryTitle, setCategoryTitle] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeQuery, setActiveQuery] = useState("");
  const [searchParams] = useSearchParams();

  const formatMovies = (results: TmdbMovie[] = []): MovieCardMovie[] => {
    return results.map((movie) => ({
      id: movie.id,
      title: movie.title,
      posterPath: movie.poster_path
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : null,
      releaseYear: movie.release_date
        ? movie.release_date.substring(0, 4)
        : "N/A",
      rating:
        typeof movie.vote_average === "number"
          ? movie.vote_average.toFixed(1)
          : "N/A",
    }));
  };

  const getCategoryData = async (
    category: string,
    page: number
  ): Promise<TmdbSearchResponse | null> => {
    switch (category) {
      case "trending":
        return await getTrendingMovies(page);
      case "popular":
        return await getPopularMovies(page);
      case "top-rated":
        return await getTopRatedMovies(page);
      case "upcoming":
        return await getUpcomingMovies(page);
      default:
        return null;
    }
  };

  const getCategoryTitle = (category: string): string => {
    switch (category) {
      case "trending":
        return "🔥 Trending Movies";
      case "popular":
        return "⭐ Popular Movies";
      case "top-rated":
        return "🏆 Top Rated Movies";
      case "upcoming":
        return "🎬 Upcoming Movies";
      default:
        return "";
    }
  };

  const handleSearch = async (
    query: string,
    page = 1,
    mode: SearchMode = searchMode
  ) => {
    if (!query.trim()) return;

    try {
      setLoading(true);
      setError("");
      setCategoryTitle("");
      setActiveQuery(query);

      let data;

      if (mode === "ai") {
        data = await naturalLanguageSearch(query, page);
      } else {
        data = await searchMovies(query, page);
      }

      setMovies(formatMovies(data.results || []));
      setCurrentPage(data.page || page);
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      console.error(err);
      setMovies([]);
      setError("Unable to search movies. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const loadCategory = async (category: string, page = 1) => {
    try {
      setLoading(true);
      setError("");
      setMovies([]);
      setActiveQuery("");
      setCategoryTitle(getCategoryTitle(category));

      const data = await getCategoryData(category, page);

      if (!data) return;

      setMovies(formatMovies(data.results || []));
      setCurrentPage(data.page || page);
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      console.error(err);
      setMovies([]);
      setError("Unable to load movies. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const query = searchParams.get("query");
    const category = searchParams.get("category");

    setCurrentPage(1);

    if (category) {
      loadCategory(category, 1);
    } else if (query) {
      setSearchMode("normal");
      handleSearch(query, 1, "normal");
    }
  }, [searchParams]);

  const handlePrevious = () => {
    if (currentPage <= 1) return;

    const category = searchParams.get("category");
    const newPage = currentPage - 1;

    if (category) {
      loadCategory(category, newPage);
    } else if (activeQuery) {
      handleSearch(activeQuery, newPage);
    }
  };

  const handleNext = () => {
    if (currentPage >= totalPages) return;

    const category = searchParams.get("category");
    const newPage = currentPage + 1;

    if (category) {
      loadCategory(category, newPage);
    } else if (activeQuery) {
      handleSearch(activeQuery, newPage);
    }
  };

  const showPagination = movies.length > 0 && totalPages > 1;

  return (
    <div className="page search-page">
      <div className="page-header">
        <h1 className="page-title">
          {categoryTitle || "Search Movies"}
        </h1>

        {!categoryTitle && (
          <p className="page-subtitle">
            {searchMode === "ai"
              ? "Describe the kind of movie you want"
              : "Find films by title or keyword"}
          </p>
        )}
      </div>

      {!categoryTitle && (
        <>
          <div className="search-mode-toggle">
            <button
              type="button"
              className={`btn ${
                searchMode === "normal"
                  ? "btn-primary"
                  : "btn-secondary"
              }`}
              onClick={() => {
                setSearchMode("normal");
                setMovies([]);
                setError("");
                setActiveQuery("");
              }}
            >
              Normal Search
            </button>

            <button
              type="button"
              className={`btn ${
                searchMode === "ai"
                  ? "btn-primary"
                  : "btn-secondary"
              }`}
              onClick={() => {
                setSearchMode("ai");
                setMovies([]);
                setError("");
                setActiveQuery("");
              }}
            >
              ✨ AI Search
            </button>
          </div>

          <SearchBar
            onSearch={(query) =>
              handleSearch(query, 1, searchMode)
            }
            placeholder={
              searchMode === "ai"
                ? 'Try: "dark thriller after 2015 under 2 hours"'
                : "Search for a movie..."
            }
          />
        </>
      )}

      {loading ? (
        <Loader
          text={
            categoryTitle
              ? "Loading movies..."
              : searchMode === "ai"
              ? "Understanding your request..."
              : "Searching movies..."
          }
        />
      ) : error ? (
        <div className="empty-state search-empty-state">
          <h2 className="empty-state-title">
            Something Went Wrong
          </h2>
          <p>{error}</p>
        </div>
      ) : movies.length > 0 ? (
        <>
          <div className="grid-movies search-results">
            {movies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>

          {showPagination && (
            <div className="pagination">
              <button
                className="btn btn-outline"
                onClick={handlePrevious}
                disabled={currentPage === 1}
              >
                ← Previous
              </button>

              <span className="pagination-info">
                Page {currentPage} of {totalPages}
              </span>

              <button
                className="btn btn-primary"
                onClick={handleNext}
                disabled={currentPage === totalPages}
              >
                Next →
              </button>
            </div>
          )}
        </>
      ) : (
        !categoryTitle && (
          <div className="empty-state search-empty-state">
            <div className="empty-state-icon">
              {searchMode === "ai" ? "✨" : "🔍"}
            </div>

            <h2 className="empty-state-title">
              {searchMode === "ai"
                ? "Try AI Movie Search"
                : "Start Searching"}
            </h2>

            <p>
              {searchMode === "ai"
                ? 'Try something like "comedy movies after 2020 with rating above 7".'
                : "Enter a movie title above to discover films."}
            </p>
          </div>
        )
      )}
    </div>
  );
}

export default Search;
