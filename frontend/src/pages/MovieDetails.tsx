import { useEffect, useState, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getMovieDetails,
  getMovieVideos,
  getMovieCredits,
  getMovieRecommendations,
} from "../services/movieApi";
import MovieCard from "../components/MovieCard";
import {
  addToWatchlist,
  removeFromWatchlist,
  getWatchlist,
  addToFavorites,
} from "../services/userMovieApi";
import {
  getMovieReviews,
  addReview,
  deleteReview,
} from "../services/reviewApi";
import { useAuth } from "../context/AuthContext";
import type { MovieCardMovie, TmdbCreditsResponse, TmdbMovie } from "../types/movie";
import type { Review } from "../types/review";
import "./MovieDetails.css";
import { toast } from "react-toastify";

function getResponseErrorMessage(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    return response?.data?.message;
  }

  return undefined;
}

function MovieDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [movie, setMovie] = useState<TmdbMovie | null>(null);
  const [trailer, setTrailer] = useState("");
  const [credits, setCredits] = useState<TmdbCreditsResponse | null>(null);
  const [similar, setSimilar] = useState<MovieCardMovie[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadMovie = async () => {
      try {
        setError(false);
        const movieData = await getMovieDetails(id!);
        setMovie(movieData);

        const videoData = await getMovieVideos(id!);

        const officialTrailer = videoData.results.find(
          (video) =>
            video.type === "Trailer" &&
            video.site === "YouTube"
        );

        if (officialTrailer) {
          setTrailer(
            `https://www.youtube.com/embed/${officialTrailer.key}`
          );
        } else {
          setTrailer("");
        }

        const reviewData = await getMovieReviews(id!);
        setReviews(reviewData.reviews);

        // Cast and "More like this" are extras: a failure must not hide the page.
        const [creditsResult, similarResult] = await Promise.allSettled([
          getMovieCredits(id!),
          getMovieRecommendations(id!),
        ]);
        setCredits(creditsResult.status === "fulfilled" ? creditsResult.value : null);
        setSimilar(
          similarResult.status === "fulfilled"
            ? similarResult.value.results.slice(0, 6).map((item) => ({
                id: item.id,
                title: item.title,
                posterPath: item.poster_path
                  ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                  : null,
                releaseYear: item.release_date?.substring(0, 4) || "N/A",
                rating: item.vote_average ? item.vote_average.toFixed(1) : "N/A",
              }))
            : []
        );
      } catch (err) {
        console.error("Error loading movie:", err);
        setError(true);
      }
    };

    loadMovie();
  }, [id]);

  useEffect(() => {
    const checkWatchlist = async () => {
      if (!user || !movie) {
        setIsInWatchlist(false);
        return;
      }

      try {
        const watchlist = await getWatchlist();

        const exists = watchlist.some(
          (savedMovie) =>
            Number(savedMovie.tmdbId) === Number(movie.id)
        );

        setIsInWatchlist(exists);
      } catch (error) {
        console.error("Error checking watchlist:", error);
      }
    };

    checkWatchlist();
  }, [user, movie]);

  const userReview = reviews.find(
    (review) => review.user?._id === user?.id
  );

  useEffect(() => {
    if (userReview) {
      setRating(userReview.rating);
      setComment(userReview.comment);
    } else {
      setRating(5);
      setComment("");
    }
  }, [userReview]);

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (total, review) => total + review.rating,
            0
          ) / reviews.length
        ).toFixed(1)
      : null;

  const handleWatchlist = async () => {
    if (!user) {
      toast.info("Please log in to manage your watchlist");
      navigate("/login");
      return;
    }

    if (!movie) return;

    try {
      if (isInWatchlist) {
        await removeFromWatchlist(movie.id);

        setIsInWatchlist(false);

        toast.success("Removed from watchlist");
      } else {
        await addToWatchlist({
          tmdbId: movie.id,
          title: movie.title,
          posterPath: movie.poster_path,
        });

        setIsInWatchlist(true);

        toast.success("Added to watchlist");
      }
    } catch (error) {
      toast.error(
        getResponseErrorMessage(error) ||
          "Could not update watchlist"
      );
    }
  };

  const handleAddToFavorites = async () => {
    if (!user) {
      toast.info("Please log in to manage your favorites");
      navigate("/login");
      return;
    }

    if (!movie) return;

    try {
      await addToFavorites({
        tmdbId: movie.id,
        title: movie.title,
        posterPath: movie.poster_path,
      });

      toast.success("Added to favorites");
    } catch (error) {
      toast.error(
        getResponseErrorMessage(error) ||
          "Could not add to favorites"
      );
    }
  };

  const handleReviewSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!movie) return;

    try {
      await addReview({
        tmdbId: movie.id,
        movieTitle: movie.title,
        rating,
        comment,
      });

      const reviewData = await getMovieReviews(id!);
      setReviews(reviewData.reviews);

      toast.success(
        userReview
          ? "Review updated successfully"
          : "Review added successfully"
      );
    } catch (error) {
      toast.error(
        getResponseErrorMessage(error) ||
          "Could not submit review"
      );
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteReview(reviewId);

      const reviewData = await getMovieReviews(id!);
      setReviews(reviewData.reviews);

      setRating(5);
      setComment("");

      toast.success("Review deleted");
    } catch (error) {
      toast.error(
        getResponseErrorMessage(error) ||
          "Could not delete review"
      );
    }
  };

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <h2 className="empty-state-title">
          Couldn't load this movie
        </h2>
        <p>
          Please check your connection and try again.
        </p>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🎬</div>
        <h2 className="empty-state-title">
          Loading Movie...
        </h2>
        <p>
          Please wait while we fetch the details.
        </p>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="movie-details-layout">
        <img
          className="movie-details-poster"
          src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
          alt={movie.title}
        />

        <div className="movie-details-content">
          <h1>{movie.title}</h1>

          <div className="movie-details-meta">
            <span className="movie-details-tag accent">
              ⭐ {movie.vote_average.toFixed(1)}
            </span>

            <span className="movie-details-tag">
              {movie.release_date}
            </span>

            <span className="movie-details-tag">
              {movie.runtime} min
            </span>
          </div>

          <p className="movie-details-overview">
            {movie.overview}
          </p>

          {credits && credits.directors.length > 0 && (
            <p className="movie-details-overview">
              <strong>Director:</strong>{" "}
              {credits.directors.map((d) => d.name).join(", ")}
            </p>
          )}

          {credits && credits.cast.length > 0 && (
            <p className="movie-details-overview">
              <strong>Cast:</strong>{" "}
              {credits.cast
                .slice(0, 8)
                .map((c) => (c.character ? `${c.name} (${c.character})` : c.name))
                .join(", ")}
            </p>
          )}

          <div className="movie-details-actions">
            <button
              className="btn btn-primary"
              onClick={handleWatchlist}
            >
              {isInWatchlist
                ? "Remove from Watchlist"
                : "Add to Watchlist"}
            </button>

            <button
              className="btn btn-outline"
              onClick={handleAddToFavorites}
            >
              Add to Favorites
            </button>
          </div>
        </div>
      </div>

      <div className="movie-details-bottom">
        {trailer && (
          <>
            <h2 className="movie-section-title">
              Trailer
            </h2>

            <div
              style={{
                position: "relative",
                paddingBottom: "56.25%",
                height: 0,
                overflow: "hidden",
                borderRadius: "12px",
                border: "1px solid var(--border)",
                marginBottom: "3rem",
              }}
            >
              <iframe
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  border: "none",
                }}
                src={trailer}
                title="Trailer"
                allowFullScreen
              />
            </div>

            <hr className="section-divider" />
          </>
        )}

        <section>
          <h2 className="movie-section-title">
            User Reviews
          </h2>

          <div
            style={{
              marginBottom: "1.5rem",
              color: "var(--text-secondary)",
            }}
          >
            {reviews.length > 0 ? (
              <>
                <strong
                  style={{
                    color: "var(--text-primary)",
                  }}
                >
                  ⭐ {averageRating} / 5
                </strong>

                {" · "}

                {reviews.length}{" "}

                {reviews.length === 1
                  ? "review"
                  : "reviews"}
              </>
            ) : (
              "No ratings yet"
            )}
          </div>

          {user ? (
            <form
              className="review-form"
              onSubmit={handleReviewSubmit}
            >
              <div className="review-form-group">
                <label>Rating</label>

                <select
                  className="review-select"
                  value={rating}
                  onChange={(e) =>
                    setRating(Number(e.target.value))
                  }
                >
                  {[1, 2, 3, 4, 5].map((num) => (
                    <option
                      key={num}
                      value={num}
                    >
                      {num}{" "}
                      {num === 1
                        ? "Star"
                        : "Stars"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="review-form-group">
                <textarea
                  className="review-textarea"
                  placeholder="Write your review..."
                  value={comment}
                  onChange={(e) =>
                    setComment(e.target.value)
                  }
                />
              </div>

              <button
                className="btn btn-primary"
                type="submit"
              >
                {userReview
                  ? "Update Review"
                  : "Submit Review"}
              </button>
            </form>
          ) : (
            <div
              className="review-form"
              style={{
                textAlign: "center",
              }}
            >
              <p
                style={{
                  marginBottom: "1rem",
                  color: "var(--text-secondary)",
                }}
              >
                Login to write and manage your review.
              </p>

              <button
                className="btn btn-primary"
                type="button"
                onClick={() => navigate("/login")}
              >
                Login to Write a Review
              </button>
            </div>
          )}

          <div className="review-list">
            {reviews.length === 0 ? (
              <p
                style={{
                  color: "var(--text-secondary)",
                }}
              >
                No reviews yet.
              </p>
            ) : (
              reviews.map((review) => (
                <div
                  key={review._id}
                  className="review-card"
                >
                  <div className="review-header">
                    <span className="review-author">
                      {review.user?.username || "User"}
                    </span>

                    <span className="review-rating">
                      ⭐ {review.rating}/5
                    </span>
                  </div>

                  <p className="review-text">
                    {review.comment}
                  </p>

                  {user?.id === review.user?._id && (
                    <button
                      className="btn btn-outline"
                      type="button"
                      style={{
                        padding: "0.4rem 0.8rem",
                        fontSize: "0.8rem",
                      }}
                      onClick={() =>
                        handleDeleteReview(review._id)
                      }
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        {similar.length > 0 && (
          <section>
            <hr className="section-divider" />
            <h2 className="movie-section-title">More Like This</h2>
            <div className="grid-movies">
              {similar.map((item) => (
                <MovieCard key={item.id} movie={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default MovieDetails;
