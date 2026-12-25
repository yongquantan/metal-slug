import { gameAsset, readAsset } from './build.mjs';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { scoresHandler } from './api/scores.mjs';

const types = {
  html: 'text/html; charset=utf-8', css: 'text/css', mjs: 'text/javascript', webp: 'image/webp',
};

function memoryBoards(now) {
  const rooms = new Map();
  return (id, player, score, create, limit) => {
    const time = now();
    for (const [key, board] of rooms) {
      if (time - board.updated >= 86400000) rooms.delete(key);
    }
    if (create) {
      if (rooms.size >= 100) throw new Error('Board limit reached');
      rooms.set(id, { members: new Map() });
    }
    const board = rooms.get(id);
    if (!board) return 'missing';
    const members = board.members;
    if (!members.has(player) && members.size === limit) return 'full';
    board.updated = time;
    members.set(player, Math.max(members.get(player) || 0, score));
    return [...members].flat();
  };
}

export function createGameServer({ now = Date.now } = {}) {
  const submit = scoresHandler(memoryBoards(now), 'http:');
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)) {
      return res.writeHead(403).end();
    }

    try {
      if (req.method === 'POST' && req.url === '/api/scores') return await submit(req, res);
      const path = req.url.split('?')[0];
      const file = path === '/' ? 'index.html' : path.slice(1);
      if (req.method !== 'GET' || !gameAsset(file)) {
        return res.writeHead(404).end();
      }
      const source = await readAsset(file, true);
      res.setHeader('Content-Type', types[file.split('.').pop()] || 'text/plain');
      res.end(source);
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 8765);
  createGameServer().listen(port, '127.0.0.1', () => {
    console.log(`Riptide · http://127.0.0.1:${port}`);
  });
}
