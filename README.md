# Riptide

A three-stage arcade run-and-gun built with Canvas 2D, original pixel art and synthesized Web Audio effects. No dependencies or asset downloads.

Serve this directory with `python3 -m http.server 8080`, then open [localhost:8080](http://localhost:8080). The static files use relative URLs, including when served from a subdirectory.

## Play

Head right from Breaker Bay through Ember Works to Midnight Spire. Grab the gold H crate near the start of each stage to upgrade your sidearm to a heavy machine gun. Survive the timed ambushes and destroy each stage's boss. The stage restarts on defeat, keeping the score earned in earlier stages.

| Action | Key |
| --- | --- |
| Move / turn | A, D or left, right |
| Aim up | W or up |
| Jump through platforms | Space |
| Fire sidearm, heavy machine gun or tank cannon | Hold J |
| Launch Enemy Chaser homing missiles | K |
| Board, swap or leave a tank | E near a tank; land before exiting |
| Pause / resume | P or Escape |
| Retry, continue or play again | Enter or tap the overlay |
| Sound / fullscreen | M / F |

On touch screens hold the controls below the game, preferably in landscape. Yellow pickups replenish missiles and green crosses restore health. A tank's armor takes hits before your pilot does. Turn to face enemies coming from behind during ambushes.

## Development

Run `node --test` with Node.js 20+ for simulation tests, including a full input-driven campaign. Simulation runs at a fixed 60 Hz. The frame counter reports actual animation callbacks per second, which depend on device and display refresh rate.
