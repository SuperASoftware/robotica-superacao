// Atualização automática pelas Releases do GitHub (mesma ideia do Harry Downloads):
// confere ao abrir e depois a cada 3 horas, baixa em segundo plano e instala
// ao fechar o programa — ou na hora, se a pessoa clicar em "Reiniciar e atualizar".

const { app, ipcMain } = require('electron');

const TRES_HORAS = 3 * 60 * 60 * 1000;

function iniciarAtualizador(enviar) {
  let estado = { fase: 'parado', versaoAtual: app.getVersion() };
  const publicar = (mudancas) => {
    estado = { ...estado, ...mudancas };
    enviar('atualizacao:estado', estado);
  };

  ipcMain.handle('atualizacao:estado', () => estado);

  if (!app.isPackaged) {
    publicar({ fase: 'desenvolvimento' });
    ipcMain.handle('atualizacao:verificar', () => estado);
    ipcMain.handle('atualizacao:instalar', () => false);
    return;
  }

  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => publicar({ fase: 'verificando', erro: null }));
  autoUpdater.on('update-not-available', () => publicar({ fase: 'em-dia', verificadoEm: new Date().toISOString() }));
  autoUpdater.on('update-available', (info) => publicar({ fase: 'baixando', novaVersao: info.version, progresso: 0 }));
  autoUpdater.on('download-progress', (p) => publicar({ fase: 'baixando', progresso: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', (info) => {
    const notas = Array.isArray(info.releaseNotes)
      ? info.releaseNotes.map((n) => n.note).join('\n')
      : info.releaseNotes || '';
    publicar({ fase: 'pronta', novaVersao: info.version, notas });
  });
  autoUpdater.on('error', (e) => publicar({ fase: 'erro', erro: String(e && e.message ? e.message : e).slice(0, 300) }));

  const verificar = () => autoUpdater.checkForUpdates().catch(() => {});

  ipcMain.handle('atualizacao:verificar', async () => {
    await verificar();
    return estado;
  });
  ipcMain.handle('atualizacao:instalar', () => {
    if (estado.fase !== 'pronta') return false;
    setImmediate(() => autoUpdater.quitAndInstall(false, true));
    return true;
  });

  setTimeout(verificar, 8000);
  setInterval(verificar, TRES_HORAS);
}

module.exports = { iniciarAtualizador };
