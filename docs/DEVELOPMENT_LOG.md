# Development log

## Milestone 7 (riding mower expansion): implementation in progress
Implemented: centralized five-vehicle configuration; distinct procedural lawn-tractor models; session vehicle
ownership/purchase state; duplicate purchase protection; dealership, garage and workshop interfaces; deployed vehicle
spawning/retrieval; mounted arcade movement, fuel drain, ascent/descent and chase camera; refueling; riding mower
cutting-deck cloud mowing hook; separate handheld mower hotbar; meadows dealership and refueling landmarks.

Automated: existing M6 suite remains passing (48 tests including new vehicle purchase/configuration tests).
Production build succeeds.

Not yet verified: real browser pointer-lock/vehicle feel, all-world environmental integration, all model silhouettes,
audio, screenshots and fresh extracted ZIP delivery. This implementation is not represented as complete manual
Milestone 7 approval.

## Milestone 1 (movement, flight, mowing): awaiting player review
Done: Cloudy Meadows (5 islands, HQ, Depot and shop exteriors), first-person camera, walk/sprint/jump/fly/descend,
flight meter, landing recharge, checkpoints and respawn, mowing with shrinking and regrowth, particles,
synthesised sound, mower model and animation, HUD, pause.

Decisions: clouds are never landing surfaces. Flight time is about 12 s thrusting, 24 s gliding.
Movement logic (`src/physics.js`) and cloud logic (`src/mowing.js`) are free of rendering code, for testing and
later multiplayer. Puffs regrow after 25 s. Only the normal cloud variant exists.

Tested: 5 unit tests, production build, scripted frames in headless Chromium (walk, mow, fly, land).

Not tested: real mouse pointer lock and feel, sound output, frame rate on real hardware, Windows, other browsers.

Known issues: building and island collision is approximate (circles; you can be nudged off a roof or edge).
The cloud shapes are clusters of spheres and could be softer. The build warns that the bundle exceeds 500 kB (Three.js).

## Not started
Milestones 2 to 7.

## Graphics polish pass (0.1.1): awaiting player review
Done: new lumpy, two-tone, rim-lit clouds (denser shapes, flattening when cut); softer particles; sculpted islands with
rock strata, grass, flowers, bushes, layered trees and contact shadows; sky with sun, cloud sea, far islands, birds,
windmill; texel-snapped shadows (2048 map, PCF); detailed mower with glow ring and air swirls; split HUD; FPS toggle.
Added walking sounds (version 0.1.0 had none). Pixel ratio capped at 1.25.

Physics is unchanged. Cloud puff count rose about 40%, so the mowed counter climbs faster.

Tested: 5 unit tests, production build, scripted headless rendering (walk, mow, fly, land), about 0.9M triangles per
frame including shadows. Not tested: frame rate on real hardware, sound by ear, pointer lock, Windows.

Known issues: no true ambient occlusion; trees, bushes and rocks have no collision; puffs still read as round when the
camera is inside a cloud.

## Milestone 2, collection and economy (0.2.0): awaiting player review
Done: collectible clippings with magnet pickup, capacity-limited backpack, Tab inventory, Depot with sell-one and
sell-all, Coins, Collection Book, coin and selling effects and sounds. New files: economy.js, clippings.js, ui.js, ui.css.
Opening a panel pauses the game. Stacks of clippings merge when crowded, so none are discarded.

Tested: 9 unit tests; production build; headless browser: mowing, pickup, full bag, Tab, E at Depot, selling one
(double click pays once), sell all, Coins, Book, scripted movement. Not tested: sound by ear, animation smoothness,
real pointer lock re-capture after closing panels, frame rate, Windows.

Known issues: no saving yet; non-Normal clouds only obtainable through the dev console helper.

## Milestone 2.1, gameplay fixes (0.2.1): awaiting player review
- A full backpack now disables the mower before any cloud changes, with a banner and red crosshair. Selling re-enables it.
- Fixed: the "+Coins" notice replayed when a menu was reopened. Reproduced in a browser first: the Coin balance did
  not change. It is now cleared when the animation ends and whenever a panel opens, closes or changes tab.
- Coin duplication was not reproducible. Menu key logic moved to `src/keys.js` so it can be tested.
- New tests in `tests/gameplay-fixes.test.js` use the real cloud code, and jsdom (dev dependency) for the Depot.
- Clippings already loose when the bag fills stay in the world and can be collected and sold later.

## Milestone 3, upgrade system (0.3.0): awaiting player review
Done: Upgrade Shop with five tabs, all listed mower, flight, backpack and player upgrades, 12 cosmetics with preview.
New: upgrades.js (all balance values), shop.js. Physics now takes a stats object.
Controls: Q Air Boost, R Auto Mower. Compressor is modelled as 50% more effective capacity; units are never altered.

Tested: 20 unit tests (every level changes a stat, movement and mower effects, stacking, purchase rules), production
build, headless browser (open shop, buy, double click charged once, cosmetics preview, Esc, Resume, Auto Mower stops
adding at capacity, mower visuals). Not tested by play: balance, Cloud Bounce feel, trails and landing effects on
screen, sound, frame rate, Windows.

Known limits: after Esc the browser needs a click on Resume to lock the mouse again. Character cosmetics (hat, pack)
show only in the shop preview. No saving. A broader world graphics pass was not part of this build.

## Milestone 4A (0.4.0): awaiting player review
Done: world unlocking, World Portal, travel with fade, return portals, per-world checkpoints, loose clippings and
cloud state, Cloud Stations on the shared selling system, Candy Sky, Storm Zone. Only the current world is loaded.
New files: worlds.js, themes.js, worldmap.js, assets/ previews.

Tested: 26 unit tests; production build; headless browser: unlock charged once, travel, mow and collect candy and
storm, sell at both stations, chest pays once, return portal. Geometry and texture counts stayed at 168 and 7 (on
returning to Meadows) over four loops through all three worlds. No console errors.

Not tested: frame rate on real hardware, playing each full route by hand, lightning and wind visuals in motion,
sound, Windows. Previews were captured before the final ground detail was added.

Known limits: decorations and stations mostly have no collision. Cannons, factories and floating shops are not in yet.
Remaining for 4B: Sunset Heights, Frost Cloud, Space Nimbus.

## Milestone 4B (0.4.1): completes Milestone 4, awaiting player review
Added to 4A: Sunset Heights, Frost Cloud, Space Nimbus, Frost material, ice and low gravity, cannons, factories,
floating shops, six fresh preview screenshots. New files: boosts.js, services.js. Existing tests were updated for the
seventh material; all 4A prices and multipliers are unchanged.

Tested: 32 automated tests; production build. Headless browser, per world: mow and collect, sell at the station, chest
pays once, return portal; floating shops charge once; factories consume once; three cannons land on target. Geometry
and texture counts stayed at 182 and 7 over three loops of all six worlds.

Not tested: manual play of any route, reachability by hand, lightning/snow/wind in motion, sound, frame rate, Windows.

Known limits: cannon flight ignores collision; most decorations are not solid; the distant cloud sea looks like flat
discs (for Milestone 5). For Milestone 6: chest rewards are large next to some unlock prices (Candy chests and
collectibles give about a third of the Storm price).

## Milestone 5, graphics overhaul (0.5.0): awaiting player review
New: src/gfx/ (textures, sky, decor, bake, post). Updated: clouds, mowing, world, themes, mower, UI styles, previews.
Draw calls at one test view per world, before to after: Meadows 347 to 250, Candy 444 to 226, Storm 280 to 237,
Sunset 399 to 252, Frost 345 to 228, Space 320 to 258. Triangles rose, from 0.46-0.83M to 0.60-1.09M per frame.
These are counts from headless Chromium, not frame rates.

Tested: 37 automated tests (5 new for completion, all seven variants); production build; headless browser: screenshots
of all worlds and clouds, completion end to end, G toggle, station selling in six worlds, factories, shops, cannons,
chests, return portals, stable geometry/texture counts over world switching, no console errors.

Not tested: FPS on any real GPU, motion of weather/falls/bloom, sound, pointer lock, Windows. Mower upgrade parts were
not re-inspected visually.

Known limits: clouds are layered puffs, not true volumetrics; no screen-space ambient occlusion; reflections come from a
generic environment map; the distant cloud sea is still simple.

## Milestone 6, economy and difficulty (0.6.0): awaiting player review
Changed: new src/config.js holds all balance values; sequential unlocks; per-level world gates; backpack rebuilt;
slower starter mower; treasure, boosts and factory recipes rebalanced. Visuals are untouched.

Tested: 45 automated tests (37 existing, adapted to the new numbers, plus 8 balance tests); economy simulation;
production build; headless browser: gated shop, double click charged once, out-of-order unlock refused, completion.

Simulation (full tables in ECONOMY_REPORT.md): one unlock costs 20.0, 20.0, 20.6, 15.8 and 11.8 full bags. Including
upgrades and smaller early bags, the stages take 31, 29, 29, 20 and 16 sales. Estimated 4.5 hours to reach Space under
stated assumptions.

Known limitations: not played by hand, so the time estimate and feel are unverified. A world holds about 800 to 1,100
puffs and they regrow after about 29 s, so large bags with strong mowers may mean waiting or moving on. Stage 1 has no
treasure. Dev console helpers (__game.addCoins, __game.visit) bypass progression while running npm run dev.
