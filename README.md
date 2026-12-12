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
- A daily completion moment when the last scheduled habit is finished, with a lasting completed state on Today. A limit counts when it is met; removing a habit does not trigger the celebration.
- A compact Today timer under the next scheduled habit and today’s progress.
- A small recovery action after a missed scheduled day. Recovery days are recorded separately from full habit completions. Habits can be removed from the schedule and restored in Analytics without erasing their history.
- Keep-in-check habits with a daily limit, such as screen time under 2 hours or zero cigarettes. Record the actual amount each day; the app marks whether you stayed within the limit and keeps over-limit days visible in Analytics.
- A dated journal for free writing and optional 1–7 ratings for mood, motivation, satisfaction, peacefulness, fulfillment, energy and focus. Journal Analytics shows ratings over 30 days, 90 days or all recorded time; unrated days stay blank.
- Multiple identities. Feature one, link habits to each, and cast a voluntary vote after completing a linked habit.
- Focus and break timers. Finished focus sessions appear in Analytics; an active timer resumes after reload.
- Books displayed on a monochrome shelf with dimensional covers, chapter updates and corrections, plus edit and remove controls. The reading log opens on demand. Removing a book also removes its reading log.
- A Library target of 56 finished books by 31 December 2027. Finishing a book plays a celebration; reaching the target plays a larger one. Only books finished by the deadline count.
- A full year activity calendar with daily intensity, selected day detail, yearly active days, and a current streak.
- Habit completions, votes, focus minutes and chapters in Analytics. Empty dates mean no activity was recorded.
- Per-habit 7- and 30-day completion rates, a 30-day consistency strip, and descriptive focus, reading and journal relationships. The relationship view does not claim causation.
- Sunday reports with scheduled habit results, focus minutes by session label, net chapters, optional obstacle notes and one suggested adjustment. Reports are generated locally after 8 p.m. Sunday while the site is open, or on the next visit; the browser cannot generate them while the site is closed.

Progress is stored in this browser's IndexedDB. It is private to that browser profile and does not sync between devices. The version 3 database upgrade cleared earlier records once, as requested for the personal installation; the later Journal and report upgrades preserve existing progress. The app has no account, server database, or automatic backup. Use Export JSON in Analytics to keep a copy of new progress before clearing browser storage or moving devices.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

The browser suite runs Chromium, Firefox and WebKit at desktop and phone widths. It tests identity selection, voting, limit check-ins, daily completion, small restarts, habit removal and restoration, Sunday reports, journal editing and trends, chapter logging, book editing and removal, the 56-book milestone, the calendar, timer persistence, and responsive overflow.
