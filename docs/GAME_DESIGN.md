# CLOUD MOWERS: game design

## Delivery and technology
Downloadable project (not an Artifact), ZIP named `CLOUD MOWERS.zip`, folder `CLOUD MOWERS`, without node_modules.
Three.js, JavaScript, Vite, npm; runs locally on Windows. Free dependencies, original or procedural assets, no paid
assets, subscriptions, APIs or services. Include package.json, lockfile, index.html, src/, assets, README, docs.

## Concept
You are a cloud-mowing worker on floating islands. Loop: workplace, mow clouds, collect material, sell at Cloud Depot,
earn Coins, buy upgrades, unlock worlds, repeat. Progression inspired by games like Moon Sweepers, with an original
world, identity and assets. Lots of content eventually.

## Visuals and camera
Stylised, cartoony, high-quality, colourful; fluffy detailed clouds, good lighting and shadows, smooth animation,
particles, polished indie look. Not photorealistic, not a programmer prototype. FIRST PERSON ONLY, smooth mouse look,
visible mower and equipment, mowing animations, camera response to jumping, flying, landing.

## Controls and flight
WASD move; Space jump, hold in air to fly up; Shift sprint on land, descend in air (no air sprint); mouse look;
LMB mow; E interact; Tab inventory.

## Milestone 7: riding mowers
Riding mowers are session-purchased vehicles, separate from handheld mower equipment. The Cloudy Meadows
Vehicle Dealership offers Cloudhopper Mk.I, Mowhawk GT, Thundertread 4x4, Frostbite Harvester and Nebula Mower-X
with world gates and centralized prices. The garage deploys/retrieves owned vehicles and the workshop applies
capped gameplay upgrades.

Mounted controls are W accelerate, S brake, A/D steer, Space lift, Shift descend and E enter/exit. Mounted
vehicles use a third-person chase camera and their own fuel; empty fuel ends powered movement but permits a
recoverable controlled descent. Refueling uses Coins. Riding cutting decks reuse the normal cloud, clipping,
backpack, selling and 90% completion systems. Riding mowers never occupy handheld hotbar slots.
Vertical flight meter appears when airborne and drains; Space thrusts, Shift descends, neither means gravity.
Recharges only on solid terrain and safe platforms (mowable clouds are not safe). At zero: no flight, fall, respawn at
checkpoint or home island. Falling NEVER deletes collected material. Upgrades improve duration, movement and falling.
Equipment bonuses STACK cumulatively; a new purchase never erases earlier ones (e.g. Feather Pack slows falling and
combines with all previous flight bonuses).

## Mowing
Mow with LMB inside or near a cloud, including airborne; hold for continuous mowing. Visible cutting and deformation,
particles, clippings, mower animation, activation effect, satisfying sound, per-cloud cutting speeds, shapes and
textures, regrowth. Later: combos, continuous multipliers, huge formations taking minutes, giant events, rare clouds.

## Cloud types (selling multiplier)
Normal 1.0, Candy 1.5, Storm 2.0, Golden 3.0, Rainbow 4.0, Cosmic 7.5.
Coins = units x base price x multiplier; events and combos may add multipliers. All variants and multipliers appear in
the Cloud Collection Book and selling interface. Later worlds may add variants.

## Currency
Only the Coin (plural Coins); no secondary currencies. Earned by selling at Cloud Depot. Spent on mower, flight,
backpack and player upgrades, equipment, worlds, company expansions, cosmetics. Balance and progression persist.

## Milestone 2 economy values
Base price 10 Coins per unit (Normal 10, Candy 15, Storm 20, Golden 30, Rainbow 40, Cosmic 75). Starting capacity 100,
pickup radius 4.2. One fully mowed puff drops one unit. Rarity: Common, Uncommon, Rare, Epic, Legendary, Mythic.
Uncollected clippings stay in the world. A full backpack disables mowing. Only Normal clouds spawn until the other worlds exist.

## Upgrades (all bonuses stack)
- Mower: Basic, Turbo (faster), Wide, DoubleBlade, Mega, Auto Mower (cuts nearby), Quantum (extremely fast),
  Rainbow (special cloud bonuses).
- Flight: Better Wings, Wind Boots (air speed), Air Boost, Feather Pack, Cloud Bounce, Sky Battery (reserve),
  Emergency Glider (help at zero), Super Wings, further tiers.
- Backpack: Small, Medium, Large, Cloud Compressor, Auto Collector, Golden Container, Quantum Storage.
- Player: move speed, sprint speed, jump height, air control, collection range, interaction speed.
- Cosmetics: outfits, hats, mower skins, backpack designs, wing trails, landing effects.

## Worlds (each with unique clouds, scenery, discoveries, rewards)
1. Cloudy Meadows: white clouds, small grassy islands, cloud fields, HQ, Depot, upgrade shops, home island, checkpoints.
2. Candy Sky: pink/purple cotton-candy clouds, sweet material, bouncy platforms, colourful islands.
3. Storm Zone: dark blue/purple clouds, strong winds, lightning, pushing currents, thundercloud material, moving platforms.
4. Sunset Heights: orange/pink sky, golden formations, huge islands, long flying routes.
5. Frost Cloud: frozen islands, icy material, slippery surfaces, snowy fields.
6. Space Nimbus (endgame): cosmic clouds, nebulae, gravity-free areas, rare materials, enormous formations.

## Exploration
Floating shops, windmills with air currents, cloud waterfalls, hidden islands, treasure chests, random Golden Clouds,
launch cannons, processing factories, airships, NPC workers, daily challenges, collectible decorations, checkpoints,
rare cloud spots.

## Events and features
- Golden Hour: Golden Clouds spawn temporarily.
- Cloud Rush: a giant cloud to mow before it vanishes.
- Giant formations: long jobs, eventually co-op.
- Cloud Collection Book: discovered types, total mowed, highest quantity, rare finds, Coins per variant.
- Company Expansion: buy islands, build facilities.
- Prestige: permanent bonuses in exchange for some resets.

## Multiplayer (LAST milestone only)
Online 2-player co-op with Colyseus: same world, see each other live, mow together, shared company money and
progression, contracts, rescue falling partner, events. Local single-player is never to be called multiplayer.
Keep architecture ready but avoid early networking.

## Roadmap (in order, one at a time, wait for review)
1. Movement, flight, mowing: Meadows, first-person, all movement, meter, landing, respawn, mowing, mower, deformation,
   particles, sound, HUD. Normal clouds only, extensible cloud system, no economy.
2. Collection and selling: backpack capacity, collection, Depot, selling UI, all variants, multipliers, Coins.
3. Upgrades: all categories progressively, cumulative stacking.
4. Worlds: other five, unlocking, variants, exploration.
5. Events, giant clouds, challenges, discoveries, cosmetics, Company Expansion, collection.
6. Persistence, menus, settings, balance, optimisation, fixes, testing, polish.
7. Multiplayer: Colyseus server, rooms and codes, sync, shared economy/progression, co-op, online saves, hosting.

## Development rules
Never skip or silently drop features; keep first person; never remove purchased bonuses; consistent polish; test real
interactions; organised code; preserve working features; report unfinished work and bugs; claim only what was tested;
no paid or needlessly large dependencies; log decisions in DEVELOPMENT_LOG.md; keep the original concept.

## Upgrade values
Superseded by Milestone 6 (below). Current values are in src/config.js and docs/ECONOMY_REPORT.md.

## Milestone 4: worlds (source: src/worlds.js)
| World | Unlock (Coins) | Clouds | Build |
|---|---|---|---|
| Cloudy Meadows | free | Normal x1.0 | done |
| Candy Sky | 100,000 | Candy x1.5 | 4A |
| Storm Zone | 300,000 | Storm x2.0 | 4A |
| Sunset Heights | 700,000 | Golden x3.0, Rainbow x4.0 | 4B, done |
| Frost Cloud | 1,100,000 | Frost x5.0 (configurable in src/economy.js) | 4B, done |
| Space Nimbus | 1,500,000 | Cosmic x7.5 | 4B, done |

Candy: bounce pads (launch speed 17 and 23, +35% flight), plank bridges, hidden island, gingerbread shop, cake
landmark. Cut toughness 1.15. Storm: three winds (2.5 to 3.2 m/s, half strength on the ground), two drifting
platforms, lightning (visual only), hidden island, spire landmark. Cut toughness 1.35.
Chest and collectible values: see Milestone 6 below. Each is once per session.
Checkpoints: flagged islands; the last one is remembered per world for the session.

Updated roadmap: 5 graphics overhaul, 6 economy and difficulty rebalance, 7 events and challenges, 8 persistent saves.
Online multiplayer remains the final milestone.

## Milestone 4B: completed worlds and exploration
- Sunset Heights: large islands, long routes, golden and rainbow fields, two winds, hidden island and ledges, sky arch,
  windmill, cannon, floating shop, waterfall.
- Frost Cloud: ice ponds and ice bridges (ground steering 9 instead of 60, about 2 m slide at walking speed),
  frosted trees, crystals, frozen waterfalls, snowfall, hidden island, factory. Frost: toughness 1.8, x5.0, Legendary.
- Space Nimbus: two low-gravity columns (35% gravity, 40% top fall speed; flight drain unchanged), stars, nebulae,
  ringed planet, observatory, energy fall, hidden island, cannon, floating shop. Cosmic toughness 2.
- Cannons (Candy, Sunset, Space): press E for a 2.6 s fixed arc to a set landing spot. Flight meter is not used.
- Factories: Meadows turns 40 Normal units into Fluff Fuel; Frost turns 120 Frost units into Fuel and Magnet.
  No Coins are created.
- Floating shops and one-time rewards: prices and values are listed under Milestone 6.

## Milestone 5: graphics and cloud completion
Art direction: stylised, colourful, one distinct sky, ground material, rim treatment, weather and skyline per world.
- Cloud completion: when 90% of a cloud's material (sum of puff sizes) is gone while being mowed, it clears. Every puff
  still owed drops one clipping (Rainbow Mower bonus applies as usual). These fly to the player from up to 18 m if there
  is room; otherwise they wait. A puff pays again only after fully regrowing. Capacity and prices are unchanged.
- Clouds: lobed silhouettes (same puff count), per-type two-tone palettes, billow shading, rim light, feathered edges.
- Islands: textured relief ground and rock; vines (Meadows, Sunset), frosting (Candy), spikes (Storm), icicles (Frost),
  crystals (Space).
- Worlds: painted sky; aurora (Frost), nebula (Space); weather particles; flowing falls; rainbow (Sunset); lollipops,
  crystals, columns, floating rocks and mist.
- Lighting and speed: bloom, per-world exposure, environment reflections, merged static scenery.

## Milestone 6: economy and difficulty
Design: the early game is slow and demanding, each world is earned, late equipment feels powerful.
- Formula: Coins = units x 10 x cloud multiplier. Multipliers are unchanged.
- Worlds unlock in order: Candy 100,000; Storm 300,000; Sunset 700,000; Frost 1,100,000; Space 1,500,000.
- Every upgrade level is gated behind a world. Buying also needs the previous item where listed.
- Starter mower is slower (60% of the old speed), narrower (1.25 m, was 1.6) and collects from 3 m (was 4.2).
- Backpack: 100, 250, 500, 1,000, 1,250, 1,700, 2,000, 2,550, then 3,750 at Space tier. The Compressor is now x1.25.
- Treasure is below 10% of the next unlock. Factories take cloud and give only boosts.
- All numbers live in src/config.js. Simulation: npm run simulate, results in docs/ECONOMY_REPORT.md.
