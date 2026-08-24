export interface ReviewAuthor {
  _id: string;
  username: string;
}

export interface Review {
  _id: string;
  user: ReviewAuthor;
  tmdbId: number;
  movieTitle: string;
  rating: number;
  comment: string;
  createdAt?: string;
  updatedAt?: string;
}

// Payload sent when creating/updating a review (reviewApi.addReview).
export interface ReviewInput {
  tmdbId: number;
  movieTitle: string;
  rating: number;
  comment: string;
}

export interface GetReviewsResponse {
  success: boolean;
  reviews: Review[];
}

export interface AddReviewResponse {
  success: boolean;
  review: Review;
}
