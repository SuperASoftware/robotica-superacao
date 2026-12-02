Telas.painel = {
  titulo: 'Painel',

  topo() {
    return `<button class="botao" data-acao="novo-registro">${icone('diario')}Registrar no diário</button>
            <button class="botao botao-principal" data-acao="nova-tarefa">${icone('mais')}Nova tarefa</button>`;
  },

  render(el) {
    const { equipe, tarefas, membros } = App.dados;
    if (!membros.length) {
      el.innerHTML = `<div class="boas-vindas">
        <img src="imagens/logo.svg" alt="" class="boas-vindas-logo">
        <h2>Bem-vindos ao app da ${U.esc(equipe.nome)}</h2>
        <p>Comece cadastrando quem faz parte da equipe. Depois é só distribuir as tarefas e registrar cada encontro no diário de bordo.</p>
        <div class="linha-botoes">
          <button class="botao botao-principal" data-acao="ir" data-tela="equipe">${icone('equipe')}Cadastrar a equipe</button>
          <button class="botao" data-acao="ir" data-tela="configuracoes">${icone('pasta')}Usar uma pasta compartilhada</button>
        </div>
      </div>`;
      return;
    }

    const eu = App.usuario();
    const concluidas = tarefas.filter((t) => t.status === 'concluida').length;
    const atrasadas = App.tarefasAbertas().filter((t) => t.prazo && U.diasAte(t.prazo) < 0);
    const dias = U.diasAte(equipe.dataCompeticao);

    const minhas = eu
      ? App.tarefasDe(eu.id).sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999'))
      : [];
    const semana = App.tarefasAbertas()
      .filter((t) => t.prazo && U.diasAte(t.prazo) <= 7)
      .sort((a, b) => a.prazo.localeCompare(b.prazo));
    const registros = App.registrosOrdenados().slice(0, 4);

    el.innerHTML = `
      <div class="painel">
        <section class="faixa-temporada">
          <div class="temporada-texto">
            <p class="saudacao">${eu ? `Olá, ${U.esc(U.primeiroNome(eu.nome))}.` : 'Olá!'}</p>
            ${dias !== null && dias >= 0 ? `
              <h2 class="contagem"><span class="contagem-num">${dias}</span> ${dias === 1 ? 'dia' : 'dias'} para ${U.esc(equipe.nomeCompeticao || 'a competição')}</h2>
              <p class="temporada-data">${U.esc(U.dataLonga(equipe.dataCompeticao))}</p>`
            : `<h2 class="contagem">${U.esc(equipe.nome)}, ${U.esc(equipe.subtitulo || 'equipe de robótica')}</h2>
               <p class="temporada-data"><button class="link" data-acao="ir" data-tela="configuracoes">Defina a data da próxima competição</button> para ver a contagem regressiva.</p>`}
          </div>
          <div class="temporada-progresso">
            <div class="temporada-legenda"><span>Tarefas concluídas</span><strong>${concluidas} de ${tarefas.length}</strong></div>
            ${viga(concluidas, tarefas.length, { furos: 16 })}
            <div class="temporada-numeros">
              <span><strong>${App.tarefasAbertas().length}</strong> abertas</span>
              <span class="${atrasadas.length ? 'texto-perigo' : ''}"><strong>${atrasadas.length}</strong> atrasadas</span>
              <span><strong>${App.dados.diario.length}</strong> registros no diário</span>
            </div>
          </div>
        </section>

        <div class="painel-grade">
          <section class="bloco">
            <header class="bloco-topo"><h3>${eu ? 'Suas tarefas' : 'Escolha quem é você'}</h3>
              ${eu ? `<button class="link" data-acao="ir" data-tela="tarefas">Ver quadro</button>` : ''}</header>
            ${!eu ? `<p class="dica">Em <button class="link" data-acao="ir" data-tela="configuracoes">Configurações</button>, diga quem usa este computador para ver suas tarefas aqui.</p>`
              : minhas.length ? `<ul class="lista-tarefas">${minhas.map((t) => this.linhaTarefa(t)).join('')}</ul>`
              : `<p class="dica">Nenhuma tarefa aberta com você. Bom momento para ajudar alguém da equipe.</p>`}
          </section>

          <section class="bloco">
            <header class="bloco-topo"><h3>Prazos dos próximos 7 dias</h3></header>
            ${semana.length ? `<ul class="lista-tarefas">${semana.map((t) => this.linhaTarefa(t, true)).join('')}</ul>`
              : '<p class="dica">Nada vencendo nesta semana.</p>'}
          </section>

          <section class="bloco bloco-largo">
            <header class="bloco-topo"><h3>Últimos registros do diário</h3>
              <button class="link" data-acao="ir" data-tela="diario">Abrir diário</button></header>
            ${registros.length ? `<div class="registros-recentes">${registros.map((r) => `
              <button class="registro-mini" data-acao="abrir-registro" data-id="${r.id}">
                <span class="registro-mini-num">Nº ${r.numero || '–'}</span>
                <span class="registro-mini-titulo">${U.esc(r.titulo || 'Sem título')}</span>
                <span class="registro-mini-meta">${U.esc(U.dataCurta(r.data))}, ${U.esc(r.tipo || '')}</span>
                ${avatares(r.participantes, 5)}
              </button>`).join('')}</div>`
              : '<p class="dica">O diário ainda está em branco. Registre o próximo encontro da equipe.</p>'}
          </section>

          <section class="bloco bloco-largo">
            <header class="bloco-topo"><h3>Quem está com o quê</h3>
              <button class="link" data-acao="ir" data-tela="tarefas" data-visao="distribuicao">Distribuir tarefas</button></header>
            <div class="carga-lista">${App.membrosAtivos().map((m) => {
              const n = App.tarefasDe(m.id).length;
              return `<div class="carga-linha">${avatar(m, 'p')}<span class="carga-nome">${U.esc(m.nome)}</span>${vigaCarga(n)}<span class="carga-num">${n}</span></div>`;
            }).join('')}</div>
          </section>
        </div>
      </div>`;
  },

  linhaTarefa(t, mostrarPessoas = false) {
    const n = U.diasAte(t.prazo);
    const classePrazo = n !== null && n < 0 ? 'prazo-atrasado' : n !== null && n <= 1 ? 'prazo-perto' : '';
    return `<li><button class="linha-tarefa" data-acao="abrir-tarefa" data-id="${t.id}">
      <span class="marca-status status-${t.status}" title="${U.esc(STATUS.find((s) => s.id === t.status)?.nome || '')}"></span>
      <span class="linha-tarefa-titulo">${U.esc(t.titulo)}</span>
      ${chipArea(t.area)}
      ${t.prazo ? `<span class="prazo ${classePrazo}">${U.esc(U.prazoTexto(t.prazo))}</span>` : ''}
      ${mostrarPessoas ? avatares(t.responsaveis, 3) : ''}
    </button></li>`;
  }
};
