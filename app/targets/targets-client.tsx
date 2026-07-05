"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { CheckCircle2, Filter, Mail, ShieldCheck, Sparkles, Users } from "lucide-react";

interface TargetRow {
  id: string;
  company: string;
  website: string;
  domain: string;
  category: string;
  categoryLabel: string;
  fundingStage: string;
  status: string;
  statusLabel: string;
  lastScan: string | null;
  lastOutreach: string | null;
  priorityScore: number;
  reply: boolean;
  alphaInterest: boolean;
  designPartner: boolean;
  designPartnerScore: number;
  scan?: {
    recommendation?: string;
    decisionConfidence?: string;
    findings?: number;
    coverageScore?: number;
    decisionNarrative?: string;
  } | null;
}

interface DashboardData {
  generatedAt: string | null;
  analytics: Record<string, number>;
  rows: TargetRow[];
}

type FilterState = {
  repliedOnly: boolean;
  highPriorityOnly: boolean;
  aiBuildersOnly: boolean;
  fundedOnly: boolean;
};

export default function TargetsClient({ initialData }: { initialData: DashboardData }) {
  const [filters, setFilters] = useState<FilterState>({
    repliedOnly: false,
    highPriorityOnly: false,
    aiBuildersOnly: false,
    fundedOnly: false
  });

  const rows = useMemo(() => {
    return initialData.rows.filter((row) => {
      if (filters.repliedOnly && !row.reply) return false;
      if (filters.highPriorityOnly && row.priorityScore < 70) return false;
      if (filters.aiBuildersOnly && row.category !== "AI_BUILDERS") return false;
      if (filters.fundedOnly && !["SEED", "SERIES_A", "SERIES_B", "SERIES_C", "GROWTH", "LATE_STAGE", "SERIESB_PLUS"].includes(String(row.fundingStage ?? "").toUpperCase())) return false;
      return true;
    });
  }, [filters, initialData.rows]);

  return (
    <main className="targetsPage">
      <section className="targetsHero">
        <div>
          <p className="eyebrow">Target Intelligence</p>
          <h1>CRM-style Guardian outreach dashboard</h1>
          <p className="heroCopy">
            Track prioritized companies, review lightweight public-surface validations, and move the right teams from scan to reply to design partner.
          </p>
        </div>
        <div className="targetsSummaryGrid">
          <SummaryTile label="Tracked" value={String(initialData.analytics.totalTargets ?? 0)} icon={<Users size={18} />} />
          <SummaryTile label="Scanned" value={String(initialData.analytics.companiesScanned ?? 0)} icon={<ShieldCheck size={18} />} />
          <SummaryTile label="Reports Sent" value={String(initialData.analytics.reportsSent ?? 0)} icon={<Mail size={18} />} />
          <SummaryTile label="Design Partners" value={String(initialData.analytics.designPartners ?? 0)} icon={<Sparkles size={18} />} />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Filters</p>
            <h2>Targets</h2>
          </div>
          <Filter size={18} />
        </div>
        <div className="targetsFilters">
          <FilterChip label="Only Replied" active={filters.repliedOnly} onClick={() => setFilters((value) => ({ ...value, repliedOnly: !value.repliedOnly }))} />
          <FilterChip label="Only High Priority" active={filters.highPriorityOnly} onClick={() => setFilters((value) => ({ ...value, highPriorityOnly: !value.highPriorityOnly }))} />
          <FilterChip label="Only AI Builders" active={filters.aiBuildersOnly} onClick={() => setFilters((value) => ({ ...value, aiBuildersOnly: !value.aiBuildersOnly }))} />
          <FilterChip label="Only Funded Companies" active={filters.fundedOnly} onClick={() => setFilters((value) => ({ ...value, fundedOnly: !value.fundedOnly }))} />
        </div>

        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead>
              <tr>
                <th>Company</th>
                <th>Category</th>
                <th>Funding</th>
                <th>Status</th>
                <th>Last Scan</th>
                <th>Reply</th>
                <th>Alpha Interest</th>
                <th>Design Partner Score</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.company}</strong>
                    <small>{row.domain}</small>
                    {row.scan?.recommendation ? <span className={`targetsBadge ${badgeClass(row.scan.recommendation)}`}>{row.scan.recommendation}</span> : null}
                  </td>
                  <td>{row.categoryLabel}</td>
                  <td>{row.fundingStage ?? "UNKNOWN"}</td>
                  <td>{row.statusLabel}</td>
                  <td>{row.lastScan ? new Date(row.lastScan).toLocaleDateString() : "—"}</td>
                  <td>{row.reply ? <CheckCircle2 size={16} /> : "—"}</td>
                  <td>{row.alphaInterest ? <CheckCircle2 size={16} /> : "—"}</td>
                  <td>{row.designPartnerScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function SummaryTile({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return (
    <div className="targetsSummaryTile">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      {icon}
    </div>
  );
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button className={`filterChip ${active ? "active" : ""}`} type="button" onClick={onClick}>
      {label}
    </button>
  );
}

function badgeClass(value: string) {
  switch (value.toUpperCase()) {
    case "APPROVED":
      return "approved";
    case "REVIEW":
      return "review";
    case "BLOCKED":
      return "blocked";
    default:
      return "pending";
  }
}
