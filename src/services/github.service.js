const config = require("../config");
const HttpError = require("../utils/httpError");

const API_BASE = "https://api.github.com";
const API_VERSION = "2022-11-28";

function buildHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": API_VERSION,
    "User-Agent": "student-github-activity-analyzer"
  };

  if (config.githubToken) {
    headers.Authorization = `Bearer ${config.githubToken}`;
  }

  return headers;
}

async function githubGet(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    headers: buildHeaders(),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    let message = `GitHub API request failed (${response.status}).`;

    if (response.status === 404) {
      message = "GitHub user or resource was not found, or it is not publicly accessible.";
    } else if (response.status === 401) {
      message = "GitHub rejected the configured token. Check GITHUB_TOKEN in your .env file.";
    } else if (response.status === 403) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      const reset = response.headers.get("x-ratelimit-reset");
      if (remaining === "0" && reset) {
        message = `GitHub API rate limit reached. Try again after ${new Date(Number(reset) * 1000).toLocaleString()}.`;
      } else {
        message = "GitHub denied this request. Check token permissions or GitHub's secondary rate limits.";
      }
    } else if (response.status === 422) {
      message = "GitHub could not process this request. Check the username or request parameters.";
    }

    throw new HttpError(response.status === 404 ? 404 : 502, message, {
      githubStatus: response.status,
      rateLimitRemaining: response.headers.get("x-ratelimit-remaining"),
      rateLimitReset: response.headers.get("x-ratelimit-reset")
    });
  }

  return response.json();
}

async function getUser(username) {
  return githubGet(`/users/${encodeURIComponent(username)}`);
}

async function getAllUserRepos(username) {
  const allRepos = [];
  let page = 1;
  let reachedLastPage = false;

  while (page <= config.maxReposPages) {
    const repos = await githubGet(
      `/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&direction=desc&per_page=100&page=${page}`
    );

    allRepos.push(...repos);

    if (repos.length < 100) {
      reachedLastPage = true;
      break;
    }
    page += 1;
  }

  return {
    repos: allRepos,
    truncated: !reachedLastPage
  };
}

async function getPublicEvents(username) {
  // GitHub's public events timeline is limited; it is not a complete commit history.
  const events = [];
  for (let page = 1; page <= 3; page += 1) {
    const pageEvents = await githubGet(
      `/users/${encodeURIComponent(username)}/events/public?per_page=100&page=${page}`
    );
    events.push(...pageEvents);
    if (pageEvents.length < 100) break;
  }
  return events;
}

async function hasReadme(owner, repo) {
  try {
    await githubGet(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`
    );
    return { exists: true, checked: true };
  } catch (error) {
    if (error.statusCode === 404) {
      return { exists: false, checked: true };
    }
    throw error;
  }
}

module.exports = {
  getUser,
  getAllUserRepos,
  getPublicEvents,
  hasReadme
};
