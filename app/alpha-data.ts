import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const fallback = {
  generatedAt: null,
  totals: {
    totalAlphaUsers: 0,
    activatedUsers: 0,
    scansCompleted: 0,
    feedbackReceived: 0,
    wouldUseWeekly: 0,
    wouldUseInCICD: 0,
    wouldPay: 0,
    averageReportClarity: 0,
    averageFindingUsefulness: 0,
    averageTrustInDecision: 0
  },
  pmfSignals: {
    activationRate: 0,
    feedbackRate: 0,
    weeklyUseIntent: 0,
    cicdIntent: 0,
    paymentIntent: 0,
    decisionTrustScore: 0
  },
  strongestQuotes: [],
  topRequestedFeatures: [],
  topConfusingParts: [],
  usersByStatus: [],
  usersByRole: [],
  usersByCompanyType: [],
  designPartnerShortlist: [],
  recommendedActions: [],
  users: [],
  feedback: []
};

export function loadAlphaSummary() {
  const root = path.resolve(process.cwd(), "..");
  const preferred = path.join(root, "data", "alpha", "alpha-activation-summary.json");
  const fallbackPath = path.join(root, "output", "alpha", "alpha-activation-summary.json");
  const filePath = existsSync(preferred) ? preferred : fallbackPath;
  if (!existsSync(filePath)) return fallback;
  return JSON.parse(readFileSync(filePath, "utf8"));
}
