const BRIDGE_URL = 'ws://127.0.0.1:4769';

let socket = null;
let reconnectTimer = null;
const queue = [];

function connect() {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }

  socket = new WebSocket(BRIDGE_URL);

  socket.addEventListener('open', () => {
    while (queue.length > 0) {
      socket.send(queue.shift());
    }
  });

  socket.addEventListener('close', () => {
    scheduleReconnect();
  });

  socket.addEventListener('error', () => {
    scheduleReconnect();
  });
}

function scheduleReconnect() {
  if (reconnectTimer) {
    return;
  }
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, 1500);
}

function sendEvent(payload) {
  const raw = JSON.stringify(payload);
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(raw);
    return;
  }
  queue.push(raw);
  connect();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') {
    return;
  }
  if (message.kind === 'slopception_event') {
    sendEvent(message.payload);
    sendResponse({ ok: true });
  }
});

connect();
