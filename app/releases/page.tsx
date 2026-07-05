import Link from "next/link";
import { loadContinuousDashboard } from "../continuous-data";

export const metadata = {
  title: "Guardian Releases",
  description: "Continuous validation release history"
};

export default function ReleasesPage() {
  const data = loadContinuousDashboard();
  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Continuous Validation</p>
          <h1>Releases</h1>
          <p className="heroCopy">Guardian keeps a release ledger so teams can answer the only question that matters at deploy time: what did Guardian know before this release shipped?</p>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Releases" value={String(data.releases.length)} />
          <Metric label="Approved" value={String(data.releases.filter((item: any) => item.status === "approved").length)} />
          <Metric label="Review" value={String(data.releases.filter((item: any) => item.status === "review").length)} />
          <Metric label="Blocked/Incomplete" value={String(data.releases.filter((item: any) => item.status === "blocked" || item.status === "incomplete").length)} />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Ledger</p>
            <h2>Release Decisions</h2>
          </div>
          <div className="pageTabs">
            <Link href="/projects">Projects</Link>
            <Link href="/scans">Scans</Link>
            <Link href="/findings">Findings</Link>
            <Link href="/trends">Trends</Link>
          </div>
        </div>
        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead>
              <tr>
                <th>Release</th>
                <th>Project</th>
                <th>Environment</th>
                <th>Branch</th>
                <th>Commit</th>
                <th>Status</th>
                <th>Release Confidence</th>
                <th>Confidence Gap</th>
              </tr>
            </thead>
            <tbody>
              {data.releases.map((release: any) => (
                <tr key={release.id}>
                  <td>{new Date(release.createdAt).toLocaleDateString()}</td>
                  <td><strong>{release.projectId}</strong><small>{release.scanId}</small></td>
                  <td>{release.environment}</td>
                  <td>{release.branch}</td>
                  <td><code>{release.commitSha}</code></td>
                  <td><span className={`targetsBadge ${String(release.status === "approved" ? "approved" : release.status === "review" ? "review" : "blocked")}`}>{release.status}</span></td>
                  <td>{release.releaseConfidence}/100</td>
                  <td>{release.confidenceGap}</td>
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
