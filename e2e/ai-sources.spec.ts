import { expect, test } from "@playwright/test";
import { mockApi } from "./mock";

test.skip(Boolean(process.env.E2E_BASE_URL), "needs the mocked evidence");

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("AI-generated note is hidden on /learn tabs and shown inside a card on /topic for AI searches", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("วันนี้อยากสำรวจเรื่องอะไร?").fill("Carbon Footprint");
  await page.getByRole("button", { name: "เริ่มค้นหา" }).click();

  await expect(page.getByRole("tabpanel").locator("article").first()).toBeVisible();
  await expect(page.getByTestId("ai-generated-note")).toHaveCount(0);

  await page.getByRole("tab", { name: "เส้นทางการเรียนรู้" }).click();
  await expect(page.getByTestId("ai-generated-note")).toHaveCount(0);

  await page.getByRole("tabpanel").locator('a[href^="/topic"]').first().click();
  await expect(page).toHaveURL(/\/topic\/\?h=\d+&p=0&c=0/);

  const note = page.getByTestId("ai-generated-note");
  await expect(note).toContainText("สร้างโดย AI");
  // the mock evidence sits on example.com, under three source names: one link each, to the site root
  for (const name of ["KU Forest ↗", "KUKR ↗", "KU MOOC ↗"]) {
    await expect(note.getByRole("link", { name })).toHaveAttribute("href", "https://example.com");
  }
  await expect(note.getByRole("link", { name: "KUKR ↗" })).toHaveAttribute("target", "_blank");
});
