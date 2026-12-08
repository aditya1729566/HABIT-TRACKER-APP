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

test("timer persists and all primary views fit supported viewport sizes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("spinbutton", { name: "Custom minutes" }).fill("");
  await expect(page.getByRole("button", { name: "Begin session" })).toBeDisabled();
  await page.getByRole("spinbutton", { name: "Custom minutes" }).fill("25");
  await page.getByRole("button", { name: "Begin session" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const view of ["Today", "Focus", "Library", "Identity", "Analytics"]) {
      await page.getByRole("button", { name: view, exact: true }).filter({ visible: true }).first().click();
      const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
      expect(size.scroll, `${view} overflowed at ${width}px`).toBeLessThanOrEqual(size.viewport);
    }
  }
});
