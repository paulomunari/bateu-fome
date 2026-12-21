// Idiomas do painel: o texto em português é a chave. i18n/en.json e i18n/es.json trazem a tradução
// de cada frase, com {n} no lugar dos números. Cada idioma tem a sua pasta (/en/, /es/), com o HTML
// já traduzido para a busca. O cardápio que o cliente abre (?l=) fica em português.
export const IDIOMAS = ['pt', 'en', 'es'];
const pasta = (globalThis.location?.pathname ?? '').match(/\/(en|es)\/(?:index\.html)?$/)?.[1];
export const LANG = pasta ?? 'pt';
export const LOC = { pt: 'pt-BR', en: 'en-US', es: 'es-419' }[LANG];
/** Raiz do app, sem a pasta do idioma (os links de cardápio e os arquivos ficam lá). */
export const RAIZ = globalThis.document ? new URL(pasta ? '../' : './', location.href).href.replace(/[?#].*$/, '') : '';

let D = {};
const falta = new Set();
const depura = new URLSearchParams(globalThis.location?.search ?? '').has('i18n');
if (LANG !== 'pt' && globalThis.document) {
  try { D = await (await fetch(`${RAIZ}i18n/${LANG}.json`)).json(); } catch { D = {}; }
}
if (depura) globalThis.__falta = falta;

const NUM = /\d+(?:[.,:]\d+)*/g;
// Frases com nome de produto ou outro texto da loja: a chave tem {0} no lugar ("Editar {0}").
let moldes = null;
function molde(n) {
  moldes ??= Object.keys(D).filter(k => k.includes('{0}')).map(k => [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{0\}/g, '(.+)') + '$'), D[k]]);
  for (const [re, tr] of moldes) { const m = n.match(re); if (m) return tr.replace(/\{0\}/g, m[1]); }
  return null;
}
const LETRA = /[A-Za-zÀ-ú]{2}/;

/** Traduz uma frase. Mantém os espaços das pontas e os números do texto original. */
export function t(s) {
  if (LANG === 'pt' || s == null) return s;
  s = String(s);
  const n = s.replace(/\s+/g, ' ').trim();
  if (!n || !LETRA.test(n)) return s;
  let v = D[n];
  if (v == null) {
    const nums = [];
    const k = n.replace(NUM, x => (nums.push(x), '{n}'));
    v = D[k];
    if (v == null) v = molde(n);
    if (v == null) { if (depura) falta.add(k); return s; }
    if (!v.includes('{n}')) nums.length = 0;
    let i = 0; v = v.replace(/\{n\}/g, () => nums[i++] ?? '');
  }
  const ini = s.match(/^\s*/)[0], fim = s.match(/\s*$/)[0];
  return ini + v + fim;
}

/** Frase com partes variáveis que não são números: f('Abrir {0}', nome). */
export function f(modelo, ...a) {
  const v = LANG === 'pt' ? modelo : (D[modelo] ?? modelo);
  return v.replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');
}

/** Endereço do painel em outro idioma (mantém o #). */
export function urlIdioma(l) {
  return RAIZ + (l === 'pt' ? '' : l + '/') + (globalThis.location?.hash ?? '');
}

// Tradução automática da página: textos e atributos, inclusive o que o painel desenhar depois.
const ATRS = ['title', 'aria-label', 'placeholder', 'alt'];
const pula = el => el.closest('script,style,[translate="no"],iframe');
function textoNo(no) {
  const p = no.parentElement;
  if (!p || pula(p)) return;
  const v = t(no.nodeValue);
  if (v !== no.nodeValue) no.nodeValue = v;
}
function elemento(el) {
  if (el.nodeType !== 1 || pula(el)) return;
  for (const a of ATRS) { const o = el.getAttribute(a); if (o) { const v = t(o); if (v !== o) el.setAttribute(a, v); } }
}
function arvore(raiz) {
  if (raiz.nodeType === 3) return textoNo(raiz);
  if (raiz.nodeType !== 1) return;
  elemento(raiz);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let no = w.nextNode(); no; no = w.nextNode()) no.nodeType === 3 ? textoNo(no) : elemento(no);
}

/** Liga a tradução da página (só no painel; o cardápio da loja fica em português). */
export function traduzirPagina() {
  if (LANG === 'pt' || !globalThis.document) return;
  arvore(document.body);
  new MutationObserver(lista => {
    for (const r of lista) {
      if (r.type === 'characterData') textoNo(r.target);
      else if (r.type === 'attributes') elemento(r.target);
      else r.addedNodes.forEach(arvore);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRS });
  const cf = window.confirm, pr = window.prompt, al = window.alert;
  window.confirm = m => cf(t(m)); window.prompt = (m, d) => pr(t(m), d); window.alert = m => al(t(m));
}
