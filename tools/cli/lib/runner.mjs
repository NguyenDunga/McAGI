// runner.mjs — scenario engine: timeline walk + capture + checks (20 §7).
// Walks observe, verifies gate: same engine, `quiet` decides whether the
// operator watches the server breathe (run) or gets only results (verify).
import { openSession } from "./session.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function makeCapture() {
    const consoleLines = [];
    const chats = [];
    return {
        consoleLines,
        chats,
        sawOpFailed: false,
        consoleHas: (re) => consoleLines.some((l) => re.test(l)),
        chatHas: (re) => chats.some((c) => re.test(c)),
        linesMatching: (re) => consoleLines.filter((l) => re.test(l)),
    };
}

function schedule(session, scenario, cap, quiet) {
    const timers = [];
    for (const s of scenario.steps) {
        timers.push(setTimeout(() => {
            if (s.quit) {
                console.log("→ [bot] quit");
                session.bot.quit("scenario done");
                return;
            }
            const viaBot = Boolean(s.bot);
            const cmd = viaBot ? s.bot : s.send;
            console.log(`→ ${viaBot ? "[bot]" : "[console]"} ${cmd}`);
            if (viaBot) session.as(cmd);
            else session.send(cmd);
        }, s.t * 1000));
    }
    return () => timers.forEach(clearTimeout);
}

function evaluate(scenario, cap) {
    const results = [];
    const run = (name, ok, detail) => {
        results.push({ name, ok });
        console.log(`${ok ? "PASS" : "FAIL"} — ${name}${detail ? " · " + detail : ""}`);
    };
    for (const c of scenario.checks) run(c.name, Boolean(c.ok(cap)), c.detail ? c.detail(cap) : "");
    for (const s of scenario.steps) {
        if (s.expect) run(`t=${s.t}s ${s.expect}`, s.expect.test(cap.chats.join("\n") + "\n" + cap.consoleLines.join("\n")));
    }
    return results;
}

export async function runScenario(scenario, { mode = "boot", quiet = true } = {}) {
    const cap = makeCapture();
    console.log(`mcagi ${quiet ? "verify" : "run"} ${scenario.name} — ${mode} session`);
    const session = await openSession({ mode, onServerLine: (l) => {
        if (l.includes("[mcagi]")) cap.consoleLines.push(l);
        if (l.includes("op failed")) cap.sawOpFailed = true;
        if (!quiet && (l.includes("[mcagi]") || l.includes("Done ("))) console.log(l);
    }});
    session.onChat((m) => {
        cap.chats.push(m);
        if (!quiet) console.log("«chat» " + m);
    });
    const cancel = schedule(session, scenario, cap, quiet);
    const last = scenario.steps.reduce((m, s) => Math.max(m, s.t), 0);
    await sleep(last * 1000 + 6000); // settle: last step + observation window
    cancel();
    const results = scenario.checks.length > 0 ? evaluate(scenario, cap) : [];
    await session.close();
    const pass = results.filter((r) => r.ok).length;
    console.log(`===== ${scenario.name}: ${pass}/${results.length} checks passed =====`);
    return { pass, fail: results.length - pass, results };
}