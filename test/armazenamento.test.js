const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Armazenamento } = require('../main/armazenamento');

function pastaTemporaria() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'superacao-teste-'));
}

test('salva, lista e remove tarefas', () => {
  const a = new Armazenamento(pastaTemporaria());
  const t = a.salvar('tarefas', { titulo: 'Calibrar sensor de cor', status: 'a-fazer' });
  assert.ok(t.id && t.criadoEm && t.atualizadoEm);
  assert.strictEqual(a.listar('tarefas').length, 1);
  a.salvar('tarefas', { ...t, status: 'concluida' });
  assert.strictEqual(a.listar('tarefas')[0].status, 'concluida');
  a.remover('tarefas', t.id);
  assert.strictEqual(a.listar('tarefas').length, 0);
});

test('numera as páginas do diário em sequência', () => {
  const a = new Armazenamento(pastaTemporaria());
  const e1 = a.salvar('diario', { titulo: 'Primeiro treino' });
  const e2 = a.salvar('diario', { titulo: 'Teste da garra' });
  const e1b = a.salvar('diario', { ...e1, titulo: 'Primeiro treino (editado)' });
  assert.deepStrictEqual([e1.numero, e2.numero, e1b.numero], [1, 2, 1]);
});

test('ignora arquivo corrompido ou pela metade', () => {
  const pasta = pastaTemporaria();
  const a = new Armazenamento(pasta);
  a.salvar('membros', { nome: 'Ana' });
  fs.writeFileSync(path.join(pasta, 'membros', 'quebrado.json'), '{"id": "x", "nom');
  assert.strictEqual(a.listar('membros').length, 1);
});

test('anexos ficam dentro da pasta e caminhos externos são recusados', () => {
  const pasta = pastaTemporaria();
  const a = new Armazenamento(pasta);
  const foto = path.join(pastaTemporaria(), 'robo.png');
  fs.writeFileSync(foto, 'png');
  const e = a.salvar('diario', { titulo: 'Montagem' });
  const rel = a.adicionarAnexo(e.id, foto);
  assert.ok(rel.startsWith(`anexos/${e.id}/`));
  assert.ok(fs.existsSync(path.join(pasta, rel)));
  assert.strictEqual(a.caminhoAbsoluto('../../etc/passwd'), null);
  a.remover('diario', e.id);
  assert.ok(!fs.existsSync(path.join(pasta, 'anexos', e.id)));
});

test('recusa coleção e id inválidos', () => {
  const a = new Armazenamento(pastaTemporaria());
  assert.throws(() => a.listar('outra'));
  assert.throws(() => a.remover('tarefas', '../equipe'));
});

test('equipe tem valores padrão e guarda mudanças', () => {
  const a = new Armazenamento(pastaTemporaria());
  assert.strictEqual(a.lerEquipe().nome, 'Superação');
  a.salvarEquipe({ nomeCompeticao: 'Regional FLL' });
  assert.strictEqual(a.lerEquipe().nomeCompeticao, 'Regional FLL');
  assert.ok(a.lerEquipe().areas.length > 0);
});
