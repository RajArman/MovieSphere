import mongoose from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";
import connectDB from "../config/db.js";

// The shared test/setup.js waits on mongoose.connection.asPromise(), which
// only resolves once something actually calls mongoose.connect(). This file
// only needs config/db.js, so it establishes the real connection up front.
await connectDB();

// A fresh copy of config/db.js, so its cached connection promise is empty.
const freshDb = async () => {
  vi.resetModules();
  return import("../config/db.js");
};

const mockRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
};

describe("connectDB", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.VERCEL;
  });

  it("logs the failure reason and exits on a normal host", async () => {
    const connectionError = new Error("connection refused");
    vi.spyOn(mongoose, "connect").mockRejectedValueOnce(connectionError);
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, "exit").mockImplementation(() => {});

    const { default: freshConnect } = await freshDb();
    await freshConnect();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "MongoDB connection failed:",
      connectionError.message
    );
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it("does not exit on Vercel (exiting would kill every route)", async () => {
    process.env.VERCEL = "1";
    vi.spyOn(mongoose, "connect").mockRejectedValueOnce(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, "exit").mockImplementation(() => {});

    const { default: freshConnect } = await freshDb();
    await freshConnect();

    expect(exitSpy).not.toHaveBeenCalled();
  });
});

describe("requireDB", () => {
  afterEach(() => vi.restoreAllMocks());

  it("answers 503 with the error class, then retries on the next request", async () => {
    const error = new Error("bad host");
    error.name = "MongoServerSelectionError";
    const connectSpy = vi
      .spyOn(mongoose, "connect")
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(mongoose);

    const { requireDB } = await freshDb();

    const res = mockRes();
    const next = vi.fn();
    await requireDB({}, res, next);
    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Database unavailable",
      reason: "MongoServerSelectionError",
    });
    expect(next).not.toHaveBeenCalled();

    const next2 = vi.fn();
    await requireDB({}, mockRes(), next2);
    expect(next2).toHaveBeenCalled();
    expect(connectSpy).toHaveBeenCalledTimes(2);
  });
});
