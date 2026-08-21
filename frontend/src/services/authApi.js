import api from "./api";

export const deleteAccount = async (password) => {
  const res = await api.delete("/auth/delete-account", {
    data: { password },
  });

  return res.data;
};