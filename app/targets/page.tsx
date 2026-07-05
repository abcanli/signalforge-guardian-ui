import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import TargetsClient from "./targets-client";

export const metadata = {
  title: "Guardian Targets",
  description: "SignalForge Guardian target intelligence dashboard"
};

export default function TargetsPage() {
  const root = path.resolve(process.cwd(), "..");
  const dashboardPath = path.join(root, "data", "target-dashboard.json");
  const data = existsSync(dashboardPath)
    ? JSON.parse(readFileSync(dashboardPath, "utf8"))
    : { generatedAt: null, analytics: {}, rows: [] };

  return <TargetsClient initialData={data} />;
}
