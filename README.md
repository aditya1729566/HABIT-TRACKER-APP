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
- Keep-in-check habits with a daily limit, such as screen time under 2 hours or zero cigarettes. Record the actual amount each day; the app marks whether you stayed within the limit and keeps over-limit days visible in Analytics.
- A dated journal for free writing and optional 1–7 ratings for mood, motivation, satisfaction, peacefulness, fulfillment, energy and focus. Journal Analytics shows ratings over 30 days, 90 days or all recorded time; unrated days stay blank.
- Multiple identities. Feature one, link habits to each, and cast a voluntary vote after completing a linked habit.
- Focus and break timers. Finished focus sessions appear in Analytics; an active timer resumes after reload.
- Books by chapter count, chapter updates and corrections, plus edit and remove controls. Removing a book also removes its reading log.
- A Library target of 56 finished books by 31 December 2027. Finishing a book plays a celebration; reaching the target plays a larger one. Only books finished by the deadline count.
- A full year activity calendar with daily intensity, selected day detail, yearly active days, and a current streak.
- Habit completions, votes, focus minutes and chapters in Analytics. Empty dates mean no activity was recorded.

Progress is stored in this browser's IndexedDB. It is private to that browser profile and does not sync between devices. The version 3 database upgrade cleared earlier records once, as requested for the personal installation; the version 4 Journal upgrade preserves existing progress. The app has no account, server database, or automatic backup. Use Export JSON in Analytics to keep a copy of new progress before clearing browser storage or moving devices.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

The browser suite runs Chromium, Firefox and WebKit at desktop and phone widths. It tests identity selection, voting, limit check-ins, journal editing and trends, chapter logging, book editing and removal, the 56-book milestone, the calendar, timer persistence, and responsive overflow.
