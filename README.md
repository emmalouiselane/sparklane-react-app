# Sparklane Full-Stack App

A modern full-stack web application built with Node.js, Express, and React TypeScript.

## Features

- **Backend**: Node.js with Express.js
- **Frontend**: React with TypeScript
- **API**: RESTful API with CRUD operations
- **Styling**: Modern CSS with responsive design
- **Data Management**: Users and Posts with relationships

## Project Structure

```
sparklane-react-app/
├── backend/
│   ├── server.js          # Express server
│   ├── package.json       # Backend dependencies
│   └── .env               # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.tsx        # Main React component
│   │   ├── App.css        # Styling
│   │   └── ...            # Other React files
│   └── package.json       # Frontend dependencies
├── package.json           # Root package.json with scripts
└── README.md             # This file
```

## Installation

Use Node.js **26.15.1 or a newer 26.x release** and npm **11.21.3** for the root project, backend and frontend. The runtime requirement is declared in all three package manifests; `.nvmrc` and `.node-version` select the tested local version. With nvm installed, run `nvm install 26.15.1` and `nvm use 26.15.1` before installing dependencies.

Package installs enforce the declared Node version through each project's `.npmrc`; switch runtimes before running npm commands. The frontend keeps Create React App's build/test commands, with TypeScript 5.9 explicitly selected for its Node 26 typings. A migration to a newer build system is separate from this runtime update.

The dependency audit after this upgrade reports no findings in the root or backend, and 16 moderate findings in the frontend's Create React App dependency tree, with no high or critical findings. Resolving the remaining frontend advisories requires replacing or migrating older build-tool dependencies; avoid `npm audit fix --force`, which can install incompatible tooling.

For Railway, use the same Node 26 release for both services. Railpack reads `engines.node` from the service's package manifest. Remove an older `RAILPACK_NODE_VERSION` override or update it to `26.15.1`, because that setting takes precedence. Existing Nixpacks services should likewise update any `NIXPACKS_NODE_VERSION` override. Rebuild and redeploy each service after updating its runtime; confirm the Node version in its build/startup logs.

Run `npm run typecheck` in `frontend` to check TypeScript independently of its production build.

1. Install all dependencies for the entire project:
```bash
npm run install-all
```

Or install separately:

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd frontend
npm install
```

## Running the Application

### Development Mode (Recommended)

Run both backend and frontend concurrently:
```bash
npm run dev
```

This will start:
- Backend server on http://localhost:5000
- Frontend development server on http://localhost:3000

### Individual Services

Start only the backend:
```bash
npm run server
```

Start only the frontend:
```bash
npm run client
```

### Production

Build the frontend for production:
```bash
npm run build
```

Start the backend in production mode:
```bash
npm start
```

## API Endpoints
### TBA

## Technology Stack

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **CORS** - Cross-Origin Resource Sharing
- **Helmet** - Security middleware
- **Morgan** - HTTP request logger
- **dotenv** - Environment variable management

### Frontend
- **React** - UI library
- **TypeScript** - Type-safe JavaScript
- **Axios** - HTTP client for API calls
- **CSS3** - Modern styling with responsive design

## Development Scripts

- `npm run dev` - Start both backend and frontend in development
- `npm run server` - Start backend only with nodemon
- `npm run client` - Start frontend only
- `npm run build` - Build frontend for production
- `npm start` - Start backend in production mode
- `npm run install-all` - Install all dependencies

## Usage

1. Start the application with `npm run dev`
2. Open http://localhost:3000 in your browser
3. The app will display users and posts from the backend API
4. Use the forms to add new users and posts
5. Budgets, to-dos, time logs, routines, meal plans, and account preferences are stored in MongoDB under the authenticated user's Google ID (account preferences live on their account record). Calendar events are stored in their Google Calendar. Data survives application restarts; protect the database and configure backups in your hosting environment.

Recurring budget amount updates, including "This and Future", are saved atomically within the existing payment document and work with standalone MongoDB, including Railway deployments. Earlier amounts, recurrence dates and paid status are preserved; individual occurrence overrides still apply. Existing payments need no migration. Deploy both the backend and frontend together so the budget displays the new effective-dated amounts.

Payment paid status and habit check-ins use atomic updates. Manual task ordering is saved as one document per user; existing per-task positions remain readable until the next reorder, so no migration is required. Removing future payments also removes their obsolete amount changes and individual overrides.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Side Quests movement quests

Side Quests is an optional module under **Account settings → Modules → Side Quests**. It shares Google sign-in, MongoDB storage, navigation, and all six app themes. Deploy the frontend and backend together. The backend creates its three collections and their indexes automatically.

The module includes practical missions, discovery, themed collections, permanent lifetime achievements, recovery quests, custom quests, and an optional symptom journal. Capacity check-ins are temporary and reset after a long break; saved quests, entries, and achievements have no expiry. There are no streaks, missed-day penalties, calorie goals, or compulsory step counts. Adapted and stopped quests count towards collections and recovery recognition.

Gentle strengthening is opt-in through **Side Quests → Make it yours**, using the user's own physiotherapist-agreed instructions. Side Quests does not prescribe exercises or claim that its activities have been individually approved. Pain, fatigue, and instability check-ins narrow suggestions and hide strengthening. Linked NHS and international PCOS guideline sources explain the general approach; recommendations are not medical assessments.

Side Quests data is scoped to the authenticated account. The `SideQuestsProfile`, `SideQuest`, and `SideQuestEntry` models use the `sidequestsprofiles`, `sidequests`, and `sidequestentries` MongoDB collections. The API is `/api/side-quests` and the module ID is `side-quests`.

Optional symptom notes are personal health information; apply your existing database access controls and backup arrangements. Journal reflections can be removed without revoking achievements; custom quests can be archived without losing history. **Journal → Download all your Side Quests** exports the full history, including older entries and archived quests, as `my-side-quests.json`. The displayed journal loads older entries on request. Activity submissions use stable request IDs and unique account/ID indexes so retries do not double-count moments. Achievements use additive atomic updates, so concurrent sessions cannot overwrite earlier unlocks.

The page at `frontend/src/pages/side-quests.tsx` coordinates navigation and filtering. Feature components live in `frontend/src/components/side-quests`, and `use-side-quests.ts` owns requests, journal pagination, and save feedback. The backend route delegates progress and idempotent writes to `backend/lib/side-quests-store.js`; validation and model enums share `side-quests-config.js`. Interests personalise the custom-quest prompt. Custom quests can be marked as outdoor so the sensory check-in can filter them, too. Refreshes retain opened journal pages when their history overlaps, and failures after a successful save remain visible.

Run `npm test -- --watchAll=false --runInBand` and `npm run typecheck` in `frontend`, and `npm test` in `backend` to verify the module alongside the existing app.

Set `SAVE_LOGIC_TEST_MONGODB_URI` to a test MongoDB server to also verify concurrent Side Quests submissions and lifetime unlocks against a real database. The integration test creates and removes its own isolated database and does not require transactions.

## Google OAuth security configuration

The backend uses Google OpenID Connect authorization-code flow with PKCE, state, and nonce. Configure these exact redirect URIs in the Google Cloud OAuth client:

- `http://localhost:5000/auth/google/callback`
- `http://localhost:5000/auth/google/calendar/callback`

Replace the host with the production value from `BACKEND_PUBLIC_URL`. Redirect URIs must match exactly.

Calendar permission is requested separately from sign-in at `/auth/google/calendar`. The production frontend and backend must use HTTPS. Keep `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY`, and `MONGODB_URI` in the deployment secret manager.

### Cross-Account Protection

Enable the RISC API in the same Google Cloud project as the OAuth client, create the required service account, and register the HTTPS receiver:

`POST https://your-api.example.com/security-events`

The receiver validates Google-signed security event tokens, deduplicates `jti`, revokes local sessions, and removes affected Google tokens. Follow Google's current registration steps at https://developers.google.com/identity/protocols/risc. RISC signals are intended for security, anti-fraud, and session-management purposes only.

## API rate limits

The backend applies these shared fixed-window limits. Each window starts with
the first request and resets after the listed duration. Failed requests count.

| Requests | Limit | Shared identity |
| --- | --- | --- |
| All backend routes, including unknown paths and API probes | 600/minute | Client IP |
| Google sign-in, Calendar consent, and OAuth callbacks | 30/15 minutes | Client IP |
| `/api/*` and `/auth/*`, including `/auth/user` and preferences | 240/minute | Authenticated account, otherwise client IP |
| POST, PUT, PATCH, DELETE and other unsafe methods under `/api` or `/auth` | 60/minute | Authenticated account, otherwise client IP |
| Calendar API reads and writes | 30/minute | Authenticated account, otherwise client IP |
| Google security-event receiver | 120/minute | Client IP |

Limits stack: a Calendar write counts against the overall, API, write, and
Calendar quotas. OAuth callbacks count toward the OAuth quota. OPTIONS requests
are exempt so CORS preflights do not consume quotas. The quotas are defined in
`backend/lib/rateLimit.js`.

IP limits run before body parsing, MongoDB session loading, Passport, and route
handlers. Account limits run after Passport and before API probes and handlers.
IPv6 clients share a /56 subnet bucket to limit address rotation. Account buckets
are shared across sessions, IPs, and resource IDs.

Counters use atomic MongoDB updates with the database clock and hashed identity
keys, so replicas and restarts share quotas. The `ratelimitbuckets` collection
has a TTL index for automatic cleanup; expired counters reset on the next
request without waiting for TTL cleanup. Startup waits for MongoDB and the TTL
index. If the counter store fails, requests receive a retryable HTTP 503 instead
of bypassing limits.

Exhausted quotas return HTTP 429 with `{ "error": "..." }`, `Retry-After`,
`RateLimit`, and `RateLimit-Policy` headers. CORS exposes these headers to the
frontend. Responses use `Cache-Control: no-store`.

Set `TRUST_PROXY=0` for direct access/local development. Production defaults to
`1`, preserving the single ingress proxy deployment; explicitly set the verified
proxy hop count or a comma-separated list of trusted proxy IPs/CIDRs for your
deployment. When trusting a hop count, every route to the app must pass through
that many trusted proxies, and the ingress must overwrite or append forwarding
headers. Do not expose a shorter direct path to clients. See
[Express proxy guidance](https://expressjs.com/en/guide/behind-proxies/) and
[express-rate-limit configuration](https://express-rate-limit.mintlify.app/reference/configuration).

Run backend checks with `cd backend && npm test`. To also run the MongoDB
concurrency/reset integration test, set `RATE_LIMIT_TEST_MONGODB_URI` to a test
MongoDB server. The test creates and removes its own uniquely named database.

Set `SAVE_LOGIC_TEST_MONGODB_URI` to a test MongoDB server to run the optional
payment, habit and task-order concurrency integration test. It also uses and
removes its own isolated database and works with standalone MongoDB.

## License

MIT License
