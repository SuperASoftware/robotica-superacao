// Peças de interface reaproveitadas pelas telas.

// Viga perfurada: a barra de progresso da equipe. Cada furo aceso é um pedaço do trabalho.
function viga(feitos, total, { furos = 10, rotulo = '' } = {}) {
  const fracao = total > 0 ? feitos / total : 0;
  const acesos = Math.round(fracao * furos);
  let html = '';
  for (let i = 0; i < furos; i++) html += `<span class="furo${i < acesos ? ' aceso' : ''}"></span>`;
  const texto = rotulo || `${feitos} de ${total}`;
  return `<div class="viga" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${feitos}" aria-label="${U.esc(texto)}" title="${U.esc(texto)}">${html}</div>`;
}

// Viga de carga: um furo por tarefa aberta (até o limite), usada na distribuição.
function vigaCarga(qtd, limite = 8) {
  let html = '';
  for (let i = 0; i < limite; i++) {
    const cls = i < qtd ? (qtd > limite - 2 ? ' aceso cheio' : ' aceso') : '';
    html += `<span class="furo${cls}"></span>`;
  }
  return `<div class="viga viga-carga" title="${U.plural(qtd, 'tarefa aberta', 'tarefas abertas')}">${html}${qtd > limite ? `<span class="viga-mais">+${qtd - limite}</span>` : ''}</div>`;
}

function avatar(membro, tamanho = 'm') {
  if (!membro) return `<span class="avatar avatar-${tamanho} avatar-vazio" title="Sem responsável">${icone('pessoa')}</span>`;
  const cor = membro.cor || PALETA[0];
  return `<span class="avatar avatar-${tamanho}" style="--cor:${cor};color:${U.textoSobre(cor)}" title="${U.esc(membro.nome)}">${U.esc(U.iniciais(membro.nome))}</span>`;
}

function avatares(ids, max = 4) {
  const lista = (ids || []).map((id) => App.membro(id)).filter(Boolean);
  if (!lista.length) return avatar(null, 'p');
  const extra = lista.length - max;
  return `<span class="avatares">${lista.slice(0, max).map((m) => avatar(m, 'p')).join('')}${extra > 0 ? `<span class="avatar avatar-p avatar-extra">+${extra}</span>` : ''}</span>`;
}

function chipArea(area) {
  if (!area) return '';
  return `<span class="chip-area" style="--cor:${App.corArea(area)}">${U.esc(area)}</span>`;
}

function vazio(iconeNome, titulo, texto, botao = '') {
  return `<div class="vazio">${icone(iconeNome, 'vazio-ic')}<h3>${U.esc(titulo)}</h3><p>${U.esc(texto)}</p>${botao}</div>`;
}

// ---------- Avisos rápidos ----------
function aviso(texto, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = `aviso aviso-${tipo}`;
  el.innerHTML = `${icone(tipo === 'erro' ? 'alerta' : 'check')}<span>${U.esc(texto)}</span>`;
  document.getElementById('avisos').appendChild(el);
  setTimeout(() => el.classList.add('saindo'), 2800);
  setTimeout(() => el.remove(), 3200);
}

// ---------- Janelas (modais) ----------
const pilhaModais = [];

function abrirModal({ titulo, corpo, rodape = '', largura = 'm', aoMontar, aoFechar }) {
  const camada = document.getElementById('camada-modal');
  const fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  fundo.innerHTML = `
    <div class="modal modal-${largura}" role="dialog" aria-modal="true" aria-label="${U.esc(titulo)}">
      <header class="modal-topo">
        <h2>${U.esc(titulo)}</h2>
        <button class="botao-icone" data-fechar title="Fechar (Esc)">${icone('fechar')}</button>
      </header>
      <div class="modal-corpo">${corpo}</div>
      ${rodape ? `<footer class="modal-rodape">${rodape}</footer>` : ''}
    </div>`;
  camada.appendChild(fundo);
  const modal = fundo.querySelector('.modal');
  const registro = { fundo, aoFechar };
  pilhaModais.push(registro);
  const fechar = () => fecharModal(registro);
  fundo.addEventListener('mousedown', (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  if (aoMontar) aoMontar(modal, fechar);
  const foco = modal.querySelector('[autofocus], input, textarea, select');
  if (foco) foco.focus();
  return fechar;
}

function fecharModal(registro = pilhaModais[pilhaModais.length - 1]) {
  if (!registro) return;
  const i = pilhaModais.indexOf(registro);
  if (i >= 0) pilhaModais.splice(i, 1);
  registro.fundo.remove();
  if (registro.aoFechar) registro.aoFechar();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pilhaModais.length) {
    e.preventDefault();
    fecharModal();
  }
});

function confirmar(texto, { botao = 'Excluir', perigo = true } = {}) {
  return new Promise((resolve) => {
    let resposta = false;
    abrirModal({
      titulo: 'Confirmar',
      largura: 'p',
      corpo: `<p class="confirmar-texto">${U.esc(texto)}</p>`,
      rodape: `<button class="botao" data-fechar>Cancelar</button><button class="botao ${perigo ? 'botao-perigo' : 'botao-principal'}" data-sim>${U.esc(botao)}</button>`,
      aoMontar(m, fechar) {
        m.querySelector('[data-sim]').addEventListener('click', () => { resposta = true; fechar(); });
        m.querySelector('[data-sim]').focus();
      },
      aoFechar: () => resolve(resposta)
    });
  });
}

function verFoto(url) {
  abrirModal({
    titulo: 'Foto',
    largura: 'g',
    corpo: `<img class="foto-grande" src="${U.esc(url)}" alt="">`
  });
}

// Seletor de pessoas em forma de fichas clicáveis.
function seletorPessoas(nome, selecionados = []) {
  const membros = App.membrosAtivos();
  if (!membros.length) return '<p class="dica">Cadastre a equipe na aba Equipe para escolher pessoas aqui.</p>';
  return `<div class="fichas" data-grupo="${nome}">${membros.map((m) => `
    <label class="ficha-pessoa">
      <input type="checkbox" name="${nome}" value="${m.id}" ${selecionados.includes(m.id) ? 'checked' : ''}>
      ${avatar(m, 'p')}<span>${U.esc(U.primeiroNome(m.nome))}</span>
    </label>`).join('')}</div>`;
}

function valoresMarcados(raiz, nome) {
  return [...raiz.querySelectorAll(`input[name="${nome}"]:checked`)].map((i) => i.value);
}

function opcoes(lista, atual, { vazio: textoVazio } = {}) {
  const itens = lista.map((o) => (typeof o === 'string' ? { id: o, nome: o } : o));
  return (textoVazio !== undefined ? `<option value="">${U.esc(textoVazio)}</option>` : '')
    + itens.map((o) => `<option value="${U.esc(o.id)}" ${o.id === atual ? 'selected' : ''}>${U.esc(o.nome)}</option>`).join('');
}
