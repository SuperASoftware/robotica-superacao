const FUNCOES = ['Capitão(ã)', 'Membro', 'Técnico(a)', 'Mentor(a)'];

Telas.equipe = {
  titulo: 'Equipe',
  mostrarInativos: false,

  topo() {
    return `<button class="botao botao-principal" data-acao="novo-membro">${icone('mais')}Adicionar pessoa</button>`;
  },

  render(el) {
    const todos = [...App.dados.membros].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const inativos = todos.filter((m) => m.ativo === false);
    const lista = this.mostrarInativos ? todos : todos.filter((m) => m.ativo !== false);

    if (!todos.length) {
      el.innerHTML = vazio('equipe', 'Quem faz parte da equipe?',
        'Cadastre cada pessoa com as áreas em que atua. Isso ajuda a distribuir as tarefas de forma justa.',
        `<button class="botao botao-principal" data-acao="novo-membro">${icone('mais')}Adicionar a primeira pessoa</button>`);
      return;
    }

    const horas = (id) => App.dados.diario
      .filter((r) => (r.participantes || []).includes(id))
      .reduce((s, r) => s + (Number(r.duracaoHoras) || 0), 0);

    el.innerHTML = `
      <div class="equipe-resumo">
        ${App.areas().map((a) => {
          const n = App.membrosAtivos().filter((m) => (m.areas || []).includes(a)).length;
          return `<div class="resumo-area" style="--cor:${App.corArea(a)}"><span class="resumo-area-num">${n}</span><span>${U.esc(a)}</span></div>`;
        }).join('')}
      </div>
      <div class="grade-membros">${lista.map((m) => {
        const abertas = App.tarefasDe(m.id).length;
        const feitas = App.dados.tarefas.filter((t) => t.status === 'concluida' && (t.responsaveis || []).includes(m.id)).length;
        const registros = App.dados.diario.filter((r) => (r.participantes || []).includes(m.id) || r.autorId === m.id).length;
        const h = horas(m.id);
        return `<article class="cartao-membro ${m.ativo === false ? 'inativo' : ''}" style="--cor:${m.cor || PALETA[0]}">
          <div class="cartao-membro-faixa"></div>
          <header>
            ${avatar(m, 'g')}
            <div>
              <h3>${U.esc(m.nome)}${m.id === App.config.usuarioId ? ' <span class="etiqueta">você</span>' : ''}</h3>
              <p>${U.esc(m.funcao || 'Membro')}${m.ativo === false ? ', fora da equipe' : ''}</p>
            </div>
            <button class="botao-icone" data-acao="editar-membro" data-id="${m.id}" title="Editar">${icone('editar')}</button>
          </header>
          <div class="cartao-membro-areas">${(m.areas || []).map(chipArea).join('') || '<span class="dica-pequena">Sem área definida</span>'}</div>
          <dl class="numeros-membro">
            <div><dt>Abertas</dt><dd>${abertas}</dd></div>
            <div><dt>Concluídas</dt><dd>${feitas}</dd></div>
            <div><dt>No diário</dt><dd>${registros}</dd></div>
            <div><dt>Horas</dt><dd>${String(Math.round(h * 10) / 10).replace('.', ',')}</dd></div>
          </dl>
          ${vigaCarga(abertas)}
          ${m.contato ? `<p class="dica-pequena">${U.esc(m.contato)}</p>` : ''}
        </article>`;
      }).join('')}</div>
      ${inativos.length ? `<button class="link centralizado" data-acao="alternar-inativos">${this.mostrarInativos ? 'Esconder' : 'Mostrar'} quem saiu da equipe (${inativos.length})</button>` : ''}`;
  },

  acoes: {
    'novo-membro'() { editarMembro(null); },
    'editar-membro'(b) { editarMembro(App.membro(b.dataset.id)); },
    'alternar-inativos'() { this.mostrarInativos = !this.mostrarInativos; renderizar(); }
  }
};

function editarMembro(existente) {
  const usadas = new Set(App.dados.membros.map((m) => m.cor));
  const m = existente ? structuredClone(existente) : {
    nome: '', funcao: 'Membro', areas: [], contato: '', ativo: true,
    cor: PALETA.find((c) => !usadas.has(c)) || PALETA[App.dados.membros.length % PALETA.length]
  };
  m.areas = m.areas || [];

  abrirModal({
    titulo: existente ? `Editar ${existente.nome}` : 'Adicionar pessoa',
    corpo: `
      <div class="editor-membro">
        <div class="previa-membro">${avatar({ nome: m.nome || '?', cor: m.cor }, 'g')}</div>
        <label class="campo"><span>Nome</span><input name="nome" value="${U.esc(m.nome)}" placeholder="Nome e sobrenome" autofocus></label>
        <div class="grade-2">
          <label class="campo"><span>Função</span><select name="funcao">${opcoes(FUNCOES, m.funcao)}</select></label>
          <label class="campo"><span>Contato (opcional)</span><input name="contato" value="${U.esc(m.contato || '')}" placeholder="E-mail ou WhatsApp"></label>
        </div>
        <div class="campo"><span>Áreas em que atua</span>
          <div class="fichas">${App.areas().map((a) => `
            <label class="ficha-area" style="--cor:${App.corArea(a)}"><input type="checkbox" name="areas" value="${U.esc(a)}" ${m.areas.includes(a) ? 'checked' : ''}><span>${U.esc(a)}</span></label>`).join('')}</div>
        </div>
        <div class="campo"><span>Cor</span>
          <div class="cores">${PALETA.map((c) => `
            <label class="cor-opcao" style="--cor:${c}" title="${c}"><input type="radio" name="cor" value="${c}" ${m.cor === c ? 'checked' : ''}><span></span></label>`).join('')}</div>
        </div>
        ${existente ? `<label class="interruptor"><input type="checkbox" name="ativo" ${m.ativo !== false ? 'checked' : ''}><span class="interruptor-trilho"></span><span>Faz parte da equipe atualmente</span></label>` : ''}
      </div>`,
    rodape: `${existente ? `<button class="botao botao-perigo-leve" data-excluir>${icone('lixeira')}Excluir</button>` : ''}
      <span class="espaco"></span>
      <button class="botao" data-fechar>Cancelar</button>
      <button class="botao botao-principal" data-salvar>${icone('check')}${existente ? 'Salvar' : 'Adicionar'}</button>`,
    aoMontar(modal, fechar) {
      const previa = modal.querySelector('.previa-membro');
      const atualizarPrevia = () => {
        const cor = (modal.querySelector('[name=cor]:checked') || {}).value || m.cor;
        previa.innerHTML = avatar({ nome: modal.querySelector('[name=nome]').value || '?', cor }, 'g');
      };
      modal.querySelector('[name=nome]').addEventListener('input', atualizarPrevia);
      modal.querySelectorAll('[name=cor]').forEach((r) => r.addEventListener('change', atualizarPrevia));

      modal.querySelector('[data-salvar]').addEventListener('click', async () => {
        m.nome = modal.querySelector('[name=nome]').value.trim();
        if (!m.nome) { aviso('Escreva o nome da pessoa', 'erro'); modal.querySelector('[name=nome]').focus(); return; }
        m.funcao = modal.querySelector('[name=funcao]').value;
        m.contato = modal.querySelector('[name=contato]').value.trim();
        m.areas = valoresMarcados(modal, 'areas');
        m.cor = (modal.querySelector('[name=cor]:checked') || {}).value || m.cor;
        const ativo = modal.querySelector('[name=ativo]');
        if (ativo) m.ativo = ativo.checked;
        const salvo = await App.salvar('membros', m);
        fechar();
        // Se este computador ainda não tem dono e só há uma pessoa, assume que é ela.
        if (!App.config.usuarioId && App.dados.membros.length === 1) await App.salvarConfig({ usuarioId: salvo.id });
        aviso(existente ? 'Cadastro salvo' : `${U.primeiroNome(salvo.nome)} entrou na equipe`);
      });

      const excluir = modal.querySelector('[data-excluir]');
      if (excluir) {
        excluir.addEventListener('click', async () => {
          const comEla = App.tarefasDe(existente.id).length;
          const texto = `Excluir ${existente.nome}?${comEla ? ` As ${comEla} tarefas abertas com essa pessoa ficarão sem responsável.` : ''} Se ela só saiu da equipe, prefira desmarcar "Faz parte da equipe" para manter o histórico.`;
          if (!(await confirmar(texto))) return;
          fechar();
          for (const t of App.dados.tarefas.filter((x) => (x.responsaveis || []).includes(existente.id))) {
            await api.salvar('tarefas', { ...t, responsaveis: t.responsaveis.filter((id) => id !== existente.id) });
          }
          await api.remover('membros', existente.id);
          if (App.config.usuarioId === existente.id) await api.salvarConfig({ usuarioId: '' });
          App.config = await api.lerConfig();
          await App.recarregar();
          renderizar();
          aviso('Pessoa excluída');
        });
      }
    }
  });
}
