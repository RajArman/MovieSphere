# 🎬 MovieSphere

A full-stack AI-powered movie discovery platform built with the MERN stack, featuring personalized recommendations, movie search, watchlists, favorites, and reviews.

**Live demo:** [movie-sphere-lm24.vercel.app](https://movie-sphere-lm24.vercel.app) · API: [movie-sphere-black.vercel.app](https://movie-sphere-black.vercel.app/api/health)

---

## Overview

MovieSphere is a full-stack movie discovery application that helps users explore movies, manage personal collections, and get AI-powered recommendations through natural-language interactions, instead of manually browsing catalogs or scrolling through generic "top rated" lists.

The platform integrates the [TMDB API](https://www.themoviedb.org/documentation/api) for real-time movie data through 11 TMDB endpoints (trending, popular, top-rated, upcoming, title search, genre list, multi-parameter discover, details, trailers, cast/credits and recommendations) and the Google Gemini API for generating personalized movie suggestions and parsing natural-language search queries. Users can create an account, maintain a watchlist and a favorites collection, view detailed movie information with trailers, and write, edit and delete their own ratings and reviews.

The application follows a client-server architecture with a React + TypeScript frontend, an Express.js REST API backend, and MongoDB for persistent data storage.

---

## What MovieSphere Does

A typical user journey through the app:

1. **Register or log in** — a visitor creates an account or signs in; a JWT session cookie is issued and the app now knows who they are.
2. **Discover movies** — the home page shows Trending, Popular, Top Rated and Upcoming movies pulled live from TMDB.
3. **Search** — the user searches by title, or switches to **AI Search** and describes what they want in plain English (e.g. *"dark thriller after 2015 under 2 hours"*); Gemini turns that into structured filters that are used to query TMDB.
4. **View movie details** — clicking a movie opens its detail page: overview, rating, runtime, release date, official trailer (if available), director and cast, a "More Like This" row, and the community review list.
5. **Manage collections** — a logged-in user can add/remove a movie to their **Watchlist** or **Favorites**, both persisted per-user in MongoDB.
6. **Write a review** — a logged-in user can leave a 1–5 star rating with a comment for any movie; submitting again updates their existing review instead of creating a duplicate, and they can delete it.
7. **Get AI recommendations** — on the AI Recommendations page, the user describes what they feel like watching; the backend asks Gemini for suggestions (informed by three preference signals: the user's favorites, watchlist and ratings), looks each one up on TMDB, and returns real, clickable movie cards. If Gemini is unavailable, a small curated fallback list is shown instead so the page never breaks.
8. **Manage their profile** — a user can update their username/email, change their password, or permanently delete their account (which cascades to their watchlist, favorites and reviews).

---

## Architecture

```
                ┌─────────────────────────────┐
                │   React + TypeScript SPA    │
                │  (Vite, React Router, Axios)│
                └───────────────┬──────────────┘
                                │  REST / JSON (HTTPS, cookies)
                                ▼
                ┌─────────────────────────────┐
                │   Express.js Backend API    │
                │ (controllers, routes,       │
                │  auth middleware, JWT)      │
                └───────┬───────────────┬─────┘
                        │               │
                        ▼               ▼
          ┌──────────────────┐   ┌────────────────────┐
          │  MongoDB (Atlas) │   │  External Services  │
          │  via Mongoose    │   │  - TMDB API          │
          │  Users, Reviews, │   │  - Google Gemini API │
          │  Watchlist,      │   │                      │
          │  Favorites       │   │                      │
          └──────────────────┘   └────────────────────┘
```

**Frontend responsibility** — renders the UI, manages client-side auth state (`AuthContext`), calls the backend REST API via typed Axios service modules, and normalizes TMDB response shapes for display.

**Backend responsibility** — exposes the REST API, authenticates requests (JWT in an httpOnly cookie), validates and persists user-owned data (reviews, watchlist, favorites, profile), and acts as a secure proxy to TMDB and Gemini so API keys are never exposed to the browser.

**Database responsibility** — MongoDB (via Mongoose) stores everything that must persist per user: accounts, reviews, watchlist entries and favorite entries. Movie catalog data itself is never stored locally — it's always fetched live from TMDB.

**External services** — TMDB supplies all movie/trailer data; Google Gemini (`@google/generative-ai`, `gemini-2.5-flash`) powers AI movie-name recommendations and natural-language search-filter parsing.

---

## Application Workflow

### Authentication Flow
1. User submits signup/login form → `POST /api/auth/signup` or `/login`.
2. Backend validates input, hashes the password with `bcrypt` (or verifies it on login), and creates/looks up the `User` document.
3. On success, the server signs a JWT (`jsonwebtoken`) containing the user id and sets it as an **httpOnly cookie** (`secure`/`sameSite: none` in production).
4. The frontend's `AuthContext` calls `GET /api/auth/me` on load to restore the session from the cookie and expose `user`/`loading` to the app.
5. Routes such as `/watchlist`, `/favorites`, `/profile` and `/ai` are wrapped in a `ProtectedRoute` component that redirects unauthenticated users to `/login`.
6. Protected API routes use a `protect` Express middleware that verifies the JWT and attaches `req.user` before the request reaches a controller.

### Movie Discovery Flow
1. The frontend calls a typed service function (e.g. `getTrendingMovies()`) which hits `GET /api/movies/trending`.
2. The Express controller calls `tmdbService.js`, which requests the corresponding TMDB endpoint using a server-side TMDB access token.
3. The raw TMDB response is returned to the frontend, where it is normalized (poster URL built, release year/rating formatted) into the shape `MovieCard` expects, then rendered as a grid.

### AI Recommendation Flow
1. User types a prompt on the AI Recommendations page → `POST /api/ai/recommend` (authenticated).
2. The backend loads three preference signals from MongoDB: Favorites, Watchlist and the user's ratings (4–5 stars = liked, 1–2 stars = avoid similar, 3 = neutral).
3. `geminiService.js` sends the prompt plus those signals to Gemini and asks for 5 movie names.
4. Each returned title is looked up on TMDB in parallel; movies the user has already favorited, watchlisted or rated are excluded by TMDB id, and duplicates are dropped. The response includes the signal counts used.
5. The combined list is returned to the frontend and rendered as movie cards. If Gemini/TMDB calls fail, the backend responds with `fallback: true` and a small curated movie list instead of an error, and the UI shows a toast explaining recommendations are temporarily limited.

The same Gemini service also powers **natural-language search** (`POST /api/movies/natural-search`): the prompt is converted into structured TMDB discover filters (genres, year range, rating, runtime, sort) instead of movie names, then passed to TMDB's `/discover/movie` endpoint.

### Watchlist / Favorites / Review Flow
1. User clicks "Add to Watchlist", "Add to Favorites", or submits a review on a movie's detail page.
2. The frontend calls the relevant protected endpoint (`POST /api/watchlist`, `POST /api/favorites`, `POST /api/reviews`) with the movie's TMDB id, title and poster path (and rating/comment for reviews).
3. The backend persists the entry against `req.user._id` in the corresponding MongoDB collection (with a duplicate check for watchlist/favorites, and an upsert-by-user+movie for reviews so re-submitting edits the existing review).
4. The frontend refetches the updated list/reviews and updates the UI, with a toast confirming the action.

---

## Features

### Authentication & User Management
- Signup and login with email + password (JWT-based sessions in an httpOnly cookie)
- Persistent session restore on page load (`/auth/me`)
- Logout
- Profile view and update (username/email)
- Change password (requires current password, rejects reusing the same password)
- Account deletion (cascades: deletes the user's watchlist, favorites and reviews)
- Rate limiting on signup/login (30 requests per 15 minutes per client)

### Movie Discovery
- Trending movies (daily)
- Popular movies
- Top-rated movies
- Upcoming movies
- Title search with pagination
- AI natural-language search (e.g. "comedy movies after 2020 with rating above 7")

### Movie Details
- Full movie information (overview, release date, runtime, rating)
- Official YouTube trailer embed, when TMDB has one
- Director and top cast (TMDB credits)
- "More Like This" row of 6 related movies (TMDB recommendations)
- Community reviews list with average rating
- Add to Watchlist / Add to Favorites actions

### Watchlist & Favorites
- Per-user, persisted in MongoDB
- Add/remove a movie by its TMDB id
- Duplicate-add is rejected server-side
- Dedicated pages listing the user's saved movies as cards

### Review System
- Any signed-in user can leave one review per movie (1–5 star rating + optional comment)
- Submitting a review again for the same movie **updates** the existing review in place (no duplicates) — the form pre-fills with the user's current rating/comment
- Users can delete their own review
- Average rating and review count are shown on the movie details page

### AI Recommendations
- Natural-language prompt → Gemini (`gemini-2.5-flash`) → 5 suggested movie titles
- Suggestions use three preference signals: Favorites, Watchlist and ratings (liked vs. disliked)
- Movies the user already saved or rated are never re-recommended
- Each suggested title is resolved against TMDB to get real poster/rating/release data
- Graceful fallback to a small curated list if the Gemini/TMDB call fails, so the feature degrades instead of breaking
- The same Gemini integration also powers structured natural-language search filters

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, React Router, Axios, React Toastify |
| **Backend** | Node.js, Express 5, JWT (`jsonwebtoken`), `bcrypt`, `express-rate-limit`, Helmet, CORS, `cookie-parser` |
| **Database** | MongoDB, Mongoose |
| **External APIs** | TMDB API (movie data), Google Gemini API (`@google/generative-ai`) |
| **Tooling** | Vitest + Supertest + `mongodb-memory-server` (49 backend integration tests), oxlint (frontend linting), GitHub Actions (CI: backend tests/coverage + frontend lint/build on push/PR) |

---

## TypeScript Migration

The frontend was migrated from JavaScript/JSX to TypeScript. This included:

- A `tsconfig.json` with `strict` mode enabled across the whole `src` tree
- Shared type modules under `src/types/` (`movie.ts`, `user.ts`, `review.ts`, `api.ts`) describing TMDB movie shapes, normalized display shapes, auth/user responses, review data, and generic API response envelopes
- Typed Axios service functions (`movieApi.ts`, `aiApi.ts`, `authApi.ts`, `reviewApi.ts`, `userMovieApi.ts`) with explicit parameter and `Promise<...>` return types matching the real backend responses
- A typed `AuthContext` (`AuthContextValue` interface) covering `user`, `loading`, and every auth action
- Typed component props (`MovieCard`, `SearchBar`, `ProtectedRoute`, etc.) and typed page-level state/event handlers across every page

**Why it matters:** catching prop and API-response mismatches at compile time instead of at runtime, safer refactors when the API shape changes, and self-documenting function signatures — all of which make the codebase easier to maintain and extend.

---

## Project Structure

```
MovieSphere/
├── frontend/
│   ├── src/
│   │   ├── components/    # MovieCard, Navbar, Footer, SearchBar, Loader, ProtectedRoute
│   │   ├── pages/         # Home, Search, MovieDetails, Watchlist, Favorites,
│   │   │                  # AiRecommendations, Login, Signup, Profile, NotFound
│   │   ├── services/      # Typed Axios API clients (movieApi, aiApi, authApi,
│   │   │                  # reviewApi, userMovieApi, api)
│   │   ├── context/       # AuthContext
│   │   └── types/         # Shared TypeScript interfaces (movie, user, review, api)
│   ├── tsconfig.json
│   └── vite.config.ts
│
└── backend/
    ├── controllers/       # auth, movie, ai, review, favorites, watchlist
    ├── routes/            # authRoutes, movieRoutes, aiRoutes, reviewRoutes,
    │                      # favoritesRoutes, watchlistRoutes
    ├── models/            # User, Review, Favorites, Watchlist (Mongoose schemas)
    ├── middleware/        # authMiddleware (JWT protect), errorHandler
    ├── services/          # tmdbService, geminiService
    ├── config/            # db.js (MongoDB connection), jwt.js
    ├── test/              # Vitest + Supertest test suite
    └── server.js
```

---

## Database Design

All four models live in MongoDB via Mongoose.

**`User`**
- `username` (string, required, unique)
- `email` (string, required, unique, lowercase)
- `password` (string, required, hashed with bcrypt before save, excluded from query results by default)
- timestamps

**`Review`**
- `user` (ObjectId ref → `User`)
- `tmdbId` (number) — the TMDB movie id
- `movieTitle` (string)
- `rating` (number, 1–5)
- `comment` (string, max 1000 chars)
- unique compound index on `{ user, tmdbId }` — enforces one review per user per movie at the database level
- timestamps

**`Favorites`** (one document per user)
- `user` (ObjectId ref → `User`, unique)
- `movies`: array of `{ tmdbId, title, posterPath, addedAt }`
- timestamps

**`Watchlist`** (one document per user)
- `user` (ObjectId ref → `User`, unique)
- `movies`: array of `{ tmdbId, title, posterPath, addedAt }`
- timestamps

---

## API Documentation

Base URL: `/api`

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/signup` | Rate-limited | Create an account |
| POST | `/login` | Rate-limited | Log in, sets JWT cookie |
| POST | `/logout` | — | Clears the JWT cookie |
| GET | `/me` | Required | Get the current logged-in user |
| PUT | `/profile` | Required | Update username/email |
| PUT | `/change-password` | Required | Change password |
| DELETE | `/delete-account` | Required | Delete account and all owned data |

### Movies (`/api/movies`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/trending` | — | Daily trending movies |
| GET | `/popular` | — | Popular movies |
| GET | `/top-rated` | — | Top rated movies |
| GET | `/upcoming` | — | Upcoming movies |
| GET | `/search?query=&page=` | — | Search movies by title |
| POST | `/natural-search?page=` | Required | AI natural-language search |
| GET | `/:id` | — | Movie details |
| GET | `/:id/videos` | — | Movie videos (trailers) |
| GET | `/:id/credits` | — | Director and top 12 cast |
| GET | `/:id/recommendations` | — | Related movies ("More Like This") |

### Reviews (`/api/reviews`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/:tmdbId` | — | Get all reviews for a movie |
| POST | `/` | Required | Create or update the caller's review |
| DELETE | `/:id` | Required | Delete the caller's own review |

### Watchlist (`/api/watchlist`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Required | Get the caller's watchlist |
| POST | `/` | Required | Add a movie to the watchlist |
| DELETE | `/:tmdbId` | Required | Remove a movie from the watchlist |

### Favorites (`/api/favorites`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Required | Get the caller's favorites |
| POST | `/` | Required | Add a movie to favorites |
| DELETE | `/:tmdbId` | Required | Remove a movie from favorites |

### AI (`/api/ai`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/recommend` | Required | Get AI-generated movie recommendations |

### Health
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Basic API liveness check |

---

## Security Implementation

- **Password hashing** — passwords are hashed with `bcrypt` before being saved; the field is excluded from query results unless explicitly selected.
- **JWT authentication** — sessions are JWTs signed with a server-side secret, stored in an **httpOnly** cookie (`secure` + `sameSite: none` in production, `lax` in development) so tokens aren't accessible to client-side JavaScript.
- **Protected routes** — a Express `protect` middleware verifies the JWT and loads the user before allowing access to any user-scoped endpoint; the frontend mirrors this with a `ProtectedRoute` wrapper around private pages.
- **Rate limiting** — signup/login are rate-limited (`express-rate-limit`) to reduce brute-force risk.
- **HTTP security headers** — `helmet()` is applied globally.
- **CORS** — restricted to an explicit allow-list of origins with `credentials: true`.
- **Secrets management** — `JWT_SECRET`, `MONGO_URI`, `TMDB_ACCESS_TOKEN` and `GEMINI_API_KEY` are read from environment variables and never committed (`.env` is git-ignored); TMDB/Gemini calls happen server-side only, so third-party API keys are never exposed to the browser.

---

## Error Handling

- **Centralized backend error handler** — a single Express error-handling middleware normalizes and responds to every error, including Mongoose `ValidationError` (400 with field messages), duplicate-key `11000` errors (400), `CastError` (400 invalid id), and JWT errors (401).
- **Upstream API failures** — errors from TMDB (via Axios) are translated: a genuine client-input problem (400/404) is forwarded as-is, while credential/rate-limit/outage errors from TMDB are translated into a generic `502` so upstream details are never leaked to the client.
- **AI service failures** — if Gemini or the TMDB lookup fails during a recommendation request, the API still responds successfully with a `fallback: true` flag and a small curated movie list instead of erroring out.
- **Frontend error/loading states** — every data-fetching page tracks its own `loading`/`error` state and shows a loading indicator, an error state, or the result; failed actions (login, review submission, watchlist/favorites updates, etc.) surface the backend's error message via toast notifications rather than failing silently.
- **Stack traces** — only included in API error responses when `NODE_ENV=development`.

---

## Installation & Running Locally

### Prerequisites
- Node.js
- A MongoDB connection string (local or Atlas)
- A TMDB API access token
- A Google Gemini API key

### Clone the repository
```bash
git clone https://github.com/RajArman/MovieSphere.git
cd MovieSphere
```

### Environment Variables

Create a `.env` file inside `backend/`:

```env
PORT=5000

MONGO_URI=YOUR_MONGODB_URI

JWT_SECRET=YOUR_SECRET
JWT_EXPIRES_IN=7d

TMDB_ACCESS_TOKEN=YOUR_TMDB_ACCESS_TOKEN

GEMINI_API_KEY=YOUR_GEMINI_API_KEY

CLIENT_URL=http://localhost:5173
```

### Backend

```bash
cd backend
npm install
npm run dev
```

Other available backend scripts: `npm start` (production start), `npm test` / `npm run test:watch` / `npm run test:coverage` (Vitest test suite).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Other available frontend scripts: `npm run build` (TypeScript + Vite production build), `npm run preview` (preview the production build), `npm run lint` (oxlint).

The frontend dev server runs on `http://localhost:5173` and proxies `/api` requests to the backend on `http://localhost:5000` (see `vite.config.ts`).

---

## Deployment

- Both apps are deployed on **Vercel** from `main`: the frontend at [movie-sphere-lm24.vercel.app](https://movie-sphere-lm24.vercel.app) (`vercel.json` rewrite for single-page-app routing) and the Express API as a serverless function at [movie-sphere-black.vercel.app](https://movie-sphere-black.vercel.app/api/health).
- On serverless, the MongoDB connection is cached and retried per request instead of exiting the process; database routes return a fast `503` if the database is unreachable, while the public TMDB routes and `/api/health` keep working.
- Continuous Integration is configured via **GitHub Actions** (`.github/workflows/ci.yml`), which on every push/PR to `main` runs the 49 backend tests with coverage and the frontend lint + build.

---

## Future Improvements

- Infinite scroll for movie grids
- More advanced search filters (multi-genre, language, etc.)
- Further personalization of AI recommendations

---

## Author

**Arman Raj**
