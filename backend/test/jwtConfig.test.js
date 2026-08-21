import { afterEach, describe, expect, it } from "vitest";
import connectDB from "../config/db.js";

// The shared test/setup.js waits on a real connection (both to start and
// to clean up afterward). This file never imports server.js, so nothing
// else would trigger that connection - establish it directly.
await connectDB();

describe("JWT config validation", () => {
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it("throws at load time instead of starting silently when JWT_SECRET is missing", async () => {
    // Set to an empty string rather than deleting it: dotenv.config()
    // (called inside config/jwt.js) only fills in keys that are entirely
    // absent from process.env, so deleting it would let dotenv silently
    // repopulate it from the real .env file on disk.
    process.env.JWT_SECRET = "";

    await expect(import("../config/jwt.js")).rejects.toThrow(
      /JWT_SECRET is not defined/
    );
  });
});
