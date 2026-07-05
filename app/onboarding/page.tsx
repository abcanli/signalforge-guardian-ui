import Link from "next/link";

const steps = [
  "Add project",
  "Choose scan mode",
  "Select risk profile",
  "Add target URL or repository",
  "Optional credentials or staging",
  "Run Guardian",
  "Review deploy decision",
  "Add CI/CD"
];

const scopeModes = [
  {
    name: "PUBLIC_SAFE",
    summary: "Reachable public surface only with low request volume and strict scope discipline."
  },
  {
    name: "STANDARD",
    summary: "Owner-approved QA, security, API, and AI validation on staging or controlled environments."
  },
  {
    name: "EXTREME",
    summary: "Deeper auth, workflow, and security validation only on approved staging or fixtures."
  },
  {
    name: "EXTREME_AI",
    summary: "AI boundary, tool, memory, and RAG validation only with explicit approval."
  }
];

export const metadata = {
  title: "Guardian Onboarding",
  description: "Pilot onboarding flow"
};

export default function OnboardingPage() {
  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Pilot Onboarding</p>
          <h1>Move from first target to repeatable release validation</h1>
          <p className="heroCopy">
            Guardian onboarding should feel operational on day one: define the target, define the scope, run the scan, and immediately understand what the team can trust.
          </p>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Steps" value="8" />
          <Metric label="Scope Modes" value="4" />
          <Metric label="First Outcome" value="Deploy Decision" />
          <Metric label="Next Step" value="CI/CD Hook" />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Flow</p>
            <h2>Onboarding Sequence</h2>
          </div>
          <div className="pageTabs">
            <Link href="/alpha">Alpha</Link>
            <Link href="/pilot">Pilot Readiness</Link>
          </div>
        </div>
        <div className="onboardingStepGrid">
          {steps.map((step, index) => (
            <div key={step} className="onboardingStepCard">
              <span>{index + 1}</span>
              <strong>{step}</strong>
              <p>{step} keeps the pilot path lightweight enough for alpha users but structured enough for paid rollout.</p>
            </div>
          ))}
        </div>
      </section>

      <section className="alphaGrid">
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">What we need</p>
              <h2>Minimum onboarding inputs</h2>
            </div>
          </div>
          <ul className="actionsList">
            <li>One reachable project URL or repository.</li>
            <li>One clear release workflow or risk surface to validate.</li>
            <li>Optional staging credentials if deeper runtime coverage is needed.</li>
            <li>One person responsible for acting on Guardian’s report.</li>
          </ul>
        </div>
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Scope</p>
              <h2>Choose the right mode</h2>
            </div>
          </div>
          <div className="alphaList">
            {scopeModes.map((mode) => (
              <div key={mode.name} className="alphaListItemTall">
                <strong>{mode.name}</strong>
                <p>{mode.summary}</p>
              </div>
            ))}
          </div>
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
