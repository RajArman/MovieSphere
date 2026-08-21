import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";

// Regression guard for the cookie-security bug fixed in
// authController.js: production must set `Secure` + `SameSite=None`
// so the auth cookie is actually delivered across the cross-site
// Vercel deployment (frontend and backend on different domains).
//
// This lives in its own file/module graph (Vitest isolates test files)
// so overriding NODE_ENV here can't leak into auth.test.js, and this
// is the first import of server.js in this worker, so there is no
// double-connect risk with the already-established test DB connection.
describe("auth cookie attributes in production", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  afterAll(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it("sets Secure and SameSite=None when NODE_ENV=production", async () => {
    const { default: app } = await import("../server.js");

    const res = await request(app).post("/api/auth/signup").send({
      username: "prodcookieuser",
      email: "prodcookie@example.com",
      password: "correct-password-123",
    });

    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/SameSite=None/i);
    expect(cookie).toMatch(/;\s*Secure/i);
    expect(cookie).toMatch(/HttpOnly/i);
  });
});
