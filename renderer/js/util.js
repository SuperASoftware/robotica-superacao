// Funções pequenas usadas em todas as telas.
const U = {
  esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  id() {
    return crypto.randomUUID();
  },

  hoje() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  // "2026-12-02" -> Date no fuso local (sem pular um dia por causa do UTC)
  data(iso) {
    if (!iso) return null;
    const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
    return new Date(a, m - 1, d);
  },

  diasAte(iso) {
    const d = U.data(iso);
    if (!d) return null;
    return Math.round((d - U.data(U.hoje())) / 86400000);
  },

  dataCurta(iso) {
    const d = U.data(iso);
    return d ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '') : '';
  },

  dataLonga(iso) {
    const d = U.data(iso);
    return d ? d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  },

  prazoTexto(iso) {
    const n = U.diasAte(iso);
    if (n === null) return '';
    if (n === 0) return 'Vence hoje';
    if (n === 1) return 'Vence amanhã';
    if (n === -1) return 'Venceu ontem';
    if (n < 0) return `Atrasada ${-n} dias`;
    if (n <= 6) return `Vence em ${n} dias`;
    return U.dataCurta(iso);
  },

  quando(isoCompleto) {
    if (!isoCompleto) return '';
    const d = new Date(isoCompleto);
    const min = Math.round((Date.now() - d) / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return `há ${min} min`;
    if (min < 1440) return `há ${Math.round(min / 60)} h`;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  },

  iniciais(nome) {
    const p = String(nome || '?').trim().split(/\s+/);
    return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  },

  primeiroNome(nome) {
    return String(nome || '').trim().split(/\s+/)[0];
  },

  // Texto escuro ou claro sobre uma cor, para manter contraste.
  textoSobre(hex) {
    const h = String(hex || '#000').replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? '#14171F' : '#FFFFFF';
  },

  // Markdown simples e seguro: **negrito**, *itálico*, listas, títulos, links.
  markdown(texto) {
    const linhas = U.esc(texto || '').split(/\r?\n/);
    let html = '';
    let lista = null;
    const fecharLista = () => { if (lista) { html += `</${lista}>`; lista = null; } };
    const inline = (s) => s
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\b(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank">$1</a>');
    for (const linha of linhas) {
      let m;
      if ((m = linha.match(/^\s*[-*•]\s+(.*)/))) {
        if (lista !== 'ul') { fecharLista(); html += '<ul>'; lista = 'ul'; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = linha.match(/^\s*\d+[.)]\s+(.*)/))) {
        if (lista !== 'ol') { fecharLista(); html += '<ol>'; lista = 'ol'; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = linha.match(/^#{1,3}\s+(.*)/))) {
        fecharLista();
        html += `<h4>${inline(m[1])}</h4>`;
      } else if (linha.trim() === '') {
        fecharLista();
      } else {
        fecharLista();
        html += `<p>${inline(linha)}</p>`;
      }
    }
    fecharLista();
    return html;
  },

  // Itens de uma lista em texto ("- comprar parafusos") para virar tarefas.
  itensDeLista(texto) {
    return String(texto || '').split(/\r?\n/)
      .map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s+/, '').trim())
      .filter(Boolean);
  },

  normalizar(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  },

  contem(texto, busca) {
    return U.normalizar(texto).includes(U.normalizar(busca));
  },

  plural(n, um, varios) {
    return `${n} ${n === 1 ? um : varios}`;
  }
};
