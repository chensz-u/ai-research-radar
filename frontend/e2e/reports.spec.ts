import { expect, test } from "@playwright/test";

test("server failure cannot turn into a successful demo dashboard or fabricated report", async ({page}) => {
  await page.route("**/api/dashboard/summary", route => route.fulfill({status:503, json:{detail:"Unavailable"}}));
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Dashboard unavailable");
  await expect(page.getByText("Total Cataloged Assets")).toHaveCount(0);
  await page.route("**/api/reports/generate", route => route.fulfill({status:503, json:{detail:"Unavailable"}}));
  await page.goto("/reports");
  await page.getByRole("button", {name:"Generate report"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Could not generate");
  await expect(page.getByText(/Generated Mock/)).toHaveCount(0);
});

test("generate a strict UTC day against real seeded SQLite, inspect history and avoid duplicate reports", async ({page}) => {
  await page.goto("/");
  await expect(page.getByText(/sample items/i)).toBeVisible();
  await page.getByRole("link",{name:"Read Latest Report"}).click();
  await expect(page.getByText("Legacy", {exact:true}).first()).toBeVisible();
  const date = "2025-01-01";
  await page.getByLabel("Report day (UTC)").fill(date);
  const generate = page.getByRole("button",{name:"Generate report"});
  await generate.click();
  await expect(page.getByLabel("Report version")).toHaveValue("1");
  await expect(page.getByTestId("report-coverage")).toContainText("Pending");
  await expect(page.getByTestId("report-coverage")).toContainText("0 items");
  await generate.click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("Unchanged");
  await expect(page.getByRole("button",{name:new RegExp(date)})).toHaveCount(1);
  await expect(page.getByLabel("Report version").locator("option")).toHaveCount(1);
  await page.getByLabel("Report day (UTC)").fill("2026-07-04");
  await generate.click();
  await expect(page.getByTestId("report-coverage")).toContainText("10 items");
  await expect(page.getByTestId("report-coverage")).toContainText("Local preview");
  await expect(page.getByRole("article")).toContainText("[seed]");
});

test("changing versions restores the archived text and its original coverage", async({page}) => {
  const report = {id:"one",title:"AI Research Daily",report_type:"daily",period_start:"2026-04-01",
    period_end:"2026-04-01",created_at:"2026-04-03T12:00:00Z",item_ids:["abc"],
    markdown_content:"# Recovered edition",version:3,status:"ready",data_scope:"collected",source_statuses:{github:"success"}};
  const archived = {...report,version:2,status:"partial",source_statuses:{github:"failed"},markdown_content:"# Original edition"};
  const preview = {...archived,version:1,data_scope:"preview",source_statuses:{github:"pending"},markdown_content:"# Sample edition"};
  await page.route("**/api/reports",r=>r.fulfill({json:[report]}));
  await page.route("**/api/reports/one/versions",r=>r.fulfill({json:[report,archived,preview]}));
  await page.goto("/reports");
  await expect(page.getByText("Recovered edition")).toBeVisible();
  await expect(page.getByTestId("report-coverage")).toContainText("Collected items only");
  await page.getByLabel("Report version").selectOption("2");
  await expect(page.getByText("Original edition")).toBeVisible();
  await expect(page.getByTestId("report-coverage")).toContainText("Partial");
  await expect(page.getByTestId("report-coverage")).toContainText("GitHub failed");
  await page.getByLabel("Report version").selectOption("1");
  await expect(page.getByTestId("report-coverage")).toContainText("GitHub pending");
  await expect(page.getByTestId("report-coverage")).toContainText("Local preview");
});
