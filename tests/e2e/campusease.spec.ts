import { test, expect } from "@playwright/test";

const DEMO_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "CampusEase@2026";

test.describe("CampusEase critical user journeys", () => {
  test("landing page renders live stats and six modules", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Every essential for/i })).toBeVisible();
    await expect(page.getByText("Smart Accommodation Finder")).toBeVisible();
    await expect(page.getByText("Student Marketplace & Leaving Sale")).toBeVisible();
    await expect(page.getByText("Greater Noida")).toBeVisible();
  });

  test("protected routes redirect unauthenticated visitors to login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/finance");
    await expect(page).toHaveURL(/\/login/);
  });

  test("student logs in, explores accommodation, marketplace, finance, and academics", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#login-email", "student@campusease.local");
    await page.fill("#login-password", DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back, Ananya/i)).toBeVisible();

    await page.goto("/accommodation");
    await expect(page.getByText("Sunrise Scholars PG")).toBeVisible();

    await page.goto("/marketplace");
    await expect(page.getByText("Leaving Campus Sale")).toBeVisible();

    await page.goto("/relocation");
    await expect(page.getByText("Moving Expense Calculator")).toBeVisible();

    await page.goto("/finance");
    await expect(page.getByText("Budget vs Actual Spending")).toBeVisible();

    await page.goto("/academics");
    await expect(page.getByText(/BCS301/)).toBeVisible();

    // Student must NOT access /admin
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("admin can access Admin Console and view tabs", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#login-email", "admin@campusease.local");
    await page.fill("#login-password", DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/admin");
    await expect(page.getByText("Admin & Moderation Console")).toBeVisible();
    await page.getByRole("button", { name: /Resources/i }).click();
    await expect(page.getByText(/DBMS Practical File/i)).toBeVisible();
  });
});
