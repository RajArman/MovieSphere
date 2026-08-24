import api from "./api";
import type { AiRecommendationsResponse } from "../types/movie";

export const getAiRecommendations = async (
  prompt: string
): Promise<AiRecommendationsResponse> => {
  const res = await api.post("/ai/recommend", { prompt });
  return res.data;
};
