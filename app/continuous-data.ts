import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const fallback = {
  generatedAt: null,
  analytics: {},
  organizations: [],
  projects: [],
  scans: [],
  findings: [],
  releases: [],
  notifications: [],
  trends: []
};

export function loadContinuousDashboard() {
  const root = path.resolve(process.cwd(), "..");
  const filePath = path.join(root, "data", "continuous-validation", "dashboard.json");
  if (!existsSync(filePath)) return fallback;
  return JSON.parse(readFileSync(filePath, "utf8"));
}
