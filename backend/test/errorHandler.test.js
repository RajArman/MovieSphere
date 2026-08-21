import { describe, expect, it, vi } from "vitest";
import connectDB from "../config/db.js";
import errorHandler from "../middleware/errorHandler.js";

// This file only needs the middleware function itself (a pure function,
// no app/db calls), but the shared test/setup.js still waits on a real
// connection for its cleanup hooks - establish one so that doesn't hang.
await connectDB();

const createMockRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe("errorHandler upstream error translation", () => {
  it("translates a non-client-fault upstream status (e.g. bad TMDB credentials) into a generic 502 instead of leaking it", () => {
    const err = {
      isAxiosError: true,
      response: {
        status: 401,
        data: {
          status_message: "Invalid API key: You must be granted a valid key.",
        },
      },
    };
    const res = createMockRes();

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(502);
    const [payload] = res.json.mock.calls[0];
    expect(payload.success).toBe(false);
    expect(payload.message).not.toMatch(/API key/i);
  });

  it("still passes through a genuinely client-facing upstream 404 (e.g. invalid movie id)", () => {
    const err = {
      isAxiosError: true,
      response: {
        status: 404,
        data: {
          status_message: "The resource you requested could not be found.",
        },
      },
    };
    const res = createMockRes();

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(404);
    const [payload] = res.json.mock.calls[0];
    expect(payload.message).toBe(
      "The resource you requested could not be found."
    );
  });
});
