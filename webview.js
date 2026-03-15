function getWebviewContent(initialSnapshot) {
  const safeInitialSnapshot = JSON.stringify(initialSnapshot || {}).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Slopception</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Bebas+Neue&display=swap');
    :root {
      --bg: #080808;
      --surface: #111;
      --surface2: #191919;
      --border: #292929;
      --accent: #ff2d55;
      --accent2: #ff9f0a;
      --text: #f5f5f5;
      --muted: #9d9d9d;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: radial-gradient(circle at 0% 0%, #26161a 0%, var(--bg) 34%);
      color: var(--text);
      font-family: 'Space Mono', monospace;
      display: flex;
      flex-direction: column;
    }
    .top {
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
      display: grid;
      gap: 8px;
    }
    .brand {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }
    .logo {
      font-family: 'Bebas Neue', sans-serif;
      letter-spacing: 2px;
      color: var(--accent);
      font-size: 26px;
    }
    .status-pill {
      font-size: 10px;
      border-radius: 100px;
      border: 1px solid var(--border);
      padding: 4px 9px;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.8px;
    }
    .status-pill.online { color: #80f0a9; border-color: #2e5d40; background: #102016; }
    .task-input {
      width: 100%;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: #0c0c0c;
      color: var(--text);
      padding: 9px 10px;
      font-size: 12px;
      font-family: inherit;
      outline: none;
    }
    .task-input:focus { border-color: var(--accent); }
    .guilt-wrap {
      padding: 8px 14px 10px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .label { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; }
    .msg { font-size: 11px; color: var(--accent); }
    .guilt-track {
      width: 100%;
      height: 6px;
      border-radius: 999px;
      overflow: hidden;
      background: #2a2a2a;
    }
    .guilt-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--accent2), var(--accent));
      transition: width 200ms ease;
    }
    .main {
      flex: 1;
      padding: 14px;
      display: grid;
      gap: 12px;
      align-content: start;
    }
    .card {
      border: 1px solid var(--border);
      border-radius: 10px;
      background: linear-gradient(180deg, var(--surface2), #121212);
      padding: 12px;
    }
    .title {
      font-family: 'Bebas Neue', sans-serif;
      letter-spacing: 1px;
      font-size: 31px;
      color: var(--accent);
      margin-bottom: 8px;
    }
    .sub { color: var(--muted); font-size: 11px; line-height: 1.5; margin-bottom: 10px; }
    .btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
    button {
      border: 0;
      border-radius: 8px;
      padding: 9px 12px;
      font-family: inherit;
      font-size: 11px;
      cursor: pointer;
      letter-spacing: 0.3px;
    }
    .btn-primary { background: var(--accent); color: #fff; }
    .btn-dark { background: #202020; color: #fff; border: 1px solid #333; }
    .btn-danger { background: #2c1519; color: #ff9ca9; border: 1px solid #5b2d35; }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 8px;
    }
    .stat {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 9px;
      background: #101010;
    }
    .k { color: var(--muted); font-size: 9px; text-transform: uppercase; letter-spacing: 1px; }
    .v {
      font-family: 'Bebas Neue', sans-serif;
      font-size: 28px;
      letter-spacing: 1px;
      margin-top: 2px;
    }
    .mono { font-family: 'Space Mono', monospace; font-size: 11px; }
    .hint { color: var(--muted); font-size: 10px; line-height: 1.4; margin-top: 7px; }
    body.cooked .guilt-fill { box-shadow: 0 0 15px rgba(255,45,85,0.7); }
  </style>
</head>
<body>
  <div class="top">
    <div class="brand">
      <span class="logo">SLOPCEPTION</span>
      <span id="socketStatus" class="status-pill">Waiting for browser extension</span>
    </div>
    <input id="taskInput" class="task-input" maxlength="80" placeholder="what is your coding agent currently doing?" />
  </div>

  <div class="guilt-wrap">
    <div class="row">
      <span class="label">Guilt Meter</span>
      <span id="guiltMessage" class="msg">Booting judgement...</span>
    </div>
    <div class="guilt-track"><div id="guiltFill" class="guilt-fill"></div></div>
  </div>

  <div class="main">
    <div class="card">
      <div class="title">AUTOTRACKED DOOMSCROLLING</div>
      <p class="sub">No manual counter. Open one platform in your browser and the companion extension streams reel/video transitions here.</p>
      <div class="btn-row">
        <button class="btn-primary" data-platform="instagram">Open Instagram</button>
        <button class="btn-dark" data-platform="tiktok">Open TikTok</button>
        <button class="btn-dark" data-platform="youtube">Open YouTube Shorts</button>
      </div>
      <p class="hint">Bridge: <span id="bridgeInfo" class="mono">ws://127.0.0.1:4769</span></p>
    </div>

    <div class="card">
      <div class="grid">
        <div class="stat"><div class="k">Session Platform</div><div id="sessionPlatform" class="v">-</div></div>
        <div class="stat"><div class="k">Session Reels</div><div id="sessionReels" class="v">0</div></div>
        <div class="stat"><div class="k">Session Time</div><div id="sessionTime" class="v">00:00</div></div>
        <div class="stat"><div class="k">Last Event</div><div id="lastEvent" class="v mono">never</div></div>
      </div>
    </div>

    <div class="card">
      <div class="grid">
        <div class="stat"><div class="k">Lifetime Reels</div><div id="totalReels" class="v">0</div></div>
        <div class="stat"><div class="k">Lifetime Time</div><div id="totalTime" class="v">00:00</div></div>
        <div class="stat"><div class="k">Sessions</div><div id="sessions" class="v">0</div></div>
        <div class="stat"><div class="k">Best Session</div><div id="bestSession" class="v">0</div></div>
      </div>
      <div class="btn-row">
        <button id="resetBtn" class="btn-danger">Reset Stats</button>
      </div>
    </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const initialSnapshot = ${safeInitialSnapshot};

    const guiltMilestones = [
      { pct: 0, msg: "Totally productive." },
      { pct: 15, msg: "Light scrolling detected." },
      { pct: 30, msg: "The agent can see this." },
      { pct: 50, msg: "A PR is waiting on your review." },
      { pct: 65, msg: "Standup excuse generator enabled." },
      { pct: 80, msg: "This is becoming a lifestyle." },
      { pct: 92, msg: "THIS IS NOT A DRILL." },
      { pct: 100, msg: "You are the bug." },
    ];

    const state = {
      snapshot: initialSnapshot || {},
    };

    const el = {
      socketStatus: document.getElementById("socketStatus"),
      bridgeInfo: document.getElementById("bridgeInfo"),
      taskInput: document.getElementById("taskInput"),
      guiltFill: document.getElementById("guiltFill"),
      guiltMessage: document.getElementById("guiltMessage"),
      sessionPlatform: document.getElementById("sessionPlatform"),
      sessionReels: document.getElementById("sessionReels"),
      sessionTime: document.getElementById("sessionTime"),
      lastEvent: document.getElementById("lastEvent"),
      totalReels: document.getElementById("totalReels"),
      totalTime: document.getElementById("totalTime"),
      sessions: document.getElementById("sessions"),
      bestSession: document.getElementById("bestSession"),
      resetBtn: document.getElementById("resetBtn"),
    };

    function fmtTime(seconds) {
      const s = Math.max(0, Number(seconds) || 0);
      const hh = Math.floor(s / 3600);
      const mm = Math.floor((s % 3600) / 60);
      const ss = Math.floor(s % 60);
      if (hh > 0) return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
      return String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
    }

    function fmtAgo(ts) {
      if (!ts) return "never";
      const diff = Math.floor((Date.now() - ts) / 1000);
      if (diff < 2) return "now";
      if (diff < 60) return diff + "s ago";
      if (diff < 3600) return Math.floor(diff / 60) + "m ago";
      return Math.floor(diff / 3600) + "h ago";
    }

    function titleCasePlatform(value) {
      if (value === "instagram") return "Instagram";
      if (value === "tiktok") return "TikTok";
      if (value === "youtube") return "YouTube";
      return "-";
    }

    function computeGuiltPct(snapshot) {
      const session = snapshot.currentSession || {};
      const fromTime = Math.floor((session.seconds || 0) / 6);
      const fromReels = Math.floor((session.reels || 0) * 1.8);
      return Math.min(100, Math.max(fromTime, fromReels));
    }

    function render() {
      const snapshot = state.snapshot || {};
      const totals = snapshot.totals || {};
      const session = snapshot.currentSession || {};
      const ws = snapshot.websocket || {};

      const connectedClients = ws.connectedClients || 0;
      const bridgeHost = ws.host || "127.0.0.1";
      const bridgePort = ws.port || 4769;
      el.bridgeInfo.textContent = "ws://" + bridgeHost + ":" + bridgePort;
      if (ws.error) {
        el.socketStatus.textContent = "Tracker error: " + ws.error;
        el.socketStatus.classList.remove("online");
      } else if (connectedClients > 0) {
        el.socketStatus.textContent = connectedClients + " browser client connected";
        el.socketStatus.classList.add("online");
      } else {
        el.socketStatus.textContent = ws.listening ? "Waiting for browser extension" : "Tracker server offline";
        el.socketStatus.classList.remove("online");
      }

      if (document.activeElement !== el.taskInput) {
        el.taskInput.value = totals.lastTask || "";
      }
      el.sessionPlatform.textContent = session.active ? titleCasePlatform(session.platform) : "-";
      el.sessionReels.textContent = String(session.reels || 0);
      el.sessionTime.textContent = fmtTime(session.seconds || 0);
      el.lastEvent.textContent = fmtAgo(snapshot.lastEventAt || 0);

      el.totalReels.textContent = String(totals.totalReels || 0);
      el.totalTime.textContent = fmtTime(totals.totalSeconds || 0);
      el.sessions.textContent = String(totals.sessions || 0);
      el.bestSession.textContent = String(totals.bestSessionReels || 0);

      const guiltPct = computeGuiltPct(snapshot);
      el.guiltFill.style.width = guiltPct + "%";
      let message = guiltMilestones[0].msg;
      for (const milestone of guiltMilestones) {
        if (guiltPct >= milestone.pct) message = milestone.msg;
      }
      el.guiltMessage.textContent = message;
      document.body.classList.toggle("cooked", guiltPct >= 100);
    }

    window.addEventListener("message", event => {
      const message = event.data || {};
      if (message.command === "trackerUpdate") {
        state.snapshot = message.snapshot || {};
        render();
      }
    });

    document.querySelectorAll("button[data-platform]").forEach(button => {
      button.addEventListener("click", () => {
        vscode.postMessage({
          command: "openExternal",
          platform: button.dataset.platform,
        });
      });
    });

    let taskTimer = null;
    el.taskInput.addEventListener("input", event => {
      const task = (event.target.value || "").slice(0, 80);
      clearTimeout(taskTimer);
      taskTimer = setTimeout(() => {
        vscode.postMessage({
          command: "setTask",
          task,
        });
      }, 200);
    });

    el.resetBtn.addEventListener("click", () => {
      vscode.postMessage({ command: "resetStats" });
    });

    setInterval(() => {
      render();
    }, 1000);

    render();
    vscode.postMessage({ command: "requestSnapshot" });
  </script>
</body>
</html>`;
}

module.exports = { getWebviewContent };
