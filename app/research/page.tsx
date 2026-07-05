import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const metadata = {
  title: "Guardian Research",
  description: "SignalForge Guardian comparative analytics"
};

export default function ResearchPage() {
  const root = path.resolve(process.cwd(), "..");
  const filePath = path.join(root, "data", "research", "research-summary.json");
  const data = existsSync(filePath) ? JSON.parse(readFileSync(filePath, "utf8")) : null;
  const metrics = data?.metrics ?? {};
  return (
    <main className="targetsPage">
      <section className="targetsHero">
        <div>
          <p className="eyebrow">Research</p>
          <h1>Comparative release intelligence analytics</h1>
          <p className="heroCopy">How much software can be confidently validated? Which technologies create the largest blind spots? Guardian’s research layer turns benchmark scans into product and investor intelligence.</p>
        </div>
        <div className="targetsSummaryGrid">
          <div className="targetsSummaryTile"><div><span>Validation Depth</span><strong>{metrics.averageValidationDepthScore ?? "-"}/100</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Confidence Gap</span><strong>{metrics.averageConfidenceGapIndex ?? "-"}/100</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Runtime Complexity</span><strong>{metrics.averageRuntimeComplexityScore ?? "-"}/100</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Blind Spots</span><strong>{metrics.averageBlindSpotScore ?? "-"}/100</strong></div></div>
        </div>
      </section>
      <section className="dashboardSection">
        <div className="sectionHeader"><div><p className="eyebrow">Top Patterns</p><h2>Repeat failures and attack families</h2></div></div>
        <div className="coverageGrid">
          <article className="coverageCard">
            <strong>Top Attack Families</strong>
            {(data?.topAttackFamilies ?? []).slice(0, 6).map((item: any) => <small key={item.name}>{item.name}: {item.count}</small>)}
          </article>
          <article className="coverageCard">
            <strong>Top Failure Patterns</strong>
            {(data?.topFailurePatterns ?? []).slice(0, 6).map((item: any) => <small key={item.name}>{item.name}: {item.count}</small>)}
          </article>
          <article className="coverageCard">
            <strong>AI Failure Trends</strong>
            {(data?.aiFailureTrends ?? []).slice(0, 6).map((item: any) => <small key={item.name}>{item.name}: {item.count}</small>)}
          </article>
        </div>
      </section>
    </main>
  );
}
