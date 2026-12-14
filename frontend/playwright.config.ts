import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rmSync } from "node:fs";

const baseURL = "http://127.0.0.1:3000";
const api = "http://127.0.0.1:18107";
const db = join(tmpdir(), "research-radar-" + randomUUID() + ".db").replaceAll("\\", "/");
process.on("exit", () => rmSync(db, { force: true }));

export default defineConfig({
  testDir: "./e2e", workers: 1, timeout: 45_000,
  use: { baseURL },
  webServer: [
    {
      command: "python -m uvicorn app.main:app --host 127.0.0.1 --port 18107",
      cwd: "../backend",
      env: { DATABASE_URL: "sqlite:///" + db, AUTO_SEED: "true", ENABLE_SCHEDULER: "false" },
      url: api + "/health",
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
      env: { NEXT_PUBLIC_API_BASE_URL: api, NEXT_PUBLIC_RADAR_DEMO: "false", NEXT_TELEMETRY_DISABLED: "1" },
      url: baseURL,
      timeout: 120_000,
    },
  ],
});
