# Practice

A personal, browser based habit, focus, identity and reading tracker with a pure black interface.

## Run

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

## What it tracks

- Daily or weekday habits and the effort you actually recorded.
- Multiple identities. Feature one, link habits to each, and cast a voluntary vote after completing a linked habit.
- Focus and break timers. Finished focus sessions appear in Analytics; an active timer resumes after reload.
- Books by chapter count, chapter updates and corrections, and finished books. Earlier page based books remain intact as legacy records.
- A full year activity calendar with daily intensity, selected day detail, yearly active days, and a current streak.
- Habit completions, votes, focus minutes and chapters in Analytics. Empty dates mean no activity was recorded.

Progress is stored in this browser's IndexedDB. It is private to that browser profile and does not sync between devices. Export JSON from Analytics before clearing browser storage or moving devices. The app has no account or server database. Goals from earlier versions remain in the database and exports, but are no longer shown in the interface.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

The browser suite runs Chromium, Firefox and WebKit at desktop and phone widths. It tests identity selection, voting, chapter logging, the calendar, timer persistence, and responsive overflow.
