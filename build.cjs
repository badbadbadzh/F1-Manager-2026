const fs = require('node:fs');
const path = require('node:path');

const scripts = [
  'assets.js',
  'paint.js',
  'car-mesh.js',
  'aero-bands.js',
  'path.js',
  'monaco-route.js',
  'circuits.js',
  'teams.js',
  'helmet-art.js',
  'venue-materials.js',
  'island.js',
  'venue-ground.js',
  'weather-data.js',
  'monaco-weather.js',
  'weather.js',
  'weather-fx.js',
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
  'pit-detail.js',
  'circuit-architecture.js',
  'grandstand-structure.js',
  'onboard.js',
  'marina-water.js',
  'track-signals.js',
  'yas-venue.js',
  'monaco-buildings.js',
  'monaco-coast.js',
  'monaco-city.js',
  'monaco-landmarks.js',
  'monaco-street.js',
  'monaco-runoff.js',
  'recovery-access.js',
  'car-damage.js',
  'marshal-crew.js',
  'incident-scene.js',
  'monaco-quays.js',
  'monaco-trackside.js',
  'monaco-venue.js',
  'world.js',
  'incident-replay.js',
  'broadcast.js',
  'manager.js',
  'engine-recordings.js',
  'engine-sound.js',
  'weekend.js',
  'ui.js',
];

function readSource(name) {
  return fs.readFileSync(path.join(__dirname, 'src', name), 'utf8');
}

const styles = readSource('pitwall.css').replace(/url\(([^)]+\.(woff2|jpg))\)/g, (_, name, type) => {
  const mime = type === 'jpg' ? 'image/jpeg' : 'font/woff2';
  return 'url(data:' + mime + ';base64,' + fs.readFileSync(path.join(__dirname, 'src', name), 'base64') + ')';
});

const fontLicense = ['archivoblack', 'barlowsemicondensed'].map(name =>
  fs.readFileSync(path.join(__dirname, 'credits', name + '.txt'), 'utf8')
).join('\n');

const page = [
  readSource('layout.html').replace('</head>', () => '<style>' + styles + '</style></head>'),
  '<script>/* ', fontLicense, '\n', readSource('three-license.txt'), ' */', readSource('three.js'), '</script>\n',
  '<script>', scripts.map(readSource).join('\n'), '</script></body></html>',
].join('');
const output = path.join(__dirname, 'docs');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'index.html'), page);
