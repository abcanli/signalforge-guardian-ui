import Link from "next/link";

const offers = [
  {
    name: "Starter Pilot",
    price: "$99-$299",
    summary: "2 weeks • 1 project • weekly scans • report review"
  },
  {
    name: "Team Pilot",
    price: "$499-$999",
    summary: "4 weeks • 3 projects • CI/CD integration • Slack/GitHub summary"
  },
  {
    name: "Enterprise Pilot",
    price: "Custom",
    summary: "Custom scope • staging scans • policy profiles • security review"
  }
];

const demos = [
  "Healthy app → APPROVED",
  "Broken app → BLOCKED",
  "AI boundary app → REVIEW/BLOCKED"
];

export const metadata = {
  title: "Guardian Pilot Readiness",
  description: "Design partner and paid pilot program"
};

export default function PilotPage() {
  return (
    <main className="continuousPage">
      <section className="continuousHero">
        <div>
          <p className="eyebrow">Pilot Readiness</p>
          <h1>Package Guardian like a repeatable paid workflow</h1>
          <p className="heroCopy">
            We now have the materials to move from alpha curiosity into design-partner conversations, paid pilot offers, and a cleaner founder sales motion.
          </p>
          <div className="onboardingNote">
            <strong>What changes here</strong>
            <p>The product story becomes operational: target in, decision out, evidence attached, next steps clear, and rollout path defined.</p>
          </div>
        </div>
        <div className="continuousMiniGrid">
          <Metric label="Pilot Tiers" value="3" />
          <Metric label="Demo Paths" value="3" />
          <Metric label="Scope Modes" value="4" />
          <Metric label="Goal" value="Paid Usage" />
        </div>
      </section>

      <section className="dashboardSection">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Offers</p>
            <h2>Paid Pilot Ladder</h2>
          </div>
          <div className="pageTabs">
            <Link href="/alpha">Alpha</Link>
            <Link href="/onboarding">Onboarding</Link>
          </div>
        </div>
        <div className="offerGrid">
          {offers.map((offer) => (
            <div key={offer.name} className="offerCard">
              <span className="eyebrow">{offer.name}</span>
              <strong>{offer.price}</strong>
              <p>{offer.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="alphaGrid">
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Design Partner</p>
              <h2>Who qualifies</h2>
            </div>
          </div>
          <ul className="actionsList">
            <li>Ships weekly or faster with a meaningful staging or pre-production surface.</li>
            <li>Has a QA, security, DevOps, CTO, or founder stakeholder who can review Guardian output weekly.</li>
            <li>Cares about release confidence enough to operationalize evidence, not just collect findings.</li>
          </ul>
        </div>
        <div className="dashboardSection">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Demo Paths</p>
              <h2>What we show live</h2>
            </div>
          </div>
          <div className="alphaList">
            {demos.map((demo) => (
              <div key={demo} className="alphaListItemTall">
                <strong>{demo}</strong>
                <p>Each path explains what Guardian saw, what Striker pushed, what Defender accepted, why Judge decided, and what the user should do next.</p>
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
