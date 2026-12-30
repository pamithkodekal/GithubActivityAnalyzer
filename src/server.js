require("dotenv").config();

const app = require("./app");
const config = require("./config");

app.listen(config.port, () => {
  console.log(`API server running at http://localhost:${config.port}`);
  console.log(`Health check: http://localhost:${config.port}/api/health`);
  console.log(
    config.githubToken
      ? "GitHub API token: configured"
      : "GitHub API token: not configured (unauthenticated GitHub rate limit applies)"
  );
});
