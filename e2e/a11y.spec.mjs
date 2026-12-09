import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Homepage Accessibility & Layout", () => {
  test("passes WCAG 2.1 A/AA checks on initial view", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "GehDoc" })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test("opens video zoom lightbox cleanly, passes A11Y, and closes on Escape", async ({ page }) => {
    await page.goto("/");

    const zoomTrigger = page.getByRole("button", { name: "Zoom SVG to Video live demo" });
    await zoomTrigger.click();

    const lightbox = page.getByRole("dialog", { name: "SVG to Video demo zoomed view" });
    await expect(lightbox).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
  });

  test("opens History modal, loads entries, passes A11Y, and closes on Escape", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "History" }).click();

    const historyModal = page.getByRole("dialog", { name: "Automated project history" });
    await expect(historyModal).toBeVisible();
    await expect(historyModal.getByText("2026-W50")).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(historyModal).toBeHidden();
  });

  test("fits desktop viewport without vertical scroll and avoids mobile horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const desktopMetrics = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));

    expect(desktopMetrics.scrollHeight).toBeLessThanOrEqual(desktopMetrics.innerHeight);
    expect(desktopMetrics.scrollWidth).toBeLessThanOrEqual(desktopMetrics.innerWidth);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));

    expect(mobileMetrics.scrollWidth).toBeLessThanOrEqual(mobileMetrics.innerWidth);
  });
});
