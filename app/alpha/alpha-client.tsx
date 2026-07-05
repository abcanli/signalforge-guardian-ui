"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const apiBase = process.env.NEXT_PUBLIC_GUARDIAN_API_URL ?? "http://localhost:8787";

type CountedLabel = { label: string; count: number };
type AlphaUserRecord = {
  id: string;
  name: string;
  role: string;
  companyType: string;
  useCase: string;
  status: string;
  reportReviewed: boolean;
  wouldUseInCICD: boolean;
  wouldPay: boolean;
  pricingSignal: string;
  topPain: string;
  notes: string;
};

type DesignPartnerCandidate = {
  alphaUserId: string;
  name: string;
  role: string;
  companyType: string;
  score: number;
  status: string;
  useCase: string;
  pricingSignal: string;
  topPain: string;
  rationale: string[];
};

type AlphaQuote = {
  alphaUserId: string;
  name: string;
  role: string;
  companyType: string;
  quote: string;
};

type AlphaSummary = {
  generatedAt: string | null;
  totals: {
    totalAlphaUsers: number;
    activatedUsers: number;
    scansCompleted: number;
    feedbackReceived: number;
    wouldUseWeekly: number;
    wouldUseInCICD: number;
    wouldPay: number;
    averageReportClarity: number;
    averageFindingUsefulness: number;
    averageTrustInDecision: number;
  };
  pmfSignals: {
    activationRate: number;
    feedbackRate: number;
    weeklyUseIntent: number;
    cicdIntent: number;
    paymentIntent: number;
    decisionTrustScore: number;
  };
  strongestQuotes: AlphaQuote[];
  topRequestedFeatures: CountedLabel[];
  topConfusingParts: CountedLabel[];
  usersByStatus: CountedLabel[];
  usersByRole: CountedLabel[];
  usersByCompanyType: CountedLabel[];
  designPartnerShortlist: DesignPartnerCandidate[];
  recommendedActions: string[];
  users: AlphaUserRecord[];
  feedback: Array<{ alphaUserId: string; scanTarget: string }>;
};

type FeedbackFormState = {
  alphaUserId: string;
  scanTarget: string;
  decision: string;
  reportClarity: number;
  trustInDecision: number;
  findingUsefulness: number;
  wouldUseWeekly: boolean;
  wouldUseInCICD: boolean;
  wouldPay: boolean;
  pricingSignal: string;
  confusingParts: string;
  requestedFeatures: string;
  quote: string;
};

const emptyState: FeedbackFormState = {
  alphaUserId: "",
  scanTarget: "",
  decision: "REVIEW",
  reportClarity: 4,
  trustInDecision: 4,
  findingUsefulness: 4,
  wouldUseWeekly: false,
  wouldUseInCICD: false,
  wouldPay: false,
  pricingSignal: "",
  confusingParts: "",
  requestedFeatures: "",
  quote: ""
};

export default function AlphaClient({ initialSummary }: { initialSummary: AlphaSummary }) {
  const [summary, setSummary] = useState<AlphaSummary>(initialSummary);
  const [form, setForm] = useState<FeedbackFormState>(() => buildInitialForm(initialSummary));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void refreshSummary();
  }, []);

  useEffect(() => {
    if (!form.alphaUserId && summary.users.length > 0) {
      setForm((current) => ({
        ...current,
        alphaUserId: summary.users[0]?.id ?? ""
      }));
    }
  }, [summary.users, form.alphaUserId]);

  const selectedUser = useMemo(
    () => summary.users.find((user) => user.id === form.alphaUserId),
    [summary.users, form.alphaUserId]
  );

  async function refreshSummary() {
    setIsRefreshing(true);
    try {
      const response = await fetch(`${apiBase}/api/alpha/summary`);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Alpha summary could not be loaded.");
      }
      setSummary(payload);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch(`${apiBase}/api/alpha/feedback`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          alphaUserId: form.alphaUserId,
          scanTarget: form.scanTarget,
          decision: form.decision,
          reportClarity: form.reportClarity,
          trustInDecision: form.trustInDecision,
          findingUsefulness: form.findingUsefulness,
          wouldUseWeekly: form.wouldUseWeekly,
          wouldUseInCICD: form.wouldUseInCICD,
          wouldPay: form.wouldPay,
          pricingSignal: form.pricingSignal,
          confusingParts: splitList(form.confusingParts),
          requestedFeatures: splitList(form.requestedFeatures),
          quote: form.quote
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Feedback could not be submitted.");
      }

      setSummary(payload.summary);
      setMessage("Alpha feedback saved. Dashboard, shortlist, and report artifacts were regenerated.");
      setForm((current) => ({
        ...emptyState,
        alphaUserId: current.alphaUserId || payload.summary.users[0]?.id || ""
      }));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="targetsPage">
      <section className="targetsHero">
        <div>
          <p className="eyebrow">Alpha Activation</p>
          <h1>Turn alpha interest into measurable product learning</h1>
          <p className="heroCopy">
            Guardian now tracks who activated, who trusted the deploy decision, who wants CI/CD, and who is closest to becoming a design partner.
          </p>
          <div className="onboardingNote">
            <strong>Current pulse</strong>
            <p>
              Decision trust is {summary.pmfSignals.decisionTrustScore}/100 across the current alpha cohort, with {summary.pmfSignals.activationRate}% activation
              and {summary.pmfSignals.feedbackRate}% structured feedback capture.
            </p>
          </div>
          <div className="alphaMetaRow">
            <span>{isRefreshing ? "Refreshing live alpha data..." : `Last generated ${formatGeneratedAt(summary.generatedAt)}`}</span>
          </div>
        </div>
        <div className="targetsSummaryGrid">
          <div className="targetsSummaryTile"><div><span>Alpha Users</span><strong>{summary.totals.totalAlphaUsers}</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Activated</span><strong>{summary.totals.activatedUsers}</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Weekly Use Intent</span><strong>{summary.pmfSignals.weeklyUseIntent}%</strong></div></div>
          <div className="targetsSummaryTile"><div><span>Decision Trust</span><strong>{summary.pmfSignals.decisionTrustScore}/100</strong></div></div>
        </div>
      </section>

      {message ? <div className="successBanner">{message}</div> : null}
      {error ? <div className="errorBanner">{error}</div> : null}

      <section className="alphaGrid">
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Feedback Collection</p>
              <h2>Capture live alpha feedback</h2>
            </div>
            <div className="pageTabs">
              <Link href="/onboarding">Onboarding</Link>
              <Link href="/pilot">Pilot Readiness</Link>
            </div>
          </div>
          <form className="alphaForm" onSubmit={handleSubmit}>
            <div className="alphaFormGrid">
              <label>
                Alpha user
                <select value={form.alphaUserId} onChange={(event) => setForm((current) => ({ ...current, alphaUserId: event.target.value }))}>
                  {summary.users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} - {user.role}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Scan target
                <input value={form.scanTarget} onChange={(event) => setForm((current) => ({ ...current, scanTarget: event.target.value }))} placeholder="staging-auth-gate" />
              </label>
              <label>
                Decision
                <select value={form.decision} onChange={(event) => setForm((current) => ({ ...current, decision: event.target.value }))}>
                  <option value="APPROVED">APPROVED</option>
                  <option value="APPROVED_WITH_LIMITED_EVIDENCE">APPROVED_WITH_LIMITED_EVIDENCE</option>
                  <option value="REVIEW">REVIEW</option>
                  <option value="BLOCKED">BLOCKED</option>
                  <option value="INCOMPLETE">INCOMPLETE</option>
                </select>
              </label>
              <label>
                Pricing signal
                <input value={form.pricingSignal} onChange={(event) => setForm((current) => ({ ...current, pricingSignal: event.target.value }))} placeholder="Team Pilot if CI/CD summaries are included" />
              </label>
            </div>

            <div className="alphaScoreGrid">
              <ScoreSelect label="Report clarity" value={form.reportClarity} onChange={(value) => setForm((current) => ({ ...current, reportClarity: value }))} />
              <ScoreSelect label="Trust in decision" value={form.trustInDecision} onChange={(value) => setForm((current) => ({ ...current, trustInDecision: value }))} />
              <ScoreSelect label="Finding usefulness" value={form.findingUsefulness} onChange={(value) => setForm((current) => ({ ...current, findingUsefulness: value }))} />
            </div>

            <div className="alphaToggleGrid">
              <Checkbox label="Would use weekly" checked={form.wouldUseWeekly} onChange={(checked) => setForm((current) => ({ ...current, wouldUseWeekly: checked }))} />
              <Checkbox label="Would use in CI/CD" checked={form.wouldUseInCICD} onChange={(checked) => setForm((current) => ({ ...current, wouldUseInCICD: checked }))} />
              <Checkbox label="Would pay" checked={form.wouldPay} onChange={(checked) => setForm((current) => ({ ...current, wouldPay: checked }))} />
            </div>

            <div className="alphaFormGrid">
              <label>
                Confusing parts
                <textarea
                  rows={4}
                  value={form.confusingParts}
                  onChange={(event) => setForm((current) => ({ ...current, confusingParts: event.target.value }))}
                  placeholder={"One item per line\nWorkflow coverage explanation\nDifference between evidence quality and confidence"}
                />
              </label>
              <label>
                Requested features
                <textarea
                  rows={4}
                  value={form.requestedFeatures}
                  onChange={(event) => setForm((current) => ({ ...current, requestedFeatures: event.target.value }))}
                  placeholder={"One item per line\nGitHub Action\nSlack summary\nAuth matrix"}
                />
              </label>
            </div>

            <label>
              Quote
              <textarea
                rows={4}
                value={form.quote}
                onChange={(event) => setForm((current) => ({ ...current, quote: event.target.value }))}
                placeholder="Guardian finally gave us a release answer instead of another pile of findings."
              />
            </label>

            {selectedUser ? (
              <div className="onboardingNote">
                <strong>{selectedUser.name}</strong>
                <p>{selectedUser.useCase}</p>
              </div>
            ) : null}

            <button className="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving feedback..." : "Submit feedback"}
            </button>
          </form>
        </div>

        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Signals</p>
              <h2>Activation Dashboard</h2>
            </div>
          </div>
          <div className="trendGrid">
            <Metric label="Scans Completed" value={String(summary.totals.scansCompleted)} />
            <Metric label="Feedback Received" value={String(summary.totals.feedbackReceived)} />
            <Metric label="CI/CD Intent" value={`${summary.pmfSignals.cicdIntent}%`} />
            <Metric label="Payment Intent" value={`${summary.pmfSignals.paymentIntent}%`} />
            <Metric label="Report Clarity" value={`${summary.totals.averageReportClarity}/5`} />
            <Metric label="Finding Usefulness" value={`${summary.totals.averageFindingUsefulness}/5`} />
          </div>
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Shortlist</p>
            <h2>Design Partner Candidates</h2>
          </div>
        </div>
        <div className="targetsTableWrap">
          <table className="targetsTable">
            <thead>
              <tr>
                <th>User</th>
                <th>Score</th>
                <th>Status</th>
                <th>Use Case</th>
                <th>Why pursue</th>
              </tr>
            </thead>
            <tbody>
              {summary.designPartnerShortlist.map((candidate) => (
                <tr key={candidate.alphaUserId}>
                  <td>
                    <strong>{candidate.name}</strong>
                    <small>{candidate.role}</small>
                    <small>{candidate.companyType}</small>
                  </td>
                  <td>{candidate.score}/100</td>
                  <td>{candidate.status}</td>
                  <td>{candidate.useCase}</td>
                  <td>{candidate.rationale.join("; ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="alphaGrid">
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Top Requests</p>
              <h2>What users keep asking for</h2>
            </div>
          </div>
          <div className="alphaList">
            {summary.topRequestedFeatures.map((item) => (
              <div key={item.label} className="alphaListItem">
                <strong>{item.label}</strong>
                <span>{item.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Friction</p>
              <h2>What still feels confusing</h2>
            </div>
          </div>
          <div className="alphaList">
            {summary.topConfusingParts.map((item) => (
              <div key={item.label} className="alphaListItem">
                <strong>{item.label}</strong>
                <span>{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="alphaGrid">
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Quotes</p>
              <h2>Strongest alpha reactions</h2>
            </div>
          </div>
          <div className="quoteStack">
            {summary.strongestQuotes.map((quote) => (
              <div className="quoteCard" key={`${quote.alphaUserId}-${quote.quote}`}>
                <p>"{quote.quote}"</p>
                <small>
                  {quote.name} | {quote.role} | {quote.companyType}
                </small>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Next Actions</p>
              <h2>What we should do next</h2>
            </div>
          </div>
          <ol className="actionsList">
            {summary.recommendedActions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}

function buildInitialForm(summary: AlphaSummary): FeedbackFormState {
  return {
    ...emptyState,
    alphaUserId: summary.users[0]?.id ?? ""
  };
}

function splitList(value: string): string[] {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatGeneratedAt(value: string | null): string {
  if (!value) return "just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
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

function ScoreSelect({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {[1, 2, 3, 4, 5].map((score) => (
          <option key={score} value={score}>
            {score}/5
          </option>
        ))}
      </select>
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="alphaCheckbox">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
