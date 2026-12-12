import { expect, test } from "@playwright/test";
import { mockApi } from "./mock";

test.skip(Boolean(process.env.E2E_BASE_URL), "uses mocked result");

test("copy markdown icon at the bottom copies structured markdown for AI", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockApi(page);
  await page.goto("/");
  await page.getByPlaceholder("วันนี้อยากสำรวจเรื่องอะไร?").fill("Carbon Footprint");
  await page.getByRole("button", { name: "เริ่มค้นหา" }).click();

  const btn = page.getByTestId("export-md-copy");
  await expect(btn).toBeVisible();
  await btn.click();
  await expect(page.getByText("คัดลอกเป็น Markdown แล้ว")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("# Carbon Footprint");
  expect(copied).toContain("## ภาพรวม");
  expect(copied).toContain("## หลักฐานอ้างอิงจากแหล่งข้อมูล มก.");
});
