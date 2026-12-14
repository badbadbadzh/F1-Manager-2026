# F1 Manager 2026

Manage one driver through a full race weekend at Shanghai, Monaco or Yas Marina alongside the 2026 grid. Select a driver, set a run plan and follow the action with live sector timing and 3D cameras.

## Play

[Race at Shanghai](https://badbadbadzh.github.io/F1-Manager-2026/?circuit=shanghai) · [Race at Monaco](https://badbadbadzh.github.io/F1-Manager-2026/?circuit=monaco) · [Race at Abu Dhabi](https://badbadbadzh.github.io/F1-Manager-2026/?circuit=yas)

Use the venue switch on the weekend screen to change tracks. Each circuit has its own save in this browser. **Explore circuit** opens the 3D tour without starting the session. You can use the arrows to visit each landmark or fly around the scene with **Free camera**.

Shanghai runs for 56 laps on a 5.451 km course. **Explore circuit** includes the main grandstand, sky bridges, the Turn 1 spiral, the final hairpin and the paddock. Shanghai uses the same three-practice format as the other two venues. See the [Shanghai references and modelling notes](credits/shanghai.md).

Monaco is a first playable street circuit with 19 turns, three sectors and a 78-lap race. The climb from Sainte Dévote, the hairpin, the tunnel, Port Hercule and the pit entry have their own scenery and racing lines. The city uses mapped footprints, terrain samples and locally generated facades. Building heights, corner profiles, garage dimensions and street furniture are approximate. See the [map sources and credits](credits/monaco-map.md).

Choose a driver on the weekend screen. Use **Session setup** to select the weather, compound and programme. The weather card opens a moving 20-minute forecast with a sector map. **Race weekend** uses recorded observations. Tap **Clear skies**, **Heavy rain** or **Random** in the weather card. Tap **Random** again to generate a new forecast. **Passing shower** and **Race weekend** are available under **Weather settings**. The forecast reports the estimated first wet sector and time until the change. Rain disables active aero until precipitation clears. Session times remain fixed. Phones and tablets automatically use a lighter graphics profile. Pick a tyre after selecting the weather to override the suggested starting compound.

During a session, select any driver in the timing tower to follow them. The strategy controls stay with your driver. Press **H** or tap the eye to hide and restore the overlays. **Helmet** simulates the driver's moving eye position. **Cockpit** keeps a steadier central view. **Helmet detail** looks back at the driver. In **Free camera**, drag to look around, use WASD to move, Shift to rise and Ctrl to descend.

### Damage and recovery

Open **Explore circuit** and choose **Recovery demo**. Use **Next scene** to cycle through suspension collapse, a front wing breaking away and a power unit failure. Drag the timeline to see the moment of impact or the recovery crew at work. **Back to tour** leaves your weekend unchanged.

During a session, use **Replay** on a race control incident or **Watch recovery** if your driver retires. Marshals collect debris while a telescopic handler lifts a stopped car and backs through a service gate. Damage to the front wing calls the car into the pits for a replacement. The service takes an extra 5.2 seconds in this simulation.

The audio follows the selected driver or trackside camera. See the [engine sound credits](credits/engine-update.md).

## Offline play

Open `docs/index.html` in a browser with WebGL enabled. The game includes the models, liveries, portraits, track textures and engine audio in the page. Model and image credits are available in the game.

## GitHub Pages

Publish this repository to GitHub. In **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/docs**, then save. When deployment finishes, open **Visit site**.

## Update the game

Edit the game files in `src/`, run `node build.cjs`, then commit and push both the source changes and the rebuilt `docs/index.html`. The build uses only Node.js built-in modules. Run `node test.cjs` to check the complete weekend, sector timing, forecast, pit exits, restarts and car separation in all five weather modes on all three tracks. To check one venue, use `node test.cjs monaco`, `node test.cjs shanghai` or `node test.cjs yas`.

The circuit registry in `src/circuits.js` links each venue to its route, sector lines, race distance, schedule, weather, save key, tour cameras and scene builder. `src/world.js` supplies the shared renderer and car cameras to `src/shanghai-venue.js`, `src/monaco-venue.js` and `src/yas-venue.js`. The timing and race engine in `src/engine.js` is shared, with local rules for the pit lane and racing lines.
