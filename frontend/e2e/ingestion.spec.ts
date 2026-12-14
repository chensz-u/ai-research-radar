import { expect, test } from "@playwright/test";

const asOf = "2026-07-02T15:20:00Z";
const originalId = "abc10000000000000000000000000000";
const recoveryId = "abc20000000000000000000000000000";

function snapshot(stage: "idle" | "partial" | "recovered") {
  const recovered = stage === "recovered";
  const sources = ["arxiv", "github", "huggingface"].map((source) => {
    const idle = stage === "idle" || source === "huggingface";
    const failed = stage === "partial" && source === "github";
    return {
      source, status: idle ? "idle" : failed ? "failed" : "success",
      last_run_id: idle ? null : recovered && source === "github" ? recoveryId : originalId,
      last_success_at: idle || failed ? null : asOf, watermark: idle || failed ? null : asOf,
      error: failed ? "Provider timed out." : null,
    };
  });
  const result = (source: string, failed = false) => ({
    source, status: failed ? "failed" : "success", since: null, created: failed ? 0 : 2,
    updated: failed ? 0 : 1, skipped_duplicates: failed ? 0 : 4, skipped_invalid: failed ? 0 : 3,
    error: failed ? "Provider timed out." : null,
  });
  const run = {
    id: originalId, trigger: "manual", started_at: asOf, finished_at: asOf,
    retry_of: null, status: "partial", results: [result("arxiv"), result("github", true)],
  };
  const retry = {
    ...run, id: recoveryId, trigger: "retry", retry_of: originalId,
    status: "success", results: [result("github")],
  };
  return { sources, runs: stage === "idle" ? [] : recovered ? [retry, run] : [run] };
}

test("run selected sources, block duplicate submissions, and retry only the failed batch", async ({ page }) => {
  const posts: string[] = [];
  let allowRun!: () => void;
  const gate = new Promise<void>((resolve) => { allowRun = resolve; });
  let allowStaleStatus!: () => void;
  const staleStatus = new Promise<void>((resolve) => { allowStaleStatus = resolve; });
  let stage: "idle" | "partial" | "recovered" = "idle";
  await page.route("**/api/ingestion/**", async (route) => {
    const request = route.request();
    if (request.method() === "GET" && posts.length && stage === "idle") {
      await staleStatus;
      return route.fulfill({ json: snapshot("idle") });
    }
    if (request.method() === "POST") {
      const path = new URL(request.url()).pathname;
      posts.push(path);
      if (path.endsWith("/run")) {
        expect(request.postDataJSON()).toEqual({ sources: ["arxiv", "github"] });
        await gate;
        stage = "partial";
      } else {
        expect(path).toBe(`/api/ingestion/runs/${originalId}/retry`);
        stage = "recovered";
      }
    }
    await route.fulfill({ json: snapshot(stage) });
  });
  await page.goto("/ingestion");
  await page.getByRole("checkbox", { name: "Hugging Face" }).uncheck();
  await page.getByRole("button", { name: "Start incremental run" }).click();
  await expect.poll(() => posts.length).toBe(1);
  await expect(page.getByRole("checkbox", { name: "GitHub" })).toBeDisabled();
  const refresh = page.getByRole("button", { name: "Refresh", exact: true });
  await expect(refresh).toBeEnabled();
  const lateResponse = page.waitForResponse("**/api/ingestion/status");
  await Promise.all([page.waitForRequest("**/api/ingestion/status"), refresh.click()]);
  await expect(page.getByRole("button", { name: "Start incremental run" })).toBeDisabled();
  allowRun();
  const failedSource = page.getByRole("article", { name: "GitHub" });
  await expect(failedSource).toContainText("Provider timed out.");
  allowStaleStatus();
  await lateResponse;
  await expect(page.getByText("2026-07-02 15:20", { exact: false }).first()).toBeVisible();
  const retry = page.getByRole("button", { name: "Retry failed sources" });
  await retry.click();
  await expect(failedSource).toContainText("Success");
  await expect(retry).toHaveCount(0);
  expect(posts).toEqual(["/api/ingestion/run", `/api/ingestion/runs/${originalId}/retry`]);
  await expect(page.getByRole("link", { name: "Open reports" })).toHaveAttribute("href", "/reports");
});

test("refresh after an API failure and send backfills in UTC", async ({ page }) => {
  let offline = true;
  const submissions: unknown[] = [];
  await page.route("**/api/ingestion/**", async (route) => {
    if (offline) {
      await route.fulfill({ status: 503, json: { detail: "Service unavailable" } });
      return;
    }
    if (route.request().method() === "POST") submissions.push(route.request().postDataJSON());
    await route.fulfill({ json: snapshot("idle") });
  });
  await page.goto("/ingestion");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Could not load ingestion status. Service unavailable",
  );
  offline = false;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.getByRole("checkbox", { name: "GitHub" }).uncheck();
  await page.getByRole("checkbox", { name: "arXiv" }).uncheck();
  await page.getByLabel("Backfill since (UTC)").fill("2020-07-01T08:35");
  await page.getByRole("button", { name: "Start backfill" }).click();
  await expect.poll(() => submissions).toEqual([{
    sources: ["huggingface"], since: "2020-07-01T08:35:00.000Z",
  }]);
});
