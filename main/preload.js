const { contextBridge, ipcRenderer } = require('electron');

const ouvir = (canal) => (fn) => {
  const h = (_e, dados) => fn(dados);
  ipcRenderer.on(canal, h);
  return () => ipcRenderer.removeListener(canal, h);
};

contextBridge.exposeInMainWorld('api', {
  carregar: () => ipcRenderer.invoke('dados:carregar'),
  salvar: (colecao, item) => ipcRenderer.invoke('dados:salvar', colecao, item),
  remover: (colecao, id) => ipcRenderer.invoke('dados:remover', colecao, id),
  salvarEquipe: (equipe) => ipcRenderer.invoke('equipe:salvar', equipe),
  escolherAnexos: (registroId) => ipcRenderer.invoke('anexos:escolher', registroId),
  removerAnexo: (rel) => ipcRenderer.invoke('anexos:remover', rel),
  lerConfig: () => ipcRenderer.invoke('config:ler'),
  salvarConfig: (m) => ipcRenderer.invoke('config:salvar', m),
  escolherPasta: () => ipcRenderer.invoke('pasta:escolher'),
  abrirPasta: () => ipcRenderer.invoke('pasta:abrir'),
  exportarPdf: (html, nome) => ipcRenderer.invoke('pdf:exportar', html, nome),
  info: () => ipcRenderer.invoke('app:info'),
  estadoAtualizacao: () => ipcRenderer.invoke('atualizacao:estado'),
  verificarAtualizacao: () => ipcRenderer.invoke('atualizacao:verificar'),
  instalarAtualizacao: () => ipcRenderer.invoke('atualizacao:instalar'),
  aoMudarDados: ouvir('dados:mudou'),
  aoMudarAtualizacao: ouvir('atualizacao:estado'),
  plataforma: process.platform
});
