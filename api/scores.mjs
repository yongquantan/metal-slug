import { randomUUID } from 'node:crypto';

const names = [
  'Mako', 'Kestrel', 'Orca', 'Marlin', 'Osprey', 'Viper', 'Ray', 'Raven',
  'Pike', 'Falcon', 'Otter', 'Lynx', 'Heron', 'Seal', 'Fox', 'Wolf',
];
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const validId = id => typeof id === 'string' && uuid.test(id);

// Keep join order for callsigns and ties. One transaction across all function instances.
const update = `
local key, player, score = KEYS[1], ARGV[1], ARGV[2]
local entries = redis.call('LRANGE', key, 0, -1)
if #entries == 0 and ARGV[3] ~= 'create' then return 'missing' end
local found = false
for i = 1, #entries, 2 do
  if entries[i] == player then
    if tonumber(score) > tonumber(entries[i+1]) then
      redis.call('LSET', key, i, score)
    end
    found = true
    break
  end
end
if not found then
  if #entries >= tonumber(ARGV[4]) * 2 then return 'full' end
  redis.call('RPUSH', key, player, score)
end
redis.call('EXPIRE', key, 86400)
return redis.call('LRANGE', key, 0, -1)
`;

async function redis(id, player, score, create, limit) {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!url?.startsWith('https://') || !token) throw new Error('Storage not configured');
  const response = await fetch(url, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(4500),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(['EVAL', update, 1, 'riptide:board:' + id, player, score, create ? 'create' : 'join', limit]),
  });
  if (!response.ok) throw new Error('Storage unavailable');
  const { result, error } = await response.json();
  if (error) throw new Error('Storage unavailable');
  return result;
}

export function scoresHandler(write, protocol = 'https:') {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    function fail(status, error) {
      res.writeHead(status).end(JSON.stringify({ error }));
    }
    if (req.method !== 'POST') return fail(405, 'POST required.');
    if (req.headers.origin !== protocol + '//' + req.headers.host) return fail(403, 'Use the game origin.');
    if (req.headers['content-type'] !== 'application/json') return fail(415, 'Expected JSON.');
    let data;
    try {
      // Vercel supplies parsed JSON; the loopback server supplies a request stream.
      if (req.headers['content-length'] > 512) return fail(413, 'Request too large.');
      if (req.body !== undefined) {
        data = req.body;
        if (JSON.stringify(data).length > 512) return fail(413, 'Request too large.');
      } else {
        let body = '';
        for await (const chunk of req) {
          if (body.length + chunk.length > 512) return fail(413, 'Request too large.');
          body += chunk;
        }
        data = JSON.parse(body);
      }
    } catch {
      return fail(400, 'Invalid request.');
    }
    const { player, score, room } = data ?? {};
    if (!validId(player) || !Number.isInteger(score) || score < 0 || score > 999999) {
      return fail(400, 'Invalid player or score.');
    }

    const missing = 'Unknown or expired board. Check the link or create a new board.';
    const id = room === null ? randomUUID() : room;
    if (!validId(id)) return fail(404, missing);
    try {
      const entries = await write(id, player, score, room === null, names.length);
      if (entries === 'missing') return fail(404, missing);
      if (entries === 'full') return fail(409, 'This board is full.');
      if (!Array.isArray(entries)) throw new Error('Invalid storage response');
      const rows = [];
      for (let i = 0; i < entries.length; i += 2) {
        rows.push({ name: names[i / 2], score: Number(entries[i + 1]), you: entries[i] === player });
      }
      rows.sort((a, b) => b.score - a.score);
      res.end(JSON.stringify({ room: id, rows }));
    } catch {
      fail(503, 'Board unavailable. Your best is still here. Try again later.');
    }
  };
}

export default scoresHandler(redis);
