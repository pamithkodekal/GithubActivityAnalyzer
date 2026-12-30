const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const config = require("./config");
const analyzerRoutes = require("./routes/analyzer.routes");

const app = express();

app.disable("x-powered-by");
app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    // Allow tools such as curl/Postman (which may not send an Origin header).
    if (!origin || config.frontendOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("This origin is not allowed by the API's CORS policy."));
  }
}));

app.use(express.json({ limit: "20kb" }));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please wait before trying again."
  }
}));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Student GitHub Activity Analyzer API is running.",
    githubTokenConfigured: Boolean(config.githubToken),
    timestamp: new Date().toISOString()
  });
});

app.use("/api", analyzerRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found."
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const statusCode = error.statusCode || 500;
  const response = {
    success: false,
    error: statusCode === 500 && config.nodeEnv === "production"
      ? "Internal server error."
      : error.message || "Something went wrong."
  };

  if (error.details && config.nodeEnv !== "production") {
    response.details = error.details;
  }

  if (config.nodeEnv !== "production" && statusCode === 500) {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
});

module.exports = app;
