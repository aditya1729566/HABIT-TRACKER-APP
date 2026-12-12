import { expect, test } from "@playwright/test";

test("identities, votes, chapter reading and activity calendar survive reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await expect(page.locator(".kicker, .mini-tag")).toHaveCount(0);
  await page.getByRole("button", { name: "Identity", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Identities", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Goals", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Add identity" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "I am becoming…" }).fill("A reader");
  await dialog.getByRole("button", { name: "Add identity" }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Add identity" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "I am becoming…" }).fill("An athlete");
  await dialog.getByRole("button", { name: "Add identity" }).click();
  await page.getByRole("button", { name: "Feature identity" }).click();
  await expect(page.getByText("Featured", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Today", exact: true }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "New habit" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "What will you do?" }).fill("Read a chapter");
  await dialog.getByRole("combobox", { name: "Identity vote" }).selectOption({ label: "A reader" });
  await dialog.getByRole("button", { name: "Create habit" }).click();
  await page.getByRole("button", { name: "Complete Read a chapter" }).click();
  await page.getByRole("dialog", { name: "All done." }).getByRole("button", { name: "Back to today" }).click();
  await page.getByRole("button", { name: "Cast vote for A reader from Read a chapter" }).click();
  await expect(page.getByText("1 / 1 cast today")).toBeVisible();

  await page.getByRole("button", { name: "Library", exact: true }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Add a book" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Book title" }).fill("The Creative Act");
  await dialog.getByRole("textbox", { name: "Author" }).fill("Rick Rubin");
  await dialog.getByRole("spinbutton", { name: "Number of chapters" }).fill("12");
  await dialog.getByRole("button", { name: "Add to shelf" }).click();
  await page.getByRole("button", { name: "Update reading progress for The Creative Act" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("spinbutton", { name: "Which chapter have you finished?" }).fill("3");
  await dialog.getByRole("button", { name: "Save chapter" }).click();
  await expect(page.getByText("/ 12 chapters")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Analytics", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Activity calendar" })).toBeVisible();
  await expect(page.getByText("Chapters read", { exact: true })).toBeVisible();
  const cells = page.getByRole("gridcell");
  const count = await cells.count();
  expect([365, 366]).toContain(count);
  await expect(page.locator(".calendar-cell.level-4, .calendar-cell.level-3").first()).toBeVisible();
});

test("library shows a real cover, lifts books in 3D, and saves a chosen edition", async ({ page }) => {
  await page.route("**/api/book-covers?*", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ covers: [{ id: 12374726, title: "Steve Jobs", author: "Walter Isaacson" }] }) });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Library", exact: true }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Add a book" }).first().click();
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Book title" }).fill("Steve Jobs");
  await dialog.getByRole("textbox", { name: "Author" }).fill("Walter Isaacson");
  await dialog.getByRole("button", { name: "Find a cover" }).click();
  await dialog.getByRole("button", { name: "Use cover for Steve Jobs by Walter Isaacson" }).click();
  await dialog.getByRole("spinbutton", { name: "Number of chapters" }).fill("42");
  await dialog.getByRole("button", { name: "Add to shelf" }).click();
  const card = page.locator(".book-card").first();
  await expect(card.locator(".book-front img")).toHaveAttribute("src", /book-covers\/12374726\.jpg/);
  const book = card.locator(".book-object");
  await card.locator(".book-stand").hover({ position: { x: 110, y: 120 } });
  await expect.poll(() => book.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m43)).toBeGreaterThan(60);
  await expect(card.locator(".book-pages")).toBeAttached();
  await card.getByRole("button", { name: "Open Steve Jobs and view reading progress" }).click();
  dialog = page.getByRole("dialog", { name: "Steve Jobs" });
  await expect(dialog.locator(".inspection-leaf")).toHaveCount(14);
  await expect(dialog.getByText("Reading profile")).toBeVisible();
  await expect(dialog).toContainText("0 of 42 chapters");
  await dialog.getByRole("button", { name: "Flip through pages again" }).click();
  await expect(dialog.getByText("Turning through your book…")).toBeVisible();
  await expect(dialog.getByText("Reading profile")).toBeVisible();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await card.getByRole("button", { name: "Open Steve Jobs and view reading progress" }).click();
  dialog = page.getByRole("dialog", { name: "Steve Jobs" });
  await expect(dialog.getByText("Reading profile")).toBeVisible();
  await expect(dialog.locator(".inspection-leaf").first()).toHaveCSS("animation-name", "none");
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(dialog).toBeVisible();
  const bounds = await dialog.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  await dialog.getByRole("button", { name: "Update reading" }).click();
  await expect(page.getByRole("dialog", { name: "Update your reading" })).toBeVisible();
  await page.getByRole("dialog", { name: "Update your reading" }).getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Library", exact: true }).filter({ visible: true }).first().click();
  await expect(page.locator(".book-card .book-front img")).toHaveAttribute("src", /book-covers\/12374726\.jpg/);
  await page.getByRole("button", { name: "Edit Steve Jobs" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: "Selected book cover" })).toBeVisible();
});

test("timer persists and all primary views fit supported viewport sizes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Today’s progress and next habit" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Compact focus timer" })).toBeVisible();
  expect(await page.evaluate(() => { const brief = document.querySelector(".today-brief"); const timer = document.querySelector(".compact-timer"); return Boolean(brief && timer && brief.compareDocumentPosition(timer) & Node.DOCUMENT_POSITION_FOLLOWING); })).toBe(true);
  await page.getByRole("button", { name: "Focus", exact: true }).filter({ visible: true }).first().click();
  await page.getByRole("spinbutton", { name: "Custom minutes" }).fill("");
  await expect(page.getByRole("button", { name: "Begin session" })).toBeDisabled();
  await page.getByRole("spinbutton", { name: "Custom minutes" }).fill("25");
  await page.getByRole("button", { name: "Begin session" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Focus", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const view of ["Today", "Focus", "Library", "Journal", "Identity", "Analytics"]) {
      await page.getByRole("button", { name: view, exact: true }).filter({ visible: true }).first().click();
      const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
      expect(size.scroll, `${view} overflowed at ${width}px`).toBeLessThanOrEqual(size.viewport);
    }
  }
});

test("book editing, completion, removal and the 56-book milestone", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Library", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "56 books by 2027" })).toBeVisible();
  await page.getByRole("button", { name: "Add a book" }).first().click();
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Book title" }).fill("First draft");
  await dialog.getByRole("spinbutton", { name: "Number of chapters" }).fill("4");
  await dialog.getByRole("button", { name: "Add to shelf" }).click();
  await page.getByRole("button", { name: "Edit First draft" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Book title" }).fill("A finished book");
  await dialog.getByRole("spinbutton", { name: "Number of chapters" }).fill("2");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Update reading progress for A finished book" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("spinbutton", { name: "Which chapter have you finished?" }).fill("2");
  await dialog.getByRole("button", { name: "Save chapter" }).click();
  dialog = page.getByRole("dialog", { name: "Book finished." });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".celebration-particles i")).toHaveCount(32);
  await dialog.getByRole("button", { name: "Back to library" }).click();
  await expect(page.getByRole("img", { name: "1 of 56 books finished by the end of 2027" })).toBeVisible();
  const readingLog = page.locator("details.reading-log");
  await expect(readingLog).not.toHaveAttribute("open", "");
  await readingLog.locator("summary").click();
  await expect(readingLog).toHaveAttribute("open", "");
  await expect(readingLog).toContainText("+2 chapters");
  await readingLog.locator("summary").click();
  await expect(readingLog).not.toHaveAttribute("open", "");
  await page.reload();
  await page.getByRole("button", { name: "Library", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("button", { name: "Edit A finished book" })).toBeVisible();
  await page.getByRole("button", { name: "Remove A finished book" }).click();
  dialog = page.getByRole("dialog", { name: "Remove book" });
  await expect(dialog).toContainText("its reading history");
  await dialog.getByRole("button", { name: "Remove book" }).click();
  await expect(page.getByRole("img", { name: "0 of 56 books finished by the end of 2027" })).toBeVisible();
  await page.locator("details.reading-log summary").click();
  await expect(page.getByText("Your reading updates will appear here.")).toBeVisible();

  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("personal-practice-v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("books", "readwrite");
      const store = transaction.objectStore("books");
      for (let index = 0; index < 55; index++) {
        store.put({ id: `seed-${index}`, title: `Book ${index + 1}`, author: "", totalUnits: 1, currentUnit: 1, unit: "chapters", startedAt: "2026-01-01T00:00:00.000Z", finishedAt: "2026-01-02T00:00:00.000Z", status: "finished" });
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });
  await page.reload();
  await page.getByRole("button", { name: "Library", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("img", { name: "55 of 56 books finished by the end of 2027" })).toBeVisible();
  await page.getByRole("button", { name: "Add a book" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Book title" }).fill("The final book");
  await dialog.getByRole("spinbutton", { name: "Number of chapters" }).fill("1");
  await dialog.getByRole("button", { name: "Add to shelf" }).click();
  await page.getByRole("button", { name: "Update reading progress for The final book" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("spinbutton", { name: "Which chapter have you finished?" }).fill("1");
  await dialog.getByRole("button", { name: "Save chapter" }).click();
  dialog = page.getByRole("dialog", { name: "56 books. Done." });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".celebration-particles i")).toHaveCount(90);
  await dialog.getByRole("button", { name: "Back to library" }).click();
  await expect(page.getByRole("img", { name: "56 of 56 books finished by the end of 2027" })).toBeVisible();
  await expect(page.getByText("Target reached.")).toBeVisible();
});

test("a keep-in-check habit records the actual amount and only credits days within the limit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New habit" }).click();
  let dialog = page.getByRole("dialog", { name: "Create a habit" });
  await dialog.getByRole("button", { name: "Keep in check" }).click();
  await dialog.getByRole("textbox", { name: "What do you want to reduce?" }).fill("Screen time");
  await dialog.getByRole("spinbutton", { name: "Daily limit" }).fill("2");
  await dialog.getByRole("textbox", { name: "Unit" }).fill("hours");
  await dialog.getByRole("button", { name: "Create habit" }).click();
  await expect(page.getByRole("heading", { name: "Keep in check" })).toBeVisible();
  await expect(page.getByText("Under 2 hours")).toBeVisible();
  await page.getByRole("button", { name: "Record check-in for Screen time" }).click();
  dialog = page.getByRole("dialog", { name: "Check your limit" });
  await dialog.getByRole("spinbutton", { name: "Actual hours today" }).fill("2");
  await expect(dialog.getByText("Over your limit")).toBeVisible();
  await dialog.getByRole("button", { name: "Save today" }).click();
  await expect(page.getByText("Over limit", { exact: true })).toBeVisible();
  await expect(page.getByText("0 of 1 within limit today")).toBeVisible();
  await page.getByRole("button", { name: "Update check-in for Screen time" }).click();
  dialog = page.getByRole("dialog", { name: "Check your limit" });
  await dialog.getByRole("spinbutton", { name: "Actual hours today" }).fill("1.5");
  await expect(dialog.getByText("Within your limit")).toBeVisible();
  await dialog.getByRole("button", { name: "Save today" }).click();
  await page.getByRole("dialog", { name: "All done." }).getByRole("button", { name: "Back to today" }).click();
  await expect(page.getByText("1 of 1 within limit today")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 of 1 within limit today")).toBeVisible();
  await page.getByRole("button", { name: "Analytics", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("img", { name: "Screen time: 1 of 1 recorded days within limit in the last 14 days" })).toBeVisible();
  await expect(page.locator(".limit-analytics-card").filter({ hasText: "Screen time" })).toContainText("of 1 recorded days within limit");
});

test("journal writing and ratings persist, edit and appear in analytics over time", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Journal", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Journal", exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "How did your day go?" }).fill("A calm, focused day.");
  await page.getByRole("button", { name: "Mood 6 of 7" }).click();
  await page.getByRole("button", { name: "Motivation 5 of 7" }).click();
  await page.getByRole("button", { name: "Motivation 5 of 7" }).click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("1 day recorded")).toBeVisible();

  const yesterday = await page.evaluate(() => { const day = new Date(); day.setDate(day.getDate() - 1); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`; });
  await page.getByLabel("Entry date").fill(yesterday);
  await page.getByRole("textbox", { name: "How did your day go?" }).fill("A slower day.");
  await page.getByRole("button", { name: "Mood 4 of 7" }).click();
  await page.getByRole("button", { name: "Satisfaction 7 of 7" }).click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("2 days recorded")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Journal", exact: true }).filter({ visible: true }).first().click();
  await page.getByLabel("Entry date").fill(yesterday);
  await expect(page.getByRole("textbox", { name: "How did your day go?" })).toHaveValue("A slower day.");
  await page.getByRole("button", { name: "Mood 5 of 7" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();

  await page.getByRole("button", { name: "Analytics", exact: true }).filter({ visible: true }).first().click();
  const trends = page.getByRole("region", { name: "Journal trends" });
  await expect(trends).toBeVisible();
  await expect(trends.locator(".journal-trend-head strong")).toContainText("5.5");
  await trends.getByRole("button", { name: "Satisfaction", exact: true }).click();
  await expect(trends.locator(".journal-trend-head strong")).toContainText("7.0");
  await trends.getByRole("button", { name: "Motivation", exact: true }).click();
  await expect(trends.locator(".journal-trend-head strong")).toContainText("—");
  await trends.getByRole("button", { name: "All time" }).click();
  await expect(trends.getByRole("button", { name: "All time" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("gridcell", { name: /journal entries/ }).first()).toBeVisible();

  await page.getByRole("button", { name: "Journal", exact: true }).filter({ visible: true }).first().click();
  await page.getByLabel("Entry date").fill(yesterday);
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect(page.getByText("Delete this day’s writing and ratings?")).toBeVisible();
  await page.getByRole("button", { name: "Delete entry" }).last().click();
  await expect(page.getByText("1 day recorded")).toBeVisible();
});

test("removing a habit preserves its history and it can be restored", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "New habit" }).click();
  const dialog = page.getByRole("dialog", { name: "Create a habit" });
  await dialog.getByRole("textbox", { name: "What will you do?" }).fill("Practice piano");
  await dialog.getByRole("button", { name: "Create habit" }).click();
  for (const selector of [".today-brief", ".compact-timer", ".compact-timer-actions .btn", ".habit-remove"]) {
    const bounds = await page.locator(selector).first().evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, viewport: document.documentElement.clientWidth };
    });
    expect(bounds.left, `${selector} starts outside the phone viewport`).toBeGreaterThanOrEqual(0);
    expect(bounds.right, `${selector} ends outside the phone viewport`).toBeLessThanOrEqual(bounds.viewport);
  }
  await page.getByRole("button", { name: "Complete Practice piano" }).click();
  await page.getByRole("dialog", { name: "All done." }).getByRole("button", { name: "Back to today" }).click();
  await page.getByRole("button", { name: "Remove Practice piano" }).click();
  const remove = page.getByRole("dialog", { name: "Remove habit" });
  await expect(remove).toContainText("past completions");
  await remove.getByRole("button", { name: "Remove habit" }).click();
  await expect(page.getByRole("button", { name: "Complete Practice piano" })).toHaveCount(0);
  await page.getByRole("button", { name: "Analytics", exact: true }).filter({ visible: true }).first().click();
  const card = page.locator(".habit-analytics-card").filter({ hasText: "Practice piano" });
  await expect(card).toContainText("Removed from schedule");
  await expect(card).toContainText("1 full completions");
  await card.getByRole("button", { name: "Restore" }).click();
  await page.getByRole("button", { name: "Today", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("button", { name: "Undo Practice piano" })).toBeVisible();
});

test("finishing the last scheduled habit celebrates the day once and keeps the completed state", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  for (const title of ["Read", "Stretch"]) {
    await page.getByRole("button", { name: "New habit" }).click();
    const dialog = page.getByRole("dialog", { name: "Create a habit" });
    await dialog.getByRole("textbox", { name: "What will you do?" }).fill(title);
    await dialog.getByRole("button", { name: "Create habit" }).click();
  }
  await page.getByRole("button", { name: "Complete Read" }).click();
  await expect(page.getByRole("dialog", { name: "All done." })).toHaveCount(0);
  await page.getByRole("button", { name: "Complete Stretch" }).click();
  const celebration = page.getByRole("dialog", { name: "All done." });
  await expect(celebration).toBeVisible();
  await expect(celebration).toContainText(/2\s*\/\s*2 complete/);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const bounds = await celebration.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: window.innerHeight, width: window.innerWidth };
    });
    expect(bounds.top).toBeGreaterThanOrEqual(0);
    expect(bounds.bottom).toBeLessThanOrEqual(bounds.height);
    expect(bounds.left).toBeGreaterThanOrEqual(0);
    expect(bounds.right).toBeLessThanOrEqual(bounds.width);
  }
  await celebration.getByRole("button", { name: "Back to today" }).click();
  await expect(page.getByText("All done for today")).toBeVisible();
  await page.reload();
  await expect(page.getByText("All done for today")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "All done." })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo Stretch" }).click();
  await expect(page.getByText("1 still open today")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "All done." })).toHaveCount(0);
});

test("meeting the final limit completes the day, while removing a habit does not", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New habit" }).click();
  let dialog = page.getByRole("dialog", { name: "Create a habit" });
  await dialog.getByRole("textbox", { name: "What will you do?" }).fill("Walk");
  await dialog.getByRole("button", { name: "Create habit" }).click();
  await page.getByRole("button", { name: "Add limit" }).click();
  dialog = page.getByRole("dialog", { name: "Create a limit" });
  await dialog.getByRole("textbox", { name: "What do you want to reduce?" }).fill("Screen time");
  await dialog.getByRole("button", { name: "Create habit" }).click();
  await page.getByRole("button", { name: "Complete Walk" }).click();
  await page.getByRole("button", { name: "Record check-in for Screen time" }).click();
  dialog = page.getByRole("dialog", { name: "Check your limit" });
  await dialog.getByRole("spinbutton", { name: "Actual hours today" }).fill("1");
  await dialog.getByRole("button", { name: "Save today" }).click();
  await expect(page.getByRole("dialog", { name: "All done." })).toBeVisible();
  await page.getByRole("button", { name: "Close daily celebration" }).click();
  await page.getByRole("button", { name: "Update check-in for Screen time" }).click();
  dialog = page.getByRole("dialog", { name: "Check your limit" });
  await dialog.getByRole("spinbutton", { name: "Actual hours today" }).fill("3");
  await dialog.getByRole("button", { name: "Save today" }).click();
  await expect(page.getByText("1 still open today")).toBeVisible();
  await page.getByRole("button", { name: "Remove Screen time" }).click();
  dialog = page.getByRole("dialog", { name: "Remove habit" });
  await dialog.getByRole("button", { name: "Remove habit" }).click();
  await expect(page.getByRole("dialog", { name: "All done." })).toHaveCount(0);
});

test("a missed day offers a small restart and the last Sunday report is generated on return", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const day = (base: Date, offset: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, 12);
    const key = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const now = new Date();
    const sunday = day(now, -now.getDay() - (now.getDay() === 0 && now.getHours() < 20 ? 7 : 0));
    const monday = day(sunday, -6);
    const createdAt = day(monday, -1).toISOString();
    const open = indexedDB.open("personal-practice-v1");
    const database = await new Promise<IDBDatabase>((resolve, reject) => { open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(["habits", "habitLogs", "recoveryLogs", "focusSessions", "readingLogs"], "readwrite");
      transaction.objectStore("habits").put({ id: "guitar", title: "Practice guitar", cue: "After dinner", minimum: 30, unit: "minutes", frequency: "daily", recoveryAction: "Play for two minutes", createdAt, archived: false, kind: "build" });
      transaction.objectStore("habits").put({ id: "read", title: "Read", cue: "Morning", minimum: 1, unit: "chapters", frequency: "weekdays", createdAt, archived: false, kind: "build" });
      for (const offset of [0, 1, 2]) {
        const date = key(day(monday, offset));
        transaction.objectStore("habitLogs").put({ id: `read:${date}`, habitId: "read", date, value: 1, at: day(monday, offset).toISOString() });
      }
      const yesterday = day(now, -1);
      if (![0, 6].includes(yesterday.getDay())) transaction.objectStore("habitLogs").put({ id: `read:${key(yesterday)}`, habitId: "read", date: key(yesterday), value: 1, at: yesterday.toISOString() });
      const recoveryDate = key(day(monday, 3));
      transaction.objectStore("recoveryLogs").put({ id: `guitar:${recoveryDate}`, habitId: "guitar", date: recoveryDate, action: "Play for two minutes", obstacle: "time", at: day(monday, 3).toISOString() });
      transaction.objectStore("focusSessions").put({ id: "study", startedAt: day(monday, 2).toISOString(), endedAt: day(monday, 2).toISOString(), elapsedSeconds: 5400, label: "Study" });
      transaction.objectStore("readingLogs").put({ id: "chapters", bookId: "example", date: key(day(monday, 2)), fromUnit: 0, toUnit: 3, delta: 3, unit: "chapters", at: day(monday, 2).toISOString() });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });
  await page.reload();
  const brief = page.getByRole("region", { name: "Today’s progress and next habit" });
  await expect(brief).toContainText("Never miss twice");
  await expect(brief).toContainText("Play for two minutes");
  await brief.getByRole("button", { name: "Small restart" }).click();
  const dialog = page.getByRole("dialog", { name: "Small restart" });
  await dialog.getByRole("combobox", { name: /What got in the way/ }).selectOption("distraction");
  await dialog.getByRole("button", { name: "I did the small action" }).click();
  await expect(brief).toContainText("Recorded");
  await page.getByRole("button", { name: "Analytics", exact: true }).filter({ visible: true }).first().click();
  const report = page.getByRole("region", { name: "Sunday report" });
  await expect(report).toContainText("Read · 3/5");
  await expect(report).toContainText("Practice guitar · 0/7");
  await expect(report).toContainText("90 min");
  await expect(report).toContainText("3 net chapters");
  await expect(report).toContainText("Not enough time");
  await expect(report).toContainText("One adjustment for next week");
  const card = page.locator(".habit-analytics-card").filter({ hasText: "Practice guitar" });
  await expect(card).toContainText("2 small restarts");
});
