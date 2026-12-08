# College Football Tracker UI

Vite + React front end for the College Football API.

## Run it

1. Start the API from the `API` folder: `python -m uvicorn main_api:app --reload` (localhost:8000)
2. In this `UI` folder: `npm install`, then `npm run dev` (localhost:5173)

The API base URL is set once in `src/api.js` and is always `http://localhost:8000`.
Every endpoint receives its inputs as query-string parameters, for GET and POST.

## What's here

- `src/pages/` — Sign in, Register, My Teams, Browse Teams, Team Schedule, Team Results, Admin
- `src/components/` — top bar, route guards, shared states
- `src/api.js` — one function per API endpoint
- `src/styles.css` — design tokens and styles (motion follows the Emil Kowalski skills:
  strong ease-out, short durations, press feedback, hover only on pointer devices,
  no stagger on frequently used lists, reduced-motion support)
