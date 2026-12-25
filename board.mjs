const get = id => document.getElementById(id);
const validScore = value => Number.isInteger(value) && value >= 0 && value <= 999999;

export function scores(suspend, canvas) {
  const dialog = get('board');
  const trophy = get('scores');
  const endpoint = dialog.dataset.endpoint;
  const status = get('board-status');
  const invite = get('invite');
  const manual = get('manual-link');
  const list = get('standings');
  const actions = dialog.querySelectorAll('#create-board, #join-board button, #refresh-board');
  const prefix = location.origin + location.pathname + '#join=';
  let best = 0, player, room, pending;
  let saved = true;

  function restore() {
    try {
      const previous = Number(localStorage.getItem('riptide.best'));
      best = validScore(previous) ? previous : 0;
      if (endpoint) {
        player = localStorage.getItem('riptide.player');
        room = player && localStorage.getItem('riptide.room');
      }
    } catch {
      saved = false;
      room = null;
    }
  }
  restore();

  function show() {
    get('best').textContent = best.toLocaleString();
    get('local-only').hidden = Boolean(endpoint && saved);
    if (!saved) get('local-only').textContent = 'Storage unavailable. Your best lasts only until you reload.';
    get('lobby').hidden = !endpoint || !saved || Boolean(room);
    get('squad').hidden = !room;
    manual.hidden = true;
    manual.value = '';
  }

  function standings(rows) {
    list.replaceChildren();
    for (const { name, score, you } of rows) {
      const item = document.createElement('li');
      const points = document.createElement('strong');
      points.textContent = score.toLocaleString();
      item.classList.toggle('you', you);
      item.append(name + (you ? ' · You' : ''), points);
      list.append(item);
    }
  }

  async function sync(code) {
    pending?.abort();
    const request = pending = new AbortController();
    const timeout = setTimeout(() => request.abort(), 6000);
    const submitted = best;
    status.textContent = 'Connecting…';
    for (const button of actions) button.disabled = true;
    try {
      if (!player) {
        player = localStorage.getItem('riptide.player') || crypto.randomUUID();
        localStorage.setItem('riptide.player', player);
      }
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: code, player, score: submitted }),
        signal: request.signal, mode: 'same-origin',
      });
      const result = await response.json();
      if (pending !== request) return;
      if (!response.ok) {
        status.textContent = result.error;
        return;
      }
      if (!room) {
        room = result.room;
        invite.value = '';
        try {
          localStorage.setItem('riptide.room', room);
        } catch {
          saved = false;
        }
      }
      show();
      standings(result.rows);
      status.textContent = invite.value ? 'Leave this board first to use your new invite.' : '';
      if (submitted < best) sync(room);
    } catch {
      if (pending === request) status.textContent = 'Board unavailable. Your best is still here. Try again.';
    } finally {
      clearTimeout(timeout);
      if (pending === request) {
        pending = null;
        for (const button of actions) button.disabled = false;
      }
    }
  }

  function open() {
    suspend();
    get('best-label').textContent = trophy.classList.contains('record') ? 'New personal best' : 'Personal best';
    trophy.classList.remove('record');
    trophy.title = 'High scores';
    show();
    dialog.showModal();
    if (room && !pending) sync(room);
  }
  trophy.onclick = open;

  function invitation() {
    if (!endpoint || !location.hash.startsWith('#join=')) return;
    const code = location.hash.slice(6);
    history.replaceState(null, '', location.pathname + location.search);
    if (!/^[a-f0-9-]{36}$/.test(code)) return;
    if (code !== room) invite.value = prefix + code;
    open();
    if (room && code !== room) {
      status.textContent = 'Leave this board first to use your new invite.';
    } else if (!room) {
      get('join-board').querySelector('button').focus();
    }
  }
  window.addEventListener('hashchange', invitation);
  invitation();
  get('board-close').onclick = () => dialog.close();
  dialog.onclose = () => canvas.focus({ preventScroll: true });
  get('create-board').onclick = () => sync(null);
  get('join-board').onsubmit = e => {
    e.preventDefault();
    const link = invite.value.trim();
    if (!link.startsWith(prefix)) {
      status.textContent = 'Use an invite link from this game server.';
      return;
    }
    sync(link.slice(prefix.length));
  };
  get('refresh-board').onclick = () => sync(room);
  get('copy-link').onclick = async () => {
    const link = prefix + room;
    try {
      await navigator.clipboard.writeText(link);
      status.textContent = 'Invite copied. Share it privately.';
    } catch {
      manual.hidden = false;
      manual.value = link;
      manual.select();
      status.textContent = 'Copy this link and share it privately.';
    }
  };
  function setRoom(id) {
    pending?.abort();
    pending = null;
    room = id;
    list.replaceChildren();
    status.textContent = '';
    for (const button of actions) button.disabled = false;
    show();
    if (room && dialog.open) sync(room);
  }
  get('leave-board').onclick = () => {
    try {
      localStorage.removeItem('riptide.room');
    } catch {
      saved = false;
    }
    setRoom(null);
  };
  window.addEventListener('storage', event => {
    if (event.storageArea !== localStorage) return;
    if (event.key === 'riptide.room' || event.key === 'riptide.player' || event.key === null) {
      restore();
      setRoom(room);
    }
    if (event.key === 'riptide.best' && validScore(Number(event.newValue))) {
      best = Math.max(best, Number(event.newValue));
      get('best').textContent = best.toLocaleString();
    }
  });

  return {
    get open() { return dialog.open; },
    record(score) {
      if (!validScore(score) || score <= best) return;
      best = score;
      trophy.classList.add('record');
      trophy.title = 'New personal best: ' + best.toLocaleString();
      try {
        localStorage.setItem('riptide.best', String(best));
      } catch {
        saved = false;
      }
      if (room && !pending) sync(room);
    },
  };
}
