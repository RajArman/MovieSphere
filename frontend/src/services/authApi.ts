import api from "./api";
import type { ApiMessageResponse } from "../types/api";

export const deleteAccount = async (
  password: string
): Promise<ApiMessageResponse> => {
  const res = await api.delete("/auth/delete-account", {
    data: { password },
  });

  return res.data;
};
