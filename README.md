# Superação Robótica

App para Windows da equipe de robótica **Superação**, com dois recursos:

- **Tarefas**: um quadro com as colunas A fazer, Em andamento, Em revisão e Concluída. Cada tarefa tem área, prioridade, prazo, responsáveis, checklist e comentários. Na visão **Distribuição** você arrasta tarefas até as pessoas, ou o app faz uma sugestão: cada tarefa vai para alguém daquela área que esteja com menos trabalho.
- **Diário de bordo**: cada encontro vira uma página numerada, com objetivo, o que foi feito, problemas, soluções, próximos passos, fotos e participantes. Os próximos passos viram tarefas com um clique. Dá para exportar o diário em PDF para mostrar aos juízes.

Também tem um painel com a contagem regressiva para a competição, a tela da equipe (com horas e tarefas de cada pessoa), tema claro e escuro, e a cor da equipe personalizável.

O app **se atualiza sozinho**, como o Harry Downloads: ele confere as releases deste repositório no GitHub ao abrir e depois a cada 3 horas, baixa a nova versão em segundo plano e instala quando você fecha o programa (ou na hora, pelo botão "Reiniciar e atualizar").

## Instalar

1. Baixe **Superacao-Robotica-Instalador-X.Y.Z.exe** na [última versão](../../releases/latest).
2. Abra o instalador. O app aparece no menu Iniciar e na área de trabalho.

> O instalador não tem assinatura digital, então o Windows pode mostrar "O Windows protegeu o computador". Clique em **Mais informações → Executar assim mesmo**.

## Usar com a equipe toda

Os dados ficam numa pasta, com um arquivo para cada tarefa, registro ou pessoa. Não precisa de servidor:

1. Uma pessoa cria uma pasta no **Google Drive, OneDrive ou Dropbox** (ex.: `Superação Robótica`) e compartilha com a equipe.
2. Cada pessoa instala o app de sincronização (Google Drive para computador, por exemplo) para a pasta aparecer no Explorador.
3. No app, em **Configurações → Pasta da equipe**, cada pessoa escolhe essa mesma pasta. Se a primeira pessoa já tinha dados, eles são copiados para a pasta.
4. Em **Configurações → Quem é você?**, cada um escolhe o próprio nome.

Quando alguém salva algo, os outros computadores recebem em segundos, assim que o Drive sincroniza.

## Publicar uma nova versão

1. Em `package.json`, aumente `"version"` (ex.: `1.0.0` → `1.1.0`).
2. Em `novidades.json`, escreva o que mudou nessa versão. O texto aparece para a equipe depois da atualização.
3. Envie para a branch `main`.

O GitHub Actions (`.github/workflows/release.yml`) roda os testes, gera o instalador e cria a release `v1.1.0`. Em até 3 horas, todos os apps instalados se atualizam sozinhos. Se a versão não mudou, nada é publicado.

O dono e o nome do repositório são preenchidos automaticamente na hora de publicar, então você não precisa editar o `publish` do `package.json`. O repositório precisa ser **público** para os apps conseguirem baixar as atualizações sem senha.

## Rodar no seu computador (para programar)

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```
npm install
npm start        # abre o app
npm test         # roda os testes
npm run dist     # gera o instalador em saida/
```

Para ver só a interface, abra `renderer/index.html` no navegador. Ela entra no **modo prévia**, com dados de exemplo e sem salvar nada.

## Como o código está organizado

| Pasta | O que tem |
| --- | --- |
| `main/` | Processo principal do Electron: janela, pasta de dados (`armazenamento.js`) e atualização automática (`atualizador.js`). |
| `renderer/` | Interface em HTML, CSS e JavaScript, sem framework. `js/telas/` tem uma tela por arquivo. |
| `ferramentas/notas.js` | Gera as notas da release a partir do `novidades.json`. |
| `test/` | Testes do armazenamento (`npm test`). |

Feito com [Electron](https://www.electronjs.org) e [electron-updater](https://www.electron.build/auto-update). Licença MIT.
