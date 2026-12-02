const SECOES_DIARIO = [
  { id: 'objetivo', nome: 'Objetivo do encontro', dica: 'O que a equipe queria alcançar hoje?' },
  { id: 'oQueFizemos', nome: 'O que fizemos', dica: 'Passo a passo do que foi construído, programado, testado ou pesquisado.' },
  { id: 'problemas', nome: 'Problemas encontrados', dica: 'O que deu errado, medições, resultados de testes.' },
  { id: 'solucoes', nome: 'Soluções e aprendizados', dica: 'Como resolvemos, ou o que vamos tentar. Decisões tomadas e por quê.' },
  { id: 'proximosPassos', nome: 'Próximos passos', dica: 'Um por linha, começando com "-". Viram tarefas com um clique.' }
];

Telas.diario = {
  titulo: 'Diário de bordo',
  selecionado: null,
  filtros: { busca: '', tipo: '', pessoa: '' },

  topo() {
    return `<button class="botao" data-acao="exportar-diario">${icone('pdf')}Exportar PDF</button>
            <button class="botao botao-principal" data-acao="novo-registro">${icone('mais')}Novo registro</button>`;
  },

  filtrados() {
    const { busca, tipo, pessoa } = this.filtros;
    return App.registrosOrdenados().filter((r) =>
      (!tipo || r.tipo === tipo)
      && (!pessoa || r.autorId === pessoa || (r.participantes || []).includes(pessoa))
      && (!busca || U.contem([r.titulo, r.tipo, r.area, ...SECOES_DIARIO.map((s) => r[s.id])].join(' '), busca)));
  },

  render(el) {
    const registros = this.filtrados();
    if (!App.dados.diario.length) {
      el.innerHTML = vazio('diario', 'O diário de bordo está em branco',
        'Cada encontro da equipe vira uma página numerada: o que fizeram, o que deu errado, como resolveram e o que vem depois. É o material que os juízes pedem.',
        `<button class="botao botao-principal" data-acao="novo-registro">${icone('mais')}Escrever o primeiro registro</button>`);
      return;
    }
    if (!registros.find((r) => r.id === this.selecionado)) this.selecionado = registros[0] ? registros[0].id : null;

    el.innerHTML = `<div class="diario">
      <aside class="diario-lista">
        <div class="barra-filtros vertical">
          <label class="campo-busca">${icone('busca')}<input type="search" id="busca-diario" placeholder="Buscar no diário" value="${U.esc(this.filtros.busca)}"></label>
          <div class="linha-filtros">
            <select id="filtro-tipo" aria-label="Tipo">${opcoes(TIPOS_REGISTRO, this.filtros.tipo, { vazio: 'Todos os tipos' })}</select>
            <select id="filtro-pessoa-diario" aria-label="Pessoa">${opcoes(App.membrosAtivos().map((m) => ({ id: m.id, nome: m.nome })), this.filtros.pessoa, { vazio: 'Todos' })}</select>
          </div>
        </div>
        <ol class="linha-do-tempo" id="linha-do-tempo">${this.itensLista(registros)}</ol>
      </aside>
      <article class="pagina-diario" id="pagina-diario">${this.pagina(App.dados.diario.find((r) => r.id === this.selecionado))}</article>
    </div>`;

    el.querySelector('#busca-diario').addEventListener('input', (e) => {
      this.filtros.busca = e.target.value;
      el.querySelector('#linha-do-tempo').innerHTML = this.itensLista(this.filtrados());
    });
    el.querySelector('#filtro-tipo').addEventListener('change', (e) => { this.filtros.tipo = e.target.value; renderizar(); });
    el.querySelector('#filtro-pessoa-diario').addEventListener('change', (e) => { this.filtros.pessoa = e.target.value; renderizar(); });
  },

  itensLista(registros) {
    if (!registros.length) return '<li class="dica">Nenhum registro encontrado.</li>';
    let mesAtual = '';
    return registros.map((r) => {
      const d = U.data(r.data);
      const mes = d ? d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : 'Sem data';
      const cabecalho = mes !== mesAtual ? `<li class="mes">${U.esc(mes)}</li>` : '';
      mesAtual = mes;
      return `${cabecalho}<li><button class="item-diario ${r.id === this.selecionado ? 'ativo' : ''}" data-acao="selecionar-registro" data-id="${r.id}">
        <span class="item-diario-num">${r.numero || '–'}</span>
        <span class="item-diario-texto"><strong>${U.esc(r.titulo || 'Sem título')}</strong>
        <span>${U.esc(U.dataCurta(r.data))}, ${U.esc(r.tipo || '')}${(r.anexos || []).length ? `, ${U.plural(r.anexos.length, 'foto', 'fotos')}` : ''}</span></span>
      </button></li>`;
    }).join('');
  },

  pagina(r) {
    if (!r) return vazio('diario', 'Escolha um registro', 'Clique em um registro à esquerda para ler.');
    const autor = App.membro(r.autorId);
    const tarefas = (r.tarefasRelacionadas || []).map((id) => App.dados.tarefas.find((t) => t.id === id)).filter(Boolean);
    const passos = U.itensDeLista(r.proximosPassos);
    return `
      <header class="pagina-topo">
        <div class="pagina-numero"><span>Registro</span><strong>${r.numero || '–'}</strong></div>
        <div class="pagina-cabecalho">
          <p class="pagina-meta">${U.esc(U.dataLonga(r.data))}${r.duracaoHoras ? `, ${U.esc(String(r.duracaoHoras).replace('.', ','))} h` : ''}</p>
          <h2>${U.esc(r.titulo || 'Sem título')}</h2>
          <div class="pagina-etiquetas">
            ${r.tipo ? `<span class="etiqueta">${U.esc(r.tipo)}</span>` : ''}${chipArea(r.area)}
          </div>
        </div>
        <div class="pagina-acoes">
          <button class="botao-icone" data-acao="editar-registro" data-id="${r.id}" title="Editar registro">${icone('editar')}</button>
          <button class="botao-icone" data-acao="excluir-registro" data-id="${r.id}" title="Excluir registro">${icone('lixeira')}</button>
        </div>
      </header>
      <div class="pagina-pessoas">
        <div>${avatar(autor, 'p')}<span>Escrito por <strong>${U.esc(autor ? autor.nome : 'alguém da equipe')}</strong></span></div>
        ${(r.participantes || []).length ? `<div>${avatares(r.participantes, 8)}<span>${U.plural(r.participantes.length, 'participante', 'participantes')}</span></div>` : ''}
      </div>
      <div class="pagina-secoes">
        ${SECOES_DIARIO.filter((s) => (r[s.id] || '').trim()).map((s) => `
          <section class="secao-diario secao-${s.id}"><h3>${s.nome}</h3><div class="texto-rico">${U.markdown(r[s.id])}</div></section>`).join('')}
      </div>
      ${passos.length ? `<button class="botao" data-acao="tarefas-dos-passos" data-id="${r.id}">${icone('tarefaNova')}Transformar próximos passos em tarefas</button>` : ''}
      ${(r.anexos || []).length ? `<section class="secao-diario"><h3>Fotos</h3><div class="galeria">${r.anexos.map((a) => `
        <button class="foto" data-acao="ver-foto" data-url="${U.esc(App.urlAnexo(a))}"><img src="${U.esc(App.urlAnexo(a))}" alt="" loading="lazy"></button>`).join('')}</div></section>` : ''}
      ${tarefas.length ? `<section class="secao-diario"><h3>Tarefas ligadas a este registro</h3>
        <ul class="lista-tarefas">${tarefas.map((t) => Telas.painel.linhaTarefa(t, true)).join('')}</ul></section>` : ''}
    `;
  },

  async excluir(id) {
    const r = App.dados.diario.find((x) => x.id === id);
    if (!r) return;
    if (!(await confirmar(`Excluir o registro nº ${r.numero} "${r.titulo}" e as fotos dele? Isso não pode ser desfeito.`))) return;
    await App.remover('diario', id);
    aviso('Registro excluído');
  },

  tarefasDosPassos(id) {
    const r = App.dados.diario.find((x) => x.id === id);
    const itens = U.itensDeLista(r.proximosPassos);
    const jaExistem = new Set(App.dados.tarefas.map((t) => U.normalizar(t.titulo)));
    abrirModal({
      titulo: 'Criar tarefas dos próximos passos',
      corpo: `<p class="dica">Marque os passos que devem virar tarefa. Eles entram em "A fazer" no quadro.</p>
        <ul class="lista-escolha">${itens.map((txt, i) => `<li><label><input type="checkbox" value="${i}" ${jaExistem.has(U.normalizar(txt)) ? '' : 'checked'}>
          <span>${U.esc(txt)}${jaExistem.has(U.normalizar(txt)) ? ' <em class="dica-pequena">já existe uma tarefa com esse nome</em>' : ''}</span></label></li>`).join('')}</ul>
        <div class="grade-2">
          <label class="campo"><span>Área</span><select name="area">${opcoes(App.areas(), r.area, { vazio: 'Sem área' })}</select></label>
          <label class="campo"><span>Prazo</span><input type="date" name="prazo"></label>
        </div>`,
      rodape: `<button class="botao" data-fechar>Cancelar</button><button class="botao botao-principal" data-criar>${icone('check')}Criar tarefas</button>`,
      aoMontar(m, fechar) {
        m.querySelector('[data-criar]').addEventListener('click', async () => {
          const marcados = [...m.querySelectorAll('.lista-escolha input:checked')].map((c) => itens[Number(c.value)]);
          if (!marcados.length) { fechar(); return; }
          const area = m.querySelector('[name=area]').value;
          const prazo = m.querySelector('[name=prazo]').value;
          fechar();
          const novas = [];
          for (const titulo of marcados) {
            novas.push(await api.salvar('tarefas', {
              titulo, area, prazo, status: 'a-fazer', prioridade: 'media', responsaveis: [], checklist: [], comentarios: [],
              descricao: `Vem do diário de bordo, registro nº ${r.numero} (${U.dataCurta(r.data)}).`,
              criadoPor: App.config.usuarioId || ''
            }));
          }
          await api.salvar('diario', { ...r, tarefasRelacionadas: [...(r.tarefasRelacionadas || []), ...novas.map((n) => n.id)] });
          await App.recarregar();
          renderizar();
          aviso(`${U.plural(novas.length, 'tarefa criada', 'tarefas criadas')}`);
        });
      }
    });
  },

  // ---------- Exportar em PDF ----------
  async exportar() {
    const registros = this.filtrados().slice().sort((a, b) => (a.numero || 0) - (b.numero || 0));
    if (!registros.length) { aviso('Nenhum registro para exportar', 'erro'); return; }
    const eq = App.dados.equipe;
    const cor = eq.corDestaque || '#FFB020';
    const nome = (id) => (App.membro(id) || {}).nome || '';
    const primeiro = registros[0].data;
    const ultimo = registros[registros.length - 1].data;
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Diário de bordo ${U.esc(eq.nome)}</title>
      <style>
        body{font-family:"Segoe UI",system-ui,sans-serif;color:#1A1F2B;font-size:11pt;line-height:1.5;margin:0}
        h1,h2,h3{font-family:Bahnschrift,"Segoe UI",sans-serif;font-weight:600;margin:0}
        .capa{height:95vh;display:flex;flex-direction:column;justify-content:center;border-left:14px solid ${cor};padding-left:36px}
        .capa h1{font-size:40pt;line-height:1.05}.capa p{font-size:13pt;color:#586174;margin:.4em 0}
        .registro{page-break-before:always}
        .cab{display:flex;gap:18px;align-items:flex-start;border-bottom:2px solid ${cor};padding-bottom:10px;margin-bottom:14px}
        .num{min-width:64px;text-align:center;background:${cor};color:${U.textoSobre(cor)};border-radius:8px;padding:6px 4px;font-family:Bahnschrift,sans-serif}
        .num small{display:block;font-size:8pt}.num b{font-size:24pt;line-height:1}
        .meta{color:#586174;font-size:9.5pt;margin:0 0 2px}h2{font-size:18pt}
        h3{font-size:11.5pt;margin:14px 0 4px;color:#1A1F2B}
        .pessoas{font-size:9.5pt;color:#586174;margin-bottom:6px}
        p{margin:0 0 6px}ul,ol{margin:0 0 6px;padding-left:20px}
        .fotos{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
        .fotos img{width:100%;max-height:230px;object-fit:cover;border-radius:6px}
      </style></head><body>
      <section class="capa">
        <p>Diário de bordo</p>
        <h1>${U.esc(eq.nome)}</h1>
        <p>${U.esc(eq.subtitulo || '')}</p>
        <p>${U.plural(registros.length, 'registro', 'registros')}, de ${U.esc(U.dataLonga(primeiro))} a ${U.esc(U.dataLonga(ultimo))}</p>
      </section>
      ${registros.map((r) => `<section class="registro">
        <div class="cab"><div class="num"><small>Registro</small><b>${r.numero || ''}</b></div>
          <div><p class="meta">${U.esc(U.dataLonga(r.data))}${r.tipo ? `, ${U.esc(r.tipo)}` : ''}${r.area ? `, ${U.esc(r.area)}` : ''}${r.duracaoHoras ? `, ${U.esc(String(r.duracaoHoras).replace('.', ','))} h` : ''}</p>
          <h2>${U.esc(r.titulo || '')}</h2></div></div>
        <p class="pessoas">Escrito por ${U.esc(nome(r.autorId) || '—')}${(r.participantes || []).length ? `. Participantes: ${U.esc(r.participantes.map(nome).filter(Boolean).join(', '))}` : ''}</p>
        ${SECOES_DIARIO.filter((s) => (r[s.id] || '').trim()).map((s) => `<h3>${s.nome}</h3>${U.markdown(r[s.id])}`).join('')}
        ${(r.anexos || []).length ? `<h3>Fotos</h3><div class="fotos">${r.anexos.map((a) => `<img src="${U.esc(App.urlAnexo(a))}">`).join('')}</div>` : ''}
      </section>`).join('')}
      </body></html>`;
    const nomeArquivo = `Diario-de-bordo-${U.normalizar(eq.nome).replace(/[^a-z0-9]+/g, '-')}.pdf`;
    try {
      const salvo = await api.exportarPdf(html, nomeArquivo);
      if (salvo) aviso('PDF salvo');
    } catch (e) {
      aviso(`Não foi possível gerar o PDF: ${e.message}`, 'erro');
    }
  }
};

// ---------- Editor de registro ----------
function editarRegistro(existente) {
  const r = existente ? structuredClone(existente) : {
    id: U.id(), data: U.hoje(), titulo: '', tipo: 'Reunião', area: '', duracaoHoras: '',
    autorId: App.config.usuarioId || '', participantes: App.config.usuarioId ? [App.config.usuarioId] : [],
    anexos: [], tarefasRelacionadas: []
  };
  r.anexos = r.anexos || [];
  r.tarefasRelacionadas = r.tarefasRelacionadas || [];
  const novosAnexos = [];
  const anexosRemovidos = [];
  let salvo = false;

  const htmlFotos = () => r.anexos.map((a) => `
    <div class="foto-editor"><img src="${U.esc(App.urlAnexo(a))}" alt=""><button class="botao-icone pequeno" data-remover-foto="${U.esc(a)}" title="Remover foto">${icone('fechar')}</button></div>`).join('')
    + `<button class="adicionar-foto" data-adicionar-foto>${icone('foto')}<span>Adicionar fotos</span></button>`;

  const htmlTarefas = () => r.tarefasRelacionadas.map((id) => {
    const t = App.dados.tarefas.find((x) => x.id === id);
    return t ? `<span class="ficha-ligada">${U.esc(t.titulo)}<button data-desligar="${id}" title="Remover">${icone('fechar')}</button></span>` : '';
  }).join('');

  abrirModal({
    titulo: existente ? `Editar registro nº ${existente.numero}` : 'Novo registro no diário',
    largura: 'g',
    corpo: `
      <div class="editor-registro">
        <input class="campo-titulo" name="titulo" placeholder="Título do encontro (ex.: Teste da garra no tapete)" value="${U.esc(r.titulo)}" autofocus>
        <div class="grade-4">
          <label class="campo"><span>Data</span><input type="date" name="data" value="${U.esc(r.data)}"></label>
          <label class="campo"><span>Tipo</span><select name="tipo">${opcoes(TIPOS_REGISTRO, r.tipo)}</select></label>
          <label class="campo"><span>Área</span><select name="area">${opcoes(App.areas(), r.area, { vazio: 'Equipe toda' })}</select></label>
          <label class="campo"><span>Duração (horas)</span><input type="number" name="duracaoHoras" min="0" step="0.5" value="${U.esc(r.duracaoHoras)}"></label>
        </div>
        <div class="grade-2">
          <label class="campo"><span>Quem escreveu</span><select name="autorId">${opcoes(App.membrosAtivos().map((m) => ({ id: m.id, nome: m.nome })), r.autorId, { vazio: 'Escolha' })}</select></label>
          <div class="campo"><span>Quem participou</span>${seletorPessoas('participantes', r.participantes)}</div>
        </div>
        ${SECOES_DIARIO.map((s) => `
          <label class="campo"><span>${s.nome}</span>
          <textarea name="${s.id}" rows="${s.id === 'oQueFizemos' ? 6 : 3}" placeholder="${U.esc(s.dica)}">${U.esc(r[s.id] || '')}</textarea></label>`).join('')}
        <p class="dica-pequena">Dá para usar **negrito**, *itálico* e listas começando com "-".</p>
        <div class="campo"><span>Fotos</span><div class="fotos-editor">${htmlFotos()}</div></div>
        <div class="campo"><span>Tarefas trabalhadas neste encontro</span>
          <div class="fichas-ligadas">${htmlTarefas()}</div>
          <select name="ligarTarefa">${opcoes(App.dados.tarefas.filter((t) => !r.tarefasRelacionadas.includes(t.id)).map((t) => ({ id: t.id, nome: t.titulo })), '', { vazio: 'Ligar uma tarefa…' })}</select>
        </div>
      </div>`,
    rodape: `<span class="espaco"></span><button class="botao" data-fechar>Cancelar</button>
      <button class="botao botao-principal" data-salvar>${icone('check')}${existente ? 'Salvar registro' : 'Registrar no diário'}</button>`,
    aoMontar(m, fechar) {
      const fotos = m.querySelector('.fotos-editor');
      fotos.addEventListener('click', async (e) => {
        const remover = e.target.closest('[data-remover-foto]');
        if (remover) {
          const rel = remover.dataset.removerFoto;
          r.anexos = r.anexos.filter((a) => a !== rel);
          anexosRemovidos.push(rel);
          fotos.innerHTML = htmlFotos();
          return;
        }
        if (e.target.closest('[data-adicionar-foto]')) {
          const adicionados = await api.escolherAnexos(r.id);
          novosAnexos.push(...adicionados);
          r.anexos.push(...adicionados);
          fotos.innerHTML = htmlFotos();
        }
      });

      const ligadas = m.querySelector('.fichas-ligadas');
      const seletor = m.querySelector('[name=ligarTarefa]');
      const redesenharLigadas = () => {
        ligadas.innerHTML = htmlTarefas();
        seletor.innerHTML = opcoes(App.dados.tarefas.filter((t) => !r.tarefasRelacionadas.includes(t.id)).map((t) => ({ id: t.id, nome: t.titulo })), '', { vazio: 'Ligar uma tarefa…' });
      };
      seletor.addEventListener('change', () => {
        if (seletor.value) r.tarefasRelacionadas.push(seletor.value);
        redesenharLigadas();
      });
      ligadas.addEventListener('click', (e) => {
        const b = e.target.closest('[data-desligar]');
        if (!b) return;
        r.tarefasRelacionadas = r.tarefasRelacionadas.filter((id) => id !== b.dataset.desligar);
        redesenharLigadas();
      });

      m.querySelector('[data-salvar]').addEventListener('click', async () => {
        for (const campo of ['titulo', 'data', 'tipo', 'area', 'duracaoHoras', 'autorId', ...SECOES_DIARIO.map((s) => s.id)]) {
          r[campo] = m.querySelector(`[name=${campo}]`).value;
        }
        r.titulo = r.titulo.trim();
        r.participantes = valoresMarcados(m, 'participantes');
        if (!r.titulo) {
          m.querySelector('[name=titulo]').focus();
          aviso('Dê um título para o registro', 'erro');
          return;
        }
        salvo = true;
        const final = await App.salvar('diario', r);
        for (const rel of anexosRemovidos) await api.removerAnexo(rel);
        Telas.diario.selecionado = final.id;
        fechar();
        aviso(existente ? 'Registro salvo' : `Registro nº ${final.numero} adicionado ao diário`);
        if (App.tela !== 'diario') irPara('diario');
      });
    },
    aoFechar() {
      // Cancelou: apaga as fotos que tinham sido copiadas só para este rascunho.
      if (!salvo) novosAnexos.forEach((rel) => api.removerAnexo(rel));
    }
  });
}
