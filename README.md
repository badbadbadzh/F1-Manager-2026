# F1 Manager 2026

Manage one driver through a full Yas Marina race weekend alongside the 2026 grid. Select a driver, set a run plan and follow the action with live sector timing and 3D cameras.

## Play

[Launch Pitwall in your browser](https://badbadbadzh.github.io/F1-Manager-2026/)

Choose a driver on the weekend screen. Use **Session setup** to select the weather, compound and programme. The weather card opens a moving 20-minute forecast with a sector map. **Race weekend** uses recorded observations. **Random**, **Passing shower** and **Heavy rain** use simulated conditions. Pick a tyre after selecting the weather to override the suggested starting compound.

During a session, select any driver in the timing tower to follow them. The strategy controls stay with your driver. Press **H** or tap the eye to hide and restore the overlays. **Helmet** simulates the driver's moving eye position. **Cockpit** keeps a steadier central view. **Helmet detail** looks back at the driver. In **Free camera**, drag to look around, use WASD to move, Shift to rise and Ctrl to descend.

## Offline play

Open `docs/index.html` in a browser with WebGL enabled. The game includes the models, liveries, portraits, track textures and engine audio in the page. Model and image credits are available in the game.

## GitHub Pages

Publish this repository to GitHub. In **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/docs**, then save. When deployment finishes, open **Visit site**.

## Update the game

Edit the game files in `src/`, run `node build.cjs`, then commit and push both the source changes and the rebuilt `docs/index.html`. The build uses only Node.js built-in modules. Run `node test.cjs` to check the complete weekend, sector timing, forecast, pit exits, restarts and car separation in all four weather modes.
