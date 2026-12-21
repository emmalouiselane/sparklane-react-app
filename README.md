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
