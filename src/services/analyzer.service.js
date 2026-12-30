const config = require("../config");
const github = require("./github.service");
const mapWithConcurrency = require("../utils/asyncPool");

function getAccountAge(createdAt) {
  const created = new Date(createdAt);
  const now = new Date();
  const days = Math.max(0, Math.floor((now - created) / (1000 * 60 * 60 * 24)));
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);

  return { days, years, months };
}

function analyzeLanguages(repositories) {
  const counts = {};

  for (const repo of repositories) {
    if (!repo.language) continue;
    counts[repo.language] = (counts[repo.language] || 0) + 1;
  }

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return Object.entries(counts)
    .map(([language, repositoryCount]) => ({
      language,
      repositoryCount,
      percentage: total ? Number(((repositoryCount / total) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.repositoryCount - a.repositoryCount);
}

function analyzeEvents(events) {
  const pushEvents = events.filter((event) => event.type === "PushEvent");
  const daily = new Map();

  let estimatedCommits = 0;

  for (const event of pushEvents) {
    const date = event.created_at.slice(0, 10);
    const commitCount = Number(
      event.payload?.size ?? event.payload?.commits?.length ?? 0
    );

    estimatedCommits += commitCount;

    const existing = daily.get(date) || { date, pushEvents: 0, estimatedCommits: 0 };
    existing.pushEvents += 1;
    existing.estimatedCommits += commitCount;
    daily.set(date, existing);
  }

  const dailyActivity = [...daily.values()].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const eventDates = events
    .map((event) => event.created_at)
    .filter(Boolean)
    .sort();

  return {
    recentPublicEvents: events.length,
    pushEvents: pushEvents.length,
    estimatedCommitsFromPushEvents: estimatedCommits,
    activeDaysWithPushEvents: dailyActivity.length,
    lastPublicEventAt: eventDates.length ? eventDates[eventDates.length - 1] : null,
    dailyPushActivity: dailyActivity,
    limitation:
      "This is a snapshot of GitHub's available public events, not a complete commit history. Event data is time-limited and push payload commit counts are estimates."
  };
}

async function analyzeUser(username) {
  const [user, repoResult, events] = await Promise.all([
    github.getUser(username),
    github.getAllUserRepos(username),
    github.getPublicEvents(username)
  ]);

  const allRepos = repoResult.repos;
  const originalRepos = allRepos.filter((repo) => !repo.fork);
  const forkedRepos = allRepos.filter((repo) => repo.fork);

  // README checks are deliberately capped to keep API usage manageable.
  const reposToCheck = originalRepos.slice(0, config.maxReadmeChecks);
  const readmeResults = await mapWithConcurrency(reposToCheck, 5, async (repo) => {
    const result = await github.hasReadme(user.login, repo.name);
    return {
      name: repo.name,
      fullName: repo.full_name,
      htmlUrl: repo.html_url,
      readmeExists: result.exists,
      descriptionExists: Boolean(repo.description && repo.description.trim()),
      licenseExists: Boolean(repo.license),
      updatedAt: repo.updated_at,
      language: repo.language
    };
  });

  const documentationSummary = readmeResults.reduce(
    (summary, repo) => {
      summary.checkedRepositories += 1;
      if (repo.readmeExists) summary.withReadme += 1;
      if (repo.descriptionExists) summary.withDescription += 1;
      if (repo.licenseExists) summary.withLicense += 1;
      return summary;
    },
    {
      checkedRepositories: 0,
      withReadme: 0,
      withDescription: 0,
      withLicense: 0
    }
  );

  const possibleChecks = documentationSummary.checkedRepositories * 3;
  const achievedChecks =
    documentationSummary.withReadme +
    documentationSummary.withDescription +
    documentationSummary.withLicense;

  documentationSummary.completenessPercentage = possibleChecks
    ? Number(((achievedChecks / possibleChecks) * 100).toFixed(1))
    : 0;

  return {
    generatedAt: new Date().toISOString(),
    profile: {
      username: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      profileUrl: user.html_url,
      bio: user.bio,
      location: user.location,
      company: user.company,
      accountCreatedAt: user.created_at,
      accountAge: getAccountAge(user.created_at),
      publicRepositoryCount: user.public_repos,
      followers: user.followers,
      following: user.following,
      lastPublicActivityAt: analyzeEvents(events).lastPublicEventAt
    },
    repositories: {
      totalPublicRepositoriesReportedByGitHub: user.public_repos,
      repositoriesFetched: allRepos.length,
      originalCountFetched: originalRepos.length,
      forkedCountFetched: forkedRepos.length,
      originalRepositories: originalRepos.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        url: repo.html_url,
        description: repo.description,
        language: repo.language,
        sizeKb: repo.size,
        createdAt: repo.created_at,
        updatedAt: repo.updated_at,
        pushedAt: repo.pushed_at,
        license: repo.license?.spdx_id || null,
        archived: repo.archived
      })),
      forkedRepositories: forkedRepos.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        url: repo.html_url,
        language: repo.language,
        updatedAt: repo.updated_at
      })),
      fetchWasTruncated: repoResult.truncated,
      note: "Repository counts in this response are based on fetched owned repositories. GitHub's profile public_repos field is the overall public repository count and can include repositories not owned by the account."
    },
    activity: analyzeEvents(events),
    documentation: {
      summary: documentationSummary,
      checkedRepositories: readmeResults,
      notCheckedBecauseOfConfiguredLimit: Math.max(
        0,
        originalRepos.length - reposToCheck.length
      ),
      note: "Documentation completeness is calculated only across repositories whose README checks were performed. A missing license or description is not proof of poor code quality."
    },
    languages: analyzeLanguages(originalRepos),
    analysisNotes: [
      "Language percentages represent the share of original repositories whose primary language is that language, not lines of code.",
      "Public event data is limited and must not be interpreted as a complete record of a student's work.",
      "Repository activity and documentation indicators are learning signals, not a standalone grade or measure of student ability."
    ]
  };
}

module.exports = { analyzeUser };
