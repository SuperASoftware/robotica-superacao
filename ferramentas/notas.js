// Gera build/release-notes.md a partir do novidades.json.
// O texto vai para a página da release no GitHub e aparece no app depois de atualizar.
// Também impede publicar uma versão sem dizer o que mudou nela.

const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const { version } = require(path.join(raiz, 'package.json'));
const novidades = JSON.parse(fs.readFileSync(path.join(raiz, 'novidades.json'), 'utf8'));
const itens = novidades[version];

if (!Array.isArray(itens) || !itens.length) {
  console.error(`\n[ERRO] novidades.json não tem nada para a versão ${version}.`);
  console.error(`Adicione, por exemplo:\n  "${version}": ["O que mudou nesta versão"]\n`);
  process.exit(1);
}

const md = itens.map((i) => `- ${i}`).join('\n') + '\n';
fs.mkdirSync(path.join(raiz, 'build'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'build', 'release-notes.md'), md);
console.log(`Notas da versão ${version}:\n${md}`);
