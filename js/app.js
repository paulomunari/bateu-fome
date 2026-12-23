let refazer;
// Ícones nítidos: com a largura ímpar, o centro cai em meio pixel e o desenho borra. Deixa a largura sempre par.
const parear = () => { document.body.style.paddingRight = ''; document.body.style.paddingRight = document.documentElement.clientWidth % 2 + 'px'; };
// Também na altura: encaixa cada ícone no pixel inteiro (o texto acima deixa frações).
let agendado = 0;
const encaixar = () => {
  if (agendado) return;
  agendado = requestAnimationFrame(() => {
    agendado = 0;
    const d = devicePixelRatio || 1;
    // Escala do Windows (125%, 150%): borda de 1 px cai entre pixels e borra. Usa um pixel inteiro da tela.
    document.documentElement.style.setProperty('--fino', Math.max(1, Math.round(d)) / d + 'px');
    // Só os ícones: caixas e bordas o navegador já alinha ao pixel; mexer nelas é que borrava.
    const grupos = [document.querySelectorAll('svg.ic, .opcoes svg, .qtd svg, dialog .x svg, .seta-cat svg')];
    for (const g of grupos) for (const s of g) s.style.translate = '';
    for (const g of grupos) {
      const medidas = [...g].map(s => [s, s.getBoundingClientRect()]);
      for (const [s, r] of medidas) {
        if (!r.width) continue;
        const dx = Math.round(r.x * d) / d - r.x, dy = Math.round(r.y * d) / d - r.y;
        if (Math.abs(dx) > .01 || Math.abs(dy) > .01) s.style.translate = `${dx}px ${dy}px`;
      }
    }
  });
};
new ResizeObserver(() => { parear(); encaixar(); }).observe(document.documentElement); // pega também a barra de rolagem que aparece depois
new MutationObserver(encaixar).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'class'] });
document.fonts?.ready.then(encaixar);
for (const ev of ['animationend', 'transitionend', 'toggle', 'scroll']) addEventListener(ev, encaixar, true); // janelas que entram animadas e rolagem dentro delas
const q = new URLSearchParams(location.search), app = document.getElementById('app');

// O cliente não baixa o guia, e a planilha começa a ser lida enquanto o resto carrega.
if (q.has('l')) {
  const id = q.get('l');
  // "previa": o celular do guia mostra o cardápio de verdade, com os dados ainda não publicados.
  const previa = () => { try { return JSON.parse(localStorage.getItem('previaCardapio')); } catch { return null; } };
  const leitura = id === 'previa' ? Promise.resolve(previa()) : import('./planilha.js').then(m => m.buscar(id));
  if (id === 'previa') document.documentElement.classList.add('previa-doc');
  if (id === 'previa') addEventListener('storage', e => {
    if (e.key !== 'previaCardapio') return;
    // Refaz no lugar, sem recarregar a página: o celular não pisca a cada letra.
    clearTimeout(refazer);
    refazer = setTimeout(async () => {
      const y = scrollY, m = await import('./cardapio.js');
      await m.abrirCardapio(app, id, q.has('teste'), Promise.resolve(previa()));
      scrollTo(0, y);
    }, 250);
  });
  // Na prévia, o mouse arrasta a tela como um dedo no celular (página, janelas e fila de categorias).
  if (id === 'previa') {
    let arr = null;
    const raiz = document.documentElement;
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button || e.target.closest('input, textarea, select')) return;
      const fila = e.target.closest('.abas-cat, #trs, .rolar'), caixa = e.target.closest('dialog');
      arr = { x: e.clientX, y: e.clientY, fila, caixa, sx: fila?.scrollLeft ?? 0, sy: caixa ? caixa.scrollTop : scrollY, moveu: false };
    });
    addEventListener('pointermove', e => {
      if (!arr) return;
      const dx = e.clientX - arr.x, dy = e.clientY - arr.y;
      if (!arr.moveu && Math.hypot(dx, dy) < 6) return;
      arr.moveu = true; raiz.classList.add('arrastando');
      if (arr.fila && Math.abs(dx) > Math.abs(dy)) arr.fila.scrollLeft = arr.sx - dx;
      else if (arr.caixa) arr.caixa.scrollTop = arr.sy - dy;
      else scrollTo({ top: arr.sy - dy, behavior: 'instant' });
    });
    addEventListener('pointerup', () => {
      // Arrastou: o clique que vem junto não abre produto nem troca de categoria.
      if (arr?.moveu) addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
      arr = null; raiz.classList.remove('arrastando');
    });
  }
  leitura.catch(() => {}); // quem trata o erro é o cardápio
  import('./cardapio.js').then(m => m.abrirCardapio(app, id, q.has('teste'), leitura));
} else import('./pagina.js') // o idioma carrega antes do painel, e a ajuda antes de o guia gravar o rascunho
  .then(() => Promise.all([import('./guia.js'), import('./ajuda.js').catch(() => {})])).then(([m]) => m.abrirGuia(app));
