const fs = require('node:fs');
const path = require('node:path');

const scripts = [
  'device.js',
  'assets.js',
  'paint.js',
  'car-mesh.js',
  'aero-bands.js',
  'teams.js',
  'helmet-art.js',
  'venue-materials.js',
  'island.js',
  'venue-ground.js',
  'weather-data.js',
  'monaco-weather.js',
  'shanghai-weather.js',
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
  'shanghai-venue.js',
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

// Share the small embedded fonts with the opening screen without waiting
// for the weekend's full-size photographs.
const fonts = [];
const styles = readSource('pitwall.css').replace(/@font-face\s*\{[^}]*\}/g, rule => {
  fonts.push(rule);
  return '';
});
function inlineAssets(css) {
  return css.replace(/url\(([^)]+\.(woff2|jpg))\)/g, (_, name, type) => {
    const mime = type === 'jpg' ? 'image/jpeg' : 'font/woff2';
    return 'url(data:' + mime + ';base64,' + fs.readFileSync(path.join(__dirname, 'src', name), 'base64') + ')';
  });
}

const fontLicense = ['archivoblack', 'barlowsemicondensed'].map(name =>
  fs.readFileSync(path.join(__dirname, 'credits', name + '.txt'), 'utf8')
).join('\n');

// Keep the branded first paint ahead of both venue photographs and all 3D data.
// Classic script blocks share bindings and expose real milestones during download.
const script = text => '<script>\n' + text + '\n</script>\n';
const boot = readSource('loading.html') + script(
  ['path.js', 'monaco-route.js', 'shanghai-route.js', 'circuits.js', 'loading.js'].map(readSource).join('\n')
);
const checkpoints = new Map([
  ['assets.js', 'Loading cars and liveries'],
  ['helmet-art.js', 'Loading circuit textures'],
  ['safety-mesh.js', 'Loading trackside details']
]);
let phase = 1;
const modules = scripts.map(name => {
  const source = readSource(name);
  if (!checkpoints.has(name)) return source;
  return source + '\npitBoot.progress(' + (++phase) + ', ' +
    JSON.stringify(checkpoints.get(name)) + ');\n</script>\n<script>';
}).join('\n');
const page = [
  readSource('layout.html')
    .replace('<!--BOOT_STYLES-->', () => '<style>' + inlineAssets(fonts.join('\n')) + readSource('loading.css') + '</style>')
    .replace('<!--BOOT_SCREEN-->', () => boot + '<style>' + inlineAssets(styles) + '</style>'),
  script('/* ' + fontLicense + '\n' + readSource('three-license.txt') + ' */' + readSource('three.js')),
  script(modules), '</body></html>',
].join('');
const output = path.join(__dirname, 'docs');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'index.html'), page);
