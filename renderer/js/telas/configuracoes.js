const CORES_DESTAQUE = ['#FFB020', '#FF6B35', '#E63946', '#2EC4B6', '#3A86FF', '#8338EC', '#06D6A0', '#F72585'];

Telas.configuracoes = {
  titulo: 'Configurações',

  render(el) {
    const eq = App.dados.equipe;
    const membros = App.membrosAtivos();
    el.innerHTML = `<div class="configuracoes">

      <section class="bloco-config">
        <header><h3>Este computador</h3><p>Vale só para quem usa esta máquina.</p></header>
        <div class="grade-2">
          <label class="campo"><span>Quem é você?</span>
            <select id="cfg-usuario">${opcoes(membros.map((m) => ({ id: m.id, nome: m.nome })), App.config.usuarioId, { vazio: membros.length ? 'Escolha seu nome' : 'Cadastre a equipe primeiro' })}</select></label>
          <div class="campo"><span>Aparência</span>
            <div class="segmentado">
              <label><input type="radio" name="tema" value="escuro" ${App.config.tema !== 'claro' ? 'checked' : ''}><span>${icone('lua')}Escuro</span></label>
              <label><input type="radio" name="tema" value="claro" ${App.config.tema === 'claro' ? 'checked' : ''}><span>${icone('sol')}Claro</span></label>
            </div></div>
        </div>
      </section>

      <section class="bloco-config">
        <header><h3>Pasta da equipe</h3>
          <p>Para todos verem as mesmas tarefas e o mesmo diário, escolha uma pasta dentro do Google Drive, OneDrive ou Dropbox
          e compartilhe essa pasta com a equipe. Cada pessoa escolhe a mesma pasta no próprio computador.</p></header>
        <div class="caminho-pasta">${icone('pasta')}<code>${U.esc(App.dados.pasta)}</code></div>
        <div class="linha-botoes">
          <button class="botao botao-principal" data-acao="escolher-pasta">${icone('pasta')}Escolher pasta compartilhada</button>
          <button class="botao" data-acao="abrir-pasta">Abrir no Explorador</button>
        </div>
      </section>

      <section class="bloco-config">
        <header><h3>Equipe</h3><p>Estas informações ficam na pasta da equipe e aparecem para todos.</p></header>
        <form id="form-equipe">
          <div class="grade-2">
            <label class="campo"><span>Nome da equipe</span><input name="nome" value="${U.esc(eq.nome)}"></label>
            <label class="campo"><span>Subtítulo</span><input name="subtitulo" value="${U.esc(eq.subtitulo)}" placeholder="Equipe de robótica"></label>
            <label class="campo"><span>Próxima competição</span><input name="nomeCompeticao" value="${U.esc(eq.nomeCompeticao)}" placeholder="Ex.: Regional FLL, OBR, Torneio SESI"></label>
            <label class="campo"><span>Data da competição</span><input type="date" name="dataCompeticao" value="${U.esc(eq.dataCompeticao)}"></label>
          </div>
          <div class="campo"><span>Cor da equipe</span>
            <div class="cores">${CORES_DESTAQUE.map((c) => `
              <label class="cor-opcao" style="--cor:${c}"><input type="radio" name="corDestaque" value="${c}" ${eq.corDestaque === c ? 'checked' : ''}><span></span></label>`).join('')}
              <label class="cor-livre" title="Outra cor"><input type="color" name="corLivre" value="${U.esc(eq.corDestaque || '#FFB020')}"></label>
            </div></div>
          <div class="linha-botoes"><button class="botao botao-principal" type="submit">${icone('check')}Salvar equipe</button></div>
        </form>
      </section>

      <section class="bloco-config">
        <header><h3>Áreas</h3><p>Usadas para organizar tarefas, registros do diário e a distribuição automática.</p></header>
        <ul class="lista-areas">${App.areas().map((a, i) => `
          <li style="--cor:${App.corArea(a)}"><span class="area-cor"></span><span>${U.esc(a)}</span>
            <span class="dica-pequena">${U.plural(App.dados.tarefas.filter((t) => t.area === a).length, 'tarefa', 'tarefas')}</span>
            <button class="botao-icone pequeno" data-acao="remover-area" data-indice="${i}" title="Remover área">${icone('fechar')}</button></li>`).join('')}</ul>
        <form class="adicionar-item" id="form-area"><input name="area" placeholder="Nova área (ex.: Pit / Manutenção)"><button class="botao pequeno" type="submit">${icone('mais')}Adicionar</button></form>
      </section>

      <section class="bloco-config" id="bloco-atualizacao">${this.htmlAtualizacao()}</section>
    </div>`;

    el.querySelector('#cfg-usuario').addEventListener('change', (e) => App.salvarConfig({ usuarioId: e.target.value }));
    el.querySelectorAll('[name=tema]').forEach((r) => r.addEventListener('change', (e) => App.salvarConfig({ tema: e.target.value })));

    const form = el.querySelector('#form-equipe');
    form.corLivre.addEventListener('input', () => form.querySelectorAll('[name=corDestaque]').forEach((r) => { r.checked = false; }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const marcada = form.querySelector('[name=corDestaque]:checked');
      await App.salvarEquipe({
        nome: form.nome.value.trim() || 'Superação',
        subtitulo: form.subtitulo.value.trim(),
        nomeCompeticao: form.nomeCompeticao.value.trim(),
        dataCompeticao: form.dataCompeticao.value,
        corDestaque: marcada ? marcada.value : form.corLivre.value
      });
      aviso('Equipe salva');
    });

    el.querySelector('#form-area').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nova = e.target.area.value.trim();
      if (!nova) return;
      if (App.areas().some((a) => U.normalizar(a) === U.normalizar(nova))) { aviso('Essa área já existe', 'erro'); return; }
      await App.salvarEquipe({ areas: [...App.areas(), nova] });
      document.querySelector('#form-area input').focus();
    });
  },

  htmlAtualizacao() {
    const a = App.atualizacao;
    const estado = {
      parado: 'Aguardando a primeira verificação.',
      verificando: 'Procurando uma versão nova no GitHub…',
      'em-dia': `Você está na versão mais recente${a.verificadoEm ? ` (verificado ${U.quando(a.verificadoEm)})` : ''}.`,
      baixando: `Baixando a versão ${a.novaVersao || ''}${a.progresso ? `: ${a.progresso}%` : '…'}`,
      pronta: `A versão ${a.novaVersao} está pronta e será instalada ao fechar o app.`,
      erro: `Não foi possível verificar agora. O app tenta de novo sozinho. ${a.erro ? `(${a.erro})` : ''}`,
      desenvolvimento: 'Rodando em modo desenvolvimento: a atualização automática só funciona no app instalado.',
      previa: 'Prévia no navegador: a atualização automática só funciona no app instalado.'
    }[a.fase] || '';
    return `<header><h3>Atualizações</h3>
        <p>O app confere sozinho as versões publicadas no GitHub ao abrir e a cada 3 horas, baixa em segundo plano e instala ao fechar.</p></header>
      <div class="estado-atualizacao fase-${a.fase}">
        <div class="versao-grande">v${U.esc(App.info.versao)}</div>
        <div>
          <p>${U.esc(estado)}</p>
          ${a.fase === 'baixando' && a.progresso ? viga(a.progresso, 100, { furos: 20, rotulo: `${a.progresso}%` }) : ''}
        </div>
      </div>
      <div class="linha-botoes">
        ${a.fase === 'pronta'
          ? `<button class="botao botao-principal" data-acao="instalar-atualizacao">${icone('atualizar')}Reiniciar e atualizar agora</button>`
          : `<button class="botao" data-acao="verificar-atualizacao" ${['verificando', 'baixando', 'desenvolvimento', 'previa'].includes(a.fase) ? 'disabled' : ''}>${icone('atualizar')}Procurar atualização agora</button>`}
        <button class="botao" data-acao="ver-novidades">Novidades desta versão</button>
      </div>`;
  },

  atualizarBlocoAtualizacao() {
    const bloco = document.getElementById('bloco-atualizacao');
    if (bloco) bloco.innerHTML = this.htmlAtualizacao();
  },

  acoes: {
    async 'escolher-pasta'() {
      const r = await api.escolherPasta();
      if (!r) return;
      await App.recarregar();
      renderizar();
      aviso(r.copiou ? 'Pasta definida. Os dados deste computador foram copiados para ela.' : 'Pasta da equipe definida');
    },
    'abrir-pasta'() { api.abrirPasta(); },
    async 'remover-area'(b) {
      const areas = App.areas();
      const area = areas[Number(b.dataset.indice)];
      const usos = App.dados.tarefas.filter((t) => t.area === area).length;
      if (!(await confirmar(`Remover a área "${area}"?${usos ? ` ${U.plural(usos, 'tarefa continua', 'tarefas continuam')} com esse nome, mas ela some das listas.` : ''}`, { botao: 'Remover' }))) return;
      await App.salvarEquipe({ areas: areas.filter((a) => a !== area) });
    },
    async 'verificar-atualizacao'() {
      App.atualizacao = await api.verificarAtualizacao();
      this.atualizarBlocoAtualizacao();
      renderizarVersao();
    }
  }
};
