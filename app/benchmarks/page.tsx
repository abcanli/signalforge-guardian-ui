import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const metadata = {
  title: "Guardian Benchmarks",
  description: "SignalForge Guardian benchmark intelligence"
};

export default function BenchmarksPage() {
  const root = path.resolve(process.cwd(), "..");
  const filePath = path.join(root, "data", "research", "company-benchmarks.json");
  const rows = existsSync(filePath) ? JSON.parse(readFileSync(filePath, "utf8")) : [];
  const top = rows.slice(0, 12);
  return (
    <main className="targetsPage">
      <section className="targetsHero">
        <div>
          <p className="eyebrow">Benchmarks</p>
          <h1>Release confidence benchmark corpus</h1>
          <p className="heroCopy">Guardian tracks 200 benchmark companies across AI, DevTools, and SaaS to understand where runtime complexity outruns validation depth.</p>
        </div>
        <div className="targetsSummaryGrid">
          <div className="targetsSummaryTile"><div><span>Companies</span><strong>{rows.length}</strong></div></div>
          <div className="targetsSummaryTile"><div><span>AI</span><strong>{rows.filter((item: any) => item.segment === "AI").length}</strong></div></div>
          <div className="targetsSummaryTile"><div><span>DevTools</span><strong>{rows.filter((item: any) => item.segment === "DEVTOOLS").length}</strong></div></div>
          <div className="targetsSummaryTile"><div><span>SaaS</span><strong>{rows.filter((item: any) => item.segment === "SAAS").length}</strong></div></div>
        </div>
      </section>
      <section className="dashboardSection">
        <div className="sectionHeader"><div><p className="eyebrow">Top Benchmarks</p><h2>Highest runtime complexity surfaces</h2></div></div>
        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead><tr><th>Company</th><th>Segment</th><th>Release Confidence</th><th>Runtime Complexity</th><th>Blind Spot Score</th><th>Confidence Gap</th></tr></thead>
            <tbody>
              {top.sort((a: any, b: any) => b.runtimeComplexityScore - a.runtimeComplexityScore).map((row: any) => (
                <tr key={row.id}>
                  <td><strong>{row.company}</strong><small>{row.technologyStack.join(", ")}</small></td>
                  <td>{row.segment}</td>
                  <td>{row.releaseConfidence}/100</td>
                  <td>{row.runtimeComplexityScore}/100</td>
                  <td>{row.blindSpotScore}/100</td>
                  <td>{row.confidenceGapIndex}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
