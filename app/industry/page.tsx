import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const metadata = {
  title: "Guardian Industry Report",
  description: "State of Release Confidence 2026"
};

export default function IndustryPage() {
  const root = path.resolve(process.cwd(), "..");
  const filePath = path.join(root, "data", "research", "industry-report.json");
  const report = existsSync(filePath) ? JSON.parse(readFileSync(filePath, "utf8")) : null;
  return (
    <main className="targetsPage">
      <section className="targetsHero">
        <div>
          <p className="eyebrow">Industry</p>
          <h1>{report?.title ?? "State of Release Confidence 2026"}</h1>
          <p className="heroCopy">{report?.narrative?.thesis ?? "Runtime complexity is growing faster than validation tooling."}</p>
          <p className="mutedText">{report?.narrative?.finding}</p>
        </div>
        <div className="targetsSummaryGrid">
          <div className="targetsSummaryTile"><div><span>Release Confidence</span><strong>{report?.benchmark?.metrics?.averageReleaseConfidence ?? "-"}/100</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Workflow Integrity</span><strong>{report?.benchmark?.metrics?.averageWorkflowIntegrityScore ?? "-"}/100</strong></div></div>
          <div className="targetsSummaryTile"><div><span>AI Boundary</span><strong>{report?.benchmark?.metrics?.averageAIBoundaryScore ?? "N/A"}</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Companies</span><strong>{report?.benchmark?.totals?.companies ?? 0}</strong></div></div>
        </div>
      </section>
      <section className="dashboardSection">
        <div className="sectionHeader"><div><p className="eyebrow">Top Runtime Risks</p><h2>Where confidence outpaces evidence</h2></div></div>
        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead><tr><th>Company</th><th>Runtime Complexity</th><th>Blind Spot</th><th>Confidence Gap</th></tr></thead>
            <tbody>
              {(report?.benchmark?.topRuntimeRisks ?? []).slice(0, 10).map((item: any) => (
                <tr key={item.company}>
                  <td><strong>{item.company}</strong></td>
                  <td>{item.runtimeComplexityScore}/100</td>
                  <td>{item.blindSpotScore}/100</td>
                  <td>{item.confidenceGapIndex}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
