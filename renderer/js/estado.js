// Estado do app: dados da equipe (vindos da pasta) + configuração deste computador.
const PALETA = ['#5B8CFF', '#FF7A59', '#2EC4B6', '#B08CFF', '#F06AA8', '#7BD389', '#4FC3F7', '#D9B38C'];

const STATUS = [
  { id: 'a-fazer', nome: 'A fazer' },
  { id: 'andamento', nome: 'Em andamento' },
  { id: 'revisao', nome: 'Em revisão' },
  { id: 'concluida', nome: 'Concluída' }
];

const PRIORIDADES = [
  { id: 'baixa', nome: 'Baixa' },
  { id: 'media', nome: 'Média' },
  { id: 'alta', nome: 'Alta' }
];

const TIPOS_REGISTRO = ['Reunião', 'Construção', 'Programação', 'Teste', 'Treino de rounds', 'Pesquisa', 'Projeto de inovação', 'Competição', 'Outro'];

const Telas = {};

const App = {
  dados: { equipe: {}, tarefas: [], diario: [], membros: [], pasta: '', urlPasta: '' },
  config: {},
  info: { versao: '', novidades: {} },
  atualizacao: { fase: 'parado' },
  tela: 'painel',

  async iniciar() {
    [this.config, this.info, this.atualizacao] = await Promise.all([
      api.lerConfig(), api.info(), api.estadoAtualizacao()
    ]);
    await this.recarregar();
  },

  async recarregar() {
    this.dados = await api.carregar();
    this.aplicarVisual();
  },

  aplicarVisual() {
    const raiz = document.documentElement;
    const cor = this.dados.equipe.corDestaque || '#FFB020';
    raiz.dataset.tema = this.config.tema === 'claro' ? 'claro' : 'escuro';
    raiz.style.setProperty('--destaque', cor);
    raiz.style.setProperty('--sobre-destaque', U.textoSobre(cor));
  },

  // ---------- Consultas ----------
  membro(id) {
    return this.dados.membros.find((m) => m.id === id);
  },
  membrosAtivos() {
    return this.dados.membros.filter((m) => m.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  },
  usuario() {
    return this.membro(this.config.usuarioId);
  },
  areas() {
    return this.dados.equipe.areas || [];
  },
  corArea(area) {
    const i = this.areas().indexOf(area);
    return i < 0 ? 'var(--texto-3)' : PALETA[i % PALETA.length];
  },
  tarefasAbertas() {
    return this.dados.tarefas.filter((t) => t.status !== 'concluida');
  },
  tarefasDe(membroId, { abertas = true } = {}) {
    return this.dados.tarefas.filter((t) => (t.responsaveis || []).includes(membroId) && (!abertas || t.status !== 'concluida'));
  },
  registrosOrdenados() {
    return [...this.dados.diario].sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.numero || 0) - (a.numero || 0));
  },
  urlAnexo(rel) {
    if (/^(data:|https?:)/.test(rel)) return rel;
    return `${this.dados.urlPasta}/${rel.split('/').map(encodeURIComponent).join('/')}`;
  },

  // ---------- Alterações ----------
  async salvar(colecao, item) {
    const salvo = await api.salvar(colecao, item);
    const lista = this.dados[colecao];
    const i = lista.findIndex((x) => x.id === salvo.id);
    if (i >= 0) lista[i] = salvo; else lista.push(salvo);
    renderizar();
    return salvo;
  },

  async remover(colecao, id) {
    await api.remover(colecao, id);
    this.dados[colecao] = this.dados[colecao].filter((x) => x.id !== id);
    renderizar();
  },

  async salvarEquipe(mudancas) {
    this.dados.equipe = await api.salvarEquipe(mudancas);
    this.aplicarVisual();
    renderizar();
  },

  async salvarConfig(mudancas) {
    this.config = await api.salvarConfig(mudancas);
    this.aplicarVisual();
    renderizar();
  }
};
