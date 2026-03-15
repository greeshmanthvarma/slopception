(function slopceptionAutoTracker() {
  function detectPlatform() {
    const host = window.location.hostname;
    if (host.includes('instagram.com')) {
      return 'instagram';
    }
    if (host.includes('tiktok.com')) {
      return 'tiktok';
    }
    return 'youtube';
  }

  const platform = detectPlatform();

  function send(type, extra = {}) {
    chrome.runtime.sendMessage({
      kind: 'slopception_event',
      payload: {
        type,
        platform,
        ts: Date.now(),
        ...extra,
      },
    });
  }

  function activeVideoElement() {
    const videos = Array.from(document.querySelectorAll('video'));
    if (videos.length === 0) {
      return null;
    }
    videos.sort((a, b) => {
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      return (br.width * br.height) - (ar.width * ar.height);
    });
    return videos[0];
  }

  function currentItemId() {
    if (platform === 'youtube') {
      const match = window.location.pathname.match(/\/shorts\/([^/?]+)/);
      return match ? match[1] : window.location.pathname;
    }

    if (platform === 'instagram') {
      const urlMatch = window.location.pathname.match(/\/(?:reel|reels)\/([^/?]+)/);
      if (urlMatch) {
        return urlMatch[1];
      }
      const reelAnchor = document.querySelector('a[href*="/reel/"]');
      if (reelAnchor && reelAnchor.getAttribute('href')) {
        return reelAnchor.getAttribute('href');
      }
    }

    if (platform === 'tiktok') {
      const videoMatch = window.location.pathname.match(/\/video\/(\d+)/);
      if (videoMatch) {
        return videoMatch[1];
      }
      const video = document.querySelector('[data-e2e="browse-video"], [data-e2e="feed-video"]');
      if (video && video.getAttribute('src')) {
        return video.getAttribute('src');
      }
    }

    const active = activeVideoElement();
    if (active && active.currentSrc) {
      return active.currentSrc;
    }
    return window.location.pathname + window.location.search;
  }

  let lastItemId = '';
  let sessionActive = false;

  function startSessionIfNeeded() {
    if (sessionActive || document.visibilityState !== 'visible') {
      return;
    }
    sessionActive = true;
    send('session_start');
  }

  function endSessionIfNeeded() {
    if (!sessionActive) {
      return;
    }
    sessionActive = false;
    send('session_end');
  }

  function maybeTrackItemView() {
    if (!sessionActive) {
      return;
    }
    const itemId = currentItemId();
    if (!itemId || itemId === lastItemId) {
      return;
    }
    lastItemId = itemId;
    send('item_view', { itemId, delta: 1 });
  }

  const watchTimer = setInterval(() => {
    if (!sessionActive || document.visibilityState !== 'visible') {
      return;
    }
    const video = activeVideoElement();
    if (video && video.paused) {
      return;
    }
    send('watch_time', { seconds: 1 });
  }, 1000);

  const heartbeatTimer = setInterval(() => {
    if (!sessionActive || document.visibilityState !== 'visible') {
      return;
    }
    send('heartbeat');
  }, 5000);

  const scanTimer = setInterval(() => {
    if (document.visibilityState !== 'visible') {
      return;
    }
    startSessionIfNeeded();
    maybeTrackItemView();
  }, 800);

  function onLikelyNavigation() {
    startSessionIfNeeded();
    setTimeout(maybeTrackItemView, 250);
  }

  window.addEventListener('popstate', onLikelyNavigation);
  window.addEventListener('hashchange', onLikelyNavigation);
  window.addEventListener('wheel', onLikelyNavigation, { passive: true });
  window.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'PageDown' || event.key.toLowerCase() === 'j') {
      onLikelyNavigation();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      startSessionIfNeeded();
      maybeTrackItemView();
    } else {
      endSessionIfNeeded();
    }
  });

  window.addEventListener('beforeunload', () => {
    clearInterval(watchTimer);
    clearInterval(heartbeatTimer);
    clearInterval(scanTimer);
    endSessionIfNeeded();
  });

  startSessionIfNeeded();
  maybeTrackItemView();
})();
