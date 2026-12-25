# Riptide

A single-player, third-person arcade shooter. Serve the project root with `python3 -m http.server 8765 --bind 127.0.0.1` and open [localhost:8765](http://localhost:8765). No dependencies or build step. All paths are relative, including when served from a subdirectory.

## Play

Hold **W + J** to rush down the dock and break the first supply crate. Walk over the gold **H** to trade your unlimited pistol for a 200-round Heavy Machine Gun. Blue **C** gives you 40 homing Enemy Chasers. You can bypass either pickup. A new gun replaces the old one, duplicates refill up to two loads, and the pistol returns automatically when ammo runs out.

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

Use landscape on a phone for the largest view. The pilot turns to face nearby targets automatically. Strafe while shooting, jump onto crates or break through them. Dodge pink rounds and move out of flashing ground rings before the shells land. Green crosses heal up to three hits. Tanks have independent armor, a Vulcan and 12 shells; boarding keeps your pilot's loadout intact.

Fight through Breaker Bay, Ember Works and Midnight Spire. Survive timed ambushes, then bring down the boss. Each mission has a stranded gunner off the main route. Reach them to earn a supply drop and a support strike that knocks out the boss's artillery. Skip the detour to fight at full strength. Losing retries the current stage without losing points from earlier stages.

## Development

Run `node --test` with Node.js 20+ for simulation tests including an input-driven campaign. The simulation runs at a fixed 60 Hz. The FPS display counts actual animation callbacks, not simulation steps.

The 3D camera projects original voxel models into a 480×248 pixel buffer using perspective projection, triangle rasterization and a depth buffer. Canvas composites it with pixel scenery and HUD glyphs. All sounds are synthesized with Web Audio. No third-party models, sprites, audio files or ROMs.
