import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export function gameAsset(file) {
  return /^(index\.html|[\w-]+\.css|(?!server\.|build\.)[\w-]+\.mjs|vendor\/(LICENSE|[\w.-]+\.mjs)|art\/[\w.-]+\.webp)$/.test(file);
}

export async function readAsset(file, shared) {
  const bytes = await readFile(new URL(file, import.meta.url));
  if (file !== 'index.html' || !shared) return bytes;
  return bytes.toString().replace('data-endpoint=""', 'data-endpoint="./api/scores"');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const shared = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
  for (const name of await readdir('.')) {
    const files = ['vendor', 'art'].includes(name) ? (await readdir(name)).map(f => name + '/' + f) : [name];
    for (const file of files.filter(gameAsset)) {
      const out = 'dist/' + file;
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, await readAsset(file, shared));
    }
  }
}
