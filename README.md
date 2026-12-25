# Riptide

A single-player, third-person shooter for WebGL 2 browsers. Serve the project root with `python3 -m http.server 8765 --bind 127.0.0.1` and open [localhost:8765](http://localhost:8765). No installation or build step. All paths are relative, including when served from a subdirectory.

## Play

Hold **W + J** to advance and fire. On a phone, tap to unlock sound and controls first. Walk over **H** to trade your unlimited pistol for a 200-round Heavy Machine Gun. **C** gives you 40 homing Enemy Chasers. You can bypass either pickup. A new gun replaces the old one, duplicates refill up to two loads, and the pistol returns automatically when ammo runs out.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Advance, retreat and strafe | WASD or arrows | Drag the left stick |
| Jump | Space | Jump |
| Shoot with target assist | Hold J | Hold Fire |
| Throw a grenade / fire tank cannon | K | Grenade / Cannon |
| Board, swap or leave a tank | E near a tank, while grounded | Tank / Exit |
| Pause / resume | P or Escape | Pause button |
| Retry, continue or restart | Enter | Tap the screen |
| Sound / fullscreen | M / F | Speaker / expand buttons |

Use landscape on a phone for the largest view. The pilot turns to face nearby targets automatically. Strafe while shooting, jump onto crates or break through them. Dodge red tracers and move out of flashing ground rings before the shells land. Green crosses heal up to three hits. Tanks have independent armor, a Vulcan and 12 shells; boarding keeps your pilot's loadout intact.

Fight through Breaker Bay, Ember Works and Midnight Spire. Survive timed ambushes, then bring down the boss. Each mission has a stranded gunner off the main route. Reach them to earn a supply drop and a support strike that knocks out the boss's artillery. Skip the detour to fight at full strength. Losing retries the current stage without losing points from earlier stages.

Ironclad barrages leave one safe lane. Strafe into it to avoid the strike and hit exposed armor for full damage. Leviathan alternates lateral and forward/backward dodges. Rescuing the gunner disables artillery, not the boss's guns.

## Private high scores

For a local test, run `node server.mjs` with Node.js 20+ instead of the static server. Open [127.0.0.1:8765](http://127.0.0.1:8765), select the trophy, **Create private board** and **Copy invite link**. Open the link in a different browser on the same machine and press **Join**. Anyone with the link and access to the server can join, up to 16 players. Keep it private. The invitation is a URL fragment, removed from the address bar on arrival. Opening it does not join automatically.

Clearing a stage, winning or losing saves your highest cumulative score on this browser. Joining shares that best and future improvements under an assigned callsign. Open the trophy or press **Refresh** to sync. **Leave** stops future sharing, not already posted scores. Browser storage holds your best, random player key and current invite. Clearing it starts a new identity. No accounts, real names or score verification: play on trust.

### Vercel path for friends on separate devices

1. Use Vercel's **Other** preset at the repo root with build command `node build.mjs` and output directory `dist`. Keep the Node Function in `api/scores.mjs` at the project root, outside the static output.
2. To enable sharing, configure a dedicated Upstash Redis database's `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as private build and function environment variables before building. Keep preview and production data separate. Only the endpoint path enters the HTML, never credentials.
3. Restrict access to friends and rate-limit `POST /api/scores` before enabling the service. Don't log request bodies. Players open the HTTPS invite and press **Join**; no install or local server is needed.

Redis updates each board atomically across function instances. Boards expire after 24 hours of inactivity. The loopback test server uses the same API but keeps at most 100 boards in memory and resets on restart. Static hosting (including GitHub Pages) and builds without both settings keep personal bests only, with no score requests.

## Development

Run `node --test` with Node.js 20+ for simulation tests including an input-driven campaign. The simulation runs at a fixed 60 Hz. The FPS display counts actual animation callbacks, not simulation steps.

Three.js r170 (vendored under the MIT license) renders the road, cover, scenery, ground warnings and articulated Rook tank. A transparent canvas composites projected animated actors, particles and HUD. Hardware rendering uses dynamic shadows and device-scaled resolution; SwiftShader and llvmpipe use a smaller buffer and contact shadows. WebP textures, skyboxes and sprite sheets were generated from original prompts. Rook is modeled in code and all sound is synthesized with Web Audio. No borrowed game assets, recordings or ROMs.
