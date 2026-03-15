const { EventEmitter } = require('events');
const { WebSocketServer } = require('ws');

const STATS_KEY = 'slopception.autotracker.stats.v1';
const PORT = 4769;
const HOST = '127.0.0.1';
const STALE_SESSION_MS = 15000;

function defaultPlatformStats() {
  return {
    reels: 0,
    seconds: 0,
    sessions: 0,
  };
}

function defaultStats() {
  return {
    totalReels: 0,
    totalSeconds: 0,
    sessions: 0,
    bestSessionReels: 0,
    lastTask: '',
    byPlatform: {
      instagram: defaultPlatformStats(),
      tiktok: defaultPlatformStats(),
      youtube: defaultPlatformStats(),
    },
  };
}

function defaultSession() {
  return {
    active: false,
    platform: 'instagram',
    reels: 0,
    seconds: 0,
    startedAt: 0,
    lastEventAt: 0,
    lastItemId: '',
  };
}

function sanitizeNumber(value) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
}

function sanitizePlatform(value) {
  if (value === 'instagram' || value === 'tiktok' || value === 'youtube') {
    return value;
  }
  return 'instagram';
}

function sanitizeStats(rawStats) {
  const base = defaultStats();
  if (!rawStats || typeof rawStats !== 'object') {
    return base;
  }

  const byPlatform = base.byPlatform;
  if (rawStats.byPlatform && typeof rawStats.byPlatform === 'object') {
    for (const name of Object.keys(byPlatform)) {
      const src = rawStats.byPlatform[name] || {};
      byPlatform[name] = {
        reels: sanitizeNumber(src.reels),
        seconds: sanitizeNumber(src.seconds),
        sessions: sanitizeNumber(src.sessions),
      };
    }
  }

  return {
    totalReels: sanitizeNumber(rawStats.totalReels),
    totalSeconds: sanitizeNumber(rawStats.totalSeconds),
    sessions: sanitizeNumber(rawStats.sessions),
    bestSessionReels: sanitizeNumber(rawStats.bestSessionReels),
    lastTask: typeof rawStats.lastTask === 'string' ? rawStats.lastTask.slice(0, 140) : '',
    byPlatform,
  };
}

class TrackerService extends EventEmitter {
  constructor(context) {
    super();
    this._context = context;
    this._stats = sanitizeStats(context.globalState.get(STATS_KEY));
    this._session = defaultSession();
    this._clients = new Set();
    this._lastEventAt = 0;
    this._persistTimer = null;
    this._listenError = '';
    this._isListening = false;

    this._wss = new WebSocketServer({ host: HOST, port: PORT });
    this._wss.on('listening', () => {
      this._isListening = true;
      this._listenError = '';
      this._emitUpdate();
    });
    this._wss.on('connection', socket => this._handleConnection(socket));
    this._wss.on('error', error => {
      this._isListening = false;
      this._listenError = error && error.message ? error.message : 'Unknown tracker server error';
      this._emitUpdate();
      // Keep the extension alive even if port binding fails.
    });

    this._staleTimer = setInterval(() => this._checkStaleSession(), 5000);
  }

  getSnapshot() {
    return {
      websocket: {
        host: HOST,
        port: PORT,
        connectedClients: this._clients.size,
        listening: this._isListening,
        error: this._listenError,
      },
      lastEventAt: this._lastEventAt,
      currentSession: { ...this._session },
      totals: JSON.parse(JSON.stringify(this._stats)),
    };
  }

  setTask(task) {
    const value = typeof task === 'string' ? task.slice(0, 140) : '';
    this._stats.lastTask = value;
    this._persistSoon();
    this._emitUpdate();
  }

  resetStats() {
    this._stats = defaultStats();
    this._session = defaultSession();
    this._persistSoon();
    this._emitUpdate();
  }

  dispose() {
    clearInterval(this._staleTimer);
    clearTimeout(this._persistTimer);
    for (const client of this._clients) {
      try {
        client.terminate();
      } catch {
        // No-op.
      }
    }
    this._clients.clear();
    try {
      this._wss.close();
    } catch {
      // No-op.
    }
  }

  _handleConnection(socket) {
    this._clients.add(socket);
    this._emitUpdate();

    socket.on('message', raw => {
      this._ingest(raw);
    });

    socket.on('close', () => {
      this._clients.delete(socket);
      this._emitUpdate();
    });

    socket.on('error', () => {
      this._clients.delete(socket);
      this._emitUpdate();
    });
  }

  _ingest(rawMessage) {
    let payload = null;
    try {
      payload = JSON.parse(rawMessage.toString());
    } catch {
      return;
    }

    if (!payload || typeof payload !== 'object') {
      return;
    }

    const type = typeof payload.type === 'string' ? payload.type : '';
    const platform = sanitizePlatform(payload.platform);
    const now = Date.now();
    this._lastEventAt = now;

    if (type === 'session_start') {
      this._startSession(platform, now);
    } else if (type === 'session_end') {
      this._endSession(now);
    } else if (type === 'item_view') {
      this._onItemView(platform, payload, now);
    } else if (type === 'watch_time') {
      this._onWatchTime(platform, payload, now);
    } else if (type === 'heartbeat') {
      if (!this._session.active) {
        this._startSession(platform, now);
      }
      this._session.lastEventAt = now;
    }

    this._emitUpdate();
  }

  _startSession(platform, now) {
    if (this._session.active) {
      this._endSession(now);
    }
    this._session = {
      ...defaultSession(),
      active: true,
      platform,
      startedAt: now,
      lastEventAt: now,
    };
  }

  _ensurePlatform(platform) {
    if (!this._stats.byPlatform[platform]) {
      this._stats.byPlatform[platform] = defaultPlatformStats();
    }
  }

  _onItemView(platform, payload, now) {
    if (!this._session.active) {
      this._startSession(platform, now);
    }
    this._session.platform = platform;
    this._session.lastEventAt = now;

    const nextItemId = typeof payload.itemId === 'string' ? payload.itemId : '';
    if (nextItemId && this._session.lastItemId && nextItemId === this._session.lastItemId) {
      return;
    }
    this._session.lastItemId = nextItemId;

    const delta = Math.max(1, sanitizeNumber(payload.delta || 1));
    this._session.reels += delta;
    this._stats.totalReels += delta;
    this._ensurePlatform(platform);
    this._stats.byPlatform[platform].reels += delta;
    this._persistSoon();
  }

  _onWatchTime(platform, payload, now) {
    if (!this._session.active) {
      this._startSession(platform, now);
    }
    this._session.platform = platform;
    this._session.lastEventAt = now;

    const seconds = Math.max(1, sanitizeNumber(payload.seconds || 1));
    this._session.seconds += seconds;
    this._stats.totalSeconds += seconds;
    this._ensurePlatform(platform);
    this._stats.byPlatform[platform].seconds += seconds;
    this._persistSoon();
  }

  _endSession() {
    if (!this._session.active) {
      return;
    }
    if (this._session.reels > 0 || this._session.seconds > 0) {
      this._stats.sessions += 1;
      this._ensurePlatform(this._session.platform);
      this._stats.byPlatform[this._session.platform].sessions += 1;
      this._stats.bestSessionReels = Math.max(this._stats.bestSessionReels, this._session.reels);
      this._persistSoon();
    }
    this._session = defaultSession();
  }

  _checkStaleSession() {
    if (!this._session.active) {
      return;
    }
    if (Date.now() - this._session.lastEventAt > STALE_SESSION_MS) {
      this._endSession();
      this._emitUpdate();
    }
  }

  _persistSoon() {
    clearTimeout(this._persistTimer);
    this._persistTimer = setTimeout(() => {
      this._context.globalState.update(STATS_KEY, this._stats);
    }, 200);
  }

  _emitUpdate() {
    this.emit('update', this.getSnapshot());
  }
}

module.exports = {
  TrackerService,
};
