import { expect, test } from "@playwright/test";

test("habit vote, reading, linked goal and analytics", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Make room for what matters." })).toBeVisible();
  await page.getByRole("button", { name: "Create an identity" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "The kind of person I am becoming" }).fill("A reader");
  await dialog.getByRole("button", { name: "Create identity" }).click();
  await expect(dialog).not.toBeVisible();

  await page.getByRole("button", { name: "New habit" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "What will you do?" }).fill("Read ten pages");
  await dialog.getByRole("combobox", { name: "Identity vote" }).selectOption({ label: "A reader" });
  await dialog.getByRole("button", { name: "Create habit" }).click();
  await page.getByRole("button", { name: "Complete Read ten pages" }).click();
  await page.getByRole("button", { name: "Cast vote for A reader from Read ten pages" }).click();
  await expect(page.getByText("1 / 1 cast today")).toBeVisible();

  await page.getByRole("button", { name: "Library", exact: true }).first().click();
  await page.getByRole("button", { name: "Add a book" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Book title" }).fill("The Creative Act");
  await dialog.getByRole("textbox", { name: "Author" }).fill("Rick Rubin");
  await dialog.getByRole("spinbutton", { name: "Total pages" }).fill("432");
  await dialog.getByRole("button", { name: "Add to shelf" }).click();
  await page.getByRole("button", { name: "Update reading progress for The Creative Act" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("spinbutton", { name: "Which page are you on now?" }).fill("76");
  await dialog.getByRole("button", { name: "Save page" }).click();
  await expect(page.getByText("76 / 432 pages")).toBeVisible();

  await page.getByRole("button", { name: "Goals", exact: true }).first().click();
  await page.getByRole("button", { name: "Set a goal" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Name your goal" }).fill("Finish The Creative Act");
  await dialog.getByRole("button", { name: "Reading" }).click();
  await dialog.getByRole("combobox", { name: "Track this book" }).selectOption({ label: "The Creative Act" });
  await dialog.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByRole("heading", { name: "Finish The Creative Act" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Analytics", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "See the work adding up." })).toBeVisible();
  await expect(page.getByText("PAGES READ", { exact: true })).toBeVisible();
  await expect(page.getByText("76", { exact: true }).first()).toBeVisible();
});

test("timer persists and all primary views fit the requested viewport sizes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("spinbutton", { name: "Custom minutes" }).fill("");
  await expect(page.getByRole("button", { name: "Begin session" })).toBeDisabled();
  await expect(page.locator(".dial-progress")).not.toHaveAttribute("stroke-dashoffset", "NaN");
  await page.getByRole("spinbutton", { name: "Custom minutes" }).fill("25");
  await page.getByRole("button", { name: "Begin session" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const view of ["Today", "Focus", "Library", "Goals", "Analytics"]) {
      await page.getByRole("button", { name: view, exact: true }).filter({ visible: true }).first().click();
      const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
      expect(size.scroll, `${view} overflowed at ${width}px`).toBeLessThanOrEqual(size.viewport);
    }
  }
});
