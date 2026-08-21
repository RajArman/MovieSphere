import mongoose from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";
import connectDB from "../config/db.js";

// The shared test/setup.js waits on mongoose.connection.asPromise(), which
// only resolves once something actually calls mongoose.connect(). Every
// other test file triggers that indirectly via `import app from
// "../server.js"`. This file only needs config/db.js, so it establishes
// the real connection itself, up front, for that shared setup to resolve
// against.
await connectDB();

describe("connectDB", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs the failure reason instead of exiting silently when the connection fails", async () => {
    const connectionError = new Error("connection refused");
    vi.spyOn(mongoose, "connect").mockRejectedValueOnce(connectionError);
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, "exit").mockImplementation(() => {});

    await connectDB();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "MongoDB connection failed:",
      connectionError.message
    );
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});
