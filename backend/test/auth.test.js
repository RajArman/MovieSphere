import bcrypt from "bcrypt";
import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../server.js";
import User from "../models/User.js";

const validUser = {
  username: "moviefan",
  email: "moviefan@example.com",
  password: "correct-password-123",
};

describe("POST /api/auth/signup", () => {
  it("creates a user, hashes the password, and returns a session cookie", async () => {
    const res = await request(app).post("/api/auth/signup").send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toMatchObject({
      username: validUser.username,
      email: validUser.email,
    });
    expect(res.body.user.password).toBeUndefined();

    const setCookie = res.headers["set-cookie"];
    expect(setCookie).toBeDefined();
    expect(setCookie[0]).toMatch(/token=/);
    expect(setCookie[0]).toMatch(/HttpOnly/i);
  });

  it("stores a bcrypt hash, not the plaintext password", async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);

    const stored = await User.findById(signupRes.body.user.id).select(
      "+password"
    );

    expect(stored.password).not.toBe(validUser.password);
    expect(await bcrypt.compare(validUser.password, stored.password)).toBe(
      true
    );
  });

  it("sets non-production cookie attributes (SameSite=Lax, no Secure) when NODE_ENV is not production", async () => {
    const res = await request(app).post("/api/auth/signup").send(validUser);

    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).not.toMatch(/;\s*Secure/i);
  });

  it.each([
    ["username", { email: validUser.email, password: validUser.password }],
    ["email", { username: validUser.username, password: validUser.password }],
    ["password", { username: validUser.username, email: validUser.email }],
  ])("rejects signup when %s is missing", async (_field, body) => {
    const res = await request(app).post("/api/auth/signup").send(body);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects signup with an email that is already registered", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const res = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, username: "anotherUsername" });

    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(1);
  });

  it("rejects signup with a username that is already registered", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const res = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, email: "different@example.com" });

    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    ["email", { username: "brandNewUser", email: { $exists: true }, password: "some-other-password" }],
    ["username", { username: { $exists: true }, email: "brand-new@example.com", password: "some-other-password" }],
  ])(
    "rejects a non-string %s instead of treating it as a query operator",
    async (_field, body) => {
      await request(app).post("/api/auth/signup").send(validUser);

      const res = await request(app).post("/api/auth/signup").send(body);

      // Before the fix, an object like `{ $exists: true }` was passed
      // straight into `User.findOne({ $or: [{ email }, { username }] })`
      // and interpreted as a Mongo query operator, incorrectly matching
      // the existing user and reporting a false "already exists" for a
      // genuinely unique signup. It's now rejected at the type-check
      // stage instead, before it ever reaches the query.
      expect(res.status).toBe(400);
      expect(res.body.message).toBe(
        "Please provide username, email, and password"
      );
      expect(await User.countDocuments()).toBe(1);
    }
  );
});

describe("POST /api/auth/login", () => {
  it("logs in with correct credentials and sets a session cookie", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const res = await request(app).post("/api/auth/login").send({
      email: validUser.email,
      password: validUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(validUser.email);
    expect(res.headers["set-cookie"][0]).toMatch(/token=/);
  });

  it("rejects an incorrect password with a generic message", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const res = await request(app).post("/api/auth/login").send({
      email: validUser.email,
      password: "totally-wrong-password",
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it("rejects a non-existent email with the same generic message", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: "whatever-password",
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it.each([
    ["password", { email: validUser.email }],
    ["email", { password: validUser.password }],
  ])("rejects login when %s is missing", async (_field, body) => {
    const res = await request(app).post("/api/auth/login").send(body);

    expect(res.status).toBe(400);
  });

  it("rejects a non-string email instead of treating it as a query operator", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const res = await request(app).post("/api/auth/login").send({
      email: { $ne: null },
      password: "irrelevant-password",
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Please provide email and password");
  });
});

describe("GET /api/auth/me (protect middleware)", () => {
  it("rejects a request with no auth cookie", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/no token/i);
  });

  it("rejects a request with a malformed/invalid token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", "token=not-a-real-jwt");

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/token failed/i);
  });

  it("rejects a valid token whose user no longer exists", async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    const cookie = signupRes.headers["set-cookie"];

    await User.findByIdAndDelete(signupRes.body.user.id);

    const res = await request(app).get("/api/auth/me").set("Cookie", cookie);

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/user not found/i);
  });

  it("returns the current user for a valid session cookie end-to-end", async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    const cookie = signupRes.headers["set-cookie"];

    const res = await request(app).get("/api/auth/me").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      username: validUser.username,
      email: validUser.email,
    });
  });
});

describe("PUT /api/auth/profile", () => {
  const signupAndGetCookie = async () => {
    const signupRes = await request(app)
      .post("/api/auth/signup")
      .send(validUser);
    return signupRes.headers["set-cookie"];
  };

  it("updates the username and email for a valid request", async () => {
    const cookie = await signupAndGetCookie();

    const res = await request(app)
      .put("/api/auth/profile")
      .set("Cookie", cookie)
      .send({ username: "updatedName", email: "updated@example.com" });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      username: "updatedName",
      email: "updated@example.com",
    });
  });

  it("rejects a non-string email instead of treating it as a query operator", async () => {
    const cookie = await signupAndGetCookie();

    const res = await request(app)
      .put("/api/auth/profile")
      .set("Cookie", cookie)
      .send({ username: "someName", email: { $exists: true } });

    // Before the fix, `{ $exists: true }` reached
    // `User.findOne({ $or: [...], _id: { $ne: req.user._id } })` as a
    // query operator. Now it's rejected before the query runs, and the
    // signed-in user's own profile is left untouched.
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Username and email are required");

    const stillOriginal = await User.findOne({ email: validUser.email });
    expect(stillOriginal).not.toBeNull();
  });
});
