const fs = require('node:fs');
const path = require('node:path');

const scripts = [
  'assets.js',
  'paint.js',
  'car-mesh.js',
  'aero-bands.js',
  'path.js',
  'teams.js',
  'helmet-art.js',
  'venue-materials.js',
  'island.js',
  'venue-ground.js',
  'weather-data.js',
  'weather.js',
  'people-art.js',
  'human.js',
  'engine.js',
  'safety-mesh.js',
  'safety-car.js',
  'floors.js',
  'sidepods.js',
  'race-wheels.js',
  'car-reflections.js',
  'car-shadow.js',
  'track-handler.js',
  'grandstand-portraits.js',
  'grandstand-cards.js',
  'free-camera.js',
  'yas-landmarks.js',
  'world.js',
  'broadcast.js',
  'manager.js',
  'engine-recordings.js',
  'engine-sound.js',
  'ui.js',
];

function readSource(name) {
  return fs.readFileSync(path.join(__dirname, 'src', name), 'utf8');
}

const page = [
  readSource('layout.html'),
  '<script>/* ', readSource('three-license.txt'), ' */', readSource('three.js'), '</script>\n',
  '<script>', scripts.map(readSource).join('\n'), '</script></body></html>',
].join('');
const output = path.join(__dirname, 'docs');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'index.html'), page);
