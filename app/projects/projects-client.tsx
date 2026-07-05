"use client";

import Link from "next/link";
import { useState } from "react";

const apiBase = process.env.NEXT_PUBLIC_GUARDIAN_API_URL ?? "http://localhost:8787";

type DashboardData = {
  generatedAt: string | null;
  analytics: Record<string, number>;
  projects: any[];
};

export default function ProjectsClient({ initialData }: { initialData: DashboardData }) {
  const [data, setData] = useState(initialData);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [reportLinks, setReportLinks] = useState<Record<string, string | undefined>>({});

  async function runScan(projectId: string, trigger: "manual" | "deployment" = "manual") {
    setActiveProjectId(projectId);
    setMessage("");
    setError("");
    try {
      const response = await fetch(`${apiBase}/api/scan`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectId, trigger, source: `ui:${trigger}` })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Continuous scan could not be triggered.");
      }
      setReportLinks((value) => ({
        ...value,
        [projectId]: payload.scan?.artifacts?.reportHtml ?? payload.scan?.artifacts?.summaryJson
      }));
      setMessage(`${payload.scan.projectId} ${payload.scan.trigger} scan tamamlandi: ${payload.scan.recommendation}`);
      const refreshed = await fetch(`${apiBase}/api/projects`);
      const refreshedPayload = await refreshed.json();
      if (refreshed.ok) {
        setData((current) => ({
          ...current,
          generatedAt: refreshedPayload.generatedAt,
          analytics: refreshedPayload.analytics,
          projects: refreshedPayload.projects.map((project: any) => ({
            ...project,
            releaseConfidence: project.latestReleaseConfidence,
            confidenceGap: project.latestConfidenceGap,
            blindSpotScore: project.latestBlindSpotScore,
            recommendation: project.latestScan?.recommendation ?? "UNKNOWN"
          }))
        }));
      }
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : String(scanError));
    } finally {
      setActiveProjectId(null);
    }
  }

  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Continuous Validation</p>
          <h1>Projects</h1>
          <p className="heroCopy">Every project keeps its own release confidence, confidence gap, trigger profile, and latest deployment gate history.</p>
          <div className="onboardingNote">
            <strong>Project onboarding</strong>
            <p>Connect a repository or a staging URL, choose the expected environment, and let Guardian keep release confidence moving over time.</p>
          </div>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Projects" value={String(data.analytics.projects ?? 0)} />
          <Metric label="Organizations" value={String(data.analytics.organizations ?? 0)} />
          <Metric label="Scheduled" value={String(data.analytics.scheduledScans ?? 0)} />
          <Metric label="Avg Release Confidence" value={`${data.analytics.averageReleaseConfidence ?? 0}/100`} />
        </div>
      </section>

      {message ? <div className="successBanner">{message}</div> : null}
      {error ? <div className="errorBanner">{error}</div> : null}

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Portfolio</p>
            <h2>Project Inventory</h2>
          </div>
          <div className="pageTabs">
            <Link href="/scans">Scans</Link>
            <Link href="/findings">Findings</Link>
            <Link href="/releases">Releases</Link>
            <Link href="/trends">Trends</Link>
          </div>
        </div>
        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead>
              <tr>
                <th>Project</th>
                <th>Type</th>
                <th>Environment</th>
                <th>Triggers</th>
                <th>Release Confidence</th>
                <th>Confidence Gap</th>
                <th>Blind Spot</th>
                <th>Latest Decision</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.projects.map((project: any) => (
                <tr key={project.id}>
                  <td>
                    <strong>{project.name}</strong>
                    <small>{project.slug}</small>
                    {project.repository ? <small>{project.repository}</small> : null}
                  </td>
                  <td>{project.applicationType}</td>
                  <td>{project.environment}</td>
                  <td>{(project.triggerModes ?? []).join(", ")}</td>
                  <td>{project.releaseConfidence}/100</td>
                  <td>{project.confidenceGap}</td>
                  <td>{project.blindSpotScore}</td>
                  <td>
                    <span className={`targetsBadge ${String(project.recommendation ?? "").toLowerCase()}`}>{project.recommendation}</span>
                  </td>
                  <td>
                    <div className="actionColumn">
                      <button className="tableAction" type="button" disabled={activeProjectId === project.id} onClick={() => runScan(project.id, "manual")}>
                        {activeProjectId === project.id ? "Running..." : "Run Scan"}
                      </button>
                      <button className="tableAction subtle" type="button" disabled={activeProjectId === project.id} onClick={() => runScan(project.id, "deployment")}>
                        Deploy Gate
                      </button>
                      {reportLinks[project.id] ? (
                        <a className="tableAction linkish" href={reportLinks[project.id]} target="_blank" rel="noreferrer">
                          View Report
                        </a>
                      ) : null}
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
