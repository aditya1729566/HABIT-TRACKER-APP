"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Activity, ArrowRight, BookOpen, ChartNoAxesCombined, Check, ChevronDown, Clock3, Download, Fingerprint, House, NotebookPen, Plus, RotateCcw, Trash2 } from "lucide-react";
import { db, clearData, exportData, loadData } from "@/db";
import * as actions from "@/actions";
import { BOOK_TARGET, BOOK_TARGET_DEADLINE, bookProgress, booksFinishedByDeadline, dailySeries, dateKey } from "@/metrics";
import type { AppData, Book, Habit, NavItem } from "@/model";
import { TimerDial } from "@/TimerDial";
import { Modal } from "@/Modal";
import { BookForm, HabitForm, IdentityForm, ReadingForm } from "@/Forms";
import { ActivityCalendar } from "@/ActivityCalendar";
import { BookCelebration, ReadingTarget, type BookCelebrationState } from "@/ReadingMilestones";
import { DailyCelebration } from "@/DailyCelebration";
import { HabitPanels, LimitAnalytics, LimitCheckForm } from "@/HabitPanels";
import { JournalAnalytics, JournalView } from "@/Journal";
import { CompactTimer, RecoveryForm, TodayBrief } from "@/DashboardBrief";
import { HabitAnalytics, Relationships } from "@/HabitAnalytics";
import { WeeklyReports } from "@/WeeklyReports";
import { dailyCompletion, isHabitDue, recoveryActionFor } from "@/habitInsights";

type ModalState = { type: "habit" | "limitHabit" | "identity" | "book" | "editBook" | "removeBook" | "reading" | "habitEffort" | "limitCheck" | "recovery" | "removeHabit" | "delete"; id?: string } | null;
const nav: { label: NavItem; icon: typeof House }[] = [
  { label: "Today", icon: House }, { label: "Focus", icon: Clock3 }, { label: "Library", icon: BookOpen }, { label: "Journal", icon: NotebookPen }, { label: "Identity", icon: Fingerprint }, { label: "Analytics", icon: ChartNoAxesCombined },
];

function Heading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="view-heading"><div><h1>{title}</h1>{detail && <p>{detail}</p>}</div>{action}</div>;
}

function SectionHeading({ title, caption, action }: { title: string; caption?: string; action?: ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2>{caption && <p>{caption}</p>}</div>{action}</div>;
}

function Empty({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3><p>{detail}</p>{action}</div>;
}

function BookCard({ book, onLog, onEdit, onRemove }: { book: Book; onLog: () => void; onEdit: () => void; onRemove: () => void }) {
  const percent = bookProgress(book.currentUnit, book.totalUnits);
  const cover = [...book.title].reduce((value, letter) => value + letter.charCodeAt(0), 0) % 4;
  return <article className="book-card">
    <div className="book-stand"><div className={`book-object cover-variant-${cover}`}>
      <div className="book-cover"><span>{book.status === "finished" ? "Finished" : book.status === "paused" ? "Paused" : "Reading"}</span><span className="book-cover-mark" aria-hidden="true">{book.title.trim().slice(0, 1).toUpperCase()}</span><div><h3>{book.title}</h3><p>{book.author || "Unknown author"}</p></div><i>{String(Math.round(percent)).padStart(2, "0")}%</i></div>
    </div></div>
    <div className="book-info"><div><strong>{book.currentUnit} <span>/ {book.totalUnits} {book.unit}</span></strong><small>{book.status === "finished" ? "Finished" : `${book.totalUnits - book.currentUnit} ${book.unit} to go`}</small></div><button className="icon-control" onClick={onLog} aria-label={`Update reading progress for ${book.title}`}><ArrowRight size={19}/></button></div><div className="progress-track"><span style={{ width: `${percent}%` }}/></div><div className="book-actions"><button onClick={onEdit} aria-label={`Edit ${book.title}`}>Edit</button><button onClick={onRemove} aria-label={`Remove ${book.title}`}>Remove</button></div>
  </article>;
}

function VoteTray({ data, today, onVote, onIdentity }: { data: AppData; today: string; onVote: (habitId: string) => void; onIdentity: () => void }) {
  const completed = data.habitLogs.filter((log) => log.date === today && log.met !== false);
  const choices = completed.map((log) => ({ log, habit: data.habits.find((habit) => habit.id === log.habitId) })).filter((item): item is { log: typeof completed[number]; habit: Habit } => Boolean(item.habit?.identityId));
  const cast = choices.filter((item) => data.votes.some((vote) => vote.id === item.log.id)).length;
  return <section className="panel vote-panel"><SectionHeading title="Identity votes" /><div className="vote-count"><strong>{cast}</strong><span> / {choices.length} cast today</span></div><div className="vote-orbits">{choices.length ? choices.map(({ habit, log }) => { const identity = data.identities.find((item) => item.id === habit.identityId); const active = data.votes.some((vote) => vote.id === log.id); return <button key={log.id} className={`vote-orb ${active ? "cast" : ""}`} onClick={() => onVote(habit.id)} aria-pressed={active} aria-label={`${active ? "Remove" : "Cast"} vote for ${identity?.name || "identity"} from ${habit.title}`} title={`${habit.title} → ${identity?.name || "Identity"}`}><span>{active ? <Check size={22} strokeWidth={2.2}/> : <Plus size={22} strokeWidth={1.5}/>}</span></button>; }) : <div className="vote-placeholder"><span>+</span><span>+</span><span>+</span></div>}</div>{choices.length ? <div className="vote-list">{choices.map(({ habit, log }) => <div key={log.id}><span className={data.votes.some((vote) => vote.id === log.id) ? "vote-mini done" : "vote-mini"}/><span>{habit.title}</span><strong>{data.identities.find((item) => item.id === habit.identityId)?.name}</strong></div>)}</div> : <p className="quiet-note">Complete a linked habit to cast a vote.</p>}{data.identities.length === 0 && <button className="text-action" onClick={onIdentity}>Create an identity <ArrowRight size={16}/></button>}</section>;
}

export default function Page() {
  const data = useLiveQuery(() => loadData(), []);
  const [view, setView] = useState<NavItem>("Today");
  const [modal, setModal] = useState<ModalState>(null);
  const [notice, setNotice] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const [minutes, setMinutes] = useState(25);
  const [timerMode, setTimerMode] = useState<"focus" | "break">("focus");
  const [timerLabel, setTimerLabel] = useState("");
  const [storageError, setStorageError] = useState("");
  const [celebration, setCelebration] = useState<BookCelebrationState | null>(null);
  const [dailyCelebration, setDailyCelebration] = useState<{ date: string; count: number } | null>(null);

  useEffect(() => {
    db.open().then(() => actions.reconcileTimer()).catch((error) => setStorageError(error instanceof Error ? error.message : "Browser storage is unavailable."));
    const interval = window.setInterval(() => { setClock(Date.now()); void actions.reconcileTimer().catch(() => {}); }, 1000);
    const visible = () => { if (document.visibilityState === "visible") { setClock(Date.now()); void actions.reconcileTimer().catch(() => {}); } };
    document.addEventListener("visibilitychange", visible);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", visible); };
  }, []);

  const reportDate = new Date(clock);
  const reportSlot = `${dateKey(reportDate)}:${reportDate.getDay() === 0 && reportDate.getHours() >= 20 ? "ready" : "pending"}`;
  useEffect(() => {
    if (!data) return;
    void actions.ensureWeeklyReports().catch((error) => setNotice(error instanceof Error ? error.message : "Could not generate the weekly report."));
  }, [data, reportSlot]);

  async function run(job: () => Promise<unknown>, success: string, close = true) {
    try { await job(); setNotice(success); if (close) setModal(null); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Could not save this change."); }
  }

  async function runDailyCompletion(job: () => Promise<unknown>, success: string, close = true) {
    try {
      const date = dateKey(new Date());
      const before = dailyCompletion(await loadData(), date);
      await job();
      const after = dailyCompletion(await loadData(), date);
      if (close) setModal(null);
      if (!before.allDone && after.allDone && before.due === after.due) {
        setNotice("");
        setDailyCelebration({ date, count: after.due });
      } else setNotice(success);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save this change."); }
  }

  async function saveBookChange(job: () => Promise<{ book: Book; completedNow: boolean }>, success: string) {
    try {
      const result = await job();
      setModal(null);
      if (result.completedNow) {
        const finished = booksFinishedByDeadline(await db.books.toArray());
        const countsTowardTarget = !result.book.finishedAt || dateKey(new Date(result.book.finishedAt)) <= BOOK_TARGET_DEADLINE;
        setCelebration({ title: result.book.title, finished, countsTowardTarget, milestone: countsTowardTarget && finished === BOOK_TARGET });
        setNotice("");
      } else setNotice(success);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this book.");
    }
  }

  if (storageError) return <main className="storage-error"><h1>Local storage is unavailable</h1><p>Your browser cannot save progress right now. Check storage settings and reload.</p><small>{storageError}</small></main>;
  if (!data) return <main className="loading-screen"><div className="brand-mark">P</div><p>Opening your practice…</p></main>;

  const today = dateKey(new Date(clock));
  const activeHabits = data.habits.filter((habit) => !habit.archived && isHabitDue(habit, today));
  const readingNow = data.books.find((book) => book.status === "reading");
  const totalFocus = Math.round(data.focusSessions.reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60);
  const chaptersRead = data.books.filter((book) => book.unit === "chapters").reduce((sum, book) => sum + book.currentUnit, 0);
  const legacyPagesRead = data.books.filter((book) => book.unit === "pages").reduce((sum, book) => sum + book.currentUnit, 0);
  const featuredIdentity = data.identities.find((identity) => identity.featured && !identity.archived);
  const series = dailySeries(data, 14, new Date(clock));
  const completedActions = data.habitLogs.filter((log) => log.met !== false).length;
  const week = series.slice(-7);
  const timerProps = { timer: data.timer, now: clock, duration: minutes, onDuration: setMinutes, mode: timerMode, onMode: setTimerMode, label: timerLabel, onLabel: setTimerLabel,
    onStart: () => void run(() => actions.startTimer(minutes * 60, timerMode, timerLabel), "Session started.", false),
    onPause: () => void run(actions.pauseTimer, "Timer paused.", false), onResume: () => void run(actions.resumeTimer, "Timer resumed.", false),
    onFinish: () => void run(actions.finishTimer, "Session saved to analytics.", false), onReset: () => void run(actions.resetTimer, "Timer discarded.", false) };

  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">P<span>.</span></div><div><strong>practice</strong></div></div><nav aria-label="Primary navigation">{nav.map(({ label, icon: Icon }) => <button key={label} className={view === label ? "nav-item active" : "nav-item"} onClick={() => setView(label)} aria-current={view === label ? "page" : undefined}><Icon size={20} strokeWidth={1.75}/><span>{label}</span>{view === label && <span className="nav-marker"/>}</button>)}</nav></aside>
    <main className="main"><div className="topline"><span className="topline-date">{new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date(clock))}</span><div className="topline-right"><span className="today-mini">Saved on this device</span></div></div>
      {notice && <div className="toast" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}
      {view === "Today" && <>
        <Heading title="Today" action={<button className="btn btn-outline" onClick={() => setModal({ type: "habit" })}><Plus size={17}/> New habit</button>}/>
        <div className="dashboard-grid"><div className="dashboard-main"><TodayBrief data={data} today={today} onHabit={(habit) => setModal({ type: habit.kind === "limit" ? "limitCheck" : "habitEffort", id: habit.id })} onRecovery={(habit) => setModal({ type: "recovery", id: habit.id })}/><CompactTimer timer={data.timer} now={clock} minutes={minutes} onStart={() => void run(() => actions.startTimer(minutes * 60, "focus", timerLabel), "Focus session started.", false)} onPause={() => void run(actions.pauseTimer, "Timer paused.", false)} onResume={() => void run(actions.resumeTimer, "Timer resumed.", false)} onOpen={() => setView("Focus")}/><HabitPanels data={data} today={today} activeHabits={activeHabits} onToggle={(habit, completed) => void runDailyCompletion(() => actions.toggleHabit(habit.id, habit.minimum), completed ? "Completion removed." : "Habit completed.", false)} onEffort={(habit) => setModal({ type: "habitEffort", id: habit.id })} onLimit={(habit) => setModal({ type: "limitCheck", id: habit.id })} onNewLimit={() => setModal({ type: "limitHabit" })} onRemove={(habit) => setModal({ type: "removeHabit", id: habit.id })}/></div><div className="dashboard-rail"><VoteTray data={data} today={today} onVote={(habitId) => void run(() => actions.toggleVote(habitId), "Vote updated.", false)} onIdentity={() => setModal({ type: "identity" })}/><section className="panel reading-panel"><SectionHeading title="Reading" action={<button className="text-action" onClick={() => setView("Library")}>Library <ArrowRight size={15}/></button>}/>{readingNow ? <><div className="reading-feature"><span className="book-spine"><BookOpen size={24}/></span><div><h3>{readingNow.title}</h3><p>{readingNow.author || "Your reading list"}</p></div></div><div className="progress-track"><span style={{ width: `${bookProgress(readingNow.currentUnit, readingNow.totalUnits)}%` }}/></div><div className="reading-foot"><span>{readingNow.currentUnit} / {readingNow.totalUnits} {readingNow.unit}</span><button onClick={() => setModal({ type: "reading", id: readingNow.id })}>Update <ArrowRight size={14}/></button></div></> : <Empty title="No books yet" detail="Add a book and track every chapter." action={<button className="text-action" onClick={() => setModal({ type: "book" })}>Add a book <ArrowRight size={15}/></button>}/>}</section><section className="panel identity-spotlight"><SectionHeading title="Identity" action={<button className="text-action" onClick={() => setView("Identity")}>Identities <ArrowRight size={15}/></button>}/>{featuredIdentity ? <><h3>{featuredIdentity.name}</h3>{featuredIdentity.description && <p>{featuredIdentity.description}</p>}<div className="spotlight-foot"><Fingerprint size={17}/><span>{data.votes.filter((vote) => vote.identityId === featuredIdentity.id).length} votes recorded</span></div></> : <Empty title="No identity yet" detail="Create one to link with your habits." action={<button className="text-action" onClick={() => setModal({ type: "identity" })}>Add identity <ArrowRight size={15}/></button>}/>}</section></div></div>
      </>}
      {view === "Focus" && <><Heading title="Focus"/><TimerDial {...timerProps}/><div className="focus-stats"><div><span className="stat-label">Total focus</span><strong>{totalFocus}<small> min</small></strong></div><div><span className="stat-label">Sessions finished</span><strong>{data.focusSessions.length}</strong></div><div><span className="stat-label">This week</span><strong>{week.reduce((sum, day) => sum + day.focusMinutes, 0)}<small> min</small></strong></div></div><section className="panel recent-panel"><SectionHeading title="Recent sessions" />{data.focusSessions.length ? <div className="simple-list">{[...data.focusSessions].sort((a, b) => b.endedAt.localeCompare(a.endedAt)).slice(0, 8).map((session) => <div key={session.id}><div><strong>{session.label}</strong><small>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(session.endedAt))}</small></div><span>{Math.round(session.elapsedSeconds / 60)} min</span></div>)}</div> : <Empty title="No sessions yet" detail="Start a focus timer to record a session."/>}</section></>}
      {view === "Library" && <>
        <Heading title="Library" detail="Track books by chapter." action={<button className="btn btn-light" onClick={() => setModal({ type: "book" })}><Plus size={17}/> Add a book</button>}/>
        <ReadingTarget books={data.books}/>
        <div className="library-summary"><div><span>Books</span><strong>{data.books.length}</strong></div><div><span>Chapters read</span><strong>{chaptersRead}</strong></div><div><span>Finished</span><strong>{data.books.filter((book) => book.status === "finished").length}</strong></div></div>
        {data.books.length ? <div className="book-grid">{[...data.books].sort((a, b) => Number(a.status === "finished") - Number(b.status === "finished")).map((book) => <BookCard key={book.id} book={book} onLog={() => setModal({ type: "reading", id: book.id })} onEdit={() => setModal({ type: "editBook", id: book.id })} onRemove={() => setModal({ type: "removeBook", id: book.id })}/>)}</div> : <Empty title="No books yet" detail="Add a book to start tracking chapters."/>}
        {legacyPagesRead > 0 && <p className="legacy-note">Your earlier page-based books are preserved. {legacyPagesRead} pages are tracked separately from chapters.</p>}
        <details className="reading-log"><summary><span>Reading log</span><span>{data.readingLogs.length} {data.readingLogs.length === 1 ? "update" : "updates"} <ChevronDown size={17}/></span></summary><div className="reading-log-content">{data.readingLogs.length ? <div className="simple-list">{[...data.readingLogs].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12).map((log) => <div key={log.id}><div><strong>{data.books.find((book) => book.id === log.bookId)?.title || "Book"}</strong><small>{log.date} · {log.unit === "chapters" ? "chapter" : "page"} {log.fromUnit} → {log.toUnit}</small></div><span>{log.delta > 0 ? "+" : ""}{log.delta} {log.unit}</span></div>)}</div> : <p className="quiet-note">Your reading updates will appear here.</p>}</div></details>
      </>}
      {view === "Journal" && <><Heading title="Journal" detail="A place to write and check in with yourself."/><JournalView entries={data.journalEntries} today={today} onSave={(date, body, ratings) => void run(() => actions.saveJournal({ date, body, ratings }), "Journal entry saved.", false)} onRemove={(date) => void run(() => actions.removeJournal(date), "Journal entry deleted.", false)}/></>}
      {view === "Identity" && <>
        <Heading title="Identities" detail="Connect habits to the identities you choose." action={<button className="btn btn-light" onClick={() => setModal({ type: "identity" })}><Plus size={17}/> Add identity</button>}/>
        {data.identities.filter((identity) => !identity.archived).length ? <div className="identity-grid">{data.identities.filter((identity) => !identity.archived).map((identity) => {
          const linked = data.habits.filter((habit) => habit.identityId === identity.id && !habit.archived);
          const votes = data.votes.filter((vote) => vote.identityId === identity.id);
          return <article key={identity.id} className={`identity-card ${identity.featured ? "featured" : ""}`}><div className="identity-card-top"><div className="identity-letter">{identity.name.slice(0, 1).toUpperCase()}</div>{identity.featured && <span className="identity-status">Featured</span>}</div><h2>{identity.name}</h2>{identity.description && <p>{identity.description}</p>}<div className="identity-card-stats"><div><strong>{votes.length}</strong><span>votes cast</span></div><div><strong>{linked.length}</strong><span>linked habits</span></div></div><div className="identity-evidence"><span className="identity-evidence-title">Linked habits</span>{linked.length ? linked.map((habit) => <div key={habit.id}><Check size={14}/><span>{habit.title}</span></div>) : <p>No linked habits yet.</p>}</div><div className="identity-card-actions">{!identity.featured && <button className="btn btn-outline" onClick={() => void run(() => actions.featureIdentity(identity.id), `${identity.name} is now featured.`, false)}>Feature identity</button>}<button className="text-action" onClick={() => setModal({ type: "habit", id: identity.id })}>Add a habit <ArrowRight size={15}/></button></div></article>;
        })}</div> : <Empty title="No identities yet" detail="Create an identity, then link a habit to it."/>}
        {data.identities.some((identity) => !identity.archived) && <section className="panel identity-explainer"><Fingerprint size={20}/><p>Complete a linked habit to cast a vote for this identity.</p></section>}
      </>}
      {view === "Analytics" && <>
        <Heading title="Analytics"/>
        <div className="analytics-stats"><div><span>Habits completed</span><strong>{completedActions}</strong><small>all recorded days</small></div><div><span>Identity votes</span><strong>{data.votes.length}</strong><small>votes cast</small></div><div><span>Focus time</span><strong>{totalFocus}<em>m</em></strong><small>finished sessions</small></div><div><span>Chapters read</span><strong>{chaptersRead}</strong><small>across {data.books.filter((book) => book.unit === "chapters").length} books</small></div></div>
        <ActivityCalendar data={data} now={new Date(clock)}/>
        <WeeklyReports reports={data.weeklyReports}/>
        <HabitAnalytics data={data} today={today} onRemove={(habit) => setModal({ type: "removeHabit", id: habit.id })} onRestore={(habit) => void run(() => actions.restoreHabit(habit.id), "Habit restored.", false)}/>
        <Relationships data={data} today={today}/>
        <LimitAnalytics data={data} now={new Date(clock)}/>
        <JournalAnalytics entries={data.journalEntries} now={new Date(clock)}/>
        <div className="analytics-grid lower"><section className="panel chart-panel"><SectionHeading title="The last 14 days"/>
          {series.some((day) => day.habits > 0) ? <><div className="bar-chart" role="img" aria-label={`Habit completions over 14 days: ${series.map((day) => `${day.date}: ${day.habits}`).join(", ")}`}>{series.map((day) => <div className="bar-column" key={day.date}><div className="bar-slot"><span style={{ height: `${Math.max(3, day.habits / Math.max(1, ...series.map((item) => item.habits)) * 100)}%` }} className={day.date === today ? "today-bar" : ""}/></div><small>{day.date.slice(8)}</small></div>)}</div><div className="chart-legend"><span/> Completed habits</div></> : <p className="chart-empty">No habit completions in the past 14 days.</p>}
        </section><section className="panel split-panel"><SectionHeading title="Reading" /><div className="split-stat"><span>Chapters currently recorded</span><strong>{chaptersRead}</strong></div><div className="split-stat"><span>Chapters logged this week</span><strong>{week.reduce((sum, day) => sum + day.chapters, 0)}</strong></div><div className="split-stat"><span>Finished books</span><strong>{data.books.filter((book) => book.status === "finished").length}</strong></div>{legacyPagesRead > 0 && <div className="split-stat"><span>Earlier pages recorded</span><strong>{legacyPagesRead}</strong></div>}</section></div>
        <section className="panel data-panel"><div><Activity size={19}/><p>These totals include recorded activity only. Reading corrections adjust chapter totals.</p></div><button className="btn btn-outline" onClick={() => void run(async () => { const json = await exportData(); const url = URL.createObjectURL(new Blob([json], { type: "application/json" })); const link = document.createElement("a"); link.href = url; link.download = `practice-${today}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }, "Export prepared.", false)}><Download size={17}/> Export data</button></section>
      </>}
      <footer className="app-footer"><button onClick={() => setModal({ type: "delete" })}><Trash2 size={14}/> Delete local data</button></footer>
    </main><nav className="mobile-nav" aria-label="Mobile navigation">{nav.map(({ label, icon: Icon }) => <button key={label} className={view === label ? "active" : ""} aria-current={view === label ? "page" : undefined} onClick={() => setView(label)}><Icon size={20}/><span>{label}</span></button>)}</nav>
    {modal && <Modal key={`${modal.type}:${modal.id ?? "new"}`} title={{ habit: "Create a habit", limitHabit: "Create a limit", identity: "Add an identity", book: "Add a book", editBook: "Edit book", removeBook: "Remove book", reading: "Update your reading", habitEffort: "Record your effort", limitCheck: "Check your limit", recovery: "Small restart", removeHabit: "Remove habit", delete: "Delete local data" }[modal.type]} onClose={() => setModal(null)}>{modal.type === "habit" && <HabitForm identities={data.identities} selectedIdentityId={modal.id} onSave={(input) => void run(() => actions.addHabit(input), "Habit created.")}/>} {modal.type === "limitHabit" && <HabitForm identities={data.identities} initialKind="limit" onSave={(input) => void run(() => actions.addHabit(input), "Limit created.")}/>} {modal.type === "book" && <BookForm onSave={(input) => void run(() => actions.addBook(input), "Book added to your shelf.")}/>} {modal.type === "reading" && data.books.find((book) => book.id === modal.id) && <ReadingForm book={data.books.find((book) => book.id === modal.id)!} onSave={(unit) => void saveBookChange(() => actions.logReading(modal.id!, unit), "Reading progress saved.")}/>} {modal.type === "editBook" && data.books.find((book) => book.id === modal.id) && <BookForm book={data.books.find((book) => book.id === modal.id)!} onSave={(input) => void saveBookChange(() => actions.updateBook(modal.id!, input), "Book updated.")}/>} {modal.type === "removeBook" && <div className="form-stack"><p className="form-intro">Remove “{data.books.find((book) => book.id === modal.id)?.title}” and its reading history? This cannot be undone.</p><div className="form-footer"><button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-light" onClick={() => void run(() => actions.removeBook(modal.id!), "Book removed.")}>Remove book</button></div></div>} {modal.type === "identity" && <IdentityForm onSave={(name, description) => void run(() => actions.addIdentity(name, description), "Identity created.")}/>} {modal.type === "habitEffort" && <EffortForm habit={data.habits.find((habit) => habit.id === modal.id)} completed={data.habitLogs.some((log) => log.id === `${modal.id}:${today}`)} onSave={(value) => void runDailyCompletion(() => actions.toggleHabit(modal.id!, value), "Habit updated.")}/>} {modal.type === "limitCheck" && data.habits.find((habit) => habit.id === modal.id) && <LimitCheckForm habit={data.habits.find((habit) => habit.id === modal.id)!} log={data.habitLogs.find((log) => log.id === `${modal.id}:${today}`)} onSave={(value) => void runDailyCompletion(() => actions.recordLimitHabit(modal.id!, value), "Check-in saved.")} onClear={() => void run(() => actions.clearLimitHabit(modal.id!), "Check-in removed.")}/>} {modal.type === "recovery" && data.habits.find((habit) => habit.id === modal.id) && <RecoveryForm habit={data.habits.find((habit) => habit.id === modal.id)!} action={recoveryActionFor(data.habits.find((habit) => habit.id === modal.id)!)} onSave={(obstacle) => void run(() => actions.recordRecovery(modal.id!, obstacle), "Small restart recorded.")}/>} {modal.type === "removeHabit" && <div className="form-stack"><p className="form-intro">Remove “{data.habits.find((habit) => habit.id === modal.id)?.title}” from your schedule? Its past completions, votes and recovery records will stay in Analytics.</p><div className="form-footer"><button className="btn btn-outline" onClick={() => setModal(null)}>Keep habit</button><button className="btn btn-light" onClick={() => void run(() => actions.archiveHabit(modal.id!), "Habit removed from schedule.")}>Remove habit</button></div></div>} {modal.type === "delete" && <div className="form-stack"><p className="form-intro">This permanently removes your local habits, identities, books, votes, sessions and history from this browser. Export first if you need a copy.</p><div className="form-footer"><button className="btn btn-outline" onClick={() => setModal(null)}>Keep my data</button><button className="btn btn-light" onClick={() => void run(clearData, "Local data deleted.")}>Delete everything</button></div></div>}</Modal>}
    {celebration && <BookCelebration state={celebration} onClose={() => setCelebration(null)}/>}
    {dailyCelebration && <DailyCelebration date={dailyCelebration.date} count={dailyCelebration.count} onClose={() => setDailyCelebration(null)}/>}
  </div>;
}

function EffortForm({ habit, completed, onSave }: { habit?: Habit; completed: boolean; onSave: (value: number) => void }) {
  const [value, setValue] = useState(habit?.minimum ?? 1);
  if (!habit) return <p>Habit not found.</p>;
  return <form className="form-stack" onSubmit={(event: FormEvent) => { event.preventDefault(); onSave(value); }}><p className="form-intro">{completed ? "This action is complete today. You can undo it if needed." : `Minimum: ${habit.minimum} ${habit.unit}. Record what you actually did.`}</p>{!completed && <label className="field"><span>Actual effort in {habit.unit}</span><input type="number" min={habit.minimum} step="any" autoFocus required value={value} onChange={(event) => setValue(Number(event.target.value))}/></label>}<div className="form-footer"><button className="btn btn-light">{completed ? <><RotateCcw size={17}/> Undo completion</> : <>Save effort <ArrowRight size={17}/></>}</button></div></form>;
}
