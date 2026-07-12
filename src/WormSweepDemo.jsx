import { useState, useRef, useEffect } from "react";

// ────────────────────────── palette ──────────────────────────
const C = {
  pageBg: "#ECEDE8", ink: "#24282B", inkSoft: "#5E6660", card: "#FFFFFF",
  line: "#D7DAD2", accent: "#C64B33", deep: "#2F4A43", termBg: "#16191D",
  red: "#E0685C", green: "#7FBB6A", yellow: "#D8A657", cyan: "#7FB4CA",
  magenta: "#C583C5", dim: "#6E756E", paper: "#FDFBF3", paperLine: "#E4DDC2",
};

// ────────────────────────── rules the skill can learn ──────────────────────────
const RULES = {
  lockfile: "Diff package.json AND the lockfile against the IOC list — worms hide transitively.",
  technique: "Hunt the TECHNIQUE, not names: install hooks, weaponized binding.gyp, agent/IDE hooks.",
  pin: "Remediate by PINNING to known-good versions + ignore-scripts=true. Never 'reinstall fresh' — it re-resolves the poison.",
  persistence: "Persistence audit: unknown GitHub Actions workflows, fresh repos, newly minted tokens.",
  rotate: "Assume every secret the runner could read is burned. Rotate npm tokens, GH PATs, cloud keys. Patch-without-rotate = still owned.",
};
const RULE_ORDER = ["lockfile", "technique", "pin", "persistence", "rotate"];

// ────────────────────────── the incident ──────────────────────────
const ISSUES = [
  {
    id: "direct", rule: null, repo: "web-app",
    short: "poisoned @mastra/core 1.13.1 in package.json",
    findNaive: 1.0, fixNaive: 0.75,
    fixLine: "⏺ Edit(web-app/package.json: pin @mastra/core → 1.12.9, npm ci)",
    naiveFixLine: "⏺ Bash(rm -rf node_modules && npm install)   # re-resolves… the same poison",
    naiveBotchTeaches: "pin",
  },
  {
    id: "transitive", rule: "lockfile", repo: "web-app",
    short: "easy-day-js 1.11.22 hiding in package-lock (transitive)",
    findNaive: 0.25, fixNaive: 0.5,
    fixLine: "⏺ Edit(web-app/package-lock.json: purge easy-day-js, add overrides block)",
    naiveFixLine: "⏺ Bash(npm update)   # lockfile keeps the poisoned resolution",
    naiveBotchTeaches: "pin",
  },
  {
    id: "gyp", rule: "technique", repo: "agent-service",
    short: "weaponized binding.gyp in a native dep (runs at install)",
    findNaive: 0.0, fixNaive: 0.3,
    fixLine: "⏺ Edit(agent-service/.npmrc: ignore-scripts=true; swap dep for prebuilt binary)",
    naiveFixLine: "⏺ Bash(npm audit fix --force)   # audit is silent — binding.gyp isn't a CVE",
  },
  {
    id: "workflow", rule: "persistence", repo: "infra-tools",
    short: "rogue GitHub Actions workflow exfiltrating CI secrets",
    findNaive: 0.0, fixNaive: 0.3,
    fixLine: "⏺ Edit(delete .github/workflows/deps-refresh.yml; revoke workflow OIDC)",
    naiveFixLine: "⏺ Bash(grep -r 'mastra' infra-tools/)   # packages look fine here…",
  },
  {
    id: "creds", rule: "rotate", repo: "org-wide",
    short: "npm tokens, GH PATs, AWS keys exposed → must rotate",
    findNaive: 0.0, fixNaive: 0.4,
    fixLine: "⏺ Bash(rotate 14 secrets: npm tokens, GH PATs, AWS keys; invalidate old)",
    naiveFixLine: "⏺ Bash(echo 'packages patched, probably fine')",
  },
];

const DISCOVER_LINES = {
  direct: "✻ diff package.json against the published IOC list",
  transitive: "✻ skill rule: audit the LOCKFILE — worms hide transitively",
  gyp: "✻ skill rule: hunt the technique — grep for binding.gyp + lifecycle hooks",
  workflow: "✻ skill rule: persistence audit — unknown workflows, fresh repos, new tokens",
  creds: "✻ skill rule: assume exposure — every secret the runner could read is burned",
};

// ────────────────────────── simulation ──────────────────────────
const L = (t, txt) => ({ t, txt });
const rand = () => Math.random();

function simulate({ loopOn, skillUse, criticOn, rules }) {
  // an issue gets "skill treatment" if the skill is loaded AND covers it
  const covered = (i) => skillUse && (i.rule === null ? rules.has("pin") || rules.size > 0 : rules.has(i.rule));
  const pinLearned = skillUse && rules.has("pin");

  const states = {};
  ISSUES.forEach((i) => (states[i.id] = "live"));
  const known = new Set();
  const lessons = new Set(); // what this run will teach
  const steps = [];
  let tokens = 0;
  const push = (lines, dt) => {
    tokens += dt;
    steps.push({ lines, tokens, live: ISSUES.filter((i) => states[i.id] === "live").length });
  };

  const skillTag = skillUse
    ? rules.size === 0
      ? "loaded skill: npm-worm-response (SKILL.md — EMPTY, nothing learned yet)"
      : `loaded skill: npm-worm-response v${rules.size} (${rules.size} learned rule${rules.size > 1 ? "s" : ""})`
    : "no skill loaded — agent improvises from headlines";
  const goal = loopOn
    ? criticOn
      ? '/goal "All 3 repos clean of June-2026 npm worm IOCs. Scripts audited, secrets rotated. Verify with the IOC scanner."'
      : "loop: keep sweeping until *I* think we're clean"
    : 'claude -p "We might be hit by the npm worm — check our repos"  (single turn)';
  push([L("cmd", `❯ ${goal}`), L("out", `   ${skillTag}`)], 2);

  const discover = (lines) => {
    // covered issues discovered systematically, in rule order
    for (const i of ISSUES) {
      if (states[i.id] === "live" && !known.has(i.id) && covered(i)) {
        lines.push(L("think", DISCOVER_LINES[i.id]));
        lines.push(L("fail", `   FOUND  [${i.repo}] ${i.short}`));
        known.add(i.id);
        return i;
      }
    }
    // otherwise: naive discovery
    for (const i of ISSUES) {
      if (states[i.id] === "live" && !known.has(i.id) && rand() < i.findNaive) {
        lines.push(L("think", "✻ the news said check for these packages… grepping"));
        lines.push(L("fail", `   FOUND  [${i.repo}] ${i.short}`));
        known.add(i.id);
        return i;
      }
    }
    lines.push(L("think", "✻ swept with everything I know to check"));
    lines.push(L("out", "   nothing new found (by the checks I know)"));
    return null;
  };

  const fix = (i, lines) => {
    const proper = covered(i) || (pinLearned && (i.id === "direct" || i.id === "transitive"));
    if (proper) {
      lines.push(L("tool", i.fixLine));
      if (rand() < 0.9) { states[i.id] = "fixed"; lines.push(L("pass", "   remediated ✓")); }
      else lines.push(L("warn", "   partial — will re-check next sweep"));
    } else {
      lines.push(L("tool", i.naiveFixLine));
      if (rand() < i.fixNaive) { states[i.id] = "fixed"; lines.push(L("pass", "   looks resolved ✓")); }
      else {
        lines.push(L("warn", "   …that didn't actually remove the compromise"));
        if (i.naiveBotchTeaches) lessons.add(i.naiveBotchTeaches);
      }
    }
  };

  if (!loopOn) {
    const lines = [];
    const passes = skillUse && rules.size >= 4 ? 5 : 2;
    for (let k = 0; k < passes; k++) {
      const found = discover(lines);
      if (found) fix(found, lines);
    }
    lines.push(L("done", '💬 "Swept the repos and patched what I found — we should be clean ✅"'));
    lines.push(L("warn", "   (no loop: never re-scanned, never verified the claim)"));
    push(lines, 30);
  } else {
    let iter = 0;
    const MAX = 16;
    while (iter < MAX) {
      iter++;
      const live = ISSUES.filter((i) => states[i.id] === "live");
      const lines = [L("tool", `⏺ Bash(npx sca-scan --iocs my-checks.json .)   # sweep ${iter}`)];
      const visible = live.filter((i) => known.has(i.id) || covered(i));
      if (visible.length === 0) {
        lines.push(L("pass", "   my sweep reports: 0 indicators (of the kinds I check for)"));
        if (!criticOn) {
          lines.push(L("done", '💬 "Sweep is empty — calling it clean." (self-judged)'));
          push(lines, 10);
          break;
        }
        lines.push(L("verifier", "⚖ verifier (separate model): running the FULL IOC scanner independently…"));
        if (live.length === 0) {
          lines.push(L("verifier", "⚖ verifier: 0 IOCs across all repos, secrets rotated. Goal met."));
          push(lines, 12);
          break;
        }
        live.forEach((i) => {
          lines.push(L("verifier", `⚖ verifier: NOT clean — [${i.repo}] ${i.short}`));
          known.add(i.id);
          if (i.rule) lessons.add(i.rule); // verifier rejections become lessons
        });
        lines.push(L("verifier", "⚖ verifier: goal not met → keep working"));
        push(lines, 14);
        continue;
      }
      visible.forEach((i) => lines.push(L("fail", `   IOC LIVE  [${i.repo}] ${i.short}`)));
      const target = visible[0];
      fix(target, lines);
      push(lines, 9 + Math.round(rand() * 6));
    }
    if (iter >= MAX && ISSUES.some((i) => states[i.id] === "live"))
      push([L("warn", "⏱ hit 16-sweep limit — loop stopped, escalating to a human")], 4);
  }

  // ── ground truth: independent audit ──
  const finalLines = [L("cmd", "❯ security team: independent audit (72h later)")];
  const live = ISSUES.filter((i) => states[i.id] === "live");
  live.forEach((i) => { if (i.rule) lessons.add(i.rule); }); // post-mortem lessons
  let outcome, ok = false;
  if (live.length === 0) {
    finalLines.push(L("pass", "   0 IOCs · install scripts locked · 14 secrets rotated · all clear ✓"));
    finalLines.push(L("verifier", "   tip: /schedule a nightly re-sweep — wave 4 of this worm is coming."));
    outcome = "✓ Clean — and ready for the next wave";
    ok = true;
  } else if (live.every((i) => i.id === "creds" || i.id === "workflow")) {
    live.forEach((i) => finalLines.push(L("fail", `   STILL LIVE  [${i.repo}] ${i.short}`)));
    finalLines.push(L("fail", "   packages patched, but the attacker still holds valid tokens —"));
    finalLines.push(L("fail", "   they republished a poisoned version overnight. Breach ongoing."));
    outcome = "✗ Patched the symptom, kept the breach";
  } else {
    live.forEach((i) => finalLines.push(L("fail", `   STILL LIVE  [${i.repo}] ${i.short}`)));
    outcome = `✗ Still compromised — ${live.length} indicator(s) live`;
  }
  finalLines.push(L(ok ? "pass" : "fail", `   ${outcome}`));

  return { steps, finalLines, outcome, ok, tokens, lessons: [...lessons] };
}

// ────────────────────────── UI ──────────────────────────
function Flag({ on, onClick, flag, title, sub, disabled, badge }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ textAlign: "left", width: "100%", background: on ? C.deep : C.card, color: on ? "#EEF3EF" : C.ink,
        border: `1.5px solid ${on ? C.deep : C.line}`, borderRadius: 12, padding: "10px 12px",
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1, transition: "background .2s" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, fontSize: 12.5 }}>{flag}</span>
        <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.6, padding: "2px 8px", borderRadius: 999,
          background: on ? C.accent : C.line, color: on ? "#FFF" : C.inkSoft }}>
          {badge || (on ? "ON" : "OFF")}
        </span>
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 5 }}>{title}</div>
      <div style={{ fontSize: 11.5, marginTop: 2, opacity: 0.85, lineHeight: 1.35 }}>{sub}</div>
    </button>
  );
}

const lineColor = { cmd: "#F0F2EC", tool: C.cyan, out: C.dim, fail: C.red, pass: C.green, think: C.yellow, verifier: C.magenta, done: "#F0F2EC", warn: C.dim };
const lineStyle = (t) => ({ color: lineColor[t] || "#C9CDC4", fontStyle: t === "think" ? "italic" : "normal", fontWeight: t === "cmd" || t === "done" ? 600 : 400 });

const MODE = ({ loopOn, skillUse, criticOn }, nRules) =>
  `${loopOn ? "loop" : "one-shot"} · ${skillUse ? `skill v${nRules}` : "no skill"}${loopOn ? (criticOn ? " · verifier" : " · self-judged") : ""}`;

export default function WormSweepDemo() {
  const [loopOn, setLoopOn] = useState(true);
  const [skillUse, setSkillUse] = useState(false);
  const [criticOn, setCriticOn] = useState(false);
  const [rules, setRules] = useState(new Set());
  const [lines, setLines] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [lastLessons, setLastLessons] = useState(null); // lessons available to distill
  const [justLearned, setJustLearned] = useState([]);
  const [showSkill, setShowSkill] = useState(false);
  const timer = useRef(null);
  const termRef = useRef(null);

  useEffect(() => { if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight; }, [lines]);
  useEffect(() => () => clearInterval(timer.current), []);

  const run = () => {
    clearInterval(timer.current);
    const cfg = { loopOn, skillUse, criticOn, rules };
    const nRules = rules.size;
    const sim = simulate(cfg);
    const stream = [];
    sim.steps.forEach((s, i) => {
      if (i > 0) stream.push({ line: L("out", " "), meta: s });
      s.lines.forEach((ln) => stream.push({ line: ln, meta: s }));
    });
    stream.push({ line: L("out", " "), meta: sim.steps[sim.steps.length - 1] });
    sim.finalLines.forEach((ln) => stream.push({ line: ln, meta: sim.steps[sim.steps.length - 1] }));

    const sweeps = sim.steps.filter((s) => s.lines.some((l) => l.txt.includes("sca-scan"))).length;
    setLines([]); setStats({ live: 5, tokens: 0, sweeps: 0 });
    setPlaying(true); setLastLessons(null); setJustLearned([]);
    let i = 0;
    timer.current = setInterval(() => {
      if (i < stream.length) {
        const { line, meta } = stream[i];
        setLines((Ls) => [...Ls, line]);
        setStats({ live: meta.live, tokens: meta.tokens, sweeps });
        i++;
      } else {
        clearInterval(timer.current);
        setPlaying(false);
        const newLessons = sim.lessons.filter((r) => !rules.has(r));
        setLastLessons(newLessons);
        setHistory((H) => [
          { mode: MODE(cfg, nRules), sweeps, tokens: `${sim.tokens}k`, outcome: sim.outcome, ok: sim.ok },
          ...H,
        ]);
      }
    }, 145);
  };

  const distill = () => {
    if (!lastLessons || lastLessons.length === 0) return;
    setRules((R) => new Set([...R, ...lastLessons]));
    setJustLearned(lastLessons);
    setLastLessons([]);
    setSkillUse(true);
    setShowSkill(true);
  };

  const orderedRules = RULE_ORDER.filter((r) => rules.has(r));

  return (
    <div style={{ minHeight: "100vh", background: C.pageBg, color: C.ink, fontFamily: "'Space Grotesk', system-ui, sans-serif", padding: "18px 12px 40px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:ital,wght@0,400;0,600;1,400&display=swap');
        button:focus-visible { outline: 3px solid ${C.accent}; outline-offset: 2px; }
        @keyframes inkIn { from { background: #F3E4B8; } to { background: transparent; } }
        .fresh-rule { animation: inkIn 2.5s ease-out; }
        @media (prefers-reduced-motion: reduce) { .fresh-rule { animation: none; } }
      `}</style>

      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        {/* header */}
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: C.accent, fontWeight: 600, letterSpacing: 1 }}>
            BASED ON REAL EVENTS · JUNE 2026
          </div>
          <div style={{ fontWeight: 700, fontSize: 25, lineHeight: 1.12, marginTop: 4 }}>
            The npm worm hit. Are we clean?
          </div>
          <div style={{ fontSize: 13.5, color: C.inkSoft, marginTop: 5, lineHeight: 1.45 }}>
            Self-propagating worms poisoned <b>140+ Mastra</b>, <b>32 Red Hat</b>, and <b>57 node-gyp-wave</b> packages,
            stealing tokens and cloud keys. An agent must sweep your 3 repos. <b>The skill starts empty</b> —
            every rule in it must be earned from a failed run.
          </div>
        </div>

        {/* flags */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
          <Flag on={loopOn} disabled={playing} onClick={() => setLoopOn(!loopOn)}
            flag="--loop" title="The loop"
            sub={loopOn ? "Sweep → remediate → re-sweep, until a stop condition is met." : "One pass, one claim of “clean”, no re-scan."} />
          <Flag on={skillUse} disabled={playing} onClick={() => setSkillUse(!skillUse)}
            flag="--skill npm-worm-response"
            badge={skillUse ? `v${rules.size}` : "OFF"}
            title={rules.size === 0 ? "The skill (empty)" : `The skill (${rules.size}/5 rules learned)`}
            sub={rules.size === 0
              ? "Nothing in it yet. Run the agent, fail, and distill the post-mortem into rules."
              : skillUse ? "Applying every rule learned from previous runs." : "Learned rules exist, but the file isn't loaded."} />
        </div>
        {loopOn && (
          <div style={{ marginTop: 8 }}>
            <Flag on={criticOn} disabled={playing} onClick={() => setCriticOn(!criticOn)}
              flag="/goal → independent verifier" title="Who decides “clean”?"
              sub={criticOn ? "A separate model runs the full IOC scanner. Its rejections become lessons too." : "The agent grades its own sweep — it can only check what it knows to check."} />
          </div>
        )}

        <button onClick={run} disabled={playing}
          style={{ width: "100%", marginTop: 12, padding: "13px 0", borderRadius: 12, border: "none", background: playing ? C.inkSoft : C.accent, color: "#FFF", fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", cursor: playing ? "wait" : "pointer" }}>
          {playing ? "Agent sweeping…" : "▶ Run the sweep"}
        </button>

        {/* distill button — the flywheel */}
        {lastLessons && lastLessons.length > 0 && (
          <button onClick={distill}
            style={{ width: "100%", marginTop: 8, padding: "12px 0", borderRadius: 12, border: `2px dashed ${C.deep}`, background: "#EAF0EB", color: C.deep, fontSize: 14, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", cursor: "pointer" }}>
            📝 Post-mortem: distill {lastLessons.length} lesson{lastLessons.length > 1 ? "s" : ""} from this run → SKILL.md
          </button>
        )}
        {lastLessons && lastLessons.length === 0 && !playing && history.length > 0 && (
          <div style={{ marginTop: 8, textAlign: "center", fontSize: 12.5, color: C.inkSoft }}>
            No new lessons — the skill held up. That's what mature looks like.
          </div>
        )}

        {/* status */}
        {stats && (
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {[
              ["IOCs live", `${stats.live}/5`, stats.live === 0 ? C.deep : C.red],
              ["Sweeps run", `${stats.sweeps}`, C.ink],
              ["Tokens burned", `${stats.tokens}k`, C.accent],
            ].map(([k, v, col]) => (
              <div key={k} style={{ flex: 1, background: C.card, border: `1.5px solid ${C.line}`, borderRadius: 12, padding: "8px 10px", textAlign: "center" }}>
                <div style={{ fontWeight: 700, fontSize: 19, color: col, fontFamily: "'IBM Plex Mono',monospace" }}>{v}</div>
                <div style={{ fontSize: 10.5, color: C.inkSoft }}>{k}</div>
              </div>
            ))}
          </div>
        )}

        {/* terminal */}
        {lines.length > 0 && (
          <div style={{ marginTop: 12, background: C.termBg, borderRadius: 12, overflow: "hidden", border: "1.5px solid #0D0F11" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", background: "#101215" }}>
              {["#E0685C", "#D8A657", "#7FBB6A"].map((c) => (
                <span key={c} style={{ width: 10, height: 10, borderRadius: 999, background: c, display: "inline-block" }} />
              ))}
              <span style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: C.dim }}>
                incident response — {MODE({ loopOn, skillUse, criticOn }, rules.size)}
              </span>
            </div>
            <div ref={termRef} style={{ maxHeight: 300, overflowY: "auto", padding: "10px 14px 14px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, lineHeight: 1.55 }}>
              {lines.map((l, i) => (
                <div key={i} style={lineStyle(l.t)}>{l.txt || "\u00A0"}</div>
              ))}
            </div>
          </div>
        )}

        {/* the living SKILL.md */}
        <button onClick={() => setShowSkill(!showSkill)}
          style={{ marginTop: 16, width: "100%", padding: "11px 13px", borderRadius: 12, border: `1.5px solid ${C.line}`, background: C.card, color: C.deep, fontWeight: 700, fontSize: 13.5, cursor: "pointer", textAlign: "left", fontFamily: "'Space Grotesk',sans-serif" }}>
          {showSkill ? "▾" : "▸"} npm-worm-response/SKILL.md — v{rules.size} · {rules.size}/5 rules
        </button>
        {showSkill && (
          <div style={{ background: C.paper, border: `1.5px solid ${C.paperLine}`, borderRadius: "0 0 12px 12px", padding: "12px 14px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 11.5, lineHeight: 1.7 }}>
            <div style={{ whiteSpace: "pre-wrap", color: C.inkSoft }}>{`---
name: npm-worm-response
description: Sweep + remediate npm supply-chain worm compromise
version: ${rules.size}
---`}</div>
            {orderedRules.length === 0 ? (
              <div style={{ marginTop: 8, fontStyle: "italic", color: C.inkSoft }}>
                (empty — no runs distilled yet. This file will be written by failure.)
              </div>
            ) : (
              orderedRules.map((r, idx) => (
                <div key={r} className={justLearned.includes(r) ? "fresh-rule" : ""} style={{ marginTop: 6, borderRadius: 4, padding: "1px 3px" }}>
                  {idx + 1}. {RULES[r]}
                  {justLearned.includes(r) && <span style={{ color: C.accent, fontWeight: 600 }}>   ← learned from last run</span>}
                </div>
              ))
            )}
            <div style={{ marginTop: 10, fontFamily: "'Space Grotesk',sans-serif", fontSize: 12.5, color: C.inkSoft, lineHeight: 1.5 }}>
              This is the flywheel: the <b>loop</b> generates trajectories, failures become a post-mortem,
              the post-mortem becomes <b>rules in the skill</b>, and the next loop runs cheaper, faster,
              and cleaner. Skills aren't written from theory — they're compressed loop history.
              Once the skill is mature, the loop graduates to a <b>/schedule</b> routine that re-sweeps nightly.
            </div>
          </div>
        )}

        {/* scoreboard */}
        {history.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Scoreboard</div>
            <div style={{ background: C.card, border: `1.5px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#F3F4EF", color: C.inkSoft, textAlign: "left" }}>
                    {["Mode", "Sweeps", "Tokens", "Outcome"].map((h) => (
                      <th key={h} style={{ padding: "7px 9px", fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((r, i) => (
                    <tr key={i} style={{ borderTop: `1px solid ${C.line}` }}>
                      <td style={{ padding: "7px 9px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 11 }}>{r.mode}</td>
                      <td style={{ padding: "7px 9px" }}>{r.sweeps}</td>
                      <td style={{ padding: "7px 9px" }}>{r.tokens}</td>
                      <td style={{ padding: "7px 9px", fontWeight: 700, color: r.ok ? C.deep : C.red }}>{r.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 5 }}>
              Watch the mode column: skill v0 → fail → distill → v3 → fail smaller → distill → v5 → clean.
              Same agent. The system got smarter.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
