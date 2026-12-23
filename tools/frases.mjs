// Lista as frases do painel para traduzir (i18n/en.json e i18n/es.json).
// Uso: node tools/frases.mjs            → mostra as que faltam em cada idioma
//      node tools/frases.mjs --todas    → mostra todas
// Lê os textos de dentro de strings e templates dos módulos do painel e do index.html.
import { readFileSync, existsSync } from 'node:fs';

const ARQS = ['js/ajuda.js', 'js/guia.js', 'js/editor.js', 'js/fotos.js', 'js/google.js', 'js/campos.js', 'js/icones.js', 'index.html'];
const LETRA = /[A-Za-zÀ-ú]{2}/;
const NUM = /\d+(?:[.,:]\d+)*/g;
const frases = new Set();

const limpa = s => s.replace(/\s+/g, ' ').trim();
function guarda(s) {
  s = limpa(s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));
  if (!LETRA.test(s) || !/[a-zà-ú]/.test(s)) return;
  if (/^[\w-]+$/.test(s) && !/[À-ú]/.test(s) && s.length < 4) return;
  if (/=>|\.js\b|^[.#]?[\w-]+\s*[:{(]|^(?:[\w-]+ )*[\w-]+=|^https?:|^\w+\(|[{};]$/.test(s)) return; // código, CSS, endereços
  if (/^[a-z]+(?:[A-Z][a-z]+)+$/.test(s)) return; // nomeDeVariavel
  if (/^[.#\[?&/:@)\]},<$_]|^[\w-]+\/[\w.+-]+$|^(?:aria|data)-|^(?:anyone|alert|auto|abrir|Bearer|reader|writer|user|drive|sheets?)$|trashed|appProperties/.test(s)) return; // seletores, tipos, termos de API
  frases.add(s.replace(NUM, '{n}') === s ? s : s);
}
// Texto de um pedaço de HTML: atributos que aparecem para a pessoa e o texto entre as tags.
function html(s) {
  for (const m of s.matchAll(/\b(?:title|aria-label|placeholder|alt)="([^"]*)"/g)) guarda(m[1]);
  for (const parte of s.replace(/<[^>]*>/g, '\u0000').split('\u0000')) guarda(parte);
}

for (const arq of ARQS) {
  let t = readFileSync(arq, 'utf8');
  if (arq.endsWith('.html')) {
    t = t.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+translate="no"[^>]*>[\s\S]*?<\/(?:a|div|span)>/g, '');
    html(t.slice(t.indexOf('<body')));
    continue;
  }
  t = t.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  // Strings e templates (os ${...} viram separadores).
  const re = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  for (const m of t.matchAll(re)) {
    let s = m[1] ?? m[2] ?? m[3];
    if (m[3] != null) {
      // tira ${...} com chaves aninhadas
      let out = '', d = 0;
      for (let i = 0; i < s.length; i++) {
        if (!d && s[i] === '$' && s[i + 1] === '{') { d = 1; i++; out += '\u0000'; continue; }
        if (d) { if (s[i] === '{') d++; else if (s[i] === '}') d--; continue; }
        out += s[i];
      }
      s = out;
    }
    s = s.replace(/\\n/g, ' ').replace(/\\(.)/g, '$1');
    if (s.includes('<')) html(s); else s.split('\u0000').forEach(guarda);
  }
}

const todas = [...frases].sort((a, b) => a.localeCompare(b, 'pt'));
if (process.argv.includes('--todas')) { console.log(JSON.stringify(todas, null, 1)); process.exit(0); }
for (const l of ['en', 'es']) {
  const d = existsSync(`i18n/${l}.json`) ? JSON.parse(readFileSync(`i18n/${l}.json`, 'utf8')) : {};
  const falta = todas.filter(s => !(s in d) && !(s.replace(NUM, '{n}') in d));
  console.log(`${l}: ${todas.length - falta.length} de ${todas.length} traduzidas`);
  if (process.argv.includes('--falta')) console.log(JSON.stringify(falta, null, 1));
}
