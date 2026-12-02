// Modo prévia: quando a interface é aberta direto no navegador (fora do app),
// cria uma "api" de mentira com dados de exemplo para ver e testar o visual.
// Dentro do app instalado este arquivo não faz nada.
(function () {
  if (window.api) return;

  const dia = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const agora = new Date().toISOString();
  const m = (id, nome, funcao, areas, cor) => ({ id, nome, funcao, areas, cor, ativo: true, criadoEm: agora, atualizadoEm: agora });
  const t = (id, titulo, area, status, prioridade, responsaveis, prazo, extra = {}) => ({
    id, titulo, area, status, prioridade, responsaveis, prazo, descricao: '', checklist: [], comentarios: [], criadoEm: agora, atualizadoEm: agora, ...extra
  });

  const dados = {
    equipe: {
      nome: 'Superação', subtitulo: 'Equipe de robótica', corDestaque: '#FFB020',
      nomeCompeticao: 'o Torneio Regional', dataCompeticao: dia(23),
      areas: ['Programação', 'Mecânica', 'Eletrônica', 'Projeto de inovação', 'Estratégia', 'Comunicação']
    },
    membros: [
      m('m1', 'Ana Beatriz Souza', 'Capitão(ã)', ['Estratégia', 'Programação'], '#5B8CFF'),
      m('m2', 'Lucas Ferreira', 'Membro', ['Mecânica'], '#FF7A59'),
      m('m3', 'Júlia Martins', 'Membro', ['Programação'], '#2EC4B6'),
      m('m4', 'Pedro Henrique Lima', 'Membro', ['Eletrônica', 'Mecânica'], '#B08CFF'),
      m('m5', 'Mariana Costa', 'Membro', ['Projeto de inovação', 'Comunicação'], '#F06AA8'),
      m('m6', 'Prof. Ricardo Alves', 'Técnico(a)', ['Estratégia'], '#7BD389')
    ],
    tarefas: [
      t('t1', 'Calibrar sensor de cor para a linha preta', 'Programação', 'andamento', 'alta', ['m3'], dia(2), {
        checklist: [{ id: 'c1', texto: 'Ler valores no tapete', feito: true }, { id: 'c2', texto: 'Ajustar limiar', feito: true }, { id: 'c3', texto: 'Testar com luz da arena', feito: false }],
        comentarios: [{ id: 'k1', autorId: 'm1', texto: 'Testem com a luz do ginásio também!', em: agora }]
      }),
      t('t2', 'Redesenhar a garra para pegar 2 peças', 'Mecânica', 'a-fazer', 'alta', ['m2', 'm4'], dia(5)),
      t('t3', 'Trocar cabo do motor B', 'Eletrônica', 'a-fazer', 'media', [], dia(-1)),
      t('t4', 'Pesquisa com especialistas para o projeto', 'Projeto de inovação', 'revisao', 'media', ['m5'], dia(6)),
      t('t5', 'Roteiro do pitch de 5 minutos', 'Comunicação', 'a-fazer', 'media', [], dia(10)),
      t('t6', 'Estratégia de rounds: ordem das missões', 'Estratégia', 'andamento', 'alta', ['m1'], dia(4)),
      t('t7', 'Montar base do robô v2', 'Mecânica', 'concluida', 'media', ['m2'], dia(-6), { concluidaEm: agora }),
      t('t8', 'Função de giro com giroscópio', 'Programação', 'concluida', 'alta', ['m3', 'm1'], dia(-3), { concluidaEm: agora }),
      t('t9', 'Organizar caixa de peças', 'Mecânica', 'a-fazer', 'baixa', [], ''),
      t('t10', 'Fotos do robô para o portfólio', 'Comunicação', 'a-fazer', 'baixa', ['m5'], dia(12))
    ],
    diario: [
      {
        id: 'd1', numero: 1, data: dia(-9), titulo: 'Primeiro encontro da temporada', tipo: 'Reunião', area: '', duracaoHoras: 2,
        autorId: 'm1', participantes: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
        objetivo: 'Ler o regulamento do desafio e dividir as áreas.',
        oQueFizemos: '- Lemos juntos as regras das missões\n- Dividimos a equipe por áreas\n- Definimos dias de treino',
        proximosPassos: '- Montar base do robô v2\n- Começar pesquisa do projeto', anexos: [], tarefasRelacionadas: ['t7'], criadoEm: agora, atualizadoEm: agora
      },
      {
        id: 'd2', numero: 2, data: dia(-2), titulo: 'Teste da garra no tapete', tipo: 'Teste', area: 'Mecânica', duracaoHoras: 3,
        autorId: 'm2', participantes: ['m2', 'm4', 'm3'],
        objetivo: 'Ver se a garra atual consegue levar as peças da missão 4.',
        oQueFizemos: 'Fizemos **10 tentativas** com a garra atual e anotamos cada resultado.',
        problemas: '- Acertou 6 de 10\n- A peça escorrega quando o robô vira rápido',
        solucoes: 'Vamos colocar borrachas nos dedos da garra e reduzir a velocidade do giro para *40%*.',
        proximosPassos: '- Redesenhar a garra para pegar 2 peças\n- Testar giro mais lento\n- Comprar borrachas',
        anexos: [], tarefasRelacionadas: ['t2'], criadoEm: agora, atualizadoEm: agora
      }
    ],
    pasta: 'C:\\Users\\equipe\\Google Drive\\Superação Robótica', urlPasta: ''
  };

  let config = { usuarioId: 'm1', tema: 'escuro', ultimaVersaoVista: '1.0.0' };
  const ouvintes = [];
  const copia = (x) => JSON.parse(JSON.stringify(x));

  window.api = {
    carregar: async () => copia(dados),
    salvar: async (colecao, item) => {
      const salvo = { ...copia(item), atualizadoEm: new Date().toISOString() };
      if (!salvo.id) salvo.id = crypto.randomUUID();
      if (!salvo.criadoEm) salvo.criadoEm = salvo.atualizadoEm;
      if (colecao === 'diario' && !salvo.numero) salvo.numero = dados.diario.reduce((n, e) => Math.max(n, e.numero || 0), 0) + 1;
      const lista = dados[colecao];
      const i = lista.findIndex((x) => x.id === salvo.id);
      if (i >= 0) lista[i] = salvo; else lista.push(salvo);
      return copia(salvo);
    },
    remover: async (colecao, id) => { dados[colecao] = dados[colecao].filter((x) => x.id !== id); },
    salvarEquipe: async (e) => { dados.equipe = { ...dados.equipe, ...e }; return copia(dados.equipe); },
    escolherAnexos: async () => [],
    removerAnexo: async () => {},
    lerConfig: async () => ({ ...config }),
    salvarConfig: async (mud) => { config = { ...config, ...mud }; return { ...config }; },
    escolherPasta: async () => null,
    abrirPasta: async () => {},
    exportarPdf: async () => { alert('No app instalado, isto salva o diário em PDF.'); return null; },
    info: async () => ({ versao: '1.0.0', novidades: { '1.0.0': ['Primeira versão do app da equipe Superação.'] } }),
    estadoAtualizacao: async () => ({ fase: 'previa' }),
    verificarAtualizacao: async () => ({ fase: 'previa' }),
    instalarAtualizacao: async () => false,
    aoMudarDados: (fn) => { ouvintes.push(fn); return () => {}; },
    aoMudarAtualizacao: () => () => {},
    plataforma: 'previa'
  };
})();
