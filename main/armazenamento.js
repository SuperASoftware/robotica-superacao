// Guarda os dados da equipe numa pasta, um arquivo .json por item.
// Assim a pasta pode ficar no Google Drive / OneDrive / Dropbox e cada
// computador da equipe enxerga as mesmas tarefas e o mesmo diário,
// sem servidor. Um arquivo por item evita que duas pessoas editando
// coisas diferentes ao mesmo tempo sobrescrevam o trabalho uma da outra.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const COLECOES = ['tarefas', 'diario', 'membros'];

const EQUIPE_PADRAO = {
  nome: 'Superação',
  subtitulo: 'Equipe de robótica',
  corDestaque: '#FFB020',
  dataCompeticao: '',
  nomeCompeticao: '',
  areas: ['Programação', 'Mecânica', 'Eletrônica', 'Projeto de inovação', 'Estratégia', 'Comunicação']
};

function novoId() {
  return crypto.randomUUID();
}

function validarColecao(colecao) {
  if (!COLECOES.includes(colecao)) throw new Error(`Coleção desconhecida: ${colecao}`);
}

function validarId(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9-]{1,80}$/.test(id)) throw new Error('Identificador inválido');
}

function escreverAtomico(arquivo, conteudo) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  const tmp = `${arquivo}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, conteudo, 'utf8');
  fs.renameSync(tmp, arquivo);
}

function lerJson(arquivo, padrao) {
  try {
    return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch {
    return padrao;
  }
}

class Armazenamento {
  constructor(pasta) {
    this.definirPasta(pasta);
  }

  definirPasta(pasta) {
    this.pasta = path.resolve(pasta);
    for (const c of COLECOES) fs.mkdirSync(path.join(this.pasta, c), { recursive: true });
    fs.mkdirSync(path.join(this.pasta, 'anexos'), { recursive: true });
  }

  listar(colecao) {
    validarColecao(colecao);
    const dir = path.join(this.pasta, colecao);
    const itens = [];
    for (const nome of fs.readdirSync(dir)) {
      if (!nome.endsWith('.json')) continue;
      // Arquivos em sincronização às vezes chegam pela metade: ignora e tenta de novo depois.
      const item = lerJson(path.join(dir, nome), null);
      if (item && item.id) itens.push(item);
    }
    return itens;
  }

  salvar(colecao, item) {
    validarColecao(colecao);
    const agora = new Date().toISOString();
    const salvo = { ...item };
    if (!salvo.id) salvo.id = novoId();
    if (!salvo.criadoEm) salvo.criadoEm = agora;
    validarId(salvo.id);
    if (colecao === 'diario' && !salvo.numero) {
      // Numeração sequencial das páginas do diário, como num caderno de engenharia.
      const maior = this.listar('diario').reduce((m, e) => Math.max(m, e.numero || 0), 0);
      salvo.numero = maior + 1;
    }
    salvo.atualizadoEm = agora;
    escreverAtomico(path.join(this.pasta, colecao, `${salvo.id}.json`), JSON.stringify(salvo, null, 2));
    return salvo;
  }

  remover(colecao, id) {
    validarColecao(colecao);
    validarId(id);
    fs.rmSync(path.join(this.pasta, colecao, `${id}.json`), { force: true });
    if (colecao === 'diario') fs.rmSync(path.join(this.pasta, 'anexos', id), { recursive: true, force: true });
  }

  lerEquipe() {
    return { ...EQUIPE_PADRAO, ...lerJson(path.join(this.pasta, 'equipe.json'), {}) };
  }

  salvarEquipe(equipe) {
    const final = { ...this.lerEquipe(), ...equipe };
    escreverAtomico(path.join(this.pasta, 'equipe.json'), JSON.stringify(final, null, 2));
    return final;
  }

  // Copia uma imagem para dentro da pasta da equipe e devolve o caminho relativo.
  adicionarAnexo(registroId, arquivoOrigem) {
    validarId(registroId);
    const ext = path.extname(arquivoOrigem).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin';
    const destinoRel = path.join('anexos', registroId, `${novoId()}${ext}`);
    const destino = path.join(this.pasta, destinoRel);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.copyFileSync(arquivoOrigem, destino);
    return destinoRel.split(path.sep).join('/');
  }

  removerAnexo(caminhoRel) {
    const alvo = this.caminhoAbsoluto(caminhoRel);
    if (alvo) fs.rmSync(alvo, { force: true });
  }

  // Só aceita caminhos dentro da pasta de anexos (evita ../../ etc).
  caminhoAbsoluto(caminhoRel) {
    const alvo = path.resolve(this.pasta, caminhoRel);
    const anexos = path.join(this.pasta, 'anexos') + path.sep;
    return alvo.startsWith(anexos) ? alvo : null;
  }

  carregarTudo() {
    return {
      equipe: this.lerEquipe(),
      tarefas: this.listar('tarefas'),
      diario: this.listar('diario'),
      membros: this.listar('membros')
    };
  }

  // Avisa quando algo muda na pasta (outro computador sincronizou, por exemplo).
  observar(aoMudar) {
    this.pararDeObservar();
    let espera = null;
    const disparar = () => {
      clearTimeout(espera);
      espera = setTimeout(aoMudar, 500);
    };
    try {
      this.observador = fs.watch(this.pasta, { recursive: true }, (_tipo, nome) => {
        if (nome && String(nome).endsWith('.tmp')) return;
        disparar();
      });
    } catch {
      // Sem suporte a observação recursiva: confere a cada 15 s.
      this.observador = { close: clearInterval.bind(null, setInterval(disparar, 15000)) };
    }
  }

  pararDeObservar() {
    if (this.observador) this.observador.close();
    this.observador = null;
  }
}

module.exports = { Armazenamento, COLECOES, EQUIPE_PADRAO };
