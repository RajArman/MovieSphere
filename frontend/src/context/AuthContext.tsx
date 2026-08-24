import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

import api from "../services/api";
import type { User, AuthUserResponse } from "../types/user";
import type { ApiMessageResponse } from "../types/api";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUserResponse>;
  signup: (
    username: string,
    email: string,
    password: string
  ) => Promise<AuthUserResponse>;
  updateProfile: (
    username: string,
    email: string
  ) => Promise<AuthUserResponse>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<ApiMessageResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    try {
      const { data } = await api.get<AuthUserResponse>("/auth/me");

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

  const login = async (email: string, password: string) => {
    const { data } = await api.post<AuthUserResponse>(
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
    username: string,
    email: string,
    password: string
  ) => {
    const { data } = await api.post<AuthUserResponse>(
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
    username: string,
    email: string
  ) => {
    const { data } = await api.put<AuthUserResponse>(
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
    currentPassword: string,
    newPassword: string
  ) => {
    const { data } = await api.put<ApiMessageResponse>(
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
