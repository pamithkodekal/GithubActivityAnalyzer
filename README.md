# Student GitHub Activity Analyzer — Backend

Express API that analyzes public GitHub profile, repository, public-event, README, license, description, and primary-language information for educators.

## Requirements

- Node.js 20 or newer
- npm
- Optional: GitHub personal access token for a higher API rate limit

## 1. Install

```bash
npm install
```

## 2. Configure environment

Copy `.env.example` to `.env`.

macOS/Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Put your token in `.env`:

```env
GITHUB_TOKEN=github_pat_your_token_here
```

Never commit `.env`, send the token to the frontend, or paste it into source code.

A token is optional for public data, but without one GitHub's unauthenticated REST API limit is generally 60 requests/hour per originating IP. Authenticated personal requests generally have a 5,000 requests/hour primary limit. Secondary limits can still apply.

## 3. Start the server

Development mode (auto-restarts when files change):

```bash
npm run dev
```

Normal mode:

```bash
npm start
```

Server default: `http://localhost:5000`

## 4. Test endpoints

Health:

```bash
curl http://localhost:5000/api/health
```

Analyze one user:

```bash
curl http://localhost:5000/api/analyze/octocat
```

Batch:

```bash
curl -X POST http://localhost:5000/api/analyze/batch \
  -H "Content-Type: application/json" \
  -d '{"usernames":["octocat","torvalds"]}'
```

In Postman, use:
- `GET http://localhost:5000/api/analyze/octocat`
- `POST http://localhost:5000/api/analyze/batch` with JSON body `{"usernames":["octocat","torvalds"]}`

## API endpoints

### `GET /api/health`

Returns server status and whether a GitHub token is configured. It never returns the token.

### `GET /api/analyze/:username`

Returns:
- Public profile and account age
- Public repository count reported by GitHub
- Fetched original and forked repositories
- Recent public PushEvent activity grouped by event date
- README, description and license checks for a capped number of original repositories
- Primary-language distribution by repository count

### `POST /api/analyze/batch`

Request:

```json
{
  "usernames": ["octocat", "torvalds"]
}
```

Batch size is capped at 3 by default to keep unauthenticated API usage more manageable. Each student's result is isolated, so one missing username does not fail the entire batch.

## Configuration

| Variable | Default | Purpose |
|---|---:|---|
| `PORT` | `5000` | Server port |
| `NODE_ENV` | `development` | Error detail behavior |
| `GITHUB_TOKEN` | empty | Optional server-side GitHub token |
| `FRONTEND_ORIGINS` | Vite + CRA local origins | Allowed browser origins |
| `MAX_REPOS_PAGES` | `10` | Maximum repository pages (100 per page) |
| `MAX_README_CHECKS` | `10` | README checks per student |
| `MAX_BATCH_SIZE` | `3` | Maximum usernames in one batch |

## Connect React

Example request from your React app:

```js
const response = await fetch(
  `http://localhost:5000/api/analyze/${encodeURIComponent(username)}`
);

const result = await response.json();

if (!response.ok) {
  throw new Error(result.error || "Analysis failed");
}

console.log(result.data);
```

For batch analysis:

```js
const response = await fetch("http://localhost:5000/api/analyze/batch", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ usernames })
});

const result = await response.json();
```

The React app must never receive or store `GITHUB_TOKEN`.

## Important interpretation notes

1. The GitHub public events API is a short, limited activity timeline, not a full commit history. This backend reports PushEvent dates and estimated commit counts from those events. Do not present this as a complete daily commit record.
2. GitHub's public events endpoint currently returns only a limited recent timeline (up to 300 events, within its documented time window).
3. Primary-language percentages are calculated by counting repositories by their reported primary language. They are not percentages of source-code lines.
4. README checks are capped by `MAX_README_CHECKS` to control API usage. The response reports how many original repositories were not checked.
5. Documentation indicators are not a measure of code correctness, originality, or student ability. Use them as review prompts, not as automatic grades.
6. This is a public-data analyzer. It does not access private repositories or require teacher/student login.

## Security checklist

- Keep `.env` out of Git.
- Keep the GitHub token on the backend only.
- Use a token with the minimum public-repository read access needed.
- Rotate/revoke a token if it is exposed.
- Configure `FRONTEND_ORIGINS` for your actual deployed frontend.
- Use HTTPS when deployed.
- Review rate-limit headers and avoid repeatedly analyzing the same class without caching.


## Frontend included

A ready-to-run React + Vite dashboard is included in `frontend/`.

Open a second terminal:

```bash
cd frontend
npm install
```

Copy the frontend environment example:

macOS/Linux:
```bash
cp .env.example .env
```

Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Start the UI:

```bash
npm run dev
```

Open `http://localhost:5173`.

Keep the backend running in the first terminal at `http://localhost:5000`.
