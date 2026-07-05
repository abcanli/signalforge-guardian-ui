import Link from "next/link";
import { loadContinuousDashboard } from "../continuous-data";

export const metadata = {
  title: "Guardian Scans",
  description: "Continuous validation scan history"
};

export default function ScansPage() {
  const data = loadContinuousDashboard();
  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Continuous Validation</p>
          <h1>Scans</h1>
          <p className="heroCopy">Push, pull request, deployment, schedule, and manual scans roll into one release-intelligence timeline.</p>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Total Scans" value={String(data.analytics.scans ?? 0)} />
          <Metric label="Completed" value={String(data.analytics.completedScans ?? 0)} />
          <Metric label="Open Findings" value={String(data.analytics.openFindings ?? 0)} />
          <Metric label="Avg Confidence Gap" value={String(data.analytics.averageConfidenceGap ?? 0)} />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">History</p>
            <h2>Scan Timeline</h2>
          </div>
          <div className="pageTabs">
            <Link href="/projects">Projects</Link>
            <Link href="/findings">Findings</Link>
            <Link href="/releases">Releases</Link>
            <Link href="/trends">Trends</Link>
          </div>
        </div>
        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead>
              <tr>
                <th>Started</th>
                <th>Project</th>
                <th>Trigger</th>
                <th>Decision</th>
                <th>Release Confidence</th>
                <th>Gap</th>
                <th>Findings</th>
                <th>Attack Families</th>
                <th>Reports</th>
              </tr>
            </thead>
            <tbody>
              {data.scans.map((scan: any) => (
                <tr key={scan.id}>
                  <td>{new Date(scan.startedAt).toLocaleDateString()}</td>
                  <td><strong>{scan.projectId}</strong><small>{scan.source}</small></td>
                  <td>{scan.trigger}</td>
                  <td><span className={`targetsBadge ${String(scan.recommendation ?? "").toLowerCase()}`}>{scan.recommendation}</span></td>
                  <td>{scan.releaseConfidence}/100</td>
                  <td>{scan.confidenceGap}</td>
                  <td>{scan.findingsCount}</td>
                  <td>{(scan.attackFamilyHistory ?? []).join(", ")}</td>
                  <td>
                    <div className="actionColumn">
                      {scan.artifacts?.reportHtml ? <a className="tableAction linkish" href={scan.artifacts.reportHtml} target="_blank" rel="noreferrer">HTML</a> : null}
                      {scan.artifacts?.summaryJson ? <a className="tableAction subtle" href={scan.artifacts.summaryJson} target="_blank" rel="noreferrer">Summary</a> : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="targetsSummaryTile">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
