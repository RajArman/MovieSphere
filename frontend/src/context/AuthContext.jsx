import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    try {
      const { data } = await api.get("/auth/me");

      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post(
      "/auth/login",
      {
        email,
        password,
      }
    );

    setUser(data.user);

    return data;
  };

  const signup = async (
    username,
    email,
    password
  ) => {
    const { data } = await api.post(
      "/auth/signup",
      {
        username,
        email,
        password,
      }
    );

    setUser(data.user);

    return data;
  };

  const updateProfile = async (
    username,
    email
  ) => {
    const { data } = await api.put(
      "/auth/profile",
      {
        username,
        email,
      }
    );

    setUser(data.user);

    return data;
  };

  const changePassword = async (
    currentPassword,
    newPassword
  ) => {
    const { data } = await api.put(
      "/auth/change-password",
      {
        currentPassword,
        newPassword,
      }
    );

    return data;
  };

  const logout = async () => {
    await api.post("/auth/logout");

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within an AuthProvider"
    );
  }

  return context;
}