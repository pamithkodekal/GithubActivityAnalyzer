import { useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, BookOpen, CheckCircle2, Code2,
  Github, GitFork, GitPullRequest, Layers3, LoaderCircle,
  Search, ShieldCheck, Users, XCircle, LayoutDashboard,
  GitBranch, BarChart3, Sparkles, Command, CalendarDays
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function StatCard({ icon: Icon, label, value, detail, accent }) {
  return (
    <article className={`stat-card ${accent || ""}`}>
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon"><Icon size={18} /></span>
      </div>
      <strong>{value ?? "—"}</strong>
      <small>{detail}</small>
    </article>
  );
}

function SectionHeading({ eyebrow, title, icon: Icon }) {
  return (
    <div className="card-heading">
      <div>
        <span className="section-kicker">{eyebrow}</span>
        <h3>{title}</h3>
      </div>
      {Icon && <span className="heading-icon"><Icon size={18} /></span>}
    </div>
  );
}

function EmptyState() {
  return (
    <section className="empty-state glass-card">
      <div className="empty-visual">
        <div className="empty-orbit orbit-a" />
        <div className="empty-orbit orbit-b" />
        <div className="empty-github"><Github size={35} /></div>
      </div>
      <span className="section-kicker">YOUR ANALYTICS WORKSPACE</span>
      <h2>Every developer has a story.</h2>
      <p>
        Enter a GitHub username to explore coding activity, repository
        quality, technology choices and development consistency.
      </p>
      <div className="empty-tags">
        <span><Activity size={13} /> Activity insights</span>
        <span><Code2 size={13} /> Tech stack</span>
        <span><Layers3 size={13} /> Repository health</span>
      </div>
    </section>
  );
}

function ActivityHeatmap({ activity }) {
  const days = useMemo(() => {
    const activityMap = new Map(
      (activity?.dailyPushActivity || []).map((item) => [
        item.date,
        item.pushEvents
      ])
    );

    const today = new Date();
    const result = [];

    for (let i = 90; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
      ].join("-");

      result.push({
        date: key,
        count: activityMap.get(key) || 0
      });
    }

    return result;
  }, [activity]);

  const level = (count) => {
    if (!count) return "level-0";
    if (count <= 1) return "level-1";
    if (count <= 3) return "level-2";
    if (count <= 6) return "level-3";
    return "level-4";
  };

  return (
    <div className="heatmap-wrap">
      <div className="heatmap-months">
        <span>3 months ago</span>
        <span>2 months ago</span>
        <span>Last month</span>
        <span>Today</span>
      </div>

      <div className="heatmap-grid">
        {days.map((day) => (
          <div
            key={day.date}
            className={`heat-cell ${level(day.count)}`}
            title={`${day.date}: ${day.count} public push events`}
          />
        ))}
      </div>

      <div className="heatmap-footer">
        <span>Less activity</span>
        <div className="heat-legend">
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className={`heat-cell level-${level}`} />
          ))}
        </div>
        <span>More activity</span>
      </div>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState("single");
  const [username, setUsername] = useState("");
  const [batchText, setBatchText] = useState("");
  const [data, setData] = useState(null);
  const [batchResults, setBatchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const profile = data?.profile;
  const repos = data?.repositories;
  const docs = data?.documentation;
  const activity = data?.activity;
  const languages = data?.languages || [];

  const sortedLanguages = useMemo(
    () => languages.slice(0, 7),
    [languages]
  );

  async function requestJson(url, options) {
    const response = await fetch(url, options);
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(body.error || `Request failed (${response.status})`);
    }

    return body;
  }

  async function analyzeSingle(event) {
    event.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError("");
    setData(null);
    setBatchResults([]);

    try {
      const result = await requestJson(
        `${API_BASE}/api/analyze/${encodeURIComponent(username.trim())}`
      );
      setData(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function analyzeBatch(event) {
    event.preventDefault();

    const usernames = [
      ...new Set(
        batchText
          .split(/[\s,;]+/)
          .map((item) => item.trim())
          .filter(Boolean)
      )
    ];

    if (!usernames.length) return;

    setLoading(true);
    setError("");
    setData(null);
    setBatchResults([]);

    try {
      const result = await requestJson(`${API_BASE}/api/analyze/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames })
      });

      setBatchResults(result.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setData(null);
    setBatchResults([]);
    setError("");
  }

  return (
    <main className="app-layout">
      <aside className="sidebar">
        <a className="brand" href="#">
          <span className="brand-mark"><Github size={22} /></span>
          <span className="brand-name">
            classroom<span>pulse.</span>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="side-nav">
          <a className="nav-item active" href="#overview">
            <LayoutDashboard size={17} /> Overview
          </a>
          <a className="nav-item" href="#analysis">
            <Search size={17} /> Analyze student
          </a>
          <a className="nav-item" href="#activity">
            <Activity size={17} /> Activity insights
          </a>
          <a className="nav-item" href="#repositories">
            <GitBranch size={17} /> Repositories
          </a>
          <a className="nav-item" href="#classroom">
            <Users size={17} /> Classroom
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="live-dot" />
            <div>
              <strong>API connection</strong>
              <small>Local backend configured</small>
            </div>
          </div>
          <div className="sidebar-version">CLASSROOM PULSE · 1.0</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>Overview</strong>
          </div>

          <div className="topbar-actions">
            <div className="data-pill">
              <span className="live-dot" />
              Public GitHub data
            </div>
            <div className="topbar-avatar"><Github size={17} /></div>
          </div>
        </header>

        <div className="page-content" id="overview">
          <section className="hero">
            <div className="hero-copy-block">
              <div className="eyebrow">
                <Sparkles size={14} />
                DEVELOPER INTELLIGENCE PLATFORM
              </div>

              <h1>
                Understand the work<br />
                <span>behind the code.</span>
              </h1>

              <p>
                Explore developer activity, project quality and coding
                consistency through meaningful GitHub insights.
              </p>

              <div className="hero-meta">
                <span><span className="live-dot" /> Live analysis workspace</span>
                <span>Built for better mentoring</span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="visual-glow" />
              <div className="visual-card visual-card-main">
                <div className="visual-card-top">
                  <span>ACTIVITY INDEX</span>
                  <Activity size={16} />
                </div>
                <div className="visual-number">↗</div>
                <div className="visual-bars">
                  {[32, 54, 40, 75, 48, 88, 62, 96, 68, 82].map((height, i) => (
                    <span key={i} style={{ height: `${height}%` }} />
                  ))}
                </div>
                <small>Consistency · Quality · Growth</small>
              </div>
              <div className="floating-chip chip-one">
                <Code2 size={15} /> Developer insights
              </div>
              <div className="floating-chip chip-two">
                <GitBranch size={15} /> Repository health
              </div>
            </div>
          </section>

          <section className="search-panel glass-card" id="analysis">
            <div className="search-heading">
              <div>
                <span className="section-kicker">ANALYSIS ENGINE</span>
                <h2>Start exploring</h2>
                <p>Analyze an individual developer or compare a classroom.</p>
              </div>

              <div className="mode-switch">
                <button
                  className={mode === "single" ? "active" : ""}
                  onClick={() => {
                    setMode("single");
                    reset();
                  }}
                >
                  <Github size={15} /> Single
                </button>
                <button
                  className={mode === "batch" ? "active" : ""}
                  onClick={() => {
                    setMode("batch");
                    reset();
                  }}
                >
                  <Users size={15} /> Classroom
                </button>
              </div>
            </div>

            {mode === "single" ? (
              <form className="search-form" onSubmit={analyzeSingle}>
                <div className="input-wrap">
                  <Search size={19} />
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter GitHub username · e.g. octocat"
                  />
                  <span className="input-shortcut"><Command size={12} /> ↵</span>
                </div>

                <button
                  className="primary-button"
                  disabled={loading || !username.trim()}
                >
                  {loading
                    ? <LoaderCircle className="spin" size={17} />
                    : <Search size={17} />}
                  {loading ? "Analyzing..." : "Analyze profile"}
                  {!loading && <ArrowUpRight size={16} />}
                </button>
              </form>
            ) : (
              <form className="batch-form" onSubmit={analyzeBatch}>
                <textarea
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={"Paste GitHub usernames separated by commas, spaces or new lines...\n\noctocat\ntorvalds"}
                  rows={3}
                />
                <div className="batch-footer">
                  <span>Up to 3 usernames per request · duplicates removed</span>
                  <button
                    className="primary-button"
                    disabled={loading || !batchText.trim()}
                  >
                    {loading
                      ? <LoaderCircle className="spin" size={17} />
                      : <Users size={17} />}
                    {loading ? "Analyzing class..." : "Compare classroom"}
                    <ArrowUpRight size={16} />
                  </button>
                </div>
              </form>
            )}

            {error && (
              <div className="error-banner">
                <XCircle size={17} /> {error}
              </div>
            )}

            {loading && (
              <div className="loading-line">
                <span className="loading-pulse" />
                Fetching public profile and repository signals...
              </div>
            )}
          </section>

          {data && profile && (
            <section className="results" id="activity">
              <div className="result-heading">
                <div>
                  <span className="section-kicker">DEVELOPER REPORT</span>
                  <h2>Profile analytics</h2>
                </div>
                <button className="text-button" onClick={reset}>
                  Clear report <XCircle size={15} />
                </button>
              </div>

              <article className="profile-card glass-card">
                <div className="profile-main">
                  <div className="avatar-wrap">
                    <img src={profile.avatarUrl} alt="" className="avatar" />
                    <span className="avatar-online" />
                  </div>
                  <div className="profile-identity">
                    <span className="profile-label">GITHUB DEVELOPER</span>
                    <h3>{profile.name || profile.username}</h3>
                    <a href={profile.profileUrl} target="_blank" rel="noreferrer">
                      @{profile.username} <ArrowUpRight size={13} />
                    </a>
                    <p>{profile.bio || "No public bio provided."}</p>
                  </div>
                </div>

                <div className="profile-meta">
                  <div>
                    <span>ACCOUNT AGE</span>
                    <strong>{profile.accountAge?.years ?? 0}y {profile.accountAge?.months ?? 0}m</strong>
                  </div>
                  <div>
                    <span>LOCATION</span>
                    <strong>{profile.location || "Not listed"}</strong>
                  </div>
                  <div>
                    <span>LAST PUBLIC EVENT</span>
                    <strong>
                      {profile.lastPublicActivityAt
                        ? new Date(profile.lastPublicActivityAt).toLocaleDateString()
                        : "Not found"}
                    </strong>
                  </div>
                </div>
              </article>

              <div className="stats-grid">
                <StatCard
                  icon={Layers3}
                  label="Public repositories"
                  value={profile.publicRepositoryCount}
                  detail={`${repos?.originalCountFetched ?? 0} original repos fetched`}
                  accent="stat-green"
                />
                <StatCard
                  icon={GitFork}
                  label="Forked repositories"
                  value={repos?.forkedCountFetched}
                  detail="Among fetched owned repos"
                />
                <StatCard
                  icon={Activity}
                  label="Push events"
                  value={activity?.pushEvents}
                  detail={`${activity?.activeDaysWithPushEvents ?? 0} active days`}
                />
                <StatCard
                  icon={GitPullRequest}
                  label="Estimated commits"
                  value={activity?.estimatedCommitsFromPushEvents}
                  detail="From available public push events"
                />
              </div>

              <div className="bento-grid">
                <article className="content-card glass-card heatmap-card">
                  <SectionHeading
                    eyebrow="CONTRIBUTION OVERVIEW"
                    title="Coding activity"
                    icon={CalendarDays}
                  />
                  <div className="activity-summary">
                    <strong>{activity?.pushEvents ?? 0}</strong>
                    <span>public push events recorded</span>
                  </div>
                  <ActivityHeatmap activity={activity} />
                  <p className="footnote">
                    Based on available public push events. This is not a
                    complete GitHub contribution history.
                  </p>
                </article>

                <article className="content-card glass-card language-card">
                  <SectionHeading
                    eyebrow="LANGUAGE PROFILE"
                    title="Technology mix"
                    icon={Code2}
                  />

                  {sortedLanguages.length ? (
                    <div className="language-list">
                      {sortedLanguages.map((item, index) => (
                        <div className="language-row" key={item.language}>
                          <div className="language-label">
                            <span>
                              <i className={`language-dot dot-${index % 5}`} />
                              {item.language}
                            </span>
                            <strong>{item.percentage}%</strong>
                          </div>
                          <div className="bar-track">
                            <span style={{ width: `${item.percentage}%` }} />
                          </div>
                          <small>
                            {item.repositoryCount}{" "}
                            {item.repositoryCount === 1 ? "repository" : "repositories"}
                          </small>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">
                      No primary language data available for original repositories.
                    </p>
                  )}
                </article>

                <article className="content-card glass-card docs-card">
                  <SectionHeading
                    eyebrow="PROJECT HYGIENE"
                    title="Documentation health"
                    icon={BookOpen}
                  />

                  <div className="doc-score">
                    <div
                      className="score-ring"
                      style={{
                        "--score": `${docs?.summary?.completenessPercentage ?? 0}%`
                      }}
                    >
                      <strong>{docs?.summary?.completenessPercentage ?? 0}%</strong>
                      <small>completeness</small>
                    </div>

                    <div className="doc-breakdown">
                      <div>
                        <CheckCircle2 size={15} />
                        <span>README present</span>
                        <strong>{docs?.summary?.withReadme ?? 0}/{docs?.summary?.checkedRepositories ?? 0}</strong>
                      </div>
                      <div>
                        <CheckCircle2 size={15} />
                        <span>Description added</span>
                        <strong>{docs?.summary?.withDescription ?? 0}/{docs?.summary?.checkedRepositories ?? 0}</strong>
                      </div>
                      <div>
                        <CheckCircle2 size={15} />
                        <span>License present</span>
                        <strong>{docs?.summary?.withLicense ?? 0}/{docs?.summary?.checkedRepositories ?? 0}</strong>
                      </div>
                    </div>
                  </div>

                  <p className="footnote">
                    Checked {docs?.summary?.checkedRepositories ?? 0} original
                    repositories. {docs?.notCheckedBecauseOfConfiguredLimit ?? 0}
                    {" "}were skipped by the configured API-check limit.
                  </p>
                </article>

                <article className="content-card glass-card timeline-card">
                  <SectionHeading
                    eyebrow="RECENT PUBLIC ACTIVITY"
                    title="Push timeline"
                    icon={BarChart3}
                  />

                  {activity?.dailyPushActivity?.length ? (
                    <div className="activity-list">
                      {activity.dailyPushActivity.slice(-10).reverse().map((day) => (
                        <div className="activity-row" key={day.date}>
                          <span className="activity-date">
                            {new Date(`${day.date}T00:00:00`).toLocaleDateString(
                              undefined,
                              { month: "short", day: "numeric" }
                            )}
                          </span>
                          <div className="activity-track">
                            <span
                              style={{
                                width: `${Math.min(100, Math.max(8, day.pushEvents * 22))}%`
                              }}
                            />
                          </div>
                          <strong>{day.pushEvents} pushes</strong>
                          <small>{day.estimatedCommits} est. commits</small>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">
                      No push events were found in the available public activity window.
                    </p>
                  )}

                  <p className="footnote">{activity?.limitation}</p>
                </article>
              </div>

              <article className="content-card glass-card repos-card" id="repositories">
                <SectionHeading
                  eyebrow="ORIGINAL PROJECTS"
                  title="Repository explorer"
                  icon={GitFork}
                />

                <div className="repo-list">
                  {(repos?.originalRepositories || []).slice(0, 12).map((repo) => (
                    <a
                      className="repo-row"
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer"
                      key={repo.fullName}
                    >
                      <div className="repo-icon"><Github size={17} /></div>
                      <div className="repo-info">
                        <strong>{repo.name}</strong>
                        <small>{repo.description || "No description provided"}</small>
                      </div>
                      <span className="repo-language">{repo.language || "Unknown"}</span>
                      <span className="repo-date">
                        Updated {new Date(repo.updatedAt).toLocaleDateString()}
                      </span>
                      <ArrowUpRight size={16} />
                    </a>
                  ))}

                  {!repos?.originalRepositories?.length && (
                    <p className="muted">No original repositories were found.</p>
                  )}
                </div>

                <p className="footnote">
                  Showing up to 12 original repositories, sorted by recent update.
                  {repos?.fetchWasTruncated
                    ? " Repository retrieval reached the configured page cap."
                    : ""}
                </p>
              </article>

              <div className="notice">
                <ShieldCheck size={18} />
                <p>
                  <strong>Interpret with context.</strong> Public events are not
                  a complete commit history, and documentation indicators are
                  review prompts — not automatic grades or proof of student ability.
                </p>
              </div>
            </section>
          )}

          {batchResults.length > 0 && (
            <section className="results" id="classroom">
              <div className="result-heading">
                <div>
                  <span className="section-kicker">CLASSROOM REPORT</span>
                  <h2>Student comparison</h2>
                </div>
                <button className="text-button" onClick={reset}>
                  Clear report <XCircle size={15} />
                </button>
              </div>

              <div className="batch-table-wrap glass-card">
                <table>
                  <thead>
                    <tr>
                      <th>STUDENT</th>
                      <th>STATUS</th>
                      <th>PUBLIC REPOS</th>
                      <th>ORIGINAL</th>
                      <th>FORKED</th>
                      <th>PUSH EVENTS</th>
                      <th>DOCUMENTATION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchResults.map((item) => (
                      <tr key={item.username}>
                        <td><strong>{item.username}</strong></td>
                        <td>
                          <span className={`status ${item.success ? "ok" : "bad"}`}>
                            {item.success ? "Analyzed" : "Failed"}
                          </span>
                        </td>
                        {item.success ? (
                          <>
                            <td>{item.data.profile.publicRepositoryCount}</td>
                            <td>{item.data.repositories.originalCountFetched}</td>
                            <td>{item.data.repositories.forkedCountFetched}</td>
                            <td>{item.data.activity.pushEvents}</td>
                            <td>{item.data.documentation.summary.completenessPercentage}%</td>
                          </>
                        ) : (
                          <td colSpan="5" className="table-error">{item.error}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="footnote">
                This comparison summarizes public indicators only. Avoid
                ranking students solely by activity counts.
              </p>
            </section>
          )}

          {!data && !batchResults.length && !loading && <EmptyState />}

          <footer className="footer">
            <span>CLASSROOM PULSE <b>·</b> BUILT FOR BETTER MENTORING</span>
            <span>Powered by the GitHub REST API</span>
          </footer>
        </div>
      </div>
    </main>
  );
}

export default App;