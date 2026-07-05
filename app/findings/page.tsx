import Link from "next/link";
import { loadContinuousDashboard } from "../continuous-data";

export const metadata = {
  title: "Guardian Findings",
  description: "Continuous validation findings"
};

export default function FindingsPage() {
  const data = loadContinuousDashboard();
  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Continuous Validation</p>
          <h1>Findings</h1>
          <p className="heroCopy">Guardian keeps findings grouped across releases so teams can track what is still open, what is already reviewing, and what was fixed.</p>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Open" value={String(data.findings.filter((item: any) => item.status === "open").length)} />
          <Metric label="Reviewing" value={String(data.findings.filter((item: any) => item.status === "reviewing").length)} />
          <Metric label="Resolved" value={String(data.findings.filter((item: any) => item.status === "resolved").length)} />
          <Metric label="Projects Touched" value={String(new Set(data.findings.map((item: any) => item.projectId)).size)} />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Queue</p>
            <h2>Active Findings</h2>
          </div>
          <div className="pageTabs">
            <Link href="/projects">Projects</Link>
            <Link href="/scans">Scans</Link>
            <Link href="/releases">Releases</Link>
            <Link href="/trends">Trends</Link>
          </div>
        </div>
        <div className="findingStack">
          {data.findings.map((finding: any) => (
            <article key={finding.id} className="findingDrawer">
              <div className="drawerBody">
                <div className="findingTop">
                  <span className={`severity ${finding.severity}`}>{finding.severity}</span>
                  <span>{finding.category}</span>
                  <span>{finding.confidence} confidence</span>
                  <span>{finding.status}</span>
                </div>
                <h3>{finding.title}</h3>
                <p className="mutedText">{finding.summary}</p>
                <div className="infoBlock">
                  <h4>Recommended Action</h4>
                  <p>{finding.recommendedAction}</p>
                </div>
              </div>
            </article>
          ))}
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
