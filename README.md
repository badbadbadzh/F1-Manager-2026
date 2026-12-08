# F1 Manager 2026

Manage one driver through a full Yas Marina race weekend alongside the 2026 grid. Select a driver, set a run plan and follow the action with live sector timing and 3D cameras.

## Play

Open `docs/index.html` in a browser with WebGL enabled. The game includes the models, liveries, portraits, track textures and engine audio in the page. Model and image credits are available in the game.

## GitHub Pages

Publish this repository to GitHub. In **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/docs**, then save. When deployment finishes, open **Visit site**.

## Update the game

Edit the game files in `src/`, run `node build.cjs`, then commit and push both the source changes and the rebuilt `docs/index.html`. The build uses only Node.js built-in modules.
