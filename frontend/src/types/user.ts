export interface User {
  id: string;
  username: string;
  email: string;
  createdAt?: string;
}

// Response shape from /auth/me, /auth/login, /auth/signup, /auth/profile.
export interface AuthUserResponse {
  success: boolean;
  message?: string;
  user: User;
}
