# CLOUD MOWERS
An original first-person cloud-mowing game (Three.js + Vite). Current: Milestone 7 riding mower expansion (0.7.0).

## Run on Windows
1. Install Node.js LTS (22.12 or newer) from https://nodejs.org
2. Right-click the ZIP, choose Extract All, then open the `CLOUD MOWERS` folder in VS Code.
3. Open a terminal (Terminal > New Terminal) and run `npm install`, then `npm run dev`.
4. Open the printed address (usually http://localhost:5173) and click **Start mowing**.

If PowerShell says scripts are disabled, use a Command Prompt terminal, or type `npm.cmd` instead of `npm`.

## Controls
WASD move, mouse look, Space jump / hold to fly, Shift sprint / descend, hold left click to mow, Esc pause, F shows FPS.
Mounted riding-mower controls: W accelerate, S brake, A/D steer, Space lift, Shift descend, E enter/exit.
Vehicle purchase and garage access: approach the Vehicle Dealership in Cloudy Meadows and press E.

## If it stutters (laptops with two GPUs)
In Windows Settings > System > Display > Graphics, set your browser to **High performance** so it uses the
NVIDIA GPU, then restart the browser.
E sells at the Depot, Tab opens the backpack, B the Collection Book.

## Commands
`npm test` (movement and mowing logic), `npm run build`, `npm run preview`.

## Continuing development
Upload the ZIP to Claude and say: "Read docs/GAME_DESIGN.md and docs/DEVELOPMENT_LOG.md, then implement Milestone N.
Keep all working features." Do one milestone at a time.

## Milestone 2: collecting and selling
Mow a cloud, then stay near the loose tufts (gold twinkles) to pack them. A full backpack disables the mower until you sell. Stand in the gold ring at the Cloud Depot and
press **E** to sell. **Tab** opens the backpack, **B** the Collection Book.

Prices: 10 Coins x cloud multiplier. All balance numbers are in `src/config.js`. Progress is not saved yet: reloading the page resets it.

Only Normal clouds grow in Cloudy Meadows. To try the other five while running `npm run dev`, open the browser
console (F12) and type `__game.give('cosmic', 10)` (or candy, storm, golden, rainbow), with the game paused.

## Milestone 3: upgrades
Stand in the purple ring at the Upgrade Shop and press **E**. **Q** uses Air Boost, **R** toggles the Auto Mower.
Balance values are in `src/config.js`. For testing with `npm run dev`: in the browser console, `__game.addCoins(100000)`.

## Milestone 4A: worlds
Press **E** at the World Portal on the home island to unlock and travel. Each new world has a Home Portal back, a Cloud
Station for selling, treasure chests and collectibles. **L** turns lightning flashes off.
World layouts are in `src/worlds.js`, prices in `src/config.js`. Test helper with `npm run dev`: `__game.visit('storm')` in the console.
Also: **E** fires cannons and opens factories and floating shops.

## Milestone 5: graphics
Press **G** to switch between High and Performance graphics (bloom, soft cloud edges, shadow size, resolution), and
**F** to show FPS. Mow 90% of a cloud and the rest clears by itself.

## Milestone 6: balance
`npm run simulate` plays the five unlock stages with the game's own rules and rewrites docs/ECONOMY_REPORT.md.
