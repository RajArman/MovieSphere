import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../server.js";

const user = {
  username: "pwchanger",
  email: "pwchanger@example.com",
  password: "old-password-123",
};

describe("PUT /api/auth/change-password", () => {
  it("lets the user log in with the new password (no double hashing) and rejects the old one", async () => {
    const signup = await request(app).post("/api/auth/signup").send(user);
    const cookie = signup.headers["set-cookie"];

    const change = await request(app)
      .put("/api/auth/change-password")
      .set("Cookie", cookie)
      .send({ currentPassword: user.password, newPassword: "new-password-456" });
    expect(change.status).toBe(200);

    const withNew = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "new-password-456" });
    expect(withNew.status).toBe(200);
    expect(withNew.headers["set-cookie"].join(";")).toMatch(/HttpOnly/i);

    const withOld = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });
    expect(withOld.status).toBe(401);
  });

  it("rejects a wrong current password and leaves the old password working", async () => {
    const signup = await request(app)
      .post("/api/auth/signup")
      .send({ ...user, username: "pwchanger2", email: "pwchanger2@example.com" });
    const cookie = signup.headers["set-cookie"];

    const change = await request(app)
      .put("/api/auth/change-password")
      .set("Cookie", cookie)
      .send({ currentPassword: "not-the-password", newPassword: "new-password-456" });
    expect(change.status).toBe(401);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "pwchanger2@example.com", password: user.password });
    expect(login.status).toBe(200);
  });
});
