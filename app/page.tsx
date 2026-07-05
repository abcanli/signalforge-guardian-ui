// @ts-nocheck
"use client";

import Link from "next/link";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as THREE from "three";

/* ================================================================================
   SIGNALFORGE GUARDIAN — "The Trust Layer Before Production"
   Final production-ready landing page.

   IMPLEMENTATION NOTE ON LIBRARIES
   The brief asks for React Three Fiber + Framer Motion. This sandbox only
   exposes the base `three` package (no r3f/drei/framer-motion binaries), so
   the 3D world is hand-built on raw three.js + requestAnimationFrame, and all
   "motion" is CSS transitions / keyframes driven by React state or
   IntersectionObserver. The code is modular (one scene hook, data-driven
   sections, data-driven form) specifically so it's a straightforward port
   into a project that does have r3f/framer-motion installed.

   FILE MAP
   1. CONTENT CONFIG        — copy, stats, nav links, form schema. Edit here.
   2. TEXTURE HELPERS        — canvas-generated glow/silhouette sprites
   3. useGuardianScene       — three.js world + render loop + scan sequence
   4. SHARED UI PIECES       — Reveal, HUD, MetricCard, EvidenceCard, TerminalCard
   5. SECTION RENDERERS      — one function per section "type"
   6. ROOT COMPONENT         — navbar + scroll wiring + section list + form
   ================================================================================ */

/* --------------------------------------------------------------------------
   1. CONTENT CONFIG
   -------------------------------------------------------------------------- */

const COLOR = {
  voidHex: "#05070d",
  panelHex: "#0b0f1c",
  guardianBlue: 0x4f7dff,
  guardianBlueHex: "#4f7dff",
  guardianViolet: 0x8b5cf6,
  guardianVioletHex: "#8b5cf6",
  gold: 0xd4af6a,
  goldHex: "#d4af6a",
  danger: 0xff3b5c,
  dangerHex: "#ff3b5c",
  amberHex: "#ffb454",
  emeraldHex: "#34d399",
  textHex: "#eef1fa",
  dimHex: "#8891a8",
};

const NAV_LINKS = [
  { label: "Runtime", target: "runtimeFlow" },
  { label: "Reports", target: "evidenceCollector" },
  { label: "Proof", target: "releaseIntelligence" },
  { label: "Signals", target: "useCases" },
  { label: "Alpha", target: "alphaForm" },
];

// One entry per full-screen scroll section. `type` selects which renderer
// from SECTION_RENDERERS (below) draws the section's unique content.
const SECTIONS = [
  {
    id: "hero",
    type: "hero",
    eyebrow: "SIGNALFORGE GUARDIAN — PRIVATE ALPHA",
    title: "Stop Deploying With Confidence.\nStart Deploying With Evidence.",
    body: "SignalForge Guardian validates real application behavior before deployment — testing flows, attacking runtime boundaries, collecting evidence, and generating release-ready decisions.",
  },
  {
    id: "scanPanel",
    type: "scanPanel",
    eyebrow: "RUNTIME SCAN",
    title: "Point Guardian at a running build.",
    body: "Guardian launches your application in an isolated runtime, then tests it the way a real user — and a real attacker — would.",
  },
  {
    id: "publicSurface",
    type: "standard",
    eyebrow: "STAGE 01 — PUBLIC SURFACE",
    title: "Map the public surface\nbefore release.",
    body: "Guardian discovers what your application exposes to the outside world before users, bots, or attackers reach it.",
    stats: [
      { label: "Public routes discovered", value: "14" },
      { label: "API entry points mapped", value: "6" },
      { label: "Exposed surfaces flagged", value: "2" },
    ],
  },
  {
    id: "runtimeFlow",
    type: "standard",
    eyebrow: "STAGE 02 — RUNTIME FLOW VALIDATION",
    title: "Test real user journeys,\nnot just source code.",
    body: "Guardian launches your app and validates whether critical flows — signup, login, dashboard, checkout, profile, logout — actually work before deployment.",
    stats: [
      { label: "Login flow", value: "Passed" },
      { label: "Checkout flow", value: "Failed at payment step" },
      { label: "Profile route", value: "Runtime error" },
    ],
  },
  {
    id: "authBoundary",
    type: "standard",
    eyebrow: "STAGE 03 — AUTH BOUNDARY",
    title: "Validate authentication and\nsession boundaries before production.",
    body: "Guardian checks whether protected areas behave correctly across logged-in, logged-out, and unauthorized states.",
    stats: [
      { label: "Protected dashboard", value: "Verified" },
      { label: "Unauthorized profile access", value: "Blocked" },
      { label: "IDOR candidate", value: "Found — needs review" },
    ],
  },
  {
    id: "attackSimulation",
    type: "standard",
    eyebrow: "STAGE 04 — RUNTIME ATTACK SIMULATION",
    title: "Attack the running application\nbefore production does.",
    body: "Guardian safely simulates runtime attacks — XSS, SQL injection, CSRF, redirect abuse, auth bypass, workflow abuse — and records what actually happened.",
    stats: [
      { label: "XSS attempt", value: "Blocked" },
      { label: "Dangerous redirect", value: "Detected" },
      { label: "CSRF protection", value: "Missing — flagged" },
    ],
  },
  {
    id: "evidenceCollector",
    type: "evidence",
    eyebrow: "STAGE 05 — EVIDENCE COLLECTOR",
    title: "Every finding comes\nwith evidence.",
    body: "Guardian does not just say something is risky. It shows what happened, where it happened, and how to reproduce it.",
  },
  {
    id: "releaseIntelligence",
    type: "releaseIntelligence",
    eyebrow: "RELEASE INTELLIGENCE CENTER",
    title: "Turn runtime evidence\ninto release decisions.",
    body: "Guardian converts validation results into a clear deployment recommendation your team can use in CI/CD.",
  },
  {
    id: "cicdGate",
    type: "cicd",
    eyebrow: "CI/CD RELEASE GATE",
    title: "Block risky releases\nbefore they reach users.",
    body: "Use Guardian as a release gate in CI/CD. Approve healthy builds, review suspicious ones, and block critical runtime failures.",
  },
  {
    id: "useCases",
    type: "useCases",
    eyebrow: "BUILT FOR HOW YOU SHIP",
    title: "One trust layer,\nfour teams that need it.",
    body: "Whoever owns the release decision, Guardian gives them evidence instead of a guess.",
  },
  {
    id: "finalTrust",
    type: "finalTrust",
    eyebrow: "THE TRUST LAYER BEFORE PRODUCTION",
    title: "Deploy only when\nthe evidence says you can.",
    body: "SignalForge Guardian is the runtime trust layer before production.",
  },
  {
    id: "alphaForm",
    type: "alphaForm",
    eyebrow: "REQUEST PRIVATE ALPHA ACCESS",
    title: "Join the private alpha.",
    body: "We are opening SignalForge Guardian to a small group of engineering, QA, security, and AI-native product teams.",
  },
];

// Camera waypoints, one per section above (index-aligned with SECTIONS).
const CAMERA_PATH = [
  { pos: [0, 1.6, 20], look: [0, 0.6, -20] }, // hero — wide shot of the whole pipeline
  { pos: [0, 2.2, 10], look: [0, 0.8, -10] }, // scan panel — push in slightly
  { pos: [0, 3, -4], look: [0, 0.4, -18] }, // public surface
  { pos: [2.2, 2.2, -26], look: [0, 0.6, -40] }, // runtime flow
  { pos: [-2, 1.4, -46], look: [0, 1.2, -56] }, // auth boundary
  { pos: [2.4, 2, -62], look: [0, 0.6, -76] }, // attack simulation
  { pos: [-2.4, 2.2, -92], look: [0.4, 0.8, -100] }, // evidence collector
  { pos: [0, 3, -110], look: [0, 1.4, -122] }, // release intelligence (approaching gate)
  { pos: [0, 2.4, -128], look: [0, 1.2, -140] }, // cicd gate (through the gate)
  { pos: [1.6, 2, -142], look: [0, 1, -150] }, // use cases — calmer, mostly stationary
  { pos: [0, 2.8, -150], look: [0, 1.4, -160] }, // final trust — cinematic hold on the gate
  { pos: [0, 2.4, -156], look: [0, 1.2, -164] }, // alpha form — settled, stable
];

// Ambient architecture (non-clickable) — endpoints/services/auth/db, some
// flagged red until Guardian validates them.
const NODES = [
  { id: "n-endpoint-1", pos: [-4, 1.2, -6], type: "endpoint", risk: true, label: "/checkout" },
  { id: "n-endpoint-2", pos: [3.5, -0.6, -12], type: "endpoint", risk: false, label: "/status" },
  { id: "n-endpoint-3", pos: [-2.5, -1.4, -18], type: "endpoint", risk: true, label: "/webhook" },
  { id: "n-api-1", pos: [3, 1.6, -28], type: "api", risk: false, label: "orders-svc" },
  { id: "n-api-2", pos: [-3.6, 0.4, -34], type: "api", risk: true, label: "payments-svc" },
  { id: "n-api-3", pos: [1.8, -1.6, -40], type: "api", risk: false, label: "inventory-svc" },
  { id: "n-auth-1", pos: [0, 0.6, -50], type: "auth", risk: false, label: "auth-gate" },
  { id: "n-db-1", pos: [-2.8, -0.4, -98], type: "db", risk: false, label: "evidence-store" },
  { id: "n-db-2", pos: [2.6, 1.2, -104], type: "db", risk: false, label: "score-engine" },
];

// Clickable threats scattered through the runtime world.
const THREATS = [
  { id: "t-bug-1", kind: "bug", pos: [-3.2, 0.5, -8], message: "Broken route validated", delta: 5 },
  { id: "t-bug-2", kind: "bug", pos: [2.6, -1.1, -22], message: "Runtime flow failed — logged", delta: 4 },
  { id: "t-bug-3", kind: "bug", pos: [-1.4, 1.3, -36], message: "Evidence collected", delta: 4 },
  { id: "t-packet-1", kind: "packet", pos: [1.6, 0.6, -15], message: "XSS attempt blocked", delta: 7 },
  { id: "t-packet-2", kind: "packet", pos: [-3, -0.8, -30], message: "Dangerous redirect detected", delta: 5 },
  { id: "t-packet-3", kind: "packet", pos: [3.2, 1.4, -64], message: "SQL injection did not execute", delta: 7 },
  { id: "t-hacker-1", kind: "hacker", pos: [1.6, -0.6, -48], message: "Auth boundary verified", delta: 8 },
  { id: "t-hacker-2", kind: "hacker", pos: [-2.2, 1.6, -56], message: "Session hijack attempt denied", delta: 8 },
  { id: "t-hacker-3", kind: "hacker", pos: [0.6, 0.8, -70], message: "Release gate updated", delta: 6 },
];

// Runtime journey path (Stage 02): signup -> login -> dashboard -> checkout -> profile -> logout
const JOURNEY_STEPS = [
  { label: "signup", pos: [2.6, 1, -25] },
  { label: "login", pos: [1.6, 1.6, -31] },
  { label: "dashboard", pos: [-0.4, 0.8, -37] },
  { label: "checkout", pos: [-1.8, 1.8, -43] },
  { label: "profile", pos: [0.2, 1.2, -49] },
  { label: "logout", pos: [1.4, 0.8, -55] },
];

// Labeled zones shown as floating HTML tags over the hero's wide shot.
const ZONES = [
  { label: "Public Surface", pos: [-3, 2.2, -14] },
  { label: "API Layer", pos: [3, 1.6, -32] },
  { label: "Auth Boundary", pos: [0, 1.8, -50] },
  { label: "Runtime Journey", pos: [2, 2.4, -40] },
  { label: "Release Gate", pos: [0, 2.4, -128] },
];

const SCAN_LOADING_STEPS = [
  "Discovering public surface...",
  "Testing user journeys...",
  "Validating auth boundaries...",
  "Simulating runtime attacks...",
  "Collecting evidence...",
  "Generating release decision...",
];

const SCAN_DEFAULTS = {
  url: "https://demo.signalforge.dev",
  environment: "Staging",
  severity: "High",
  mode: "Full Runtime Validation",
};

const SEVERITY_COUNTS = { critical: 1, high: 3, medium: 5, low: 2 }; // placeholder findings mix
const RUN_STATS = { pagesTested: 24, flowsTested: 6, attackSimulations: 18, evidenceCollected: 32 };

const EVIDENCE_CARDS = [
  { label: "Screenshot", tag: "checkout.png", severity: "Critical" },
  { label: "HAR trace", tag: "auth-flow.har", severity: "High" },
  { label: "Repro steps", tag: "3 steps generated", severity: "Medium" },
  { label: "Finding summary", tag: "CSRF protection missing", severity: "High" },
  { label: "Log excerpt", tag: "runtime-exception.log", severity: "Critical" },
  { label: "Severity tag", tag: "Auto-assigned", severity: "Low" },
];

const USE_CASES = [
  { audience: "For AI-built apps", copy: "Validate what AI generated before shipping it." },
  { audience: "For QA teams", copy: "Automate runtime flow validation and evidence collection." },
  { audience: "For security teams", copy: "Simulate runtime attack paths before production." },
  { audience: "For founders", copy: "Deploy with evidence when your team is small and shipping fast." },
];

const HERO_STATS = [
  { label: "Attack families", value: "QA + Security + AI" },
  { label: "Decision model", value: "Striker / Defender / Judge" },
  { label: "Deployment posture", value: "Scope-aware release gate" },
];

const HERO_VALIDATED_ITEMS = [
  "Anonymous exploration",
  "API edge checks",
  "Auth boundary attempted",
  "Evidence attached",
];

// Early-access form schema — data-driven so fields are easy to add/edit.
const FORM_FIELDS = [
  { name: "name", label: "Name", type: "text", required: true, placeholder: "Ada Lovelace" },
  { name: "email", label: "Work email", type: "email", required: true, placeholder: "ada@company.com" },
  { name: "company", label: "Company / Project", type: "text", required: true, placeholder: "Analytical Engine Co." },
  {
    name: "role",
    label: "Role",
    type: "select",
    required: true,
    options: ["Founder", "CTO", "Engineering Lead", "QA Engineer", "Security Engineer", "Product Manager", "Developer"],
  },
  { name: "teamSize", label: "Team size", type: "select", required: true, options: ["Solo", "2–5", "6–20", "21–100", "100+"] },
  { name: "building", label: "What are you building?", type: "textarea", required: false, placeholder: "A couple of sentences is plenty." },
  {
    name: "workflow",
    label: "Current validation workflow",
    type: "select",
    required: true,
    options: ["Manual QA", "Automated E2E tests", "Static security scanning", "CI/CD checks", "Bug bounty / pentest", "No clear process yet"],
  },
  {
    name: "risk",
    label: "Biggest release risk",
    type: "select",
    required: true,
    options: ["Broken user flows", "Authentication issues", "Security vulnerabilities", "AI-generated code quality", "Lack of evidence before deployment", "Too much manual testing"],
  },
  {
    name: "appType",
    label: "Application type",
    type: "select",
    required: true,
    options: ["SaaS", "AI app", "Marketplace", "Fintech", "Internal tool", "Developer tool", "E-commerce", "Other"],
  },
  {
    name: "useCase",
    label: "Preferred alpha use case",
    type: "select",
    required: true,
    options: ["Validate staging app before deploy", "Test AI-generated app behavior", "Collect release evidence", "Add CI/CD release gate", "Security runtime validation", "QA automation support"],
  },
];

const BASE_SCORE = 42;
const MAX_SCORE = 97;

/* --------------------------------------------------------------------------
   2. TEXTURE HELPERS (canvas-generated, no external image assets)
   -------------------------------------------------------------------------- */

function makeGlowTexture(hexColor) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, hexColor + "ff");
  grd.addColorStop(0.35, hexColor + "88");
  grd.addColorStop(1, hexColor + "00");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeHackerTexture(hexColor) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = hexColor;
  ctx.beginPath();
  ctx.arc(64, 46, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(30, 118);
  ctx.quadraticCurveTo(64, 58, 98, 118);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/* --------------------------------------------------------------------------
   3. THE 3D SCENE HOOK
   Owns the renderer/scene/camera lifecycle, the render loop, the scroll ->
   camera mapping, click-to-clean interactions, and an auto-play scan
   sequence the "Start Runtime Scan" button can trigger.
   -------------------------------------------------------------------------- */

function useGuardianScene(canvasRef, zoneLabelRefs, onThreatCleaned) {
  const stateRef = useRef({
    scrollProgress: 0,
    demoOverrideProgress: null, // when set, overrides scroll-driven camera (used by the scan demo)
    pointerX: 0,
    pointerY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isMobile = window.innerWidth < 768;
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(COLOR.voidHex, 0.018);

    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 320);
    camera.position.set(0, 1.6, 20);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(COLOR.voidHex, 1);

    // ---- Lighting ----
    scene.add(new THREE.AmbientLight(0x223355, 0.9));
    const key = new THREE.PointLight(COLOR.gold, 1.1, 60);
    key.position.set(6, 8, 8);
    scene.add(key);
    const rim = new THREE.PointLight(COLOR.guardianBlue, 1.4, 160);
    rim.position.set(-8, -4, -60);
    scene.add(rim);

    // ---- Starfield ----
    const starCount = isMobile ? 350 : 900;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 150;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 90;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 220 - 60;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x6b7bb8, size: 0.09, transparent: true, opacity: 0.55 })
    );
    scene.add(stars);

    // ---- Pipeline backbone tracing the full camera path ----
    const backboneCurve = new THREE.CatmullRomCurve3(
      CAMERA_PATH.map((w) => new THREE.Vector3(w.look[0], w.look[1] - 2, w.look[2]))
    );
    const backboneMat = new THREE.MeshBasicMaterial({ color: COLOR.guardianBlue, transparent: true, opacity: 0.32 });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(backboneCurve, 140, 0.045, 8, false), backboneMat));

    const pulseTex = makeGlowTexture(COLOR.guardianBlueHex);
    const pulses = [];
    for (let i = 0; i < (isMobile ? 6 : 12); i++) {
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: pulseTex, color: COLOR.guardianBlueHex, transparent: true }));
      spr.scale.setScalar(0.7);
      spr.userData.t = i / 12;
      spr.userData.speed = 0.02 + Math.random() * 0.01;
      scene.add(spr);
      pulses.push(spr);
    }

    // ---- Ambient architecture nodes ----
    const glowRisk = makeGlowTexture(COLOR.dangerHex);
    const glowSafe = makeGlowTexture(COLOR.guardianVioletHex);
    const nodeMeshes = [];
    NODES.forEach((n, idx) => {
      const geomByType = {
        endpoint: new THREE.IcosahedronGeometry(0.42, 0),
        api: new THREE.BoxGeometry(0.62, 0.62, 0.62),
        auth: new THREE.TorusGeometry(0.65, 0.14, 12, 24),
        db: new THREE.CylinderGeometry(0.5, 0.5, 0.5, 16),
      };
      const mesh = new THREE.Mesh(
        geomByType[n.type] || new THREE.IcosahedronGeometry(0.4, 0),
        new THREE.MeshStandardMaterial({
          color: n.risk ? COLOR.danger : COLOR.guardianViolet,
          emissive: n.risk ? COLOR.danger : COLOR.guardianViolet,
          emissiveIntensity: 0.6,
          metalness: 0.4,
          roughness: 0.35,
          transparent: true,
          opacity: 0.92,
        })
      );
      mesh.position.set(...n.pos);
      mesh.userData = { ...n, spinSeed: idx };
      scene.add(mesh);

      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: n.risk ? glowRisk : glowSafe, transparent: true, opacity: 0.5 }));
      glow.scale.setScalar(1.8);
      glow.position.copy(mesh.position);
      scene.add(glow);

      nodeMeshes.push({ mesh, glow, data: n });
    });

    // ---- Runtime journey path ----
    const journeyCurve = new THREE.CatmullRomCurve3(JOURNEY_STEPS.map((s) => new THREE.Vector3(...s.pos)));
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(journeyCurve, 90, 0.06, 8, false),
        new THREE.MeshBasicMaterial({ color: COLOR.gold, transparent: true, opacity: 0.55 })
      )
    );
    JOURNEY_STEPS.forEach((s) => {
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshBasicMaterial({ color: COLOR.gold }));
      marker.position.set(...s.pos);
      scene.add(marker);
    });
    const agents = [];
    for (let i = 0; i < 3; i++) {
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(COLOR.guardianBlueHex), transparent: true }));
      spr.scale.setScalar(0.55);
      spr.userData.t = i / 3;
      scene.add(spr);
      agents.push(spr);
    }

    // ---- Threats (clickable + auto-triggerable by the scan demo) ----
    const hackerTex = makeHackerTexture(COLOR.dangerHex);
    const threatVisuals = [];
    THREATS.forEach((t) => {
      let mesh;
      if (t.kind === "bug") {
        mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({ color: COLOR.danger, emissive: COLOR.danger, emissiveIntensity: 0.8, roughness: 0.4 })
        );
      } else if (t.kind === "packet") {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.38, 0.38),
          new THREE.MeshStandardMaterial({ color: COLOR.danger, emissive: COLOR.danger, emissiveIntensity: 0.9 })
        );
      } else {
        mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: hackerTex, transparent: true }));
        mesh.scale.set(1.1, 1.1, 1);
      }
      mesh.position.set(...t.pos);
      mesh.userData = { threatId: t.id, spinSeed: Math.random() * 10 };
      scene.add(mesh);

      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(COLOR.dangerHex), transparent: true, opacity: 0.55 }));
      aura.scale.setScalar(1.1);
      aura.position.copy(mesh.position);
      scene.add(aura);

      threatVisuals.push({ mesh, aura, data: t, cleaned: false, cleanProgress: 0 });
    });

    // ---- Final release gate ----
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 1.6, -150);
    const gateRing = new THREE.Mesh(
      new THREE.TorusGeometry(4, 0.18, 16, 48),
      new THREE.MeshStandardMaterial({ color: COLOR.guardianBlue, emissive: COLOR.guardianBlue, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.25 })
    );
    gateGroup.add(gateRing);
    const gateField = new THREE.Mesh(
      new THREE.CircleGeometry(3.7, 40),
      new THREE.MeshBasicMaterial({ color: COLOR.guardianViolet, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
    );
    gateGroup.add(gateField);
    scene.add(gateGroup);

    // A second, smaller "CI/CD gate" ring earlier in the path (Build->Deploy stage)
    const miniGate = new THREE.Mesh(
      new THREE.TorusGeometry(2.4, 0.1, 12, 36),
      new THREE.MeshBasicMaterial({ color: COLOR.guardianBlueHex, transparent: true, opacity: 0.5 })
    );
    miniGate.position.set(0, 1.2, -128);
    scene.add(miniGate);

    // ---- Scan-beam pool (transient rings spawned by clicks/demo) ----
    const scanBeams = [];
    function spawnScanBeam(position, color) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.05, 0.16, 32),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.position.copy(position);
      ring.lookAt(camera.position);
      scene.add(ring);
      scanBeams.push({ mesh: ring, life: 0 });
    }

    // Shared "clean a threat" routine used by both raycast clicks and the
    // automated scan-demo sequence, so both paths behave identically.
    function triggerClean(tv) {
      if (!tv || tv.cleaned) return;
      tv.cleaned = true;
      spawnScanBeam(tv.mesh.position, COLOR.guardianBlue);
      onThreatCleaned(tv.data);
    }
    function autoCleanNext() {
      const next = threatVisuals.find((tv) => !tv.cleaned);
      if (next) triggerClean(next);
    }
    function pulseAtNode(nodeType) {
      const target = nodeMeshes.find((nm) => nm.data.type === nodeType);
      if (target) spawnScanBeam(target.mesh.position, COLOR.guardianVioletHex);
    }

    // ---- Raycasting for click/tap ----
    const raycaster = new THREE.Raycaster();
    const mouseNDC = new THREE.Vector2(999, 999);
    function ndcFromEvent(e) {
      const rect = canvas.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      mouseNDC.x = ((cx - rect.left) / rect.width) * 2 - 1;
      mouseNDC.y = -((cy - rect.top) / rect.height) * 2 + 1;
    }
    function handlePointerMove(e) {
      ndcFromEvent(e);
      stateRef.current.pointerX = mouseNDC.x;
      stateRef.current.pointerY = mouseNDC.y;
    }
    function handleClick(e) {
      ndcFromEvent(e);
      raycaster.setFromCamera(mouseNDC, camera);
      const targets = threatVisuals.filter((tv) => !tv.cleaned).map((tv) => tv.mesh);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const tv = threatVisuals.find((v) => v.mesh === hits[0].object);
        triggerClean(tv);
      }
    }
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("click", handleClick);

    function handleResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener("resize", handleResize);

    // ---- Render loop ----
    const startedAt = performance.now();
    let rafId;
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();
    const projected = new THREE.Vector3();

    function animate() {
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startedAt) / 1000;
      const progress = stateRef.current.demoOverrideProgress ?? stateRef.current.scrollProgress;

      const segCount = CAMERA_PATH.length - 1;
      const seg = Math.min(segCount - 0.0001, Math.max(0, progress) * segCount);
      const i = Math.floor(seg);
      const f = seg - i;
      const a = CAMERA_PATH[i];
      const b = CAMERA_PATH[Math.min(i + 1, CAMERA_PATH.length - 1)];
      tmpPos.set(a.pos[0], a.pos[1], a.pos[2]).lerp(new THREE.Vector3(...b.pos), f);
      tmpLook.set(a.look[0], a.look[1], a.look[2]).lerp(new THREE.Vector3(...b.look), f);
      if (!reducedMotion) {
        tmpPos.x += Math.sin(t * 0.15) * 0.15;
        tmpPos.y += Math.sin(t * 0.2) * 0.08;
        tmpPos.x += stateRef.current.pointerX * 0.35;
        tmpPos.y += stateRef.current.pointerY * 0.18;
        tmpLook.x += stateRef.current.pointerX * 0.6;
        tmpLook.y += stateRef.current.pointerY * 0.25;
      }
      camera.position.copy(tmpPos);
      camera.lookAt(tmpLook);

      if (!reducedMotion) stars.rotation.y = t * 0.004;

      // Fog + rim light drift from a "risk" tint early to a calm blue/violet
      // tint by the end — the uncertain -> validated visual transformation.
      const calm = new THREE.Color(COLOR.voidHex);
      const riskTinted = new THREE.Color(0x150a10);
      const fogColor = riskTinted.clone().lerp(calm, Math.min(1, progress * 1.3));
      scene.fog.color.copy(fogColor);
      renderer.setClearColor(fogColor, 1);

      nodeMeshes.forEach(({ mesh, glow, data }, idx) => {
        const pulse = 0.6 + Math.sin(t * 2 + idx) * 0.25;
        mesh.material.emissiveIntensity = data.risk ? 0.5 + Math.sin(t * 4 + idx) * 0.35 : pulse * 0.6;
        glow.material.opacity = data.risk ? 0.35 + Math.sin(t * 4 + idx) * 0.2 : 0.3;
        if (!reducedMotion) {
          mesh.rotation.y = t * 0.3 + idx;
          mesh.rotation.x = Math.sin(t * 0.4 + idx) * 0.2;
        }
      });

      if (!reducedMotion) {
        pulses.forEach((spr) => {
          spr.userData.t = (spr.userData.t + spr.userData.speed * 0.01) % 1;
          spr.position.copy(backboneCurve.getPointAt(spr.userData.t));
        });
        agents.forEach((spr) => {
          spr.userData.t = (spr.userData.t + 0.00028) % 1;
          const p = journeyCurve.getPointAt(spr.userData.t);
          spr.position.copy(p);
          spr.position.y += 0.15;
        });
      }

      threatVisuals.forEach((tv) => {
        const { mesh, aura, cleaned } = tv;
        if (!reducedMotion) {
          mesh.position.y += Math.sin(t * 1.5 + tv.data.pos[0]) * 0.0006;
          if (mesh.rotation) mesh.rotation.y = t * 0.6 + mesh.userData.spinSeed;
        }
        if (cleaned && tv.cleanProgress < 1) tv.cleanProgress = Math.min(1, tv.cleanProgress + 0.03);
        const col = new THREE.Color(COLOR.danger).lerp(new THREE.Color(COLOR.guardianBlue), tv.cleanProgress);
        if (mesh.material.color) mesh.material.color.copy(col);
        if (mesh.material.emissive) mesh.material.emissive.copy(col);
        aura.material.color.copy(col);
        aura.material.opacity = (cleaned ? 0.25 : 0.55) + Math.sin(t * 3) * 0.08;
        aura.position.copy(mesh.position);
      });

      for (let idx = scanBeams.length - 1; idx >= 0; idx--) {
        const b2 = scanBeams[idx];
        b2.life += 0.035;
        b2.mesh.scale.setScalar(0.3 + b2.life * 5);
        b2.mesh.material.opacity = Math.max(0, 0.9 - b2.life * 1.1);
        b2.mesh.lookAt(camera.position);
        if (b2.life > 1) {
          scene.remove(b2.mesh);
          b2.mesh.geometry.dispose();
          b2.mesh.material.dispose();
          scanBeams.splice(idx, 1);
        }
      }

      if (!reducedMotion) {
        gateGroup.rotation.z = t * 0.05;
        gateField.rotation.z = -t * 0.08;
        miniGate.rotation.z = -t * 0.06;
      }

      // Project zone labels (hero) from 3D -> screen space, writing directly
      // to DOM style for performance (no React re-render per frame).
      ZONES.forEach((z, idx) => {
        const el = zoneLabelRefs.current[idx];
        if (!el) return;
        projected.set(...z.pos).project(camera);
        const visible = projected.z < 1 && progress < 0.18;
        if (!visible) {
          el.style.opacity = "0";
        } else {
          const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
          const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
          el.style.transform = `translate(${x}px, ${y}px)`;
          el.style.opacity = "1";
        }
      });

      renderer.render(scene, camera);
    }
    animate();

    stateRef.current.setGateColor = (hex) => {
      gateRing.material.color.set(hex);
      gateRing.material.emissive.set(hex);
      gateField.material.color.set(hex);
      miniGate.material.color.set(hex);
    };
    stateRef.current.autoCleanNext = autoCleanNext;
    stateRef.current.pulseAtNode = pulseAtNode;
    stateRef.current.spawnScanBeamAt = (pos, hex) => spawnScanBeam(new THREE.Vector3(...pos), hex);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("click", handleClick);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => m.dispose());
      });
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return stateRef;
}

/* --------------------------------------------------------------------------
   4. SHARED UI PIECES
   -------------------------------------------------------------------------- */

function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio > 0.3), {
      threshold: [0, 0.3, 1],
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"} ${className}`}>
      {children}
    </div>
  );
}

function Panel({ children, className = "" }) {
  return (
    <div className={`rounded-xl border border-white/10 backdrop-blur-md ${className}`} style={{ background: "rgba(9,12,22,0.55)" }}>
      {children}
    </div>
  );
}

function SectionHeader({ eyebrow, title, body }) {
  return (
    <>
      <p className="sfg-mono text-xs tracking-[0.25em] mb-4" style={{ color: COLOR.goldHex }}>
        {eyebrow}
      </p>
      <h2 className="sfg-display text-3xl sm:text-5xl font-semibold leading-tight whitespace-pre-line mb-5" style={{ color: COLOR.textHex }}>
        {title}
      </h2>
      <p className="sfg-body text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: COLOR.dimHex }}>
        {body}
      </p>
    </>
  );
}

function StatRow({ stats }) {
  if (!stats) return null;
  return (
    <div className="mt-7 space-y-2 max-w-md">
      {stats.map((s) => (
        <div key={s.label} className="flex justify-between items-baseline border-b border-white/10 pb-2">
          <span className="sfg-body text-sm" style={{ color: COLOR.dimHex }}>
            {s.label}
          </span>
          <span className="sfg-mono text-sm" style={{ color: COLOR.textHex }}>
            {s.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function MetricCard({ label, value, valueColor }) {
  return (
    <Panel className="p-4">
      <p className="sfg-mono text-[10px] tracking-[0.15em]" style={{ color: COLOR.dimHex }}>
        {label.toUpperCase()}
      </p>
      <p className="sfg-display text-2xl mt-1.5" style={{ color: valueColor || COLOR.textHex }}>
        {value}
      </p>
    </Panel>
  );
}

const SEVERITY_COLOR = { Critical: COLOR.dangerHex, High: COLOR.amberHex, Medium: COLOR.guardianBlueHex, Low: COLOR.emeraldHex };

function EvidenceCard({ card }) {
  return (
    <Panel className="p-3.5">
      <div className="flex justify-between items-start">
        <p className="sfg-mono text-[10px]" style={{ color: COLOR.dimHex }}>
          {card.label}
        </p>
        <span
          className="sfg-mono text-[9px] px-1.5 py-0.5 rounded border"
          style={{ color: SEVERITY_COLOR[card.severity], borderColor: SEVERITY_COLOR[card.severity] + "55" }}
        >
          {card.severity}
        </span>
      </div>
      <p className="sfg-body text-sm mt-1.5" style={{ color: COLOR.textHex }}>
        {card.tag}
      </p>
    </Panel>
  );
}

/* --------------------------------------------------------------------------
   5. SECTION RENDERERS
   -------------------------------------------------------------------------- */

function HeroExtras({ scrollToId }) {
  return (
    <div className="flex flex-wrap gap-3 mt-8">
      <button
        onClick={() => scrollToId("scanPanel")}
        className="sfg-body px-5 py-3 rounded-lg font-medium text-sm transition-transform hover:scale-[1.03]"
        style={{ background: COLOR.goldHex, color: "#141008" }}
      >
        Run Guardian
      </button>
      <button
        onClick={() => scrollToId("evidenceCollector")}
        className="sfg-body px-5 py-3 rounded-lg font-medium text-sm border border-white/20 transition-colors hover:border-white/40"
        style={{ color: COLOR.textHex }}
      >
        View Demo Report
      </button>
      <Link
        href="/console"
        className="sfg-body inline-flex items-center px-5 py-3 rounded-lg font-medium text-sm border border-white/10 transition-colors hover:border-white/30"
        style={{ color: COLOR.dimHex }}
      >
        Open Console
      </Link>
    </div>
  );
}

function HeroBrief({ score, status, riskLevel, gateStatus }) {
  return (
    <Panel className="p-5 sm:p-6 w-full max-w-[380px] ml-auto shadow-2xl shadow-[#05070d]/60">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="sfg-mono text-[10px] tracking-[0.22em]" style={{ color: COLOR.goldHex }}>
            RELEASE INTELLIGENCE
          </p>
          <h3 className="sfg-display text-2xl mt-3" style={{ color: COLOR.textHex }}>
            Can I deploy?
          </h3>
          <p className="sfg-display text-3xl mt-2" style={{ color: statusColor(status) }}>
            {status}
          </p>
        </div>
        <span
          className="sfg-mono text-[10px] px-2 py-1 rounded-full border"
          style={{ color: statusColor(status), borderColor: `${statusColor(status)}66` }}
        >
          {gateStatus}
        </span>
      </div>

      <p className="sfg-body text-sm leading-6 mt-4" style={{ color: COLOR.dimHex }}>
        Guardian validates runtime behavior, attack boundaries, and evidence depth before the release gate makes a call.
      </p>

      <div className="grid grid-cols-2 gap-3 mt-5">
        <MetricCard label="Release confidence" value={`${score}/100`} valueColor={COLOR.textHex} />
        <MetricCard label="Risk level" value={riskLevel} valueColor={statusColor(status)} />
        <MetricCard label="Validation depth" value="Moderate" />
        <MetricCard label="Evidence quality" value="Strong" valueColor={COLOR.guardianBlueHex} />
      </div>

      <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="sfg-mono text-[10px] tracking-[0.18em]" style={{ color: COLOR.dimHex }}>
          WHAT GUARDIAN VALIDATED
        </p>
        <div className="mt-3 grid gap-2">
          {HERO_VALIDATED_ITEMS.map((item) => (
            <div key={item} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: COLOR.guardianBlueHex }} />
              <span className="sfg-body text-sm" style={{ color: COLOR.textHex }}>
                {item}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function ScanPanel({ onStartScan, scanning, scanStepIndex, scanValues, setScanValues, disabled }) {
  const fields = [
    { key: "url", label: "Application URL" },
    { key: "environment", label: "Environment", options: ["Staging", "Production", "Preview"] },
    { key: "severity", label: "Fail-on Severity", options: ["Low", "Medium", "High", "Critical"] },
    { key: "mode", label: "Scan Mode", options: ["Quick Surface Scan", "Full Runtime Validation", "Attack Simulation Only"] },
  ];
  return (
    <Panel className="p-5 sm:p-6 mt-8 max-w-lg">
      <p className="sfg-mono text-[11px] tracking-[0.2em] mb-4" style={{ color: COLOR.guardianBlueHex }}>
        RUNTIME SCAN
      </p>
      <div className="space-y-3">
        {fields.map((f) => (
          <div key={f.key}>
            <label className="sfg-mono text-[10px]" style={{ color: COLOR.dimHex }} htmlFor={`scan-${f.key}`}>
              {f.label}
            </label>
            {f.options ? (
              <select
                id={`scan-${f.key}`}
                value={scanValues[f.key]}
                onChange={(e) => setScanValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className="sfg-body w-full mt-1 bg-black/30 border border-white/15 rounded-md px-3 py-2 text-sm outline-none focus:border-[#4f7dff]"
                style={{ color: COLOR.textHex }}
              >
                {f.options.map((o) => (
                  <option key={o} value={o} style={{ color: "#000" }}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`scan-${f.key}`}
                type="text"
                value={scanValues[f.key]}
                onChange={(e) => setScanValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className="sfg-body w-full mt-1 bg-black/30 border border-white/15 rounded-md px-3 py-2 text-sm outline-none focus:border-[#4f7dff]"
                style={{ color: COLOR.textHex }}
              />
            )}
          </div>
        ))}
      </div>

      <button
        onClick={onStartScan}
        disabled={disabled}
        className="sfg-body w-full mt-5 px-5 py-3 rounded-lg font-medium text-sm transition-transform hover:scale-[1.01] disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ background: `linear-gradient(90deg, ${COLOR.guardianVioletHex}, ${COLOR.guardianBlueHex})`, color: "#fff" }}
      >
        {scanning ? "Scan Running..." : "Start Runtime Scan"}
      </button>

      {scanning && (
        <div className="mt-4 space-y-1.5">
          {SCAN_LOADING_STEPS.map((step, idx) => (
            <p
              key={step}
              className="sfg-mono text-[11px] transition-opacity duration-300"
              style={{
                color: idx <= scanStepIndex ? COLOR.guardianBlueHex : "#3a4258",
                opacity: idx <= scanStepIndex ? 1 : 0.5,
              }}
            >
              {idx < scanStepIndex ? "✓" : idx === scanStepIndex ? "›" : "·"} {step}
            </p>
          ))}
        </div>
      )}
    </Panel>
  );
}

function ReleaseIntelligence({ score, status, riskLevel, gateStatus }) {
  const findingsTotal = Object.values(SEVERITY_COUNTS).reduce((a, b) => a + b, 0);
  return (
    <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl">
      <MetricCard label="Release Confidence" value={`${score}%`} valueColor={statusColor(status)} />
      <MetricCard label="Risk Level" value={riskLevel} valueColor={statusColor(status)} />
      <MetricCard label="Gate Status" value={gateStatus} valueColor={statusColor(status)} />
      <MetricCard label="Findings" value={findingsTotal} />
      <MetricCard label="Pages Tested" value={RUN_STATS.pagesTested} />
      <MetricCard label="Flows Tested" value={RUN_STATS.flowsTested} />
      <MetricCard label="Attack Simulations" value={RUN_STATS.attackSimulations} />
      <MetricCard label="Evidence Collected" value={RUN_STATS.evidenceCollected} />
    </div>
  );
}

function TerminalCard({ score, status, gateStatus }) {
  return (
    <div className="mt-8 max-w-lg rounded-xl overflow-hidden border border-white/10" style={{ background: "#070a14" }}>
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/10">
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
        <span className="sfg-mono text-[11px] ml-2" style={{ color: COLOR.dimHex }}>
          guardian — release gate
        </span>
      </div>
      <div className="p-4 sfg-mono text-[12.5px] leading-relaxed">
        <p style={{ color: COLOR.textHex }}>
          <span style={{ color: COLOR.emeraldHex }}>$</span> npx signalforge guardian scan https://app.example.com --fail-on high
        </p>
        <p className="mt-3" style={{ color: COLOR.dimHex }}>
          Gate Status: <span style={{ color: statusColor(status) }}>{gateStatus}</span>
        </p>
        <p style={{ color: COLOR.dimHex }}>
          Recommendation: <span style={{ color: statusColor(status) }}>{status}</span>
        </p>
        <p style={{ color: COLOR.dimHex }}>
          Release Confidence: <span style={{ color: statusColor(status) }}>{score}%</span>
        </p>
      </div>
    </div>
  );
}

function statusColor(status) {
  return status === "APPROVED" ? COLOR.emeraldHex : status === "REVIEW" ? COLOR.amberHex : COLOR.dangerHex;
}

/* --------------------------------------------------------------------------
   6. ROOT COMPONENT
   -------------------------------------------------------------------------- */

export default function SignalForgeGuardian() {
  const canvasRef = useRef(null);
  const zoneLabelRefs = useRef([]);
  const sectionRefs = useRef([]);

  const [score, setScore] = useState(BASE_SCORE);
  const [log, setLog] = useState([]);
  const [activeSection, setActiveSection] = useState(0);
  const [navOpen, setNavOpen] = useState(false);

  // Scan-panel state
  const [scanValues, setScanValues] = useState(SCAN_DEFAULTS);
  const [scanning, setScanning] = useState(false);
  const [scanStepIndex, setScanStepIndex] = useState(-1);

  // Alpha form state
  const initialForm = useMemo(() => Object.fromEntries(FORM_FIELDS.map((f) => [f.name, ""])), []);
  const [formData, setFormData] = useState(initialForm);
  const [formSubmitted, setFormSubmitted] = useState(false);

  const handleThreatCleaned = useCallback((threatData) => {
    setScore((s) => Math.min(MAX_SCORE, s + threatData.delta));
    setLog((l) => [{ key: `${threatData.id}-${Date.now()}`, message: threatData.message }, ...l].slice(0, 4));
  }, []);

  const sceneRef = useGuardianScene(canvasRef, zoneLabelRefs, handleThreatCleaned);

  // Real scroll position -> camera (unless the scan demo is overriding it)
  useEffect(() => {
    function onScroll() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      sceneRef.current.scrollProgress = p;
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sceneRef]);

  useEffect(() => {
    const observers = sectionRefs.current.map((el) => {
      if (!el) return null;
      const idx = Number(el.dataset.idx);
      const obs = new IntersectionObserver(([entry]) => entry.isIntersecting && entry.intersectionRatio > 0.5 && setActiveSection(idx), {
        threshold: [0.5],
      });
      obs.observe(el);
      return obs;
    });
    return () => observers.forEach((o) => o && o.disconnect());
  }, []);

  const status = score >= 80 ? "APPROVED" : score >= 55 ? "REVIEW" : "BLOCKED";
  const gateStatus = status === "APPROVED" ? "PASSED" : status === "REVIEW" ? "REVIEW" : "FAILED";
  const riskLevel = score >= 80 ? "Low" : score >= 65 ? "Medium" : score >= 50 ? "High" : "Critical";
  const reason =
    status === "APPROVED" ? "All critical runtime checks passed." : status === "REVIEW" ? "Some findings still need triage before release." : "Critical runtime risk detected.";

  useEffect(() => {
    if (sceneRef.current.setGateColor) sceneRef.current.setGateColor(statusColor(status));
  }, [status, sceneRef]);

  const scrollToId = useCallback((id) => {
    const idx = SECTIONS.findIndex((s) => s.id === id);
    sectionRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "start" });
    setNavOpen(false);
  }, []);

  // Runs the full "Start Runtime Scan" sequence: steps through the loading
  // list, drives the camera forward independent of real scroll, and cleans
  // three threats automatically along the way — reusing the exact same
  // clean/score/log pipeline a manual click uses.
  const runScanSequence = useCallback(() => {
    if (scanning) return;
    setScanning(true);
    setScanStepIndex(0);

    const totalMs = SCAN_LOADING_STEPS.length * 900;
    const startProgress = sceneRef.current.scrollProgress;
    const targetProgress = 0.62; // camera glides to "release intelligence" depth
    const startTime = performance.now();

    let rafId;
    function tweenCamera() {
      const elapsed = performance.now() - startTime;
      const t = Math.min(1, elapsed / totalMs);
      sceneRef.current.demoOverrideProgress = startProgress + (targetProgress - startProgress) * t;
      if (t < 1) rafId = requestAnimationFrame(tweenCamera);
      else sceneRef.current.demoOverrideProgress = null;
    }
    tweenCamera();

    SCAN_LOADING_STEPS.forEach((_, idx) => {
      setTimeout(() => {
        setScanStepIndex(idx);
        if (idx === 0) sceneRef.current.pulseAtNode?.("endpoint");
        if (idx === 2) sceneRef.current.pulseAtNode?.("auth");
        if (idx === 3) {
          sceneRef.current.autoCleanNext?.();
          setTimeout(() => sceneRef.current.autoCleanNext?.(), 350);
        }
        if (idx === 4) sceneRef.current.autoCleanNext?.();
        if (idx === SCAN_LOADING_STEPS.length - 1) {
          setTimeout(() => {
            setScanning(false);
            cancelAnimationFrame(rafId);
          }, 700);
        }
      }, idx * 900);
    });
  }, [scanning, sceneRef]);

  function handleFormSubmit(e) {
    e.preventDefault();
    setFormSubmitted(true);
  }

  return (
    <div className="guardianLanding relative w-full overflow-x-hidden" style={{ background: COLOR.voidHex }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
        @keyframes fadeSlide { from { opacity: 0; transform: translateX(8px); } to { opacity: 1; transform: translateX(0); } }
        .sfg-body { font-family: 'Inter', sans-serif; }
        .sfg-display { font-family: 'Space Grotesk', sans-serif; }
        .sfg-mono { font-family: 'JetBrains Mono', monospace; }
        .guardianLanding nav { display: none; }
        .guardianLanding .sfg-desktop-nav { display: none; }
        .guardianLanding .sfg-header { background: rgba(5,7,13,0.84); backdrop-filter: blur(12px); }
        .guardianLanding .sfg-vignette {
          background:
            radial-gradient(circle at 72% 24%, rgba(79,125,255,0.14), transparent 28%),
            radial-gradient(circle at 18% 42%, rgba(212,175,106,0.12), transparent 26%),
            radial-gradient(ellipse at 30% 40%, rgba(5,7,13,0.15) 0%, rgba(5,7,13,0.65) 70%, rgba(5,7,13,0.85) 100%);
        }
        .guardianLanding .heroSection { align-items: center; }
        .guardianLanding .heroGrid {
          display: grid;
          gap: 2rem;
          width: min(1180px, 100%);
          grid-template-columns: minmax(0, 1.1fr) minmax(320px, 380px);
          align-items: center;
        }
        .guardianLanding .heroStats {
          display: grid;
          gap: .75rem;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          margin-top: 1.75rem;
          max-width: 860px;
        }
        .guardianLanding .heroStat {
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 16px;
          background: linear-gradient(180deg, rgba(255,255,255,.05), rgba(255,255,255,.02));
          padding: 1rem 1.1rem;
          box-shadow: 0 18px 50px rgba(0,0,0,.22);
        }
        .guardianLanding .heroStat strong {
          display: block;
          margin-top: .55rem;
          color: ${COLOR.textHex};
          font: 600 1rem/1.4 'Inter', sans-serif;
        }
        .guardianLanding .sfg-desktop-hud { display: none; }
        @media (min-width: 768px) {
          .guardianLanding .sfg-desktop-nav { display: flex; }
        }
        @media (min-width: 1024px) {
          .guardianLanding .sfg-desktop-hud { display: block; }
        }
        @media (max-width: 1023px) {
          .guardianLanding .heroGrid {
            grid-template-columns: minmax(0, 1fr);
          }
          .guardianLanding .heroStats {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 767px) {
          .guardianLanding .heroSection {
            padding-top: 3rem;
            padding-bottom: 3rem;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .sfg-anim { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Fixed 3D canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 z-0 w-full h-full cursor-pointer" />

      {/* Zone labels projected from 3D space (visible only near the hero) */}
      {ZONES.map((z, idx) => (
        <div
          key={z.label}
          ref={(el) => (zoneLabelRefs.current[idx] = el)}
          className="fixed z-10 pointer-events-none hidden sm:block sfg-mono text-[10px] tracking-[0.15em] px-2 py-1 rounded border transition-opacity duration-300"
          style={{ color: COLOR.guardianBlueHex, borderColor: COLOR.guardianBlueHex + "55", background: "rgba(9,12,22,0.5)", opacity: 0, left: 0, top: 0 }}
        >
          {z.label.toUpperCase()}
        </div>
      ))}

      {/* Vignette for readability */}
      <div
        className="sfg-vignette fixed inset-0 z-10 pointer-events-none"
      />

      {/* NAVBAR */}
      <header className="sfg-header fixed top-0 inset-x-0 z-40 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-5 sm:px-8 h-16">
          <button onClick={() => scrollToId("hero")} className="flex items-center gap-2">
            <img src="/brand/signalforge-guardian-mark.png" alt="SignalForge Guardian" className="h-7 w-7 object-contain" />
            <span className="sfg-display text-sm font-semibold tracking-wide" style={{ color: COLOR.textHex }}>
              SignalForge <span style={{ color: COLOR.goldHex }}>Guardian</span>
            </span>
          </button>

          <nav className="sfg-desktop-nav items-center gap-7">
            {NAV_LINKS.map((l) => (
              <button
                key={l.label}
                onClick={() => scrollToId(l.target)}
                className="sfg-body text-sm transition-colors hover:text-white"
                style={{ color: COLOR.dimHex }}
              >
                {l.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/console"
              className="hidden sm:inline-flex items-center sfg-body text-sm px-4 py-2 rounded-lg font-medium transition-transform hover:scale-[1.03]"
              style={{ background: COLOR.goldHex, color: "#141008" }}
            >
              Run Guardian
            </Link>
            <button className="md:hidden text-white/80" onClick={() => setNavOpen((v) => !v)} aria-label="Toggle menu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {navOpen && (
          <div className="md:hidden border-t border-white/10 px-5 py-4 space-y-3" style={{ background: "rgba(5,7,13,0.95)" }}>
            {NAV_LINKS.map((l) => (
              <button key={l.label} onClick={() => scrollToId(l.target)} className="block sfg-body text-sm text-left w-full" style={{ color: COLOR.dimHex }}>
                {l.label}
              </button>
            ))}
            <Link href="/console" className="w-full inline-flex justify-center sfg-body text-sm px-4 py-2 rounded-lg font-medium" style={{ background: COLOR.goldHex, color: "#141008" }}>
              Run Guardian
            </Link>
          </div>
        )}
      </header>

      {/* Live HUD (confidence score + finding log) */}
      <div className="sfg-desktop-hud fixed top-20 right-4 z-30 w-[270px] select-none pointer-events-none">
        <Panel className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="sfg-mono text-[10px] tracking-[0.2em]" style={{ color: COLOR.dimHex }}>
              RELEASE CONFIDENCE
            </span>
            <span className="sfg-mono text-[10px] px-1.5 py-0.5 rounded border" style={{ color: statusColor(status), borderColor: statusColor(status) + "55" }}>
              {status}
            </span>
          </div>
          <div className="flex items-end gap-2">
            <span className="sfg-display text-3xl font-semibold tabular-nums" style={{ color: COLOR.textHex }}>
              {score}
            </span>
            <span className="text-sm mb-1" style={{ color: COLOR.dimHex }}>
              / 100
            </span>
          </div>
          <div className="h-1.5 mt-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${score}%`, background: `linear-gradient(90deg, ${COLOR.guardianVioletHex}, ${COLOR.guardianBlueHex})` }}
            />
          </div>
        </Panel>

        {log.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {log.map((entry, idx) => (
              <div
                key={entry.key}
                className="sfg-mono text-[11px] px-2.5 py-1.5 rounded-md border border-white/10 backdrop-blur-md"
                style={{ background: "rgba(9,12,22,0.6)", color: COLOR.guardianBlueHex, opacity: 1 - idx * 0.18, animation: "fadeSlide 0.4s ease-out" }}
              >
                ✓ {entry.message}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stage index */}
      <div className="fixed bottom-5 left-5 z-30 sfg-mono text-[11px] hidden sm:block" style={{ color: COLOR.dimHex }}>
        {String(activeSection + 1).padStart(2, "0")} / {String(SECTIONS.length).padStart(2, "0")} —{" "}
        <span style={{ color: COLOR.guardianBlueHex }}>{SECTIONS[activeSection]?.eyebrow}</span>
      </div>

      {/* SCROLLABLE CONTENT */}
      <main className="relative z-20 pt-16">
        {SECTIONS.map((section, idx) => (
          <section
            key={section.id}
            ref={(el) => (sectionRefs.current[idx] = el)}
            data-idx={idx}
            className={`min-h-screen flex px-6 sm:px-16 ${section.type === "hero" ? "heroSection" : ""} ${section.type === "alphaForm" || section.type === "useCases" ? "items-start py-20" : "items-center"}`}
          >
            <Reveal className={section.type === "hero" ? "w-full" : section.type === "useCases" || section.type === "alphaForm" ? "max-w-4xl w-full" : "max-w-xl"}>
              {section.type === "hero" ? (
                <div className="heroGrid">
                  <div>
                    <SectionHeader eyebrow={section.eyebrow} title={section.title} body={section.body} />
                    <HeroExtras scrollToId={scrollToId} />
                    <div className="heroStats">
                      {HERO_STATS.map((item) => (
                        <article key={item.label} className="heroStat">
                          <p className="sfg-mono text-[10px] tracking-[0.18em]" style={{ color: COLOR.dimHex }}>
                            {item.label.toUpperCase()}
                          </p>
                          <strong>{item.value}</strong>
                        </article>
                      ))}
                    </div>
                  </div>
                  <HeroBrief score={score} status={status} riskLevel={riskLevel} gateStatus={gateStatus} />
                </div>
              ) : (
                <SectionHeader eyebrow={section.eyebrow} title={section.title} body={section.body} />
              )}

              {section.type === "scanPanel" && (
                <ScanPanel
                  onStartScan={runScanSequence}
                  scanning={scanning}
                  scanStepIndex={scanStepIndex}
                  scanValues={scanValues}
                  setScanValues={setScanValues}
                  disabled={scanning}
                />
              )}

              {section.type === "standard" && <StatRow stats={section.stats} />}

              {section.type === "evidence" && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-8 max-w-2xl">
                  {EVIDENCE_CARDS.map((card) => (
                    <EvidenceCard key={card.label} card={card} />
                  ))}
                </div>
              )}

              {section.type === "releaseIntelligence" && (
                <ReleaseIntelligence score={score} status={status} riskLevel={riskLevel} gateStatus={gateStatus} />
              )}

              {section.type === "cicd" && (
                <>
                  <div className="flex items-center gap-2 mt-8 sfg-mono text-xs flex-wrap" style={{ color: COLOR.dimHex }}>
                    {["Build", "Launch", "Validate", "Evidence", "Gate", "Deploy"].map((step, i) => (
                      <React.Fragment key={step}>
                        <span
                          className="px-2.5 py-1 rounded border"
                          style={{
                            borderColor: step === "Gate" ? statusColor(status) + "77" : "rgba(255,255,255,0.15)",
                            color: step === "Gate" ? statusColor(status) : COLOR.dimHex,
                          }}
                        >
                          {step}
                        </span>
                        {i < 5 && <span>→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                  <TerminalCard score={score} status={status} gateStatus={gateStatus} />
                </>
              )}

              {section.type === "useCases" && (
                <div className="grid sm:grid-cols-2 gap-4 mt-8">
                  {USE_CASES.map((uc) => (
                    <Panel key={uc.audience} className="p-5">
                      <p className="sfg-mono text-[11px] tracking-[0.1em]" style={{ color: COLOR.goldHex }}>
                        {uc.audience.toUpperCase()}
                      </p>
                      <p className="sfg-body text-base mt-2" style={{ color: COLOR.textHex }}>
                        {uc.copy}
                      </p>
                    </Panel>
                  ))}
                </div>
              )}

              {section.type === "finalTrust" && (
                <>
                  <div className="mt-8 max-w-sm">
                    <Panel className="p-5">
                      <div className="flex justify-between items-baseline">
                        <span className="sfg-mono text-xs" style={{ color: COLOR.dimHex }}>
                          Release Confidence
                        </span>
                        <span className="sfg-display text-2xl" style={{ color: statusColor(status) }}>
                          {score}%
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline mt-2">
                        <span className="sfg-mono text-xs" style={{ color: COLOR.dimHex }}>
                          Gate Status
                        </span>
                        <span className="sfg-mono text-xs font-semibold" style={{ color: statusColor(status) }}>
                          {status}
                        </span>
                      </div>
                      <p className="sfg-body text-sm mt-3" style={{ color: COLOR.dimHex }}>
                        Reason: {reason}
                      </p>
                    </Panel>
                  </div>
                  <button
                    onClick={() => scrollToId("alphaForm")}
                    className="sfg-body px-5 py-3 rounded-lg font-medium text-sm mt-6 transition-transform hover:scale-[1.03]"
                    style={{ background: COLOR.goldHex, color: "#141008" }}
                  >
                    Request Private Alpha
                  </button>
                </>
              )}

              {section.type === "alphaForm" && (
                <div className="mt-8 w-full">
                  {formSubmitted ? (
                    <Panel className="p-6 max-w-lg">
                      <p className="sfg-display text-xl" style={{ color: COLOR.emeraldHex }}>
                        Request received.
                      </p>
                      <p className="sfg-body text-sm mt-2" style={{ color: COLOR.dimHex }}>
                        We will review your use case and contact selected alpha teams.
                      </p>
                    </Panel>
                  ) : (
                    <form onSubmit={handleFormSubmit} className="grid sm:grid-cols-2 gap-4 max-w-3xl">
                      {FORM_FIELDS.map((f) => (
                        <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                          <label htmlFor={`f-${f.name}`} className="sfg-mono text-[11px] block mb-1.5" style={{ color: COLOR.dimHex }}>
                            {f.label}
                            {f.required && <span style={{ color: COLOR.dangerHex }}> *</span>}
                          </label>
                          {f.type === "select" ? (
                            <select
                              id={`f-${f.name}`}
                              required={f.required}
                              value={formData[f.name]}
                              onChange={(e) => setFormData((d) => ({ ...d, [f.name]: e.target.value }))}
                              className="sfg-body w-full bg-black/30 border border-white/15 rounded-md px-3 py-2.5 text-sm outline-none focus:border-[#4f7dff]"
                              style={{ color: COLOR.textHex }}
                            >
                              <option value="" disabled style={{ color: "#000" }}>
                                Select an option
                              </option>
                              {f.options.map((o) => (
                                <option key={o} value={o} style={{ color: "#000" }}>
                                  {o}
                                </option>
                              ))}
                            </select>
                          ) : f.type === "textarea" ? (
                            <textarea
                              id={`f-${f.name}`}
                              rows={3}
                              placeholder={f.placeholder}
                              value={formData[f.name]}
                              onChange={(e) => setFormData((d) => ({ ...d, [f.name]: e.target.value }))}
                              className="sfg-body w-full bg-black/30 border border-white/15 rounded-md px-3 py-2.5 text-sm outline-none focus:border-[#4f7dff] resize-none"
                              style={{ color: COLOR.textHex }}
                            />
                          ) : (
                            <input
                              id={`f-${f.name}`}
                              type={f.type}
                              required={f.required}
                              placeholder={f.placeholder}
                              value={formData[f.name]}
                              onChange={(e) => setFormData((d) => ({ ...d, [f.name]: e.target.value }))}
                              className="sfg-body w-full bg-black/30 border border-white/15 rounded-md px-3 py-2.5 text-sm outline-none focus:border-[#4f7dff]"
                              style={{ color: COLOR.textHex }}
                            />
                          )}
                        </div>
                      ))}

                      <div className="sm:col-span-2 mt-2">
                        <button
                          type="submit"
                          className="sfg-body px-6 py-3 rounded-lg font-medium text-sm transition-transform hover:scale-[1.02]"
                          style={{ background: `linear-gradient(90deg, ${COLOR.guardianVioletHex}, ${COLOR.guardianBlueHex})`, color: "#fff" }}
                        >
                          Request Access
                        </button>
                        <p className="sfg-body text-xs mt-4 max-w-lg" style={{ color: COLOR.dimHex }}>
                          Private alpha is limited. We prioritize teams shipping AI-generated or fast-moving software where runtime validation matters.
                        </p>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </Reveal>
          </section>
        ))}

        <footer className="py-10 text-center sfg-mono text-[11px]" style={{ color: COLOR.dimHex }}>
          SignalForge Guardian — click any red bug, packet, or hooded silhouette in the scene to run a Guardian scan.
        </footer>
      </main>
    </div>
  );
}

