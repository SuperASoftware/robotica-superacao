Telas.tarefas = {
  titulo: 'Tarefas',
  visao: 'quadro',
  filtros: { area: '', pessoa: '', busca: '' },

  topo() {
    return `
      <div class="alternador" role="tablist">
        <button role="tab" class="${this.visao === 'quadro' ? 'ativo' : ''}" data-acao="visao-tarefas" data-visao="quadro">Quadro</button>
        <button role="tab" class="${this.visao === 'distribuicao' ? 'ativo' : ''}" data-acao="visao-tarefas" data-visao="distribuicao">Distribuição</button>
      </div>
      <button class="botao botao-principal" data-acao="nova-tarefa">${icone('mais')}Nova tarefa</button>`;
  },

  filtradas() {
    const { area, pessoa, busca } = this.filtros;
    return App.dados.tarefas.filter((t) =>
      (!area || t.area === area)
      && (!pessoa || (pessoa === '-' ? !(t.responsaveis || []).length : (t.responsaveis || []).includes(pessoa)))
      && (!busca || U.contem(`${t.titulo} ${t.descricao}`, busca)));
  },

  render(el) {
    const barra = `
      <div class="barra-filtros">
        <label class="campo-busca">${icone('busca')}<input type="search" id="busca-tarefas" placeholder="Buscar tarefa" value="${U.esc(this.filtros.busca)}"></label>
        <select id="filtro-area" aria-label="Filtrar por área">${opcoes(App.areas(), this.filtros.area, { vazio: 'Todas as áreas' })}</select>
        <select id="filtro-pessoa" aria-label="Filtrar por pessoa">${opcoes([{ id: '-', nome: 'Sem responsável' }, ...App.membrosAtivos().map((m) => ({ id: m.id, nome: m.nome }))], this.filtros.pessoa, { vazio: 'Toda a equipe' })}</select>
      </div>`;
    el.innerHTML = barra + `<div id="conteudo-tarefas"></div>`;
    const conteudo = el.querySelector('#conteudo-tarefas');
    if (this.visao === 'quadro') this.quadro(conteudo); else this.distribuicao(conteudo);

    el.querySelector('#busca-tarefas').addEventListener('input', (e) => {
      this.filtros.busca = e.target.value;
      if (this.visao === 'quadro') this.quadro(conteudo); else this.distribuicao(conteudo);
    });
    el.querySelector('#filtro-area').addEventListener('change', (e) => { this.filtros.area = e.target.value; renderizar(); });
    el.querySelector('#filtro-pessoa').addEventListener('change', (e) => { this.filtros.pessoa = e.target.value; renderizar(); });
  },

  // ---------- Quadro (kanban) ----------
  quadro(el) {
    const tarefas = this.filtradas();
    const pesoPrioridade = { alta: 0, media: 1, baixa: 2 };
    el.innerHTML = `<div class="quadro">${STATUS.map((s) => {
      const daColuna = tarefas.filter((t) => (t.status || 'a-fazer') === s.id)
        .sort((a, b) => s.id === 'concluida'
          ? (b.concluidaEm || '').localeCompare(a.concluidaEm || '')
          : (pesoPrioridade[a.prioridade] ?? 1) - (pesoPrioridade[b.prioridade] ?? 1) || (a.prazo || '9999').localeCompare(b.prazo || '9999'));
      return `<section class="coluna coluna-${s.id}" data-status="${s.id}">
        <header class="coluna-topo"><span class="marca-status status-${s.id}"></span><h3>${s.nome}</h3><span class="contador">${daColuna.length}</span></header>
        <div class="coluna-cartoes">${daColuna.map((t) => this.cartao(t)).join('') || '<p class="coluna-vazia">Arraste tarefas para cá</p>'}</div>
      </section>`;
    }).join('')}</div>`;

    el.querySelectorAll('.cartao').forEach((c) => {
      c.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', c.dataset.id);
        e.dataTransfer.effectAllowed = 'move';
        c.classList.add('arrastando');
      });
      c.addEventListener('dragend', () => c.classList.remove('arrastando'));
    });
    el.querySelectorAll('.coluna').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('alvo'); });
      col.addEventListener('dragleave', (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('alvo'); });
      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.classList.remove('alvo');
        const t = App.dados.tarefas.find((x) => x.id === e.dataTransfer.getData('text/plain'));
        if (t && t.status !== col.dataset.status) await this.mudarStatus(t, col.dataset.status);
      });
    });
  },

  async mudarStatus(t, status) {
    const mudanca = { ...t, status };
    if (status === 'concluida') {
      mudanca.concluidaEm = new Date().toISOString();
      mudanca.concluidaPor = App.config.usuarioId || '';
    } else {
      delete mudanca.concluidaEm;
    }
    await App.salvar('tarefas', mudanca);
    if (status === 'concluida') aviso(`"${t.titulo}" concluída`);
  },

  cartao(t) {
    const lista = t.checklist || [];
    const feitos = lista.filter((i) => i.feito).length;
    const n = U.diasAte(t.prazo);
    const classePrazo = t.status === 'concluida' ? '' : n !== null && n < 0 ? 'prazo-atrasado' : n !== null && n <= 1 ? 'prazo-perto' : '';
    return `<article class="cartao prioridade-${t.prioridade || 'media'}" draggable="true" data-id="${t.id}" data-acao="abrir-tarefa" tabindex="0">
      <div class="cartao-topo">${chipArea(t.area)}${t.prioridade === 'alta' ? `<span class="selo-alta">Alta prioridade</span>` : ''}</div>
      <h4 class="cartao-titulo">${U.esc(t.titulo)}</h4>
      ${lista.length ? `<div class="cartao-checklist">${viga(feitos, lista.length, { furos: Math.min(lista.length, 10), rotulo: `Checklist: ${feitos} de ${lista.length}` })}<span>${feitos}/${lista.length}</span></div>` : ''}
      <footer class="cartao-rodape">
        ${avatares(t.responsaveis, 3)}
        <span class="cartao-infos">
          ${(t.comentarios || []).length ? `<span class="info-pequena">${icone('comentario')}${t.comentarios.length}</span>` : ''}
          ${t.prazo ? `<span class="prazo ${classePrazo}">${icone('calendario')}${U.esc(t.status === 'concluida' ? U.dataCurta(t.prazo) : U.prazoTexto(t.prazo))}</span>` : ''}
        </span>
      </footer>
    </article>`;
  },

  // ---------- Distribuição ----------
  distribuicao(el) {
    const tarefas = this.filtradas().filter((t) => t.status !== 'concluida');
    const semDono = tarefas.filter((t) => !(t.responsaveis || []).length);
    const membros = App.membrosAtivos();

    el.innerHTML = `<div class="distribuicao">
      <section class="sem-dono">
        <header class="bloco-topo">
          <h3>Sem responsável <span class="contador">${semDono.length}</span></h3>
        </header>
        <p class="dica">Arraste uma tarefa até uma pessoa, ou deixe o app sugerir: cada tarefa vai para quem é da área e está com menos coisas.</p>
        <button class="botao botao-principal largura-total" data-acao="distribuir-auto" ${semDono.length && membros.length ? '' : 'disabled'}>${icone('distribuir')}Distribuir automaticamente</button>
        <div class="sem-dono-lista">${semDono.map((t) => this.fichaTarefa(t)).join('') || '<p class="coluna-vazia">Todas as tarefas têm alguém cuidando.</p>'}</div>
      </section>
      <section class="pessoas-carga">${membros.map((m) => {
        const delas = tarefas.filter((t) => (t.responsaveis || []).includes(m.id));
        return `<div class="pessoa-carga" data-membro="${m.id}">
          <header>${avatar(m, 'm')}
            <div class="pessoa-carga-nome"><strong>${U.esc(m.nome)}</strong><span>${U.esc((m.areas || []).join(', ') || m.funcao || '')}</span></div>
            ${vigaCarga(delas.length)}
          </header>
          <div class="pessoa-carga-tarefas">${delas.map((t) => this.fichaTarefa(t)).join('') || '<span class="dica">Livre para pegar algo</span>'}</div>
        </div>`;
      }).join('') || vazio('equipe', 'Ninguém na equipe ainda', 'Cadastre as pessoas para distribuir as tarefas.', `<button class="botao botao-principal" data-acao="ir" data-tela="equipe">Cadastrar a equipe</button>`)}</section>
    </div>`;

    el.querySelectorAll('.ficha-tarefa').forEach((f) => {
      f.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', f.dataset.id));
    });
    el.querySelectorAll('.pessoa-carga').forEach((p) => {
      p.addEventListener('dragover', (e) => { e.preventDefault(); p.classList.add('alvo'); });
      p.addEventListener('dragleave', (e) => { if (!p.contains(e.relatedTarget)) p.classList.remove('alvo'); });
      p.addEventListener('drop', async (e) => {
        e.preventDefault();
        p.classList.remove('alvo');
        const t = App.dados.tarefas.find((x) => x.id === e.dataTransfer.getData('text/plain'));
        const id = p.dataset.membro;
        if (!t || (t.responsaveis || []).includes(id)) return;
        // Arrastar de uma pessoa para outra passa a tarefa; de "sem responsável" só atribui.
        await App.salvar('tarefas', { ...t, responsaveis: [id] });
        aviso(`"${t.titulo}" agora está com ${U.primeiroNome(App.membro(id).nome)}`);
      });
    });
  },

  fichaTarefa(t) {
    return `<div class="ficha-tarefa" draggable="true" data-id="${t.id}" data-acao="abrir-tarefa" tabindex="0">
      <span class="ficha-cor" style="--cor:${App.corArea(t.area)}"></span>
      <span class="ficha-titulo">${U.esc(t.titulo)}</span>
      ${t.prazo ? `<span class="prazo ${U.diasAte(t.prazo) < 0 ? 'prazo-atrasado' : ''}">${U.esc(U.dataCurta(t.prazo))}</span>` : ''}
    </div>`;
  },

  planejarDistribuicao() {
    const membros = App.membrosAtivos();
    const carga = new Map(membros.map((m) => [m.id, App.tarefasDe(m.id).length]));
    const peso = { alta: 0, media: 1, baixa: 2 };
    const pendentes = this.filtradas()
      .filter((t) => t.status !== 'concluida' && !(t.responsaveis || []).length)
      .sort((a, b) => (peso[a.prioridade] ?? 1) - (peso[b.prioridade] ?? 1) || (a.prazo || '9999').localeCompare(b.prazo || '9999'));
    return pendentes.map((t) => {
      const daArea = membros.filter((m) => (m.areas || []).includes(t.area));
      const candidatos = daArea.length ? daArea : membros;
      const escolhido = candidatos.reduce((melhor, m) => (carga.get(m.id) < carga.get(melhor.id) ? m : melhor), candidatos[0]);
      carga.set(escolhido.id, carga.get(escolhido.id) + 1);
      return { tarefa: t, membro: escolhido, pelaArea: daArea.length > 0 };
    });
  },

  sugerirDistribuicao() {
    const plano = this.planejarDistribuicao();
    if (!plano.length) return;
    abrirModal({
      titulo: 'Distribuir tarefas',
      corpo: `<p class="dica">Confira a sugestão. Você pode trocar a pessoa de qualquer linha antes de aplicar.</p>
        <table class="tabela-plano"><tbody>${plano.map((p, i) => `
          <tr><td>${chipArea(p.tarefa.area)}</td><td class="tabela-plano-titulo">${U.esc(p.tarefa.titulo)}</td>
          <td><select data-linha="${i}">${opcoes(App.membrosAtivos().map((m) => ({ id: m.id, nome: m.nome })), p.membro.id)}</select>
          ${p.pelaArea ? '' : '<span class="dica-pequena">ninguém da área</span>'}</td></tr>`).join('')}</tbody></table>`,
      rodape: `<button class="botao" data-fechar>Cancelar</button><button class="botao botao-principal" data-aplicar>${icone('check')}Aplicar distribuição</button>`,
      aoMontar: (m, fechar) => {
        m.querySelector('[data-aplicar]').addEventListener('click', async () => {
          const escolhas = [...m.querySelectorAll('select[data-linha]')].map((s) => s.value);
          fechar();
          for (let i = 0; i < plano.length; i++) {
            await api.salvar('tarefas', { ...plano[i].tarefa, responsaveis: [escolhas[i]] });
          }
          await App.recarregar();
          renderizar();
          aviso(`${U.plural(plano.length, 'tarefa distribuída', 'tarefas distribuídas')}`);
        });
      }
    });
  }
};

// ---------- Editor de tarefa (usado em várias telas) ----------
function editarTarefa(existente, padrao = {}) {
  const t = existente ? structuredClone(existente) : {
    titulo: '', descricao: '', area: App.areas()[0] || '', status: 'a-fazer', prioridade: 'media',
    responsaveis: [], prazo: '', checklist: [], comentarios: [], criadoPor: App.config.usuarioId || '', ...padrao
  };
  t.checklist = t.checklist || [];
  t.comentarios = t.comentarios || [];

  const htmlChecklist = () => t.checklist.map((i) => `
    <li class="item-check ${i.feito ? 'feito' : ''}" data-item="${i.id}">
      <label><input type="checkbox" ${i.feito ? 'checked' : ''}><span>${U.esc(i.texto)}</span></label>
      <button class="botao-icone pequeno" data-remover-item title="Remover item">${icone('fechar')}</button>
    </li>`).join('');

  const htmlComentarios = () => t.comentarios.map((c) => {
    const autor = App.membro(c.autorId);
    return `<li class="comentario">${avatar(autor, 'p')}<div><div class="comentario-topo"><strong>${U.esc(autor ? autor.nome : 'Alguém')}</strong><span>${U.esc(U.quando(c.em))}</span></div><div class="comentario-texto">${U.markdown(c.texto)}</div></div></li>`;
  }).join('');

  abrirModal({
    titulo: existente ? 'Editar tarefa' : 'Nova tarefa',
    largura: 'g',
    corpo: `
      <div class="editor-tarefa">
        <div class="editor-principal">
          <input class="campo-titulo" name="titulo" placeholder="O que precisa ser feito?" value="${U.esc(t.titulo)}" autofocus>
          <label class="campo"><span>Detalhes</span>
            <textarea name="descricao" rows="5" placeholder="Contexto, links, medidas, critérios de pronto…">${U.esc(t.descricao)}</textarea></label>
          <div class="campo"><span>Checklist</span>
            <ul class="checklist">${htmlChecklist()}</ul>
            <form class="adicionar-item"><input name="novoItem" placeholder="Adicionar item e apertar Enter"><button class="botao pequeno" type="submit">${icone('mais')}Adicionar</button></form>
          </div>
          ${existente ? `<div class="campo"><span>Comentários</span>
            <ul class="comentarios">${htmlComentarios()}</ul>
            <form class="novo-comentario"><textarea name="comentario" rows="2" placeholder="${App.usuario() ? 'Escreva um comentário' : 'Escolha quem é você em Configurações para comentar'}" ${App.usuario() ? '' : 'disabled'}></textarea><button class="botao pequeno" type="submit" ${App.usuario() ? '' : 'disabled'}>Comentar</button></form>
          </div>` : ''}
        </div>
        <aside class="editor-lateral">
          <label class="campo"><span>Situação</span><select name="status">${opcoes(STATUS, t.status)}</select></label>
          <label class="campo"><span>Área</span><select name="area">${opcoes(App.areas(), t.area, { vazio: 'Sem área' })}</select></label>
          <div class="campo"><span>Prioridade</span>
            <div class="segmentado">${PRIORIDADES.map((p) => `<label><input type="radio" name="prioridade" value="${p.id}" ${t.prioridade === p.id ? 'checked' : ''}><span>${p.nome}</span></label>`).join('')}</div></div>
          <label class="campo"><span>Prazo</span><input type="date" name="prazo" value="${U.esc(t.prazo)}"></label>
          <div class="campo"><span>Responsáveis</span>${seletorPessoas('responsaveis', t.responsaveis)}</div>
          ${existente && existente.criadoEm ? `<p class="dica-pequena">Criada ${U.esc(U.quando(existente.criadoEm))}${App.membro(existente.criadoPor) ? ` por ${U.esc(App.membro(existente.criadoPor).nome)}` : ''}</p>` : ''}
        </aside>
      </div>`,
    rodape: `${existente ? `<button class="botao botao-perigo-leve" data-excluir>${icone('lixeira')}Excluir</button>` : ''}
      <span class="espaco"></span>
      <button class="botao" data-fechar>Cancelar</button>
      <button class="botao botao-principal" data-salvar>${icone('check')}${existente ? 'Salvar tarefa' : 'Criar tarefa'}</button>`,
    aoMontar(m, fechar) {
      const ler = () => {
        t.titulo = m.querySelector('[name=titulo]').value.trim();
        t.descricao = m.querySelector('[name=descricao]').value;
        t.status = m.querySelector('[name=status]').value;
        t.area = m.querySelector('[name=area]').value;
        t.prioridade = (m.querySelector('[name=prioridade]:checked') || {}).value || 'media';
        t.prazo = m.querySelector('[name=prazo]').value;
        t.responsaveis = valoresMarcados(m, 'responsaveis');
      };
      const lista = m.querySelector('.checklist');
      const redesenharLista = () => { lista.innerHTML = htmlChecklist(); };

      m.querySelector('.adicionar-item').addEventListener('submit', (e) => {
        e.preventDefault();
        const campo = e.target.novoItem;
        if (!campo.value.trim()) return;
        t.checklist.push({ id: U.id(), texto: campo.value.trim(), feito: false });
        campo.value = '';
        redesenharLista();
      });
      lista.addEventListener('change', (e) => {
        const li = e.target.closest('[data-item]');
        const item = t.checklist.find((i) => i.id === li.dataset.item);
        item.feito = e.target.checked;
        li.classList.toggle('feito', item.feito);
      });
      lista.addEventListener('click', (e) => {
        if (!e.target.closest('[data-remover-item]')) return;
        const id = e.target.closest('[data-item]').dataset.item;
        t.checklist = t.checklist.filter((i) => i.id !== id);
        redesenharLista();
      });

      const formComentario = m.querySelector('.novo-comentario');
      if (formComentario) {
        formComentario.addEventListener('submit', async (e) => {
          e.preventDefault();
          const texto = e.target.comentario.value.trim();
          if (!texto) return;
          t.comentarios.push({ id: U.id(), autorId: App.config.usuarioId, texto, em: new Date().toISOString() });
          e.target.comentario.value = '';
          m.querySelector('.comentarios').innerHTML = htmlComentarios();
          // O comentário é gravado na hora, sem levar junto edições ainda não salvas.
          const guardada = App.dados.tarefas.find((x) => x.id === t.id) || existente;
          await App.salvar('tarefas', { ...guardada, comentarios: t.comentarios });
        });
        formComentario.comentario.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) formComentario.requestSubmit();
        });
      }

      m.querySelector('[data-salvar]').addEventListener('click', async () => {
        ler();
        if (!t.titulo) {
          m.querySelector('[name=titulo]').focus();
          aviso('Dê um nome para a tarefa', 'erro');
          return;
        }
        if (t.status === 'concluida' && (!existente || existente.status !== 'concluida')) t.concluidaEm = new Date().toISOString();
        if (t.status !== 'concluida') delete t.concluidaEm;
        await App.salvar('tarefas', t);
        fechar();
        aviso(existente ? 'Tarefa salva' : 'Tarefa criada');
      });
      const excluir = m.querySelector('[data-excluir]');
      if (excluir) {
        excluir.addEventListener('click', async () => {
          if (!(await confirmar(`Excluir a tarefa "${existente.titulo}"? Isso não pode ser desfeito.`))) return;
          fechar();
          await App.remover('tarefas', existente.id);
          aviso('Tarefa excluída');
        });
      }
    }
  });
}
