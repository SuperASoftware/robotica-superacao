// Gera os ícones PNG a partir de renderer/imagens/logo.svg.
// Roda antes de montar o instalador (no GitHub e no "npm run dist").

const path = require('path');
const sharp = require('sharp');

const raiz = path.join(__dirname, '..');
const logo = path.join(raiz, 'renderer', 'imagens', 'logo.svg');

(async () => {
  require('fs').mkdirSync(path.join(raiz, 'build'), { recursive: true });
  await sharp(logo, { density: 900 }).resize(512, 512).png().toFile(path.join(raiz, 'build', 'icon.png'));
  await sharp(logo, { density: 600 }).resize(256, 256).png().toFile(path.join(raiz, 'renderer', 'imagens', 'icone.png'));
  console.log('Ícones gerados a partir do logo.svg');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
