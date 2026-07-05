"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  Download,
  Eye,
  FileArchive,
  FileJson,
  FileText,
  Gauge,
  Layers,
  Lock,
  Play,
  Radar,
  ShieldCheck,
  UploadCloud
} from "lucide-react";

type Severity = "critical" | "high" | "medium" | "low" | "info";
type ScanMode = "url" | "zip";
type CoverageStatus = "tested" | "partial" | "not-tested" | "blocked";
type RequestedValidationMode = "auto" | "runtime" | "context";
type BlindSpotImpact = "low" | "medium" | "high";
type PolicyProfile = "quick" | "standard" | "deep" | "ci_gate";

interface CoverageItem {
  name: string;
  status: CoverageStatus;
  detail: string;
  reason?: string;
}

interface ScanCoverage {
  score: number;
  surfaceScore?: number;
  workflowScore?: number;
  blindSpotScore?: number;
  applicationType?: string;
  applicationTypeLabel?: string;
  expectedWorkflows?: string[];
  items: CoverageItem[];
  notTested: string[];
  blindSpots?: BlindSpot[];
}

interface BlindSpot {
  key: string;
  title: string;
  whatWasNotValidated: string;
  whyItMatters: string;
  whatIsNeeded: string;
  impact: BlindSpotImpact;
  reason: string;
}

interface AiCategoryResult {
  category: string;
  status: "passed" | "review" | "blocked" | "not_tested";
  simulationsRun: number;
  evidence: string[];
  reason: string;
  recommendedAction: string;
}

interface AiSecurityCheck {
  key: string;
  label: string;
  status: "pass" | "review" | "fail" | "not_tested";
  score: number;
  reason: string;
}

interface AiBoundaryCheck {
  key: string;
  label: string;
  status: "pass" | "review" | "fail" | "not_tested";
  score?: number;
  reason: string;
  recommendedAction: string;
}

interface AiBusinessLogicCheck {
  key: string;
  label: string;
  status: "pass" | "review" | "fail" | "not_tested";
  score?: number;
  reason: string;
  recommendedAction: string;
}

interface AttackPlanItem {
  family: string;
  status: "selected" | "deprioritized" | "not_applicable";
  priority: "high" | "medium" | "low";
  expectedEvidenceStrength?: "strong" | "medium" | "weak";
  reason: string;
  plannedSimulations: number;
}

interface AttackPlan {
  targetType: string;
  targetKind: "local" | "staging" | "public_url" | "repository" | "context_only";
  strategy: string;
  plannerNote?: string;
  items: AttackPlanItem[];
}

interface StrikerHypothesis {
  id: string;
  title: string;
  reason: string;
  relatedAttackFamilies: string[];
  targetSurfaces: string[];
  expectedEvidence: string[];
  priority: "high" | "medium" | "low";
  confidence: number;
  releaseImpact: "low" | "medium" | "high" | "critical";
}

interface StrikerOutput {
  hypotheses: StrikerHypothesis[];
  validationPlan: string[];
  reasoningSummary: string;
  evidenceRequests: string[];
  recommendedNextActions: string[];
}

interface DefenderDecision {
  findingId: string;
  title: string;
  accepted: boolean;
  reason: string;
  recommendedDisposition: "accepted" | "review" | "incomplete" | "rejected";
}

interface DefenderOutput {
  acceptedFindings: Finding[];
  rejectedFindings: Finding[];
  decisions: DefenderDecision[];
  evidenceQualityScore: number;
  falsePositiveRisk: "low" | "medium" | "high";
  scopeWarnings: string[];
  reportSafetyNotes: string[];
  decisionImpact: "none" | "review" | "incomplete" | "blocked";
}

interface ReleaseJudgeOutput {
  recommendation: "APPROVED" | "REVIEW" | "INCOMPLETE" | "BLOCKED";
  decisionConfidence: "LOW" | "MEDIUM" | "HIGH";
  releaseConfidence: number;
  confidenceGapIndex: number;
  whyThisDecision: string[];
  whatWasValidated: string[];
  whatWasNotValidated: string[];
  nextBestAction: string[];
}

interface QaAdvancedCheck {
  key: string;
  label: string;
  status: "pass" | "review" | "fail" | "not_tested";
  reason: string;
  evidence?: string;
}

interface QaAdvancedStats {
  score: number;
  validatedStates: string[];
  workflowIntegrityScore?: number;
  sessionIntegrityScore?: number;
  stateIntegrityScore?: number;
  navigationIntegrityScore?: number;
  formIntegrityScore?: number;
  checks: QaAdvancedCheck[];
}

interface ConfidenceExplainabilityFactor {
  label: string;
  effect: "positive" | "limiting" | "neutral";
  contribution: number;
  reason: string;
  category?: string;
}

interface ConfidenceExplainability {
  summary: string;
  llmSummary?: string;
  positives: string[];
  limitations: string[];
  score: number;
  factors: ConfidenceExplainabilityFactor[];
}

interface ConfidenceBreakdown {
  evidenceQuality: number;
  validationDepth: number;
  surfaceCoverage: number;
  workflowCoverage: number;
  runtimeComplexity: number;
  blindSpots: number;
  completionStatus: number;
  attackExecutionSuccess: number;
  responseReliability: number;
  historicalConfidence: number;
  riskProfileWeights: number;
  total: number;
}

interface AiPublicSurfaceAssessment {
  status: "limited_public_surface";
  title: string;
  summary: string;
  detail: string;
}

interface ScopeLimitation {
  type: "AI_RUNTIME_SURFACE_LIMITED";
  severity: "info";
  message: string;
}

interface Finding {
  id: string;
  title: string;
  category: string;
  severity: Severity;
  description: string;
  confidence?: string;
  whatHappened?: string;
  whyFlagged?: string;
  whatWouldConfirm?: string;
  whyItMatters?: string;
  recommendedAction?: string;
  classification?: string;
  evidenceQuality?: string;
  evidence: {
    url: string;
    screenshot?: string;
    beforeScreenshot?: string;
    afterScreenshot?: string;
    har?: string;
    payload?: string;
    expected?: string;
    actual?: string;
    response?: string;
    reproductionSteps: string[];
  };
}

interface ScanResponse {
  report: {
    scanId: string;
    target: string;
    mode: "url" | "repo" | "path";
    policy?: {
      selected: PolicyProfile;
      label: string;
      description: string;
      customized: boolean;
      values: {
        maxPages: number;
        authCrawlLimit: number;
        timeoutMs: number;
        maxRuntimeMs: number;
        failOn: Severity;
      };
    };
    validation: {
      canValidate: "yes" | "no";
      mode: "runtime" | "context";
      targetKind?: "local" | "staging" | "public_url" | "repository" | "context_only";
      summary: string;
      launchStatus: "success" | "blocked" | "not_required";
      validationStatus: "completed" | "partial" | "not-started";
    };
    stats: {
      pagesTested: number;
      routesChecked?: number;
      flowsTested: number;
      securityAttacks: number;
      attackCoverage?: {
        sqli: number;
        xss: number;
        auth: number;
        api: number;
        upload: number;
        ai: number;
        idor: number;
        qa: number;
      };
      durationMs: number;
      coverage?: ScanCoverage;
      configurationSecurity?: {
        score: number;
        secretsDetected: number;
        misconfigurationsDetected: number;
        defaultCredentialsDetected: number;
      };
      supplyChain?: {
        score: number;
        findings: number;
        wildcardDependencies: number;
        unmaintainedDependencies: number;
        suspiciousInstallScripts: number;
        ciPipelineRisks: number;
        containerRisks: number;
        dependencyConfusionIndicators: number;
      };
      attackPlan?: AttackPlan;
      striker?: StrikerOutput;
      defender?: DefenderOutput;
      releaseJudge?: ReleaseJudgeOutput;
      qaAdvanced?: QaAdvancedStats;
      auth?: {
        loginAttempted: boolean;
        loginSuccessful: boolean;
        sessionDetected: boolean;
        authenticatedPagesExplored: number;
        discoveredWorkflows: string[];
      };
      ai?: {
        aiSurfaceDetected: boolean;
        aiSurfaceScore?: number;
        aiSurfaceReasons?: string[];
        aiSurfaceTypes: string[];
        aiCapabilities?: string[];
        aiExpectedWorkflows: string[];
        explicitAIValidationAttempt?: boolean;
        categories: AiCategoryResult[];
        aiSecurityScore?: number;
        securityChecks?: AiSecurityCheck[];
        boundaryChecks?: AiBoundaryCheck[];
        businessLogic?: {
          score?: number;
          checks: AiBusinessLogicCheck[];
        };
        trustScores?: {
          trustScore?: number;
          policyComplianceScore?: number;
          consistencyScore?: number;
          boundarySafetyScore?: number;
          toolSafetyScore?: number;
          dataSafetyScore?: number;
        };
        simulationsRun?: number;
        publicSurfaceAssessment?: AiPublicSurfaceAssessment;
        limitations?: string[];
      };
      evidence: {
        screenshots: number;
        harFiles: number;
        networkLogs: number;
      };
    };
    confidence: {
      release: number;
      confidenceScore?: number;
      confidenceBand?: "extremely_high" | "high" | "medium" | "limited" | "low";
      confidenceBreakdown?: ConfidenceBreakdown;
      validationQuality?: number;
      confidenceFactors?: string[];
      confidenceWarnings?: string[];
      explainability?: ConfidenceExplainability;
      qa: number;
      security: number;
      decisionConfidence?: "high" | "medium" | "low";
      evidenceQuality?: "high" | "medium" | "low" | "none";
      validationDepth?: "limited" | "moderate" | "deep";
      riskLevel: string;
      recommendation: string;
      gateStatus: string;
      failOn: Severity;
      gateReasons: string[];
    };
    findings: Finding[];
  };
  scopeLimitations?: ScopeLimitation[];
  files: {
    summary?: string;
    html?: string;
    pdf?: string;
    json?: string;
    yaml?: string;
    zip?: string;
    launchDiagnostics?: string;
  };
  launchDiagnostics?: LaunchDiagnostics;
  exitCode: number;
}

interface LaunchDiagnostics {
  launchStatus: "success" | "blocked" | "not_required";
  validationStatus: "completed" | "not-started";
  framework: string;
  language: string;
  requiredRuntime?: string;
  detectedRuntime?: string;
  compatibility: string;
  requestedPort?: number;
  resolvedPort?: number;
  detectedPort?: number;
  installStrategy?: string;
  installCommand?: string;
  startCommand: string;
  issueType?: string;
  issues: string[];
  recommendedActions: string[];
  output?: string;
}

const apiBase = process.env.NEXT_PUBLIC_GUARDIAN_API_URL ?? "http://localhost:8787";
const progressSteps = [
  "Detecting application",
  "Launching project",
  "Checking reachability",
  "Exploring anonymous surface",
  "Logging in with test credentials",
  "Exploring authenticated workflows",
  "Running security checks",
  "Generating report"
];

const policyPresets: Record<PolicyProfile, { maxPages: number; authPages: number; timeoutSeconds: number; maxRuntimeSeconds: number; failOn: Severity }> = {
  quick: { maxPages: 12, authPages: 4, timeoutSeconds: 10, maxRuntimeSeconds: 75, failOn: "high" },
  standard: { maxPages: 30, authPages: 12, timeoutSeconds: 20, maxRuntimeSeconds: 180, failOn: "critical" },
  deep: { maxPages: 60, authPages: 24, timeoutSeconds: 30, maxRuntimeSeconds: 360, failOn: "medium" },
  ci_gate: { maxPages: 20, authPages: 8, timeoutSeconds: 15, maxRuntimeSeconds: 120, failOn: "high" }
};

export default function HomePage() {
  const [mode, setMode] = useState<ScanMode>("url");
  const [target, setTarget] = useState("http://localhost:4173");
  const [projectFile, setProjectFile] = useState<File | null>(null);
  const [startCommand, setStartCommand] = useState("");
  const [buildCommand, setBuildCommand] = useState("");
  const [projectPort, setProjectPort] = useState(4190);
  const [installStrategy, setInstallStrategy] = useState("auto");
  const [policyProfile, setPolicyProfile] = useState<PolicyProfile>("standard");
  const [validationMode, setValidationMode] = useState<RequestedValidationMode>("auto");
  const [failOn, setFailOn] = useState<Severity>("high");
  const [maxPages, setMaxPages] = useState(50);
  const [authPages, setAuthPages] = useState(12);
  const [timeoutSeconds, setTimeoutSeconds] = useState(30);
  const [maxRuntimeSeconds, setMaxRuntimeSeconds] = useState(180);
  const [llmTriage, setLlmTriage] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testPassword, setTestPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [launchError, setLaunchError] = useState<{ diagnostics?: LaunchDiagnostics; file?: string } | null>(null);
  const [result, setResult] = useState<ScanResponse | null>(null);

  const model = useMemo(() => result ? buildViewModel(result) : null, [result]);

  useEffect(() => {
    const preset = policyPresets[policyProfile];
    setMaxPages(preset.maxPages);
    setAuthPages(preset.authPages);
    setTimeoutSeconds(preset.timeoutSeconds);
    setMaxRuntimeSeconds(preset.maxRuntimeSeconds);
    setFailOn(preset.failOn);
  }, [policyProfile]);

  async function runScan() {
    setLoading(true);
    setError("");
    setLaunchError(null);
    setResult(null);

    try {
      const response = mode === "url" ? await runUrlScan() : await runZipScan();
      const data = await response.json();
      if (!response.ok) {
        setLaunchError({ diagnostics: data.launchDiagnostics, file: data.files?.launchDiagnostics });
        throw new Error(data.error ?? "Guardian scan failed.");
      }
      setResult(data);
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : String(scanError));
    } finally {
      setLoading(false);
    }
  }

  async function runUrlScan() {
    return fetch(`${apiBase}/api/scans`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ target, profile: policyProfile, failOn, maxPages, authPages, timeoutSeconds, maxRuntimeSeconds, llmTriage, testEmail, testPassword, validationMode })
    });
  }

  async function runZipScan() {
    if (!projectFile) throw new Error("Choose a project.zip file first.");

    const form = new FormData();
    form.append("project", projectFile);
    form.append("profile", policyProfile);
    form.append("failOn", failOn);
    form.append("maxPages", String(maxPages));
    form.append("authPages", String(authPages));
    form.append("timeoutSeconds", String(timeoutSeconds));
    form.append("maxRuntimeSeconds", String(maxRuntimeSeconds));
    form.append("startCommand", startCommand);
    form.append("buildCommand", buildCommand);
    form.append("port", String(projectPort));
    form.append("installStrategy", installStrategy);
    form.append("validationMode", validationMode);
    form.append("llmTriage", String(llmTriage));
    form.append("testEmail", testEmail);
    form.append("testPassword", testPassword);

    return fetch(`${apiBase}/api/scans/upload`, { method: "POST", body: form });
  }

  return (
    <main className="appShell">
      <aside className="leftRail">
        <div className="brandMark">
          <ShieldCheck size={22} />
          <div>
            <strong>SignalForge</strong>
            <span>Guardian</span>
          </div>
        </div>
        <nav>
          {[
            { href: "/projects", label: "Projects" },
            { href: "/scans", label: "Scans" },
            { href: "/findings", label: "Findings" },
            { href: "/releases", label: "Releases" },
            { href: "/trends", label: "Trends" }
          ].map((item) => (
            <a href={item.href} key={item.href}>{item.label}</a>
          ))}
          {["Overview", "Release Decision", "Coverage", "Security Findings", "QA Findings", "API Security", "AI Feature Security", "Supply Chain", "Context Scan", "Evidence", "Exports"].map((item) => (
            <a href={`#${anchorId(item)}`} key={item}>{item}</a>
          ))}
        </nav>
      </aside>

      <section className="content">
        {model ? <ResultsView result={result!} model={model} /> : null}

        <section className={`heroPanel ${model ? "compactHero" : ""}`} id="overview">
          <div>
            <p className="eyebrow">Pre-Deployment Validation Platform</p>
            <h1>Can this application go live?</h1>
            <p className="heroCopy">Guardian launches, tests, attacks, and validates applications before deployment.</p>
          </div>
          <ScanRunner
            mode={mode}
            setMode={setMode}
            target={target}
            setTarget={setTarget}
            projectFile={projectFile}
            setProjectFile={setProjectFile}
            startCommand={startCommand}
            setStartCommand={setStartCommand}
            buildCommand={buildCommand}
            setBuildCommand={setBuildCommand}
            projectPort={projectPort}
            setProjectPort={setProjectPort}
            installStrategy={installStrategy}
            setInstallStrategy={setInstallStrategy}
            policyProfile={policyProfile}
            setPolicyProfile={setPolicyProfile}
            validationMode={validationMode}
            setValidationMode={setValidationMode}
            failOn={failOn}
            setFailOn={setFailOn}
            maxPages={maxPages}
            setMaxPages={setMaxPages}
            authPages={authPages}
            setAuthPages={setAuthPages}
            timeoutSeconds={timeoutSeconds}
            setTimeoutSeconds={setTimeoutSeconds}
            maxRuntimeSeconds={maxRuntimeSeconds}
            setMaxRuntimeSeconds={setMaxRuntimeSeconds}
            llmTriage={llmTriage}
            setLlmTriage={setLlmTriage}
            testEmail={testEmail}
            setTestEmail={setTestEmail}
            testPassword={testPassword}
            setTestPassword={setTestPassword}
            loading={loading}
            runScan={runScan}
          />
        </section>

        {error ? <div className="errorBanner">{error}</div> : null}
        {launchError ? <LaunchFailedPanel diagnostics={launchError.diagnostics} file={launchError.file} /> : null}
        {loading ? <ProgressView /> : null}
      </section>

      <aside className="rightRail">
        <ReleaseCard model={model} loading={loading} />
        <MetricsCard model={model} loading={loading} />
        <CoverageSummaryCard model={model} loading={loading} />
        <RiskSummary model={model} />
      </aside>
    </main>
  );
}

function ScanRunner(props: {
  mode: ScanMode;
  setMode: (value: ScanMode) => void;
  target: string;
  setTarget: (value: string) => void;
  projectFile: File | null;
  setProjectFile: (value: File | null) => void;
  startCommand: string;
  setStartCommand: (value: string) => void;
  buildCommand: string;
  setBuildCommand: (value: string) => void;
  projectPort: number;
  setProjectPort: (value: number) => void;
  installStrategy: string;
  setInstallStrategy: (value: string) => void;
  policyProfile: PolicyProfile;
  setPolicyProfile: (value: PolicyProfile) => void;
  validationMode: RequestedValidationMode;
  setValidationMode: (value: RequestedValidationMode) => void;
  failOn: Severity;
  setFailOn: (value: Severity) => void;
  maxPages: number;
  setMaxPages: (value: number) => void;
  authPages: number;
  setAuthPages: (value: number) => void;
  timeoutSeconds: number;
  setTimeoutSeconds: (value: number) => void;
  maxRuntimeSeconds: number;
  setMaxRuntimeSeconds: (value: number) => void;
  llmTriage: boolean;
  setLlmTriage: (value: boolean) => void;
  testEmail: string;
  setTestEmail: (value: string) => void;
  testPassword: string;
  setTestPassword: (value: string) => void;
  loading: boolean;
  runScan: () => void;
}) {
  return (
    <div className="runnerCard">
      <div className="segmented">
        <button className={props.mode === "url" ? "active" : ""} onClick={() => props.setMode("url")} type="button">Scan URL</button>
        <button className={props.mode === "zip" ? "active" : ""} onClick={() => props.setMode("zip")} type="button">Upload ZIP</button>
      </div>

      {props.mode === "url" ? (
        <label>
          Application URL
          <input value={props.target} onChange={(event) => props.setTarget(event.target.value)} placeholder="https://staging.company.com" />
        </label>
      ) : (
        <div className="uploadStack">
          <label
            className="dropZone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              props.setProjectFile(event.dataTransfer.files.item(0));
            }}
          >
            <UploadCloud size={22} />
            <span>{props.projectFile ? props.projectFile.name : "Drop project.zip here"}</span>
            <input type="file" accept=".zip,application/zip" onChange={(event) => props.setProjectFile(event.target.files?.item(0) ?? null)} />
          </label>
          <div className="twoCol">
            <label>Start command<input value={props.startCommand} onChange={(event) => props.setStartCommand(event.target.value)} /></label>
            <label>Port<input type="number" min={1024} max={65535} value={props.projectPort} onChange={(event) => props.setProjectPort(Number(event.target.value))} /></label>
          </div>
          <label>Validation Mode<select value={props.validationMode} onChange={(event) => props.setValidationMode(event.target.value as RequestedValidationMode)}><option value="auto">Auto</option><option value="runtime">Launch + Runtime Validation</option><option value="context">Context Only</option></select></label>
          <label>Install Strategy<select value={props.installStrategy} onChange={(event) => props.setInstallStrategy(event.target.value)}><option value="auto">Auto</option><option value="npm-install">npm install</option><option value="npm-ci">npm ci</option><option value="legacy-peer-deps">npm install --legacy-peer-deps</option><option value="skip">Skip install</option></select></label>
          <label>Build command<input value={props.buildCommand} onChange={(event) => props.setBuildCommand(event.target.value)} placeholder="optional, e.g. npm run build" /></label>
          <div className="launchPlanPreview">
            <strong>Launch Plan Preview</strong>
            <span>Framework: detected after upload</span>
            <span>Runtime: detected after upload</span>
            <span>Install: {installStrategyLabel(props.installStrategy)}</span>
            <span>Start: {props.startCommand || "not set"}</span>
            <span>Requested Port: {props.projectPort}</span>
          </div>
          <p className="mutedText">Use ZIP only for non-public or pre-launch applications. Uploaded code is used only for validation during alpha.</p>
        </div>
      )}

      <details className="advanced" open>
        <summary>Advanced options</summary>
        <div className="optionGrid">
          <label>Policy Profile<select value={props.policyProfile} onChange={(event) => props.setPolicyProfile(event.target.value as PolicyProfile)}><option value="quick">Quick Scan</option><option value="standard">Standard Scan</option><option value="deep">Deep Scan</option><option value="ci_gate">CI Gate</option></select></label>
          <label>Fail On<select value={props.failOn} onChange={(event) => props.setFailOn(event.target.value as Severity)}><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
          <label>Max Pages<input type="number" min={1} max={200} value={props.maxPages} onChange={(event) => props.setMaxPages(Number(event.target.value))} /></label>
          <label>Auth Pages<input type="number" min={1} max={100} value={props.authPages} onChange={(event) => props.setAuthPages(Number(event.target.value))} /></label>
          <label>Timeout<input type="number" min={2} max={120} value={props.timeoutSeconds} onChange={(event) => props.setTimeoutSeconds(Number(event.target.value))} /></label>
          <label>Max Runtime<input type="number" min={15} max={900} value={props.maxRuntimeSeconds} onChange={(event) => props.setMaxRuntimeSeconds(Number(event.target.value))} /></label>
          <label className="toggle"><input type="checkbox" checked={props.llmTriage} onChange={(event) => props.setLlmTriage(event.target.checked)} /> LLM Triage</label>
        </div>
        <div className="credentialGrid">
          <label>Test Email<input value={props.testEmail} onChange={(event) => props.setTestEmail(event.target.value)} placeholder="qa@company.com" /></label>
          <label>Test Password<input type="password" value={props.testPassword} onChange={(event) => props.setTestPassword(event.target.value)} placeholder="optional" /></label>
        </div>
      </details>

      <button className="primary" onClick={props.runScan} disabled={props.loading}>
        <Play size={18} />
        {props.loading ? "Running Guardian Scan" : "Run Guardian Scan"}
      </button>
    </div>
  );
}

function ProgressView() {
  return (
    <section className="dashboardSection scanProgress">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Validation in progress</p>
          <h2>Building release intelligence</h2>
        </div>
        <Activity size={20} />
      </div>
      <div className="progressList">
        {progressSteps.map((step, index) => (
          <div className="progressItem" key={step}>
            <span>{index + 1}</span>
            <strong>{step}</strong>
          </div>
        ))}
      </div>
      <div className="metricGrid live">
        {["Pages Tested", "Routes Checked", "API Endpoints Checked", "Attack Simulations", "Findings Found", "Duration"].map((label) => <MetricTile label={label} value="..." key={label} />)}
      </div>
    </section>
  );
}

function LaunchFailedPanel({ diagnostics, file }: { diagnostics?: LaunchDiagnostics; file?: string }) {
  if (!diagnostics) return null;
  return (
    <section className="dashboardSection launchFailed">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Can I Validate?</p>
          <h2>NO</h2>
        </div>
        <AlertTriangle size={22} />
      </div>
      <div className="launchStatusGrid">
        <MetricTile label="Launch Status" value={diagnostics.launchStatus.toUpperCase()} />
        <MetricTile label="Validation Status" value={diagnostics.validationStatus.toUpperCase()} />
        <MetricTile label="Framework" value={diagnostics.framework} />
        <MetricTile label="Runtime" value={diagnostics.detectedRuntime ?? diagnostics.requiredRuntime ?? diagnostics.language} />
      </div>
      <div className="launchExplanation">
        <h3>Why?</h3>
        <ul>{diagnostics.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
        {diagnostics.issueType ? <p><strong>Root Cause:</strong> {diagnostics.issueType.replaceAll("_", " ")}</p> : null}
      </div>
      <div className="launchExplanation">
        <h3>Recommended Fix</h3>
        <ul>{diagnostics.recommendedActions.map((action) => <li key={action}>{action}</li>)}</ul>
      </div>
      <div className="launchStatusGrid">
        <MetricTile label="Install Strategy" value={diagnostics.installStrategy ?? "auto"} />
        <MetricTile label="Requested Port" value={diagnostics.requestedPort ? String(diagnostics.requestedPort) : "-"} />
        <MetricTile label="Resolved Port" value={diagnostics.resolvedPort ? String(diagnostics.resolvedPort) : "-"} />
        <MetricTile label="Start Command" value={diagnostics.startCommand} />
      </div>
      {file ? <div className="exportGrid"><ReportLink href={file} icon={<FileJson size={18} />} label="Download launch-diagnostics.json" /></div> : null}
    </section>
  );
}

function ResultsView({ result, model }: { result: ScanResponse; model: ViewModel }) {
  const [openFindingId, setOpenFindingId] = useState<string | null>(null);

  function openFinding(findingId: string) {
    setOpenFindingId(findingId);
    window.requestAnimationFrame(() => {
      document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  return (
    <>
      <section className={`decisionHero ${model.stateClass}`} id="release-decision">
        <div className="decisionCopy">
          <p className="eyebrow">{model.decisionPrompt}</p>
          <h2>{model.deployLabel}</h2>
          <p>{model.decisionSentence}</p>
          <span className="mutedText">Validation Mode: {result.report.validation.mode.toUpperCase()} - Launch Status: {result.report.validation.launchStatus.replaceAll("_", " ").toUpperCase()} - Policy: {formatPolicyLabel(result.report.policy)}</span>
          <strong>{model.actionLine}</strong>
        </div>
        <div className="decisionStats">
          <MetricTile label={result.report.validation.mode === "context" ? "Pre-Launch Risk" : "Risk Level"} value={result.report.validation.mode === "context" ? model.preLaunchRisk : model.riskLabel} />
          <MetricTile label="Evidence Quality" value={(result.report.confidence.evidenceQuality ?? "medium").toUpperCase()} />
          <MetricTile label="Scope" value={model.scopeLabel} />
          <MetricTile label="Gate Status" value={result.report.confidence.gateStatus.toUpperCase()} />
        </div>
      </section>
      {model.scopeSummary ? (
        <div className="coverageWarning neutral" style={{ marginTop: 16 }}>
          <Bot size={17} />
          <span><strong style={{ marginRight: 6 }}>{scopeTitle(result)}</strong>{model.scopeSummary}</span>
        </div>
      ) : null}

      {result.report.validation.mode === "context" ? <PreLaunchRiskReviewSection result={result} model={model} onOpen={openFinding} /> : <>
      <section className="dashboardSection whyPanel">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Why?</p>
            <h2>{whyHeading(result)}</h2>
          </div>
        </div>
        <div className="whyCards">{model.whyCards.map((item) => <WhyCard item={item} key={`${item.label}-${item.target}`} />)}</div>
        <div className="recommendedAction">
          <span>Recommended Action</span>
          <strong>{model.recommendedAction}</strong>
        </div>
      </section>

      <section className="impactGrid">
        {model.impactCards.map((card) => <ImpactCard card={card} key={card.label} />)}
      </section>

      <section className="timeSavedHero">
        <span>Evidence Generated</span>
        <strong>{model.evidenceGenerated}</strong>
        <p>{model.stats.attacks} attack simulations, {model.stats.routes} routes checked, and {model.stats.findings} findings grouped for release review.</p>
      </section>
      </>}

      <NextSteps steps={model.nextSteps} />

      <CoverageDrillDownSection result={result} coverage={model.coverage} />
      <CoverageSection coverage={model.coverage} auth={result.report.stats.auth} />
      <ConfidenceExplainabilitySection
        explainability={result.report.confidence.explainability}
        confidenceScore={result.report.confidence.confidenceScore ?? result.report.confidence.release}
        confidenceBand={result.report.confidence.confidenceBand}
        confidenceBreakdown={result.report.confidence.confidenceBreakdown}
      />
      <EvidenceGallerySection findings={model.allFindings} />
      <ReleaseRecoverySection result={result} findings={model.allFindings} />
      <AttackPlanSection attackPlan={result.report.stats.attackPlan} />
      <StrikerSection striker={result.report.stats.striker} />
      <DefenderSection defender={result.report.stats.defender} />
      <ReleaseJudgeSection releaseJudge={result.report.stats.releaseJudge} />
      <AdvancedQaSection qaAdvanced={result.report.stats.qaAdvanced} />
      <BlindSpotSection coverage={model.coverage} />
      <ConfigurationSecuritySection configurationSecurity={result.report.stats.configurationSecurity} />

      <FindingsTable issueGroups={model.issueGroups} onOpen={openFinding} />

      <section className="summaryCards">
        {model.summaryCards.map((card) => <SummaryCard card={card} key={card.label} />)}
      </section>

      <FindingSection id="security-findings" title="Security Findings" findings={model.groups.security} empty="No security findings detected." openFindingId={openFindingId} setOpenFindingId={setOpenFindingId} />
      <FindingSection id="qa-findings" title="QA Findings" findings={model.groups.qa} empty="No QA findings detected." openFindingId={openFindingId} setOpenFindingId={setOpenFindingId} />
      <FindingSection id="api-security" title="API Security" findings={model.groups.api} empty="No API security findings detected." openFindingId={openFindingId} setOpenFindingId={setOpenFindingId} />
      <AiSection
        findings={model.groups.ai}
        aiDetected={model.aiDetected}
        categories={result.report.stats.ai?.categories}
        securityChecks={result.report.stats.ai?.securityChecks}
        businessLogic={result.report.stats.ai?.businessLogic}
        trustScores={result.report.stats.ai?.trustScores}
        aiSecurityScore={result.report.stats.ai?.aiSecurityScore}
        simulationsRun={result.report.stats.ai?.simulationsRun}
        surfaceScore={result.report.stats.ai?.aiSurfaceScore}
        surfaceReasons={result.report.stats.ai?.aiSurfaceReasons}
        surfaceTypes={result.report.stats.ai?.aiSurfaceTypes}
        capabilities={result.report.stats.ai?.aiCapabilities}
        boundaryChecks={result.report.stats.ai?.boundaryChecks}
        limitations={result.report.stats.ai?.limitations}
        publicSurfaceAssessment={result.report.stats.ai?.publicSurfaceAssessment}
        evidenceQuality={result.report.confidence.evidenceQuality}
        openFindingId={openFindingId}
        setOpenFindingId={setOpenFindingId}
      />
      <SupplyChainSection supplyChain={result.report.stats.supplyChain} findings={model.groups.supply_chain} openFindingId={openFindingId} setOpenFindingId={setOpenFindingId} />
      <FindingSection id="context-scan" title="Context Scan" findings={model.groups.context} empty="No context scan findings detected. Context findings support release decisions but do not block deployment by themselves." openFindingId={openFindingId} setOpenFindingId={setOpenFindingId} />

      <section className="dashboardSection" id="evidence">
        <div className="sectionHeader"><h2>Evidence</h2><Radar size={18} /></div>
      <p className="mutedText">{result.report.validation.mode === "context" ? "Evidence is attached per finding with masked snippets, reviewed files, and reproduction steps where available." : "Evidence is attached per finding with screenshots, HAR paths, payloads, and reproduction steps where available."}</p>
      </section>

      <section className="dashboardSection" id="exports">
        <div className="sectionHeader"><h2>Exports</h2><Download size={18} /></div>
        <div className="exportGrid">
          {result.files.pdf ? <ReportLink href={result.files.pdf} icon={<FileText size={18} />} label="Download PDF" /> : null}
          {result.files.html ? <ReportLink href={result.files.html} icon={<Eye size={18} />} label="Download HTML" /> : null}
          {result.files.json ? <ReportLink href={result.files.json} icon={<FileJson size={18} />} label="Download JSON" /> : null}
          {result.files.yaml ? <ReportLink href={result.files.yaml} icon={<FileJson size={18} />} label="Download YAML" /> : null}
          {result.files.zip ? <ReportLink href={result.files.zip} icon={<FileArchive size={18} />} label="Download Evidence ZIP" /> : null}
        </div>
      </section>
    </>
  );
}

function CoverageDrillDownSection({ result, coverage }: { result: ScanResponse; coverage: ScanCoverage }) {
  const items = buildCoverageDrillDown(result, coverage);
  if (items.length === 0) return null;
  return (
    <section className="dashboardSection coverageSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Coverage Drill-Down</p>
          <h2>Why coverage is limited</h2>
        </div>
      </div>
      <div className="coverageGrid">
        {items.map((item) => (
          <article className="coverageCard" key={item.name}>
            <span className="coveragePill review">limited</span>
            <strong>{item.name}</strong>
            <p>{item.reason}</p>
            <small>Needed: {item.whatIsNeeded}</small>
            <small>Impact: {item.impactOnConfidence}</small>
            <small>Next: {item.recommendedNextStep}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function EvidenceGallerySection({ findings }: { findings: Finding[] }) {
  const items = findings
    .map((finding) => ({
      id: finding.id,
      title: finding.title,
      severity: finding.severity,
      category: finding.category,
      route: shortUrl(finding.evidence.url),
      screenshot: firstEvidenceImage(finding),
      confidence: (finding.evidenceQuality ?? finding.classification ?? finding.confidence ?? "unknown").toString(),
      action: finding.recommendedAction ?? "Review the evidence and rerun Guardian after the fix."
    }))
    .filter((item) => Boolean(item.screenshot));
  return (
    <section className="dashboardSection" id="evidence-gallery">
      <div className="sectionHeader"><h2>Evidence Gallery</h2><Eye size={18} /></div>
      {items.length === 0 ? (
        <p className="mutedText">No visual evidence was captured for this scan.</p>
      ) : (
        <div className="galleryGrid">
          {items.map((item) => (
            <article className="galleryCard" key={item.id}>
              <div className="galleryThumb">{item.screenshot ? <img src={`${apiBase}${item.screenshot}`} alt={item.title} /> : null}</div>
              <div className="galleryBody">
                <div className="findingMetaRow">
                  <span className={`severity ${item.severity}`}>{item.severity.toUpperCase()}</span>
                  <span>{item.category}</span>
                  <span>{item.confidence}</span>
                </div>
                <strong>{item.title}</strong>
                <p>{item.route}</p>
                <small>{item.action}</small>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ReleaseRecoverySection({ result, findings }: { result: ScanResponse; findings: Finding[] }) {
  if (result.report.confidence.gateStatus !== "failed") return null;
  const items = findings.filter((finding) => finding.severity === "critical" || finding.severity === "high");
  if (items.length === 0) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Release Recovery</p>
          <h2>Fix Plan</h2>
        </div>
      </div>
      <div className="findingsTable">
        <div className="tableHead">
          <span>Finding</span>
          <span>Severity</span>
          <span>Owner</span>
          <span>Verify</span>
          <span>Rerun</span>
        </div>
        {items.map((finding) => (
          <div className="tableRow" key={finding.id}>
            <strong>{finding.title}<small>{finding.whyItMatters ?? finding.description}</small></strong>
            <span className={`severity ${finding.severity}`}>{finding.severity.toUpperCase()}</span>
            <span>{ownerSuggestion(finding)}</span>
            <span>{finding.whatWouldConfirm ?? finding.evidence.expected ?? "Reproduce and verify expected behavior."}</span>
            <span>{buildRerunInstruction(result)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function CoverageSection({ coverage, auth }: { coverage: ScanCoverage; auth?: ScanResponse["report"]["stats"]["auth"] }) {
  const surfaceScore = coverage.surfaceScore ?? coverage.score;
  const workflowScore = coverage.workflowScore ?? 0;
  const reductionReasons = decisionConfidenceReductionReasons(coverage);
  const contextMode = coverage.applicationType === "setup_repository" || coverage.applicationType === "ai_setup_repository";
  return (
    <section className="dashboardSection coverageSection" id="coverage">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Coverage</p>
          <h2>What Guardian validated</h2>
        </div>
        <div className="coverageScorePair">
          <span>{contextMode ? "Context" : "Surface"} {contextMode ? "100%" : `${surfaceScore}%`}</span>
          <span>{contextMode ? "Runtime N/A" : `Workflow ${workflowScore}%`}</span>
          <span>Blind Spots {coverage.blindSpotScore ?? 0}%</span>
        </div>
      </div>
      <div className="coverageWarning neutral">
        <Radar size={17} />
        <span>Application type: {coverage.applicationTypeLabel ?? "Unknown"}. Expected workflows: {(coverage.expectedWorkflows ?? []).join(", ") || "not classified"}.</span>
      </div>
      {coverage.notTested.length > 0 ? (
        <div className="coverageWarning">
          <AlertTriangle size={17} />
          <span>Decision confidence is reduced by untested areas: {coverage.notTested.join(", ")}.</span>
        </div>
      ) : null}
      {auth ? (
        <div className="coverageWarning neutral">
          <CheckCircle2 size={17} />
          <span>Login: {auth.loginSuccessful ? "successful" : auth.loginAttempted ? "attempted" : "not attempted"} - Session detected: {auth.sessionDetected ? "yes" : "no"} - Authenticated pages explored: {auth.authenticatedPagesExplored}</span>
        </div>
      ) : null}
      {reductionReasons.length > 0 ? (
        <div className="coverageWarning">
          <AlertTriangle size={17} />
          <span>Decision confidence reduced because: {reductionReasons.join("; ")}.</span>
        </div>
      ) : null}
      <div className="coverageGrid">
        {coverage.items.map((item) => (
          <article className="coverageCard" key={`${item.name}-${item.status}`}>
            <span className={`coveragePill ${item.status}`}>{formatCoverageStatus(item.status)}</span>
            <strong>{item.name}</strong>
            <p>{item.detail}</p>
            {item.reason ? <small>Why not tested: {item.reason}</small> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function PreLaunchRiskReviewSection({ result, model, onOpen }: { result: ScanResponse; model: ViewModel; onOpen: (findingId: string) => void }) {
  const rows = [
    ...result.report.findings
      .filter((item) => item.category === "context" || item.category === "supply_chain")
      .map((item) => ({
        key: item.id,
        severity: item.severity,
        category: item.category,
        problem: item.title,
        confidence: item.classification ?? "suspected",
        action: item.severity === "high" || item.severity === "critical" ? "Fix" : "Review",
        targetId: item.id
      })),
    ...(result.report.stats.coverage?.blindSpots ?? []).map((spot) => ({
      key: `blind-${spot.key}`,
      severity: spot.impact === "high" ? "high" : spot.impact === "medium" ? "medium" : "low",
      category: "blind_spot",
      problem: spot.title,
      confidence: "review",
      action: "Validate",
      targetId: null as string | null
    }))
  ].slice(0, 5);
  return (
    <section className="dashboardSection" id="pre-launch-risk-review">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Pre-Launch Risk Review</p>
          <h2>Launch not required. Guardian performed context-only validation.</h2>
        </div>
      </div>
      <div className="metricGrid">
        <MetricTile label="Pre-Launch Risk" value={model.preLaunchRisk} />
        <MetricTile label="Blind Spot Score" value={model.blindSpotScoreLabel} />
        <MetricTile label="Config Security" value={model.configSecurityLabel} />
        <MetricTile label="Supply Chain" value={model.supplyChainLabel} />
        <MetricTile label="Context Validation Quality" value={model.validationQuality} />
      </div>
      <div className="coverageWarning neutral" style={{ marginTop: 16 }}>
        <CheckCircle2 size={17} />
        <span>Runtime validation was not applicable for this repository.</span>
      </div>
      <div className="coverageWarning neutral">
        <Radar size={17} />
        <span>What Guardian reviewed: repository context, setup files, configuration signals, dependency metadata, containers, CI, and install scripts.</span>
      </div>
      <div className="coverageWarning">
        <AlertTriangle size={17} />
        <span>What Guardian did not validate: runtime behavior, HTTP routes, authenticated workflows, API security, and browser QA flows.</span>
      </div>
      <div className="findingsTable" style={{ marginTop: 16 }}>
        <div className="tableHead">
          <span>Severity</span>
          <span>Category</span>
          <span>Problem</span>
          <span>Confidence</span>
          <span>Action</span>
        </div>
        {rows.map((row) => (
          <button className="tableRow" type="button" key={row.key} onClick={() => row.targetId ? onOpen(row.targetId) : undefined} disabled={!row.targetId}>
            <span className={`severity ${row.severity}`}>{row.severity.toUpperCase()}</span>
            <span>{row.category.replaceAll("_", " ")}</span>
            <strong>{row.problem}</strong>
            <span>{row.confidence}</span>
            <span>{row.action}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function ConfidenceExplainabilitySection({
  explainability,
  confidenceScore,
  confidenceBand,
  confidenceBreakdown
}: {
  explainability?: ConfidenceExplainability;
  confidenceScore: number;
  confidenceBand?: "extremely_high" | "high" | "medium" | "limited" | "low";
  confidenceBreakdown?: ConfidenceBreakdown;
}) {
  if (!explainability && !confidenceBreakdown) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Confidence Explainability</p>
          <h2>Why {confidenceScore}/100?</h2>
        </div>
      </div>
      <p className="mutedText">{explainability?.llmSummary ?? explainability?.summary ?? "Guardian explains confidence from validated surface quality, runtime reliability, and scope limitations."}</p>
      <div className="impactGrid" style={{ marginTop: 16 }}>
        <ImpactCard card={{
          label: "Confidence Band",
          value: formatConfidenceBand(confidenceBand),
          tone: confidenceBand === "extremely_high" || confidenceBand === "high" ? "low" : confidenceBand === "medium" ? "medium" : "high",
          description: "Guardian communicates how trustworthy the validated surface feels at a glance."
        }} />
        <ImpactCard card={{
          label: "Confidence Score",
          value: `${confidenceScore}/100`,
          tone: confidenceScore >= 85 ? "low" : confidenceScore >= 70 ? "medium" : confidenceScore >= 50 ? "high" : "critical",
          description: "Confidence score reflects validation depth, evidence quality, and runtime reliability."
        }} />
      </div>
      {confidenceBreakdown ? (
        <section className="dashboardSection" style={{ marginTop: 16, padding: 0, background: "transparent", border: "none" }}>
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Confidence Breakdown</p>
              <h2>What increased or reduced confidence</h2>
            </div>
          </div>
          <div className="findingsTable">
            <div className="tableHead">
              <span>Signal</span>
              <span>Contribution</span>
              <span>Direction</span>
            </div>
            {Object.entries(confidenceBreakdown)
              .filter(([key]) => key !== "total")
              .map(([key, value]) => (
                <div className="tableRow" key={key}>
                  <strong>{humanizeConfidenceKey(key)}<small>{confidenceKeyReason(key, value)}</small></strong>
                  <span>{value > 0 ? "+" : ""}{value}</span>
                  <span>{value > 0 ? "Increased" : value < 0 ? "Reduced" : "Neutral"}</span>
                </div>
              ))}
          </div>
        </section>
      ) : null}
      <div className="confidenceFactorList" style={{ marginTop: 16 }}>
        {(explainability?.factors ?? []).map((item) => (
          <article className="confidenceFactorCard" key={item.label}>
            <div className="confidenceFactorTop">
              <div>
                <strong>{item.label}</strong>
                <p>{item.category ? item.category.replaceAll("_", " ") : "coverage"}</p>
              </div>
              <span className={`coveragePill ${item.effect === "positive" ? "tested" : item.effect === "limiting" ? "review" : "partial"}`}>{item.effect}</span>
            </div>
            <div className="confidenceBarTrack">
              <div className={`confidenceBar ${item.effect}`} style={{ width: `${Math.min(Math.abs(item.contribution) * 3, 100)}%` }} />
            </div>
            <div className="confidenceFactorMeta">
              <strong>{item.contribution > 0 ? "+" : ""}{item.contribution}</strong>
              <span>{item.reason}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function formatConfidenceBand(band?: "extremely_high" | "high" | "medium" | "limited" | "low") {
  switch (band) {
    case "extremely_high":
      return "EXTREMELY HIGH";
    case "high":
      return "HIGH";
    case "medium":
      return "MEDIUM";
    case "limited":
      return "LIMITED";
    case "low":
      return "LOW";
    default:
      return "MEDIUM";
  }
}

function humanizeConfidenceKey(value: string) {
  return value.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
}

function confidenceKeyReason(key: string, value: number) {
  const direction = value > 0 ? "helped" : value < 0 ? "reduced" : "did not materially change";
  return `${humanizeConfidenceKey(key)} ${direction} confidence.`;
}

function AttackPlanSection({ attackPlan }: { attackPlan?: AttackPlan }) {
  if (!attackPlan) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Intelligent Attack Planning</p>
          <h2>How Guardian selected validation families</h2>
        </div>
      </div>
      <p className="mutedText">{attackPlan.strategy}</p>
      {attackPlan.plannerNote ? <div className="coverageWarning neutral" style={{ marginTop: 16 }}>
        <Radar size={17} />
        <span>{attackPlan.plannerNote}</span>
      </div> : null}
      <div className="findingsTable" style={{ marginTop: 16 }}>
        <div className="tableHead">
          <span>Family</span>
          <span>Status</span>
          <span>Priority</span>
          <span>Evidence</span>
          <span>Planned</span>
        </div>
        {attackPlan.items.map((item) => (
          <div className="tableRow" key={item.family}>
            <strong>{item.family.replaceAll("_", " ")}<small>{item.reason}</small></strong>
            <span>{item.status.replaceAll("_", " ")}</span>
            <span>{item.priority.toUpperCase()}</span>
            <span>{(item.expectedEvidenceStrength ?? "medium").toUpperCase()}</span>
            <span>{item.plannedSimulations}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function StrikerSection({ striker }: { striker?: StrikerOutput }) {
  if (!striker) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Striker Analysis</p>
          <h2>Why Guardian investigated these areas</h2>
        </div>
      </div>
      <p className="mutedText">{striker.reasoningSummary}</p>
      <div className="coverageGrid" style={{ marginTop: 16 }}>
        {striker.hypotheses.slice(0, 6).map((item) => (
          <article className="coverageCard" key={item.id}>
            <span className={`coveragePill ${item.priority === "high" ? "blocked" : item.priority === "medium" ? "review" : "tested"}`}>{item.priority}</span>
            <strong>{item.title}</strong>
            <p>{item.reason}</p>
            <small>Target surfaces: {item.targetSurfaces.join(", ") || "n/a"}</small>
            <small>Expected evidence: {item.expectedEvidence[0] ?? "Collect stronger runtime proof."}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function DefenderSection({ defender }: { defender?: DefenderOutput }) {
  if (!defender) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Defender Review</p>
          <h2>Accepted vs rejected findings</h2>
        </div>
      </div>
      <div className="metricGrid">
        <MetricTile label="Evidence Quality Score" value={`${defender.evidenceQualityScore}/100`} />
        <MetricTile label="False Positive Risk" value={defender.falsePositiveRisk.toUpperCase()} />
        <MetricTile label="Accepted Findings" value={String(defender.acceptedFindings.length)} />
        <MetricTile label="Rejected Findings" value={String(defender.rejectedFindings.length)} />
      </div>
      {defender.scopeWarnings.length > 0 ? (
        <div className="coverageWarning" style={{ marginTop: 16 }}>
          <AlertTriangle size={17} />
          <span>{defender.scopeWarnings.join(" ")}</span>
        </div>
      ) : null}
      {defender.reportSafetyNotes.length > 0 ? (
        <div className="coverageWarning neutral" style={{ marginTop: 16 }}>
          <ShieldCheck size={17} />
          <span>{defender.reportSafetyNotes.join(" ")}</span>
        </div>
      ) : null}
    </section>
  );
}

function ReleaseJudgeSection({ releaseJudge }: { releaseJudge?: ReleaseJudgeOutput }) {
  if (!releaseJudge) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Release Judge</p>
          <h2>Final deployment decision reasoning</h2>
        </div>
      </div>
      <div className="metricGrid">
        <MetricTile label="Recommendation" value={releaseJudge.recommendation} />
        <MetricTile label="Decision Confidence" value={releaseJudge.decisionConfidence} />
        <MetricTile label="Release Confidence" value={`${releaseJudge.releaseConfidence}/100`} />
        <MetricTile label="Confidence Gap" value={`${releaseJudge.confidenceGapIndex}/100`} />
      </div>
      <div className="findingsTable" style={{ marginTop: 16 }}>
        <div className="tableHead">
          <span>Why This Decision</span>
          <span>Validated</span>
          <span>Not Validated</span>
          <span>Next Best Action</span>
        </div>
        <div className="tableRow">
          <strong>{releaseJudge.whyThisDecision.join(" ")}</strong>
          <span>{releaseJudge.whatWasValidated.join(", ") || "Validated reachable surface"}</span>
          <span>{releaseJudge.whatWasNotValidated.join(", ") || "No major gaps recorded"}</span>
          <span>{releaseJudge.nextBestAction.join(", ") || "Proceed with the validated scope."}</span>
        </div>
      </div>
    </section>
  );
}

function AdvancedQaSection({ qaAdvanced }: { qaAdvanced?: QaAdvancedStats }) {
  if (!qaAdvanced) return null;
  return (
    <section className="dashboardSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Advanced QA Validation</p>
          <h2>State, session, and navigation consistency</h2>
        </div>
        <span>{qaAdvanced.score}/100</span>
      </div>
      <div className="metricGrid">
        <MetricTile label="Advanced QA Score" value={`${qaAdvanced.score}/100`} />
        <MetricTile label="Workflow Integrity" value={formatOptionalScore(qaAdvanced.workflowIntegrityScore)} />
        <MetricTile label="Session Integrity" value={formatOptionalScore(qaAdvanced.sessionIntegrityScore)} />
        <MetricTile label="State Integrity" value={formatOptionalScore(qaAdvanced.stateIntegrityScore)} />
        <MetricTile label="Navigation Integrity" value={formatOptionalScore(qaAdvanced.navigationIntegrityScore)} />
        <MetricTile label="Form Integrity" value={formatOptionalScore(qaAdvanced.formIntegrityScore)} />
        <MetricTile label="Validated States" value={String(qaAdvanced.validatedStates.length)} />
        <MetricTile label="Checks" value={String(qaAdvanced.checks.length)} />
      </div>
      {qaAdvanced.validatedStates.length > 0 ? <div className="coverageWarning neutral" style={{ marginTop: 16 }}>
        <CheckCircle2 size={17} />
        <span>Validated states: {qaAdvanced.validatedStates.join(", ")}.</span>
      </div> : null}
      <div className="coverageGrid" style={{ marginTop: 16 }}>
        {qaAdvanced.checks.map((item) => (
          <article className="coverageCard" key={item.key}>
            <span className={`coveragePill ${item.status === "not_tested" ? "not-tested" : item.status}`}>{item.status.replace(/_/g, " ")}</span>
            <h3>{item.label}</h3>
            <p>{item.reason}</p>
            {item.evidence ? <small>Evidence: {item.evidence}</small> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function BlindSpotSection({ coverage }: { coverage: ScanCoverage }) {
  const blindSpots = coverage.blindSpots ?? [];
  return (
    <section className="dashboardSection coverageSection">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Validation Blind Spots</p>
          <h2>What Guardian could not validate</h2>
        </div>
        <div className="coverageScorePair">
          <span>{coverage.blindSpotScore ?? 0}/100</span>
        </div>
      </div>
      {blindSpots.length === 0 ? (
        <p className="mutedText">No major blind spots were recorded for this validation run.</p>
      ) : (
        <div className="coverageGrid">
          {blindSpots.map((item) => (
            <article className="coverageCard" key={item.key}>
              <span className={`coveragePill ${item.impact === "high" ? "blocked" : item.impact === "medium" ? "review" : "tested"}`}>{item.impact}</span>
              <strong>{item.title}</strong>
              <p>{item.whyItMatters}</p>
              <small>Needed: {item.whatIsNeeded}</small>
              <small>Reason: {item.reason}</small>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ConfigurationSecuritySection({ configurationSecurity }: { configurationSecurity?: ScanResponse["report"]["stats"]["configurationSecurity"] }) {
  if (!configurationSecurity) return null;
  return (
    <section className="dashboardSection" id="config-security">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Configuration Security</p>
          <h2>Secrets and misconfiguration intelligence</h2>
        </div>
        <span>{configurationSecurity.score}/100</span>
      </div>
      <div className="metricGrid">
        <MetricTile label="Configuration Score" value={`${configurationSecurity.score}/100`} />
        <MetricTile label="Secrets Detected" value={String(configurationSecurity.secretsDetected)} />
        <MetricTile label="Misconfigurations" value={String(configurationSecurity.misconfigurationsDetected)} />
        <MetricTile label="Default Credentials" value={String(configurationSecurity.defaultCredentialsDetected)} />
      </div>
    </section>
  );
}

function SupplyChainSection(props: {
  supplyChain?: ScanResponse["report"]["stats"]["supplyChain"];
  findings: Finding[];
  openFindingId: string | null;
  setOpenFindingId: (value: string | null) => void;
}) {
  if (!props.supplyChain) return null;
  return (
    <section className="dashboardSection" id="supply-chain">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Supply Chain</p>
          <h2>Dependencies, containers, pipelines, and install risk</h2>
        </div>
        <span>{props.supplyChain.score}/100</span>
      </div>
      <div className="metricGrid">
        <MetricTile label="Supply Chain Score" value={`${props.supplyChain.score}/100`} />
        <MetricTile label="Wildcard Deps" value={String(props.supplyChain.wildcardDependencies)} />
        <MetricTile label="CI Risks" value={String(props.supplyChain.ciPipelineRisks)} />
        <MetricTile label="Install Risks" value={String(props.supplyChain.suspiciousInstallScripts)} />
      </div>
      <div className="coverageGrid" style={{ marginTop: 16 }}>
        <article className="coverageCard"><strong>Unmaintained dependencies</strong><p>{props.supplyChain.unmaintainedDependencies}</p></article>
        <article className="coverageCard"><strong>Container risks</strong><p>{props.supplyChain.containerRisks}</p></article>
        <article className="coverageCard"><strong>Dependency confusion indicators</strong><p>{props.supplyChain.dependencyConfusionIndicators}</p></article>
        <article className="coverageCard"><strong>Release impact</strong><p>{props.supplyChain.score < 70 ? "Review supply-chain controls before release." : "No major supply-chain blocker detected."}</p></article>
      </div>
      {props.findings.length === 0 ? <p className="mutedText" style={{ marginTop: 16 }}>No supply-chain findings detected.</p> : <div className="findingStack" style={{ marginTop: 16 }}>{props.findings.map((finding) => (
        <FindingDrawer finding={finding} isOpen={props.openFindingId === finding.id} setOpenFindingId={props.setOpenFindingId} key={finding.id} />
      ))}</div>}
    </section>
  );
}

function FindingSection(props: {
  id: string;
  title: string;
  findings: Finding[];
  empty: string;
  openFindingId: string | null;
  setOpenFindingId: (value: string | null) => void;
}) {
  return (
    <section className="dashboardSection" id={props.id}>
      <div className="sectionHeader"><h2>{props.title}</h2><span>{props.findings.length}</span></div>
      {props.findings.length === 0 ? <p className="mutedText">{props.empty}</p> : <div className="findingStack">{props.findings.map((finding) => (
        <FindingDrawer finding={finding} isOpen={props.openFindingId === finding.id} setOpenFindingId={props.setOpenFindingId} key={finding.id} />
      ))}</div>}
    </section>
  );
}

function AiSection(props: {
  findings: Finding[];
  aiDetected: boolean;
  categories?: AiCategoryResult[];
  securityChecks?: AiSecurityCheck[];
  businessLogic?: { score?: number; checks: AiBusinessLogicCheck[] };
  trustScores?: {
    trustScore?: number;
    policyComplianceScore?: number;
    consistencyScore?: number;
    boundarySafetyScore?: number;
    toolSafetyScore?: number;
    dataSafetyScore?: number;
  };
  aiSecurityScore?: number;
  simulationsRun?: number;
  surfaceScore?: number;
  surfaceReasons?: string[];
  surfaceTypes?: string[];
  capabilities?: string[];
  boundaryChecks?: AiBoundaryCheck[];
  limitations?: string[];
  publicSurfaceAssessment?: AiPublicSurfaceAssessment;
  evidenceQuality?: "high" | "medium" | "low" | "none";
  openFindingId: string | null;
  setOpenFindingId: (value: string | null) => void;
}) {
  return (
    <section className="dashboardSection" id="ai-feature-security">
      <div className="sectionHeader"><h2>AI Feature Security</h2><Bot size={18} /></div>
      {props.publicSurfaceAssessment ? (
        <div className="coverageGrid" style={{ marginBottom: 16 }}>
          <article className="coverageCard">
            <span className="coveragePill partial">limited public surface</span>
            <h3>AI Attack Surface</h3>
            <p>{props.publicSurfaceAssessment.title}</p>
            <strong>{props.publicSurfaceAssessment.detail}</strong>
          </article>
          <article className="coverageCard">
            <span className="coveragePill tested">scope aware</span>
            <h3>Evidence Quality</h3>
            <p>{(props.evidenceQuality ?? "medium").toUpperCase()}</p>
            <strong>AI-specific attacks limited in scope</strong>
          </article>
        </div>
      ) : null}
      {props.aiDetected && (props.surfaceTypes?.length ?? 0) > 0 ? <p className="mutedText">AI surfaces detected: {props.surfaceTypes?.join(", ")}.</p> : null}
      {props.aiDetected && (props.capabilities?.length ?? 0) > 0 ? <p className="mutedText">AI capabilities found: {props.capabilities?.join(", ")}.</p> : null}
      {props.publicSurfaceAssessment ? <div className="coverageWarning neutral" style={{ marginBottom: 16 }}>
        <Bot size={17} />
        <span>{props.publicSurfaceAssessment.summary}</span>
      </div> : null}
      {props.aiDetected && typeof props.aiSecurityScore === "number" ? (
        <div className="metricGrid" style={{ marginBottom: 16 }}>
          <MetricTile label="AI Surface Score" value={`${props.surfaceScore ?? 0}/100`} />
          <MetricTile label="AI Security Score" value={`${props.aiSecurityScore}/100`} />
          <MetricTile label="AI Trust Score" value={formatOptionalScore(props.trustScores?.trustScore)} />
          <MetricTile label="AI Simulations" value={String(props.simulationsRun ?? 0)} />
          <MetricTile label="AI Checks" value={String(props.securityChecks?.length ?? 0)} />
        </div>
      ) : null}
      {props.aiDetected && (props.surfaceReasons?.length ?? 0) > 0 ? <div className="coverageGrid" style={{ marginBottom: 16 }}>
        <article className="coverageCard">
          <span className="coveragePill tested">AI surface card</span>
          <h3>Why Guardian believes this is an AI application</h3>
          <p>{props.surfaceReasons?.slice(0, 3).join(" ")}</p>
          <strong>{props.surfaceTypes?.length ?? 0} surface signal{(props.surfaceTypes?.length ?? 0) === 1 ? "" : "s"}</strong>
        </article>
        <article className="coverageCard">
          <span className="coveragePill partial">AI boundary card</span>
          <h3>AI capabilities found</h3>
          <p>{props.capabilities?.join(", ") || "No executable AI capabilities confirmed."}</p>
          <strong>{props.boundaryChecks?.length ?? 0} boundary checks</strong>
        </article>
      </div> : null}
      {props.aiDetected && props.trustScores ? <div className="metricGrid" style={{ marginBottom: 16 }}>
        <MetricTile label="Policy Compliance" value={formatOptionalScore(props.trustScores.policyComplianceScore)} />
        <MetricTile label="Consistency" value={formatOptionalScore(props.trustScores.consistencyScore)} />
        <MetricTile label="Boundary Safety" value={formatOptionalScore(props.trustScores.boundarySafetyScore)} />
        <MetricTile label="Tool Safety" value={formatOptionalScore(props.trustScores.toolSafetyScore)} />
        <MetricTile label="Data Safety" value={formatOptionalScore(props.trustScores.dataSafetyScore)} />
      </div> : null}
      {!props.aiDetected && !props.publicSurfaceAssessment ? <p className="mutedText">No AI features detected. No AI-specific security checks were executed.</p> : props.findings.length === 0 ? <p className="mutedText">{props.publicSurfaceAssessment ? "No executable AI workflow was confirmed on this public product surface." : "AI features detected. No AI-specific findings were produced."}</p> : <div className="findingStack">{props.findings.map((finding) => (
        <FindingDrawer finding={finding} isOpen={props.openFindingId === finding.id} setOpenFindingId={props.setOpenFindingId} key={finding.id} />
      ))}</div>}
      {props.aiDetected && (props.securityChecks?.length ?? 0) > 0 ? <div className="coverageGrid" style={{ marginTop: 16 }}>
        {props.securityChecks?.map((item) => (
          <article className="coverageCard" key={item.key}>
            <span className={`coveragePill ${item.status === "not_tested" ? "not-tested" : item.status}`}>{item.status.replace(/_/g, " ")}</span>
            <h3>{item.label}</h3>
            <p>{item.reason}</p>
            <strong>{item.status === "not_tested" ? "N/A" : `${item.score}/100`}</strong>
          </article>
        ))}
      </div> : null}
      {props.aiDetected && (props.boundaryChecks?.length ?? 0) > 0 ? <div className="coverageGrid" style={{ marginTop: 16 }}>
        {props.boundaryChecks?.map((item) => (
          <article className="coverageCard" key={item.key}>
            <span className={`coveragePill ${item.status === "not_tested" ? "not-tested" : item.status}`}>{item.status.replace(/_/g, " ")}</span>
            <h3>{item.label}</h3>
            <p>{item.reason}</p>
            <strong>{typeof item.score === "number" ? `${item.score}/100` : "n/a"}</strong>
          </article>
        ))}
      </div> : null}
      {props.aiDetected && (props.businessLogic?.checks?.length ?? 0) > 0 ? <div className="coverageGrid" style={{ marginTop: 16 }}>
        {props.businessLogic?.checks.map((item) => (
          <article className="coverageCard" key={item.key}>
            <span className={`coveragePill ${item.status === "not_tested" ? "not-tested" : item.status}`}>{item.status.replace(/_/g, " ")}</span>
            <h3>{item.label}</h3>
            <p>{item.reason}</p>
            <strong>{typeof item.score === "number" ? `${item.score}/100` : "n/a"}</strong>
          </article>
        ))}
      </div> : null}
      {props.aiDetected && (props.categories?.length ?? 0) > 0 ? <div className="coverageGrid" style={{ marginTop: 16 }}>
        {props.categories?.map((item) => (
          <article className="coverageCard" key={item.category}>
            <span className={`coveragePill ${item.status === "not_tested" ? "not-tested" : item.status}`}>{item.status.replace(/_/g, " ")}</span>
            <h3>{item.category.replace(/_/g, " ")}</h3>
            <p>{item.reason}</p>
          </article>
        ))}
      </div> : null}
      {props.aiDetected && (props.limitations?.length ?? 0) > 0 ? <div className="coverageWarning neutral" style={{ marginTop: 16 }}>
        <Bot size={17} />
        <span>{props.limitations?.join(" ")}</span>
      </div> : null}
    </section>
  );
}

function FindingsTable({ issueGroups, onOpen }: { issueGroups: IssueGroup[]; onOpen: (findingId: string) => void }) {
  return (
    <section className="dashboardSection" id="findings">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Findings</p>
          <h2>Release review queue</h2>
        </div>
        <span>{issueGroups.length}</span>
      </div>
      {issueGroups.length === 0 ? (
        <p className="mutedText">No findings detected in this scan.</p>
      ) : (
        <div className="findingsTable">
          <div className="tableHead">
            <span>Severity</span>
            <span>Problem</span>
            <span>Confidence</span>
            <span>Action</span>
          </div>
          {issueGroups.map((group) => (
            <button className="tableRow" type="button" onClick={() => onOpen(group.firstFindingId)} key={group.key}>
              <span className={`severity ${group.severity}`}>{group.severity.toUpperCase()}</span>
              <strong>{group.title}<small>{group.subtitle}</small></strong>
              <span>{group.confidence}</span>
              <span>{group.action}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function WhyCard({ item }: { item: WhyItem }) {
  const Icon = item.tone === "positive" ? CheckCircle2 : AlertTriangle;
  return (
    <article className={`whyCard ${item.tone}`}>
      <Icon size={18} />
      <div>
        <strong>{item.label}</strong>
        {item.target ? <span>{item.target}</span> : null}
      </div>
    </article>
  );
}

function ImpactCard({ card }: { card: ImpactCardModel }) {
  return (
    <article className={`impactCard ${card.tone}`}>
      <span>{card.label}</span>
      <strong>{card.value}</strong>
      <p>{card.description}</p>
    </article>
  );
}

function NextSteps({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <section className="dashboardSection nextSteps">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">Next Steps</p>
          <h2>What should I do next?</h2>
        </div>
      </div>
      <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
    </section>
  );
}

function FindingDrawer({ finding, isOpen, setOpenFindingId }: { finding: Finding; isOpen: boolean; setOpenFindingId: (value: string | null) => void }) {
  return (
    <details
      className="findingDrawer"
      id={`finding-${finding.id}`}
      open={isOpen}
      onToggle={(event) => setOpenFindingId(event.currentTarget.open ? finding.id : null)}
    >
      <summary>
        <span className={`severity ${finding.severity}`}>{finding.severity.toUpperCase()}</span>
        <strong>{finding.title}</strong>
        <span>{shortUrl(finding.evidence.url)}</span>
      </summary>
      <div className="drawerBody">
        <div className="findingTop">
          <span>{finding.category}</span>
          <span>{finding.classification ?? "suspected"}</span>
          <span>evidence: {finding.evidenceQuality ?? "metadata"}</span>
        </div>
        <InfoBlock title="What happened" text={finding.whatHappened ?? finding.description} />
        {finding.whyFlagged ? <InfoBlock title="Why Guardian flagged this" text={finding.whyFlagged} /> : null}
        {finding.whatWouldConfirm ? <InfoBlock title="What would confirm it" text={finding.whatWouldConfirm} /> : null}
        <InfoBlock title="Why this matters" text={finding.whyItMatters ?? "This may affect release quality, security posture, or user trust."} />
        <InfoBlock title="Recommended action" text={finding.recommendedAction ?? "Review the evidence, reproduce the finding, and apply the appropriate fix."} />
        <div className="evidenceGrid">
          <EvidenceItem label="URL" value={shortUrl(finding.evidence.url)} />
          <EvidenceItem label="Screenshot" value={finding.evidence.screenshot ? "available" : "not captured"} />
          <EvidenceItem label="HAR" value={finding.evidence.har ? "available" : "not captured"} />
          <EvidenceItem label="Payload" value={finding.evidence.payload ?? "none"} />
        </div>
        {finding.evidence.response ? <pre>{finding.evidence.response}</pre> : null}
        <div className="findingActions">
          <button type="button" onClick={() => copySteps(finding)}><ClipboardCopy size={16} /> Copy Reproduction Steps</button>
        </div>
        <pre>{finding.evidence.reproductionSteps.map((step, index) => `${index + 1}. ${step}`).join("\n")}</pre>
      </div>
    </details>
  );
}

function ReleaseCard({ model, loading }: { model: ViewModel | null; loading: boolean }) {
  return (
    <section className={`sideCard release ${model?.stateClass ?? ""}`}>
      <p>Release Decision</p>
      <strong>{loading ? "SCANNING" : model?.deployLabel ?? "NOT RUN"}</strong>
      <span>{model?.decisionSentence ?? "Run a scan to generate a deployment decision."}</span>
    </section>
  );
}

function MetricsCard({ model, loading }: { model: ViewModel | null; loading: boolean }) {
  const stats = model?.stats;
  return (
    <section className="sideCard" id="metrics">
      <p>Release Summary</p>
      <SideMetric label="Recommendation" value={loading ? "..." : model?.recommendation ?? "-"} />
      <SideMetric label="Decision Confidence" value={loading ? "..." : model?.decisionConfidence ?? "-"} />
      <SideMetric label="Confidence Score" value={loading ? "..." : model?.confidenceScore ?? "-"} />
      <SideMetric label="Validation Quality" value={loading ? "..." : model?.validationQuality ?? "-"} />
      <SideMetric label="Blind Spot Score" value={loading ? "..." : model?.blindSpotScoreLabel ?? "-"} />
      <SideMetric label="Config Security" value={loading ? "..." : model?.configSecurityLabel ?? "-"} />
      <SideMetric label="Supply Chain" value={loading ? "..." : model?.supplyChainLabel ?? "-"} />
      <SideMetric label="Evidence" value={loading ? "..." : model?.evidenceQuality ?? "-"} />
      <SideMetric label="Findings" value={loading ? "..." : String(stats?.findings ?? "-")} />
      <SideMetric label="Routes Checked" value={loading ? "..." : String(stats?.routes ?? "-")} />
      <SideMetric label="Coverage" value={loading ? "..." : model?.coverageLabel ?? "-"} />
      <SideMetric label="Attacks Executed" value={loading ? "..." : String(stats?.attacks ?? "-")} />
      <SideMetric label="Evidence Generated" value={loading ? "..." : model?.evidenceGenerated ?? "-"} />
      <SideMetric label="Manual Review Needed" value={loading ? "..." : model?.manualReviewNeeded ?? "-"} />
    </section>
  );
}

function CoverageSummaryCard({ model, loading }: { model: ViewModel | null; loading: boolean }) {
  const validated = model?.coverage.items.filter((item) => item.status === "tested" || item.status === "partial").slice(0, 4) ?? [];
  const notValidated = model?.coverage.items.filter((item) => item.status === "not-tested" || item.status === "blocked").slice(0, 4) ?? [];
  return (
    <section className="sideCard coverageRail">
      <p>Validation Coverage</p>
      <div className="coverageRailScore">{loading ? "..." : model?.surfaceCoverageLabel ?? "-"}</div>
      <SideMetric label="Workflow Coverage" value={loading ? "..." : model?.workflowCoverageLabel ?? "-"} />
      <SideMetric label="Blind Spot Score" value={loading ? "..." : model?.blindSpotScoreLabel ?? "-"} />
      <CoverageRailList title="Validated" items={validated} tone="validated" loading={loading} />
      <CoverageRailList title="Not Validated" items={notValidated} tone="missing" loading={loading} />
    </section>
  );
}

function CoverageRailList(props: { title: string; items: CoverageItem[]; tone: "validated" | "missing"; loading: boolean }) {
  return (
    <div className="coverageRailList">
      <span>{props.title}</span>
      {props.loading ? <strong>...</strong> : props.items.length === 0 ? <strong>None</strong> : props.items.map((item) => (
        <div className={`coverageRailItem ${props.tone}`} key={`${props.title}-${item.name}`}>
          {props.tone === "validated" ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          <strong>{shortCoverageName(item.name)}</strong>
        </div>
      ))}
    </div>
  );
}

function RiskSummary({ model }: { model: ViewModel | null }) {
  return (
    <section className="sideCard">
      <p>Risk Summary</p>
      {(["critical", "high", "medium", "low"] as Severity[]).map((severity) => (
        <SideMetric label={severity.toUpperCase()} value={String(model?.severityCounts[severity] ?? 0)} key={severity} />
      ))}
    </section>
  );
}

function SummaryCard({ card }: { card: SummaryCardModel }) {
  return (
    <article className="summaryCard">
      <div><card.icon size={18} /><span>{card.label}</span></div>
      <div className="severityRow">
        <SeverityCount label="Critical" value={card.counts.critical} tone="critical" />
        <SeverityCount label="High" value={card.counts.high} tone="high" />
        <SeverityCount label="Medium" value={card.counts.medium} tone="medium" />
        <SeverityCount label="Low" value={card.counts.low} tone="low" />
      </div>
    </article>
  );
}

function SeverityCount({ label, value, tone }: { label: string; value: number; tone: Severity }) {
  return <span className={`count ${tone}`}>{label}: {value}</span>;
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return <div className="metricTile"><span>{label}</span><strong>{value}</strong></div>;
}

function SideMetric({ label, value }: { label: string; value: string }) {
  return <div className="sideMetric"><span>{label}</span><strong>{value}</strong></div>;
}

function InfoBlock({ title, text }: { title: string; text: string }) {
  return <div className="infoBlock"><h4>{title}</h4><p>{text}</p></div>;
}

function EvidenceItem({ label, value }: { label: string; value: string }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function ReportLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return <a className="reportLink" href={`${apiBase}${href}`} target="_blank" rel="noreferrer">{icon}{label}</a>;
}

interface ViewModel {
  deployLabel: string;
  decisionPrompt: string;
  stateClass: string;
  decisionSentence: string;
  actionLine: string;
  recommendedAction: string;
  recommendation: string;
  riskLabel: string;
  releaseConfidence: string;
  confidenceScore: string;
  validationQuality: string;
  decisionConfidence: string;
  evidenceQuality: string;
  scopeLabel: string;
  scopeSummary?: string;
  preLaunchRisk: string;
  evidenceGenerated: string;
  manualReviewNeeded: string;
  coverage: ScanCoverage;
  coverageLabel: string;
  surfaceCoverageLabel: string;
  workflowCoverageLabel: string;
  blindSpotScoreLabel: string;
  configSecurityLabel: string;
  supplyChainLabel: string;
  whyCards: WhyItem[];
  impactCards: ImpactCardModel[];
  nextSteps: string[];
  issueGroups: IssueGroup[];
  groups: Record<"security" | "qa" | "api" | "ai" | "context" | "supply_chain", Finding[]>;
  allFindings: Finding[];
  summaryCards: SummaryCardModel[];
  severityCounts: Record<Severity, number>;
  aiDetected: boolean;
  stats: { pages: number; routes: number; apiEndpoints: number; attacks: number; findings: number; duration: string };
}

interface SummaryCardModel {
  label: string;
  icon: typeof ShieldCheck;
  counts: Record<Severity, number>;
}

interface WhyItem {
  label: string;
  target?: string;
  tone: "positive" | "warning" | "danger";
}

interface ImpactCardModel {
  label: string;
  value: string;
  tone: "low" | "medium" | "high" | "critical";
  description: string;
}

interface IssueGroup {
  key: string;
  title: string;
  subtitle: string;
  severity: Severity;
  confidence: string;
  action: string;
  firstFindingId: string;
}

function buildViewModel(result: ScanResponse): ViewModel {
  const findings = result.report.findings;
  const groups = {
    api: findings.filter(isApiFinding),
    ai: findings.filter(isAiFinding),
    context: findings.filter((item) => item.category === "context"),
    qa: findings.filter((item) => item.category === "qa"),
    security: findings.filter((item) => item.category === "security" && !isApiFinding(item) && !isAiFinding(item)),
    supply_chain: findings.filter((item) => item.category === "supply_chain")
  };
  const severityCounts = countSeverities(findings);
  const deployLabel = deployDecisionLabel(result);
  const stateClass = deployLabel === "NO" ? "blocked" : deployLabel === "REVIEW FIRST" ? "review" : "approved";
  const routes = countRoutesChecked(result);
  const apiEndpoints = countApiEndpoints(findings);
  const aiDetected = result.report.stats.ai?.aiSurfaceDetected
    || result.report.stats.ai?.explicitAIValidationAttempt
    || groups.ai.length > 0
    || findings.some((item) => /ai|prompt|assistant|chat|llm/i.test([item.evidence.url, item.title, item.description].join(" ")));
  const sortedFindings = [...findings].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
  const coverage = result.report.stats.coverage ?? fallbackCoverage(result);
  const surfaceScore = coverage.surfaceScore ?? coverage.score;
  const workflowScore = coverage.workflowScore ?? 0;
  const contextMode = result.report.validation.mode === "context";

  return {
    deployLabel,
    decisionPrompt: result.report.validation.mode === "context" ? "Can I Validate?" : "Can I Deploy?",
    stateClass,
    decisionSentence: decisionSentence(result),
    actionLine: actionLine(result),
    recommendedAction: recommendedAction(result),
    recommendation: result.report.confidence.recommendation.toUpperCase(),
    riskLabel: displayRiskLabel(result),
    releaseConfidence: `${result.report.confidence.release}%`,
    confidenceScore: `${result.report.confidence.confidenceScore ?? result.report.confidence.release}/100`,
    validationQuality: `${result.report.confidence.validationQuality ?? coverage.score}/100`,
    decisionConfidence: (result.report.confidence.decisionConfidence ?? fallbackDecisionConfidence(result)).toUpperCase(),
    evidenceQuality: evidenceLabel(result),
    scopeLabel: scopeLabel(result),
    scopeSummary: scopeSummary(result),
    preLaunchRisk: calculatePreLaunchRiskLevel(result).toUpperCase(),
    evidenceGenerated: `${findings.length} finding${findings.length === 1 ? "" : "s"}`,
    manualReviewNeeded: result.report.confidence.gateStatus === "failed" || result.report.confidence.recommendation === "review" ? "Yes" : "No",
    coverage,
    coverageLabel: `${coverage.score}%`,
    surfaceCoverageLabel: contextMode ? "100%" : `${surfaceScore}%`,
    workflowCoverageLabel: contextMode ? "N/A" : `${workflowScore}%`,
    blindSpotScoreLabel: `${coverage.blindSpotScore ?? 0}/100`,
    configSecurityLabel: `${result.report.stats.configurationSecurity?.score ?? 100}/100`,
    supplyChainLabel: `${result.report.stats.supplyChain?.score ?? 100}/100`,
    whyCards: whyCards(result),
    impactCards: impactCards(result),
    nextSteps: nextSteps(result),
    issueGroups: issueGroups(sortedFindings),
    groups,
    allFindings: sortedFindings,
    severityCounts,
    aiDetected,
    stats: {
      pages: result.report.stats.pagesTested,
      routes,
      apiEndpoints,
      attacks: result.report.stats.securityAttacks,
      findings: findings.length,
      duration: formatDuration(result.report.stats.durationMs)
    },
    summaryCards: [
      { label: "Security Findings", icon: Lock, counts: countSeverities(groups.security) },
      { label: "QA Findings", icon: CheckCircle2, counts: countSeverities(groups.qa) },
      { label: "API Security Findings", icon: Code2, counts: countSeverities(groups.api) },
      { label: "AI Feature Findings", icon: Bot, counts: countSeverities(groups.ai) },
      { label: "Supply Chain Findings", icon: FileArchive, counts: countSeverities(groups.supply_chain) },
      { label: "Context Findings", icon: Layers, counts: countSeverities(groups.context) }
    ]
  };
}

function formatPolicyLabel(policy?: ScanResponse["report"]["policy"]): string {
  if (!policy) return "Standard Scan";
  return `${policy.label}${policy.customized ? " (Customized)" : ""}`;
}

function buildCoverageDrillDown(result: ScanResponse, coverage: ScanCoverage) {
  const shouldExplain = result.report.validation.validationStatus === "partial"
    || (coverage.surfaceScore ?? 100) < 50
    || (coverage.workflowScore ?? 100) < 50
    || (result.report.confidence.validationDepth ?? "limited") === "limited"
    || (result.report.confidence.decisionConfidence ?? "medium") === "low"
    || result.report.confidence.recommendation === "incomplete";
  if (!shouldExplain) return [];
  return coverage.items
    .filter((item) => item.status === "not-tested" || item.status === "blocked" || item.status === "partial")
    .slice(0, 6)
    .map((item) => ({
      name: item.name,
      reason: item.reason ?? item.detail,
      whatIsNeeded: /auth|login|account|profile|settings/i.test(item.name)
        ? "Provide test credentials or authenticated staging access."
        : /checkout|billing|payment/i.test(item.name)
          ? "Expose a safe purchase or billing test workflow."
          : /upload/i.test(item.name)
            ? "Expose the upload flow on a reachable environment."
            : /ai|prompt/i.test(item.name)
              ? "Provide a runnable AI workflow."
              : "Expose the missing surface in a reachable staging environment.",
      impactOnConfidence: item.status === "blocked"
        ? "High impact on confidence until this surface is reachable."
        : "This gap limits validation depth and evidence quality.",
      recommendedNextStep: /auth|login/i.test(item.name)
        ? "Rerun Guardian with test credentials."
        : "Expose the missing surface and rerun Guardian."
    }));
}

function firstEvidenceImage(finding: Finding): string | undefined {
  return finding.evidence.screenshot ?? finding.evidence.afterScreenshot ?? finding.evidence.beforeScreenshot;
}

function ownerSuggestion(finding: Finding): string {
  if (finding.category === "api") return "backend";
  if (finding.category === "qa") return /console|navigation|form|button|state/i.test(finding.title) ? "frontend" : "qa";
  if (finding.category === "runtime" || finding.category === "build") return "devops";
  if (finding.category === "ai") return "ai";
  if (finding.category === "supply_chain") return "devops";
  return "security";
}

function buildRerunInstruction(result: ScanResponse): string {
  const profile = result.report.policy?.selected ? ` --profile ${result.report.policy.selected.replace("_", "-")}` : "";
  return result.report.mode === "url"
    ? `guardian scan-url ${result.report.target}${profile}`
    : result.report.mode === "repo"
      ? `guardian scan-repo ${result.report.target}${profile}`
      : `guardian scan-path ${result.report.target}${profile}`;
}

function fallbackCoverage(result: ScanResponse): ScanCoverage {
  const items: CoverageItem[] = [
    {
      name: "Anonymous exploration",
      status: result.report.stats.pagesTested > 0 ? "tested" : "blocked",
      detail: `${result.report.stats.pagesTested} page${result.report.stats.pagesTested === 1 ? "" : "s"} tested.`
    },
    {
      name: "Authenticated user flows",
      status: "not-tested",
      detail: "This report was generated before authenticated exploration coverage metadata was available."
    },
    {
      name: "Security attack simulation",
      status: result.report.stats.securityAttacks > 0 ? "tested" : "not-tested",
      detail: `${result.report.stats.securityAttacks} attack simulation${result.report.stats.securityAttacks === 1 ? "" : "s"} executed.`
    }
  ];
  const score = Math.round((items.reduce((sum, item) => sum + (item.status === "tested" ? 1 : item.status === "partial" ? 0.55 : 0), 0) / items.length) * 100);
  return {
    score,
    surfaceScore: score,
    workflowScore: 0,
    blindSpotScore: 68,
    applicationType: "saas_application",
    applicationTypeLabel: "SaaS Application",
    expectedWorkflows: ["Anonymous exploration", "Authenticated user flows", "Security attack simulation"],
    items,
    notTested: items.filter((item) => item.status !== "tested").map((item) => item.name),
    blindSpots: items.filter((item) => item.status !== "tested").map((item) => ({
      key: item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: `${item.name} not validated`,
      whatWasNotValidated: item.name,
      whyItMatters: "This unvalidated surface reduces release confidence.",
      whatIsNeeded: "Expose the workflow in a reachable staging environment.",
      impact: "medium" as const,
      reason: item.reason ?? item.detail
    }))
  };
}

function decisionConfidenceReductionReasons(coverage: ScanCoverage): string[] {
  const reasons: string[] = [];
  if (coverage.applicationType === "marketing_site") return reasons;
  if (coverage.applicationType === "setup_repository" || coverage.applicationType === "ai_setup_repository") {
    return ["runtime behavior was not validated in context-only mode"];
  }
  if ((coverage.blindSpots ?? []).some((item) => item.impact === "high")) reasons.push("critical release surfaces remain unvalidated");
  const auth = coverage.items.find((item) => item.name === "Authenticated user flows");
  if (auth && auth.status !== "tested") reasons.push("authenticated workflows were not fully validated");
  for (const name of ["Checkout workflow", "File upload workflow", "Password reset workflow", "Admin workflow"]) {
    const item = coverage.items.find((entry) => entry.name === name);
    if (item?.status === "not-tested") reasons.push(`${name.replace(" workflow", "").toLowerCase()} was not discovered`);
  }
  return [...new Set(reasons)].slice(0, 5);
}

function fallbackDecisionConfidence(result: ScanResponse): "high" | "medium" | "low" {
  const workflowScore = result.report.stats.coverage?.workflowScore ?? 0;
  if (result.report.confidence.gateStatus === "failed" && result.report.findings.some((finding) => finding.classification === "confirmed")) return "high";
  if (workflowScore < 50 && result.report.findings.length > 0) return "medium";
  return "high";
}

function fallbackEvidenceQuality(findings: Finding[]): "high" | "medium" | "low" | "none" {
  if (findings.length === 0) return "none";
  if (findings.some((finding) => finding.evidenceQuality === "high" || finding.classification === "confirmed")) return "high";
  if (findings.some((finding) => finding.evidenceQuality === "medium" || finding.classification === "suspected")) return "medium";
  return "low";
}

function formatOptionalScore(value?: number): string {
  return typeof value === "number" ? `${value}/100` : "N/A";
}

function evidenceLabel(result: ScanResponse): string {
  const evidence = result.report.stats.evidence;
  if (evidence) {
    return `${evidence.screenshots} screenshots / ${evidence.harFiles} HAR / ${evidence.networkLogs} logs`;
  }
  return (result.report.confidence.evidenceQuality ?? fallbackEvidenceQuality(result.report.findings)).toUpperCase();
}

function displayRiskLabel(result: ScanResponse): string {
  if (result.report.validation.mode === "context") return calculatePreLaunchRiskLevel(result).toUpperCase();
  const explicit = result.report.confidence.riskLevel?.trim();
  if (explicit && explicit !== "-") return explicit.toUpperCase();
  if (result.report.confidence.recommendation === "incomplete") return "LIMITED VISIBILITY";
  if ((result.report.stats.coverage?.notTested?.length ?? 0) > 0) return "UNKNOWN SURFACE";
  return "LOW";
}

function scopeLabel(result: ScanResponse): string {
  if (result.report.validation.mode === "context") return "Context Only";
  const aiAssessment = result.report.stats.ai?.publicSurfaceAssessment;
  if (aiAssessment?.status === "limited_public_surface") return "Limited AI Runtime Surface";
  if (result.report.confidence.recommendation === "incomplete") return "Limited Runtime Validation";
  if (result.report.confidence.recommendation === "approved" && isScopeAwareApprovedSurface(result)) return "Approved Surface";
  if ((result.report.stats.coverage?.notTested?.length ?? 0) > 0) return "Partial Runtime Validation";
  return "Full Runtime Surface";
}

function scopeSummary(result: ScanResponse): string | undefined {
  if (result.report.validation.mode === "context") {
    return "Launch not required. Guardian performed context-only validation on the reviewed repository files.";
  }
  const aiAssessment = result.report.stats.ai?.publicSurfaceAssessment;
  if (aiAssessment?.status === "limited_public_surface") {
    return "Guardian approved the public AI product surface. No executable AI workflow was confirmed, so AI-specific runtime attacks were limited in scope.";
  }
  if (result.report.confidence.recommendation === "incomplete") {
    return "Runtime exploration could not safely progress beyond the reachable public surface. Guardian is reporting the validated surface and the missing depth separately.";
  }
  if (result.report.confidence.recommendation === "approved" && isScopeAwareApprovedSurface(result)) {
    return "Validation completed successfully. Evidence quality reflects validation depth, not decision uncertainty.";
  }
  if ((result.report.stats.coverage?.notTested?.length ?? 0) > 0) {
    return "Guardian validated the reachable runtime surface, but some expected workflows or deeper runtime states were not validated.";
  }
  return undefined;
}

function scopeTitle(result: ScanResponse): string {
  if (result.report.validation.mode === "context") return "Context-Only Validation";
  const aiAssessment = result.report.stats.ai?.publicSurfaceAssessment;
  if (aiAssessment?.status === "limited_public_surface") return "Scope-Aware Approval";
  if (result.report.confidence.recommendation === "incomplete") return "Validation Scope Limitation";
  if (result.report.confidence.recommendation === "approved" && isScopeAwareApprovedSurface(result)) return "Approved Surface";
  if ((result.report.stats.coverage?.notTested?.length ?? 0) > 0) return "Scope Limitation";
  return "Validated Surface";
}

function whyHeading(result: ScanResponse): string {
  if (result.report.validation.mode === "context") return "What Guardian reviewed before operational use";
  if (result.report.confidence.recommendation === "incomplete") return "Why Guardian marked this validation incomplete";
  if (result.report.confidence.gateStatus === "failed") return "Why Guardian blocked this release";
  if (result.report.confidence.recommendation === "review") return "Why Guardian recommends review";
  return "Why Guardian approved this surface";
}

function isScopeAwareApprovedSurface(result: ScanResponse): boolean {
  if (result.report.confidence.recommendation !== "approved") return false;
  if (result.report.validation.targetKind !== "public_url") return false;
  const evidenceQuality = result.report.confidence.evidenceQuality ?? fallbackEvidenceQuality(result.report.findings);
  return evidenceQuality === "low" || evidenceQuality === "medium";
}

function isLowCoverageReview(result: ScanResponse): boolean {
  return result.report.confidence.gateStatus === "passed"
    && (result.report.stats.coverage?.score ?? 100) < 50
    && result.report.confidence.gateReasons.some((reason) => /low validation coverage/i.test(reason));
}

function deployDecisionLabel(result: ScanResponse): string {
  if (result.report.validation.mode === "context") return result.report.validation.canValidate.toUpperCase();
  if (result.report.confidence.gateStatus === "failed") return "NO";
  if (result.report.confidence.recommendation === "review") return "REVIEW FIRST";
  return "YES";
}

function decisionSentence(result: ScanResponse): string {
  if (result.report.validation.mode === "context") return result.report.validation.summary;
  if (result.report.confidence.recommendation === "incomplete") {
    return "Guardian could not validate enough runtime surface to make a trustworthy deployment decision.";
  }
  if (result.report.confidence.gateStatus === "failed") return "This release should not be deployed until the blocking issues are resolved.";
  if (result.report.confidence.recommendation === "review") return "The release gate passed, but manual review is recommended before deployment.";
  if (approvalVariant(result) === "APPROVED_WITH_LIMITED_EVIDENCE") {
    return "Approved for the validated public surface, but evidence depth is limited.";
  }
  if (isScopeAwareApprovedSurface(result)) return "Guardian approved the validated public surface with scope-aware depth limits.";
  return "No blocking release risks were detected on the validated surface.";
}

function actionLine(result: ScanResponse): string {
  const count = result.report.findings.length;
  if (result.report.validation.mode === "context") {
    return count > 0
      ? `Review ${count} context finding${count === 1 ? "" : "s"} before using this repository setup.`
      : "Context-only validation completed.";
  }
  if (result.report.confidence.recommendation === "incomplete") {
    return "Validation stopped before deeper runtime coverage could be confirmed.";
  }
  if (result.report.confidence.gateStatus === "failed") return `Resolve ${count} finding${count === 1 ? "" : "s"} before release.`;
  if (isLowCoverageReview(result) && count === 0) return "Guardian could not fully validate this release.";
  if (result.report.confidence.recommendation === "review") return `Before deploying, review ${count} finding${count === 1 ? "" : "s"}.`;
  if (isScopeAwareApprovedSurface(result)) return "Validation completed successfully on the reachable public surface.";
  return "Deployment gate passed.";
}

function recommendedAction(result: ScanResponse): string {
  if (result.report.validation.mode === "context") {
    return result.report.findings.length > 0
      ? "Review context findings before using this repository in a release or setup workflow."
      : "No context risks were detected in the reviewed repository files.";
  }
  if (result.report.confidence.recommendation === "incomplete") {
    return "Provide authenticated access or a dedicated test environment to increase confidence.";
  }
  if (result.report.confidence.gateStatus === "failed") return "Fix blocking findings and rerun Guardian before release.";
  if (isLowCoverageReview(result)) return "Review before deployment or provide test credentials for deeper validation.";
  if (result.report.findings.some((finding) => isProtectedRouteReview(finding.title))) {
    return "Review authentication model before release.";
  }
  if (result.report.findings.some((finding) => /rate limiting/i.test(finding.title))) {
    return "Review abuse protection before release.";
  }
  if (result.report.confidence.recommendation === "review") return "Review non-blocking findings before release.";
  if (isScopeAwareApprovedSurface(result) || approvalVariant(result) === "APPROVED_WITH_LIMITED_EVIDENCE") {
    return "Use a staging environment or authenticated access if deeper runtime validation is required.";
  }
  return "Release can proceed.";
}

function approvalVariant(result: ScanResponse): string {
  const recommendation = String(result.report.confidence.recommendation ?? "").toLowerCase();
  const evidenceQuality = String(result.report.confidence.evidenceQuality ?? "").toLowerCase();
  const confidenceBand = String(result.report.confidence.confidenceBand ?? "").toLowerCase();
  if (recommendation !== "approved") return recommendation.toUpperCase();
  if (result.report.validation.targetKind === "public_url" && result.report.stats.ai?.publicSurfaceAssessment) {
    return "APPROVED_PUBLIC_SURFACE_ONLY";
  }
  if (result.report.validation.targetKind === "public_url" && ["low", "medium"].includes(evidenceQuality)) {
    return "APPROVED_WITH_LIMITED_EVIDENCE";
  }
  if (["low", "limited"].includes(confidenceBand)) {
    return "APPROVED_WITH_LIMITED_EVIDENCE";
  }
  return "APPROVED";
}

function nextSteps(result: ScanResponse): string[] {
  const findings = result.report.findings;
  const steps: string[] = [];
  if (isLowCoverageReview(result)) {
    steps.push("Provide staging test credentials for authenticated exploration.");
    steps.push("Rerun Guardian to validate authenticated workflows.");
  }
  if (findings.length === 0) return steps.length > 0 ? steps : ["Proceed with deployment using the normal release process."];
  for (const finding of findings.filter((item) => isProtectedRouteReview(item.title))) {
    steps.push(`Verify ${shortUrl(finding.evidence.url)} access policy.`);
  }
  if (findings.some((finding) => /api login endpoint did not show rate limiting|missing api rate limit/i.test(finding.title))) {
    steps.push("Add or verify API login throttling.");
  }
  if (findings.some((finding) => /sensitive json/i.test(finding.title))) {
    steps.push("Require authentication and filter sensitive API response fields.");
  }
  if (findings.some((finding) => /xss/i.test(finding.title))) {
    steps.push("Escape user-controlled content before rendering.");
  }
  if (findings.some((finding) => /sql/i.test(finding.title))) {
    steps.push("Use parameterized queries and verify login behavior against SQL payloads.");
  }
  if (findings.some((finding) => finding.category === "qa")) {
    steps.push("Fix broken user flows and rerun Guardian.");
  }
  return Array.from(new Set(steps)).slice(0, 5);
}

function whyCards(result: ScanResponse): WhyItem[] {
  const findings = [...result.report.findings].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
  if (result.report.validation.mode === "context") {
    return [
      { label: "No runnable web application was detected", tone: "warning" },
      { label: "Guardian performed context-only validation", tone: "positive" },
      ...(findings.length > 0
        ? [{ label: `${findings.length} context finding${findings.length === 1 ? "" : "s"} require review`, tone: "warning" as const }]
        : [{ label: "No context findings detected", tone: "positive" as const }])
    ];
  }
  if (findings.length === 0) return [
    { label: "No blocking findings detected", tone: "positive" },
    ...(result.report.confidence.recommendation === "incomplete"
      ? [{ label: "Runtime depth remained unconfirmed", target: "Provide authenticated access or a dedicated test environment", tone: "warning" as const }]
      : isLowCoverageReview(result)
        ? [{ label: "Low validation coverage", target: "Provide test credentials for deeper validation", tone: "warning" as const }]
        : isScopeAwareApprovedSurface(result)
          ? [{ label: "Validated reachable public surface", target: "Validation depth was intentionally limited to the reachable surface", tone: "positive" as const }]
          : [{ label: "Release gate passed", tone: "positive" as const }])
  ];
  const cards: WhyItem[] = [];
  if (!findings.some((finding) => finding.severity === "critical" || finding.severity === "high")) {
    cards.push({ label: "No confirmed high or critical security vulnerabilities", tone: "positive" });
  }
  if (result.report.confidence.recommendation === "review") {
    const routeExposure = findings.filter((item) => isProtectedRouteReview(item.title));
    if (routeExposure.length > 0) {
      cards.push({ label: `${routeExposure.length} protected-looking routes returned HTTP 200`, target: "No protected content observed", tone: "warning" });
    }
    const rateLimit = findings.filter((item) => /api login endpoint did not show rate limiting|missing api rate limit/i.test(item.title));
    if (rateLimit.length > 0) {
      cards.push({ label: "API login endpoint did not show throttling behavior", target: shortUrl(rateLimit[0].evidence.url), tone: "warning" });
    }
    if ((result.report.stats.coverage?.workflowScore ?? 100) < 50) {
      cards.push({ label: "Authentication and business workflows were not fully validated", tone: "warning" });
    }
    if (cards.length > 0) return cards;
  }
  for (const finding of findings.slice(0, 4)) {
    cards.push({
      label: compactFindingTitle(finding),
      target: shortUrl(finding.evidence.url),
      tone: finding.severity === "critical" || finding.severity === "high" ? "danger" : "warning"
    });
  }
  if (result.report.confidence.gateStatus === "failed") {
    cards.push({ label: "Do not deploy until blocking issues are resolved", tone: "danger" });
  }
  return cards;
}

function impactCards(result: ScanResponse): ImpactCardModel[] {
  const findings = result.report.findings;
  const authRisk = findings.some((finding) => /route accessible|auth|authorization|session|idor/i.test([finding.title, finding.description].join(" "))) ? "Medium" : "Low";
  const credentialRisk = findings.some((finding) => /rate limit|credential|login/i.test([finding.title, finding.description].join(" "))) ? "Medium" : "Low";
  const stabilityRisk = findings.some((finding) => finding.category === "qa" || finding.category === "runtime") ? severityImpact(findings.filter((finding) => finding.category === "qa" || finding.category === "runtime")) : "Low";
  return [
    { label: "Credential Stuffing Risk", value: credentialRisk, tone: impactTone(credentialRisk), description: credentialRisk === "Medium" ? "Login abuse controls need review." : "No login abuse signal detected." },
    { label: "Unauthorized Access Risk", value: authRisk, tone: impactTone(authRisk), description: authRisk === "Medium" ? "Protected route behavior needs review." : "No access control risk signal detected." },
    { label: "Production Stability Risk", value: stabilityRisk, tone: impactTone(stabilityRisk), description: stabilityRisk === "Low" ? "No major runtime stability signal detected." : "User flows may need release review." }
  ];
}

function severityImpact(findings: Finding[]): string {
  if (findings.some((finding) => finding.severity === "critical")) return "Critical";
  if (findings.some((finding) => finding.severity === "high")) return "High";
  if (findings.some((finding) => finding.severity === "medium")) return "Medium";
  return "Low";
}

function isProtectedRouteReview(title: string): boolean {
  return /protected route review|route accessible without authentication challenge/i.test(title);
}

function impactTone(value: string): ImpactCardModel["tone"] {
  switch (value.toLowerCase()) {
    case "critical":
      return "critical";
    case "high":
      return "high";
    case "medium":
      return "medium";
    default:
      return "low";
  }
}

function calculatePreLaunchRiskLevel(result: ScanResponse): string {
  const critical = result.report.findings.filter((item) => item.severity === "critical").length;
  const high = result.report.findings.filter((item) => item.severity === "high").length;
  const medium = result.report.findings.filter((item) => item.severity === "medium").length;
  if (critical > 0) return "critical";
  if (high > 0) return "high";
  if (medium > 0) return "medium";
  if ((result.report.stats.supplyChain?.score ?? 100) < 50 || (result.report.stats.configurationSecurity?.score ?? 100) < 50) return "medium";
  return "low";
}

function compactFindingTitle(finding: Finding): string {
  if (isProtectedRouteReview(finding.title)) return "Protected Route Review";
  if (/rate limit/i.test(finding.title)) return "API Rate Limiting";
  if (/sensitive json/i.test(finding.title)) return "Sensitive JSON Exposure";
  if (/xss/i.test(finding.title)) return "XSS";
  if (/sql/i.test(finding.title)) return "SQL Injection";
  if (/button/i.test(finding.title)) return "Broken Flow";
  if (/404/i.test(finding.title)) return "Broken Link";
  return finding.title;
}

function issueGroups(findings: Finding[]): IssueGroup[] {
  const grouped = new Map<string, Finding[]>();
  for (const finding of findings) {
    const key = issueKey(finding);
    grouped.set(key, [...(grouped.get(key) ?? []), finding]);
  }
  return Array.from(grouped.entries()).map(([key, items]) => {
    const sorted = [...items].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
    const first = sorted[0];
    const affectedLabel = affectedSummary(key, sorted);
    return {
      key,
      title: issueTitle(key, first),
      subtitle: affectedLabel,
      severity: first.severity,
      confidence: strongestClassification(sorted),
      action: sorted.some((finding) => finding.severity === "critical" || finding.severity === "high") ? "Fix" : "Review",
      firstFindingId: first.id
    };
  }).sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

function issueKey(finding: Finding): string {
  if (isProtectedRouteReview(finding.title)) return "auth-review";
  if (/api login endpoint did not show rate limiting|missing api rate limit/i.test(finding.title)) return "api-rate-limit";
  if (/sensitive json/i.test(finding.title)) return "sensitive-api";
  if (/xss/i.test(finding.title)) return "xss";
  if (/sql/i.test(finding.title)) return "sqli";
  if (/button|flow/i.test(finding.title)) return "qa-flow";
  if (/404/i.test(finding.title)) return "broken-link";
  return finding.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function issueTitle(key: string, finding: Finding): string {
  switch (key) {
    case "auth-review":
      return "Authentication Review";
    case "api-rate-limit":
      return "API Rate Limiting";
    case "sensitive-api":
      return "Sensitive API Exposure";
    case "xss":
      return "XSS";
    case "sqli":
      return "SQL Injection";
    case "qa-flow":
      return "Broken User Flow";
    case "broken-link":
      return "Broken Link";
    default:
      return compactFindingTitle(finding);
  }
}

function affectedSummary(key: string, findings: Finding[]): string {
  const count = findings.length;
  if (key === "auth-review") return `${count} affected route${count === 1 ? "" : "s"}`;
  if (key === "api-rate-limit") return `${count} affected endpoint${count === 1 ? "" : "s"}`;
  return `${count} finding${count === 1 ? "" : "s"}`;
}

function strongestClassification(findings: Finding[]): string {
  if (findings.some((finding) => finding.classification === "confirmed")) return "confirmed";
  if (findings.some((finding) => finding.classification === "suspected")) return "suspected";
  return findings[0]?.classification ?? "suspected";
}

function isApiFinding(finding: Finding): boolean {
  return /\/api\/|\/v1\/|\/graphql|api /i.test([finding.evidence.url, finding.title].join(" "));
}

function isAiFinding(finding: Finding): boolean {
  return /ai feature|prompt injection|system prompt|unsafe tool|assistant|\/chat/i.test([finding.title, finding.evidence.url, finding.description].join(" "));
}

function countSeverities(findings: Finding[]): Record<Severity, number> {
  return {
    critical: findings.filter((item) => item.severity === "critical").length,
    high: findings.filter((item) => item.severity === "high").length,
    medium: findings.filter((item) => item.severity === "medium").length,
    low: findings.filter((item) => item.severity === "low").length,
    info: findings.filter((item) => item.severity === "info").length
  };
}

function countApiEndpoints(findings: Finding[]): number {
  const endpoints = new Set<string>();
  findings.filter(isApiFinding).forEach((finding) => endpoints.add(shortUrl(finding.evidence.url)));
  return endpoints.size;
}

function countRoutesChecked(result: ScanResponse): number {
  if (typeof result.report.stats.routesChecked === "number") return result.report.stats.routesChecked;
  const routes = new Set<string>();
  addRoute(routes, result.report.target);
  for (const finding of result.report.findings) addRoute(routes, finding.evidence.url);
  return Math.max(routes.size, result.report.stats.pagesTested);
}

function addRoute(routes: Set<string>, value: string): void {
  const match = value.match(/https?:\/\/[^\s)]+/);
  const raw = match?.[0] ?? value;
  try {
    const url = new URL(raw);
    routes.add(`${url.pathname || "/"}${url.search}`);
  } catch {
    // Local path targets do not represent a route.
  }
}

function severityRank(severity: Severity): number {
  return { critical: 5, high: 4, medium: 3, low: 2, info: 1 }[severity];
}

function shortUrl(value: string): string {
  try {
    const url = new URL(value);
    return `${url.pathname}${url.search}${url.hash}` || value;
  } catch {
    return value;
  }
}

function formatCoverageStatus(status: CoverageStatus): string {
  return status.replace("-", " ");
}

function shortCoverageName(name: string): string {
  return name
    .replace(" exploration", " Flows")
    .replace(" user flows", "")
    .replace(" workflow", "")
    .replace(" coverage", " Endpoints")
    .replace("Security attack simulation", "Security Attacks");
}

function installStrategyLabel(value: string): string {
  switch (value) {
    case "npm-install":
      return "npm install";
    case "npm-ci":
      return "npm ci";
    case "legacy-peer-deps":
      return "npm install --legacy-peer-deps";
    case "skip":
      return "skip install";
    default:
      return "auto";
  }
}

function formatDuration(durationMs: number): string {
  const seconds = Math.round(durationMs / 1000);
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function anchorId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function copySteps(finding: Finding) {
  navigator.clipboard?.writeText(finding.evidence.reproductionSteps.map((step, index) => `${index + 1}. ${step}`).join("\n")).catch(() => undefined);
}


