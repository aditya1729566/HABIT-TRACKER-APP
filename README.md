# Practice

A personal, browser based habit, focus, reading and goal tracker with a pure black interface.

## Run

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

## What it tracks

- Daily or weekday habits, actual minimum effort and identity votes.
- Focus and break timers. Finished focus sessions appear in analytics. An active timer resumes from saved time after a reload.
- Books, current page, page changes and finished books.
- Manual goals and goals linked to a book, a habit or total focus minutes.
- Habit completions, votes, focus minutes, reading pages and goal progress in the Analytics view.

Progress is stored in the browser's IndexedDB. It is private to that browser profile and does not sync between devices. Export JSON from Analytics before clearing browser storage or moving devices. The app has no account or server database.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

The browser suite checks Chromium, Firefox and WebKit at desktop and phone widths. It tests habit completion, voting, book logging, linked goal progress, analytics and timer persistence.
