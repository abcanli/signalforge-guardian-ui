import Link from "next/link";
import { loadContinuousDashboard } from "../continuous-data";

export const metadata = {
  title: "Guardian Trends",
  description: "Continuous validation trends"
};

export default function TrendsPage() {
  const data = loadContinuousDashboard();
  const grouped = groupTrends(data.trends);

  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Continuous Validation</p>
          <h1>Trends</h1>
          <p className="heroCopy">Release confidence, confidence gap, and blind-spot movement should be visible over time, not rediscovered during incident review.</p>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Trend Series" value={String(Object.keys(grouped).length)} />
          <Metric label="Average Blind Spot" value={`${data.analytics.averageBlindSpotScore ?? 0}/100`} />
          <Metric label="Average Release Confidence" value={`${data.analytics.averageReleaseConfidence ?? 0}/100`} />
          <Metric label="Average Gap" value={String(data.analytics.averageConfidenceGap ?? 0)} />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Signals</p>
            <h2>Project Trendlines</h2>
          </div>
          <div className="pageTabs">
            <Link href="/projects">Projects</Link>
            <Link href="/scans">Scans</Link>
            <Link href="/findings">Findings</Link>
            <Link href="/releases">Releases</Link>
          </div>
        </div>
        <div className="trendGrid">
          {Object.entries(grouped).map(([projectId, points]) => (
            <article key={projectId} className="coverageCard">
              <span className="coveragePill tested">{projectId}</span>
              <strong>{points.at(-1)?.releaseConfidence ?? 0}/100 release confidence</strong>
              <p>{points.length} historical points tracked across continuous validation triggers.</p>
              <div className="miniTrendList">
                {points.map((point) => (
                  <div key={`${projectId}-${point.timestamp}`} className="miniTrendRow">
                    <span>{new Date(point.timestamp).toLocaleDateString()}</span>
                    <strong>{point.releaseConfidence}</strong>
                    <small>gap {point.confidenceGap} • blind spot {point.blindSpotScore}</small>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function groupTrends(trends: any[]) {
  return trends.reduce<Record<string, any[]>>((acc, point) => {
    acc[point.projectId] = [...(acc[point.projectId] ?? []), point];
    return acc;
  }, {});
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
