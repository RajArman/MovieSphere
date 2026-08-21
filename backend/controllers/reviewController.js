import Review from "../models/Review.js";

export const getMovieReviews = async (req, res, next) => {
  try {
    const { tmdbId } = req.params;

    const reviews = await Review.find({ tmdbId }).populate(
      "user",
      "username"
    );

    res.json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

export const addReview = async (req, res, next) => {
  try {
    const { tmdbId, movieTitle, rating, comment } = req.body;

    const review = await Review.findOneAndUpdate(
      {
        user: req.user._id,
        tmdbId,
      },
      {
        user: req.user._id,
        tmdbId,
        movieTitle,
        rating,
        comment,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      review,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    const deletedReview = await Review.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deletedReview) {
      return res.status(404).json({
        success: false,
        message: "Review not found or not authorized",
      });
    }

    res.json({
      success: true,
      message: "Review deleted",
    });
  } catch (error) {
    next(error);
  }
};