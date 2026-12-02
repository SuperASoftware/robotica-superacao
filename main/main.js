const { app, BrowserWindow, ipcMain, dialog, shell, nativeTheme } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { Armazenamento } = require('./armazenamento');
const { iniciarAtualizador } = require('./atualizador');

if (!app.requestSingleInstanceLock()) app.quit();
// Datas, calendário e corretor sempre em português, mesmo com Windows em outro idioma.
app.commandLine.appendSwitch('lang', 'pt-BR');

let janela = null;
let armazenamento = null;

// ---------- Configuração local deste computador ----------
const arquivoConfig = () => path.join(app.getPath('userData'), 'config.json');

function lerConfig() {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(arquivoConfig(), 'utf8')); } catch {}
  return {
    pastaDados: path.join(app.getPath('userData'), 'dados'),
    usuarioId: '',
    tema: 'escuro',
    ...cfg
  };
}

function salvarConfig(mudancas) {
  const cfg = { ...lerConfig(), ...mudancas };
  fs.mkdirSync(path.dirname(arquivoConfig()), { recursive: true });
  fs.writeFileSync(arquivoConfig(), JSON.stringify(cfg, null, 2));
  return cfg;
}

function enviar(canal, dados) {
  if (janela && !janela.isDestroyed()) janela.webContents.send(canal, dados);
}

function abrirArmazenamento(pasta) {
  if (armazenamento) armazenamento.pararDeObservar();
  armazenamento = new Armazenamento(pasta);
  armazenamento.observar(() => enviar('dados:mudou'));
}

function coresDaBarra(tema) {
  return tema === 'claro'
    ? { color: '#EEF0F4', symbolColor: '#1A1F2B', height: 40 }
    : { color: '#14171F', symbolColor: '#E8ECF3', height: 40 };
}

function criarJanela() {
  const cfg = lerConfig();
  janela = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 980,
    minHeight: 640,
    show: false,
    backgroundColor: cfg.tema === 'claro' ? '#EEF0F4' : '#14171F',
    title: 'Superação Robótica',
    ...(fs.existsSync(path.join(__dirname, '..', 'renderer', 'imagens', 'icone.png'))
      ? { icon: path.join(__dirname, '..', 'renderer', 'imagens', 'icone.png') } : {}),
    titleBarStyle: 'hidden',
    titleBarOverlay: coresDaBarra(cfg.tema),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });
  janela.webContents.session.setSpellCheckerLanguages(['pt-BR']);
  janela.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  janela.once('ready-to-show', () => janela.show());

  // Links externos abrem no navegador, nunca dentro do app.
  janela.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  janela.webContents.on('will-navigate', (e) => e.preventDefault());
}

// ---------- Comunicação com a interface ----------
function registrarCanais() {
  ipcMain.handle('dados:carregar', () => ({
    ...armazenamento.carregarTudo(),
    pasta: armazenamento.pasta,
    urlPasta: pathToFileURL(armazenamento.pasta).href
  }));
  ipcMain.handle('dados:salvar', (_e, colecao, item) => armazenamento.salvar(colecao, item));
  ipcMain.handle('dados:remover', (_e, colecao, id) => armazenamento.remover(colecao, id));
  ipcMain.handle('equipe:salvar', (_e, equipe) => armazenamento.salvarEquipe(equipe));

  ipcMain.handle('anexos:escolher', async (_e, registroId) => {
    const r = await dialog.showOpenDialog(janela, {
      title: 'Adicionar fotos ao diário',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }]
    });
    if (r.canceled) return [];
    return r.filePaths.map((f) => armazenamento.adicionarAnexo(registroId, f));
  });
  ipcMain.handle('anexos:remover', (_e, rel) => armazenamento.removerAnexo(rel));

  ipcMain.handle('config:ler', () => lerConfig());
  ipcMain.handle('config:salvar', (_e, mudancas) => {
    const permitido = {};
    for (const k of ['usuarioId', 'tema', 'ultimaVersaoVista']) if (k in mudancas) permitido[k] = mudancas[k];
    const cfg = salvarConfig(permitido);
    if ('tema' in permitido) {
      nativeTheme.themeSource = cfg.tema === 'claro' ? 'light' : 'dark';
      try { janela.setTitleBarOverlay(coresDaBarra(cfg.tema)); } catch {}
    }
    return cfg;
  });

  ipcMain.handle('pasta:escolher', async () => {
    const r = await dialog.showOpenDialog(janela, {
      title: 'Escolha a pasta compartilhada da equipe',
      properties: ['openDirectory', 'createDirectory']
    });
    if (r.canceled || !r.filePaths[0]) return null;
    const nova = path.resolve(r.filePaths[0]);
    const antiga = armazenamento.pasta;
    if (nova === antiga) return { pasta: nova, copiou: false };
    // Primeira pessoa a configurar: se a pasta nova está vazia, leva junto o que já existe aqui.
    const temDados = (p) => ['tarefas', 'diario', 'membros']
      .some((c) => { try { return fs.readdirSync(path.join(p, c)).some((n) => n.endsWith('.json')); } catch { return false; } });
    let copiou = false;
    if (!temDados(nova) && !fs.existsSync(path.join(nova, 'equipe.json')) && temDados(antiga)) {
      fs.cpSync(antiga, nova, { recursive: true, force: false, errorOnExist: false });
      copiou = true;
    }
    const cfg = salvarConfig({ pastaDados: nova });
    abrirArmazenamento(cfg.pastaDados);
    return { pasta: cfg.pastaDados, copiou };
  });
  ipcMain.handle('pasta:abrir', () => shell.openPath(armazenamento.pasta));

  ipcMain.handle('pdf:exportar', async (_e, html, nomeSugerido) => {
    const destino = await dialog.showSaveDialog(janela, {
      title: 'Salvar diário de bordo em PDF',
      defaultPath: path.join(app.getPath('documents'), nomeSugerido || 'Diario-de-bordo.pdf'),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (destino.canceled || !destino.filePath) return null;
    const tmp = path.join(os.tmpdir(), `superacao-diario-${Date.now()}.html`);
    fs.writeFileSync(tmp, html, 'utf8');
    const oculta = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
    try {
      await oculta.loadFile(tmp);
      const pdf = await oculta.webContents.printToPDF({
        pageSize: 'A4',
        printBackground: true,
        margins: { top: 0.6, bottom: 0.6, left: 0.6, right: 0.6 }
      });
      fs.writeFileSync(destino.filePath, pdf);
    } finally {
      oculta.destroy();
      fs.rmSync(tmp, { force: true });
    }
    shell.openPath(destino.filePath);
    return destino.filePath;
  });

  ipcMain.handle('app:info', () => {
    let novidades = {};
    try { novidades = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'novidades.json'), 'utf8')); } catch {}
    return { versao: app.getVersion(), novidades };
  });
}

app.on('second-instance', () => {
  if (janela) {
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  }
});

app.whenReady().then(() => {
  const cfg = lerConfig();
  nativeTheme.themeSource = cfg.tema === 'claro' ? 'light' : 'dark';
  abrirArmazenamento(cfg.pastaDados);
  registrarCanais();
  criarJanela();
  iniciarAtualizador(enviar);
});

app.on('window-all-closed', () => app.quit());
