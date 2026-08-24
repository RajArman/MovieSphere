import api from "./api";
import type {
  GetReviewsResponse,
  AddReviewResponse,
  ReviewInput,
} from "../types/review";
import type { ApiMessageResponse } from "../types/api";

export const getMovieReviews = async (
  tmdbId: string | number
): Promise<GetReviewsResponse> => {
  const res = await api.get(`/reviews/${tmdbId}`);
  return res.data;
};

export const addReview = async (
  reviewData: ReviewInput
): Promise<AddReviewResponse> => {
  const res = await api.post("/reviews", reviewData);
  return res.data;
};

export const deleteReview = async (
  reviewId: string
): Promise<ApiMessageResponse> => {
  const res = await api.delete(`/reviews/${reviewId}`);
  return res.data;
};
