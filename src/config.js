const toPositiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const frontendOrigins = (process.env.FRONTEND_ORIGINS ||
  "http://localhost:5173,http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  port: toPositiveInteger(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  githubToken: process.env.GITHUB_TOKEN || "",
  frontendOrigins,
  maxReposPages: Math.min(toPositiveInteger(process.env.MAX_REPOS_PAGES, 10), 10),
  maxReadmeChecks: toPositiveInteger(process.env.MAX_README_CHECKS, 10),
  maxBatchSize: Math.min(toPositiveInteger(process.env.MAX_BATCH_SIZE, 3), 5)
};
