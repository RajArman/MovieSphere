const errorHandler = (err, req, res, next) => {
  // 1. Log the full error to the backend console so we can actually debug!
  console.error("🔥 SERVER ERROR:");
  if (err.isAxiosError && err.response) {
    console.error("Status:", err.response.status);
    console.error("Data:", err.response.data);
  } else {
    console.error(err.stack || err.message);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // 2. Extract specific TMDB / external API errors. Only forward the
  // upstream status/message when it genuinely describes something wrong
  // with the request itself (bad id, bad query). Anything else (bad
  // credentials, rate limiting, upstream outages) is about *our* server's
  // relationship with the third party, not the client - translate those
  // to a generic 502 instead of leaking upstream details.
  if (err.isAxiosError && err.response) {
    const upstreamStatus = err.response.status;

    if (upstreamStatus === 400 || upstreamStatus === 404) {
      statusCode = upstreamStatus;
      message = err.response.data?.status_message || err.response.data?.message || 'External API Error';
    } else {
      statusCode = 502;
      message = 'Unable to reach an external service. Please try again later.';
    }
  }

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} already exists`;
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource ID';
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export default errorHandler;