// Liga tudo: menu, navegação entre telas, ações dos botões e avisos de atualização.

const MENU = [
  { id: 'painel', nome: 'Painel', icone: 'painel', atalho: '1' },
  { id: 'tarefas', nome: 'Tarefas', icone: 'tarefas', atalho: '2' },
  { id: 'diario', nome: 'Diário de bordo', icone: 'diario', atalho: '3' },
  { id: 'equipe', nome: 'Equipe', icone: 'equipe', atalho: '4' },
  { id: 'configuracoes', nome: 'Configurações', icone: 'configuracoes', atalho: '5' }
];

function irPara(tela, { visao } = {}) {
  if (!Telas[tela]) return;
  App.tela = tela;
  if (visao && tela === 'tarefas') Telas.tarefas.visao = visao;
  renderizar();
  document.getElementById('tela').scrollTop = 0;
}

function renderizar() {
  const tela = Telas[App.tela];
  const { equipe } = App.dados;

  document.getElementById('marca-nome').textContent = equipe.nome || 'Superação';
  document.getElementById('marca-sub').textContent = equipe.subtitulo || 'Equipe de robótica';
  document.title = `${equipe.nome || 'Superação'} · ${tela.titulo}`;

  const abertas = App.tarefasAbertas();
  const atrasadas = abertas.filter((t) => t.prazo && U.diasAte(t.prazo) < 0).length;
  const eu = App.usuario();
  const minhas = eu ? App.tarefasDe(eu.id).length : 0;
  document.getElementById('menu').innerHTML = MENU.map((m) => {
    let selo = '';
    if (m.id === 'tarefas' && abertas.length) {
      selo = `<span class="selo-menu ${atrasadas ? 'selo-perigo' : ''}" title="${atrasadas ? `${U.plural(atrasadas, 'atrasada', 'atrasadas')}` : U.plural(abertas.length, 'tarefa aberta', 'tarefas abertas')}">${atrasadas || abertas.length}</span>`;
    }
    if (m.id === 'diario' && App.dados.diario.length) selo = `<span class="selo-menu selo-neutro">${App.dados.diario.length}</span>`;
    return `<button class="item-menu ${App.tela === m.id ? 'ativo' : ''}" data-acao="ir" data-tela="${m.id}" title="${m.nome} (Ctrl+${m.atalho})">
      ${icone(m.icone)}<span>${m.nome}</span>${selo}</button>`;
  }).join('');

  document.getElementById('usuario-atual').innerHTML = eu
    ? `${avatar(eu, 'm')}<span class="usuario-texto"><strong>${U.esc(eu.nome)}</strong><span>${minhas ? U.plural(minhas, 'tarefa com você', 'tarefas com você') : 'Nada pendente'}</span></span>`
    : `${avatar(null, 'm')}<span class="usuario-texto"><strong>Quem é você?</strong><span>Escolha seu nome</span></span>`;

  renderizarVersao();
  renderizarFaixaAtualizacao();

  document.getElementById('titulo-tela').textContent = tela.titulo;
  document.getElementById('topo-acoes').innerHTML = tela.topo ? tela.topo() : '';
  tela.render(document.getElementById('tela'));
}

// ---------- Atualização automática ----------
function renderizarVersao() {
  const a = App.atualizacao;
  const ponto = { pronta: 'ponto-destaque', baixando: 'ponto-andamento', verificando: 'ponto-andamento', erro: 'ponto-erro' }[a.fase] || 'ponto-ok';
  const textos = {
    'em-dia': 'Atualizado', verificando: 'Procurando atualização…', baixando: `Baixando v${a.novaVersao || ''}…`,
    pronta: `v${a.novaVersao} pronta`, erro: 'Sem conexão com o GitHub', desenvolvimento: 'Modo desenvolvimento', previa: 'Prévia no navegador'
  };
  document.getElementById('versao').innerHTML = `<button class="versao-botao" data-acao="ir" data-tela="configuracoes" title="Atualizações">
    <span class="ponto ${ponto}"></span>v${U.esc(App.info.versao)}<span class="versao-estado">${U.esc(textos[a.fase] || '')}</span></button>`;
}

function renderizarFaixaAtualizacao() {
  const a = App.atualizacao;
  const el = document.getElementById('faixa-atualizacao');
  if (a.fase !== 'pronta' || App.faixaDispensada === a.novaVersao) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="faixa-atualizacao">
    ${icone('atualizar')}
    <span><strong>A versão ${U.esc(a.novaVersao)} já foi baixada.</strong> Ela é instalada quando você fechar o app, ou agora mesmo:</span>
    <button class="botao botao-principal pequeno" data-acao="instalar-atualizacao">Reiniciar e atualizar</button>
    <button class="botao-icone pequeno" data-acao="dispensar-faixa" title="Depois">${icone('fechar')}</button>
  </div>`;
}

function mostrarNovidades(versao = App.info.versao) {
  const todas = App.info.novidades || {};
  const versoes = Object.keys(todas).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  if (!versoes.length) return;
  abrirModal({
    titulo: `Novidades da versão ${versao}`,
    corpo: `<div class="novidades">${versoes.slice(0, 5).map((v) => `
      <section class="novidade ${v === versao ? 'novidade-atual' : ''}">
        <h3><span class="etiqueta">v${U.esc(v)}</span>${v === versao ? ' Esta versão' : ''}</h3>
        <ul>${(todas[v] || []).map((n) => `<li>${U.esc(n)}</li>`).join('')}</ul>
      </section>`).join('')}</div>`,
    rodape: `<span class="espaco"></span><button class="botao botao-principal" data-fechar>Entendi</button>`
  });
}

// ---------- Ações dos botões ----------
const ACOES = {
  ir: (b) => irPara(b.dataset.tela, { visao: b.dataset.visao }),

  'nova-tarefa': () => {
    const padrao = {};
    if (App.tela === 'tarefas') {
      const f = Telas.tarefas.filtros;
      if (f.area) padrao.area = f.area;
      if (f.pessoa && f.pessoa !== '-') padrao.responsaveis = [f.pessoa];
    }
    editarTarefa(null, padrao);
  },
  'abrir-tarefa': (b) => {
    const t = App.dados.tarefas.find((x) => x.id === b.dataset.id);
    if (t) editarTarefa(t);
  },
  'visao-tarefas': (b) => { Telas.tarefas.visao = b.dataset.visao; renderizar(); },
  'distribuir-auto': () => Telas.tarefas.sugerirDistribuicao(),

  'novo-registro': () => editarRegistro(null),
  'abrir-registro': (b) => { Telas.diario.selecionado = b.dataset.id; irPara('diario'); },
  'selecionar-registro': (b) => {
    Telas.diario.selecionado = b.dataset.id;
    document.querySelectorAll('.item-diario').forEach((i) => i.classList.toggle('ativo', i === b));
    const pagina = document.getElementById('pagina-diario');
    pagina.innerHTML = Telas.diario.pagina(App.dados.diario.find((r) => r.id === b.dataset.id));
    pagina.scrollTop = 0;
  },
  'editar-registro': (b) => editarRegistro(App.dados.diario.find((r) => r.id === b.dataset.id)),
  'excluir-registro': (b) => Telas.diario.excluir(b.dataset.id),
  'tarefas-dos-passos': (b) => Telas.diario.tarefasDosPassos(b.dataset.id),
  'exportar-diario': () => Telas.diario.exportar(),
  'ver-foto': (b) => verFoto(b.dataset.url),

  'instalar-atualizacao': async () => {
    const ok = await api.instalarAtualizacao();
    if (!ok) aviso('A atualização ainda não está pronta', 'erro');
  },
  'dispensar-faixa': () => { App.faixaDispensada = App.atualizacao.novaVersao; renderizarFaixaAtualizacao(); },
  'ver-novidades': () => mostrarNovidades()
};

document.addEventListener('click', (e) => {
  const alvo = e.target.closest('[data-acao]');
  if (!alvo || alvo.disabled) return;
  const nome = alvo.dataset.acao;
  const tela = Telas[App.tela];
  const fn = ACOES[nome] || (tela.acoes && tela.acoes[nome] && tela.acoes[nome].bind(tela));
  if (!fn) return;
  e.preventDefault();
  Promise.resolve(fn(alvo, e)).catch((erro) => aviso(erro.message || String(erro), 'erro'));
});

// Enter/Espaço abre cartões e fichas pelo teclado.
document.addEventListener('keydown', (e) => {
  const el = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && el.matches && el.matches('[tabindex][data-acao]')) {
    e.preventDefault();
    el.click();
    return;
  }
  if (pilhaModais.length) return;
  const digitando = el.matches && el.matches('input, textarea, select, [contenteditable]');
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
    const item = MENU.find((m) => m.atalho === e.key);
    if (item) { e.preventDefault(); irPara(item.id); return; }
    if (e.key.toLowerCase() === 'n') { e.preventDefault(); ACOES['nova-tarefa'](); return; }
    if (e.key.toLowerCase() === 'd') { e.preventDefault(); editarRegistro(null); return; }
  }
  if (!digitando && e.key === '/') {
    const busca = document.querySelector('#tela input[type=search]');
    if (busca) { e.preventDefault(); busca.focus(); }
  }
});

// ---------- Mudanças vindas de outros computadores ----------
function assinatura(dados) {
  const ordenar = (l) => [...l].sort((a, b) => a.id.localeCompare(b.id)).map((x) => `${x.id}:${x.atualizadoEm}`).join('|');
  return [JSON.stringify(dados.equipe), ordenar(dados.tarefas), ordenar(dados.diario), ordenar(dados.membros), dados.pasta].join('#');
}

let recarregando = null;
api.aoMudarDados(() => {
  clearTimeout(recarregando);
  recarregando = setTimeout(async () => {
    const antes = assinatura(App.dados);
    const novos = await api.carregar();
    if (assinatura(novos) === antes) return;
    App.dados = novos;
    App.aplicarVisual();
    // Não atrapalha quem está digitando numa busca: redesenha quando sair do campo.
    const ativo = document.activeElement;
    if (ativo && ativo.closest && ativo.closest('#tela') && ativo.matches('input, textarea, select')) {
      ativo.addEventListener('blur', () => renderizar(), { once: true });
    } else {
      renderizar();
    }
  }, 300);
});

api.aoMudarAtualizacao((estado) => {
  const ficouPronta = estado.fase === 'pronta' && App.atualizacao.fase !== 'pronta';
  App.atualizacao = estado;
  renderizarVersao();
  renderizarFaixaAtualizacao();
  if (App.tela === 'configuracoes') Telas.configuracoes.atualizarBlocoAtualizacao();
  if (ficouPronta) aviso(`Versão ${estado.novaVersao} baixada`);
});

// ---------- Início ----------
(async () => {
  document.documentElement.dataset.plataforma = api.plataforma;
  try {
    await App.iniciar();
  } catch (erro) {
    document.getElementById('tela').innerHTML = vazio('alerta', 'Não foi possível abrir os dados da equipe', String(erro.message || erro));
    return;
  }
  renderizar();
  document.body.classList.add('pronto');

  // Mostra as novidades uma vez depois de cada atualização.
  const versao = App.info.versao;
  if (App.config.ultimaVersaoVista && App.config.ultimaVersaoVista !== versao && (App.info.novidades || {})[versao]) {
    mostrarNovidades(versao);
  }
  if (App.config.ultimaVersaoVista !== versao) App.config = await api.salvarConfig({ ultimaVersaoVista: versao });
})();
