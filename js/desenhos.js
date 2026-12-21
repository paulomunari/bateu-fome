import { normal } from './util.js';

// Desenho que aparece quando o produto não tem foto, escolhido pelo nome e depois pela categoria.
const REGRAS = [
  ['pizza', /pizza|esfiha|esfirra|calzone/],
  ['batata', /batata|fritas|mandioca frita|porcao|porcoes/],
  ['cachorro', /cachorro|hot ?dog|\bdogao/],
  ['burger', /^x[- ]|burg|lanche|sandu|\bmisto\b|bauru/],
  ['suco', /\bsucos?\b|vitamina|limonada|smoothie|caipi|drink/],
  ['cafe', /\bcafes?\b|cappuccino|capuccino|\bcha\b|chocolate quente/],
  ['cerveja', /cerveja|chopp?\b|\bipa\b|pilsen/],
  ['garrafa', /\bagua\b|garrafa|vinho|\b[12](,5)? ?(l|litros?)\b/],
  ['lata', /refri|coca|guarana|fanta|sprite|\blata\b|bebida|energetico/],
  ['tigela', /\bacai\b|sorvete|milk ?shake|gelato|salada de fruta/],
  ['pudim', /pudim|mousse|flan|sobremesa/],
  ['bolo', /\bbolos?\b|torta|brownie|brigadeiro|\bdoces?\b|cupcake/],
  ['salgado', /coxinha|salgad|pastel|pasteis|empada|kibe|quibe|pao de queijo|enroladinho/],
];

export function tipoDeComida(nome, categoria = '') {
  for (const texto of [normal(nome), normal(categoria)]) {
    const regra = REGRAS.find(([, r]) => r.test(texto));
    if (regra) return regra[0];
  }
  return 'prato';
}

const D = {
  burger: ['#ffe3b8', '<path d="M20 44c0-16 12-24 28-24s28 8 28 24z" fill="#e08a35"/><path d="M36 30h.1M48 26h.1M60 31h.1M54 36h.1M42 37h.1" stroke="#fff1d8" stroke-width="4" stroke-linecap="round"/><path d="M17 49c5-5 9 4 15 0s9 4 16 0 10 4 16 0 10 4 15 0v5H17z" fill="#5fa844"/><rect x="18" y="54" width="60" height="10" rx="5" fill="#70351c"/><path d="M24 54h48l-11 9z" fill="#ffc936"/><path d="M20 66h56v3a9 9 0 0 1-9 9H29a9 9 0 0 1-9-9z" fill="#e08a35"/>'],
  cachorro: ['#ffe9c9', '<rect x="14" y="36" width="68" height="30" rx="15" fill="#dd9445"/><rect x="9" y="41" width="78" height="15" rx="7.500" fill="#b5402a"/><path d="M18 48c5-7 9 7 15 0s10 7 15 0 10 7 15 0 10 7 15 0" fill="none" stroke="#ffcf3a" stroke-width="4" stroke-linecap="round"/><path d="M17 58h62a15 15 0 0 1-14 13H31a15 15 0 0 1-14-13z" fill="#eaa656"/>'],
  pizza: ['#ffe2cf', '<path d="M48 82 18 30q30-18 60 0z" fill="#ffcb4c"/><path d="M15 33q33-22 66 0l3-7q-36-24-72 0z" fill="#d07a31"/><circle cx="38" cy="39" r="6" fill="#c23b28"/><circle cx="58" cy="41" r="6" fill="#c23b28"/><circle cx="48" cy="58" r="6" fill="#c23b28"/><path d="m47 44 5 4M40 51l-3 4" stroke="#4d8c36" stroke-width="4" stroke-linecap="round"/>'],
  batata: ['#fff0c2', '<path d="M30 50V24h8v26M39 50V16h8v34M48 50V21h8v29M57 50V15h8v35" fill="#ffc936" stroke="#e8a51d" stroke-width="2"/><path d="M24 42q24 14 48 0l-6 40H30z" fill="#cf3a2b"/><circle cx="48" cy="64" r="8" fill="#fff" opacity=".9"/>'],
  suco: ['#ffe8c2', '<path d="m56 34 8-22 8 2" fill="none" stroke="#e2574a" stroke-width="4" stroke-linecap="round"/><path d="M28 28h40l-5 54H33z" fill="#fff"/><path d="M30 40h36l-4 39H34z" fill="#ffa02b"/><circle cx="31" cy="30" r="13" fill="#ff8a1f"/><circle cx="31" cy="30" r="9.500" fill="#ffc266"/><path d="M31 21v18M22 30h18" stroke="#ff8a1f" stroke-width="2"/>'],
  cafe: ['#f0e1d3', '<path d="M64 44h6a10 10 0 0 1 0 20h-7" fill="none" stroke="#fff" stroke-width="6"/><path d="M24 38h42v22a16 16 0 0 1-16 16H40a16 16 0 0 1-16-16z" fill="#fff"/><ellipse cx="45" cy="40" rx="18" ry="4" fill="#6b3d22"/><rect x="17" y="78" width="56" height="5" rx="2.500" fill="#c9ab90"/><path d="M38 31c-5-6 5-8 0-15M52 31c-5-6 5-8 0-15" fill="none" stroke="#b39377" stroke-width="3" stroke-linecap="round"/>'],
  cerveja: ['#fff0c9', '<path d="M62 42h8a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-8" fill="none" stroke="#e9b23a" stroke-width="6"/><path d="M26 34h38v42a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6z" fill="#f9b521"/><path d="M36 48v24M45 48v24M54 48v24" stroke="#fbd272" stroke-width="4" stroke-linecap="round"/><path d="M24 40a9 9 0 0 1 4-17 12 12 0 0 1 20-4 11 11 0 0 1 16 6 8 8 0 0 1 2 15z" fill="#fff"/>'],
  garrafa: ['#dcf0fb', '<rect x="41" y="11" width="14" height="9" rx="2" fill="#2b7fb8"/><path d="M42 20h12v9c0 5 8 7 8 16v34a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6V45c0-9 8-11 8-16z" fill="#8fd0f0"/><path d="M34 50h28v18H34z" fill="#fff"/><path d="M48 52c4 5 5 7 5 9a5 5 0 0 1-10 0c0-2 1-4 5-9z" fill="#2b7fb8"/>'],
  lata: ['#ffdcd8', '<path d="M32 22h32l4 7v44l-4 8H32l-4-8V29z" fill="#cf3030"/><path d="M28 60c14 0 26-8 40-22v13C56 63 42 70 28 71z" fill="#fff" opacity=".92"/><path d="M32 22h32l4 6H28zM28 74h40l-4 7H32z" fill="#c9ced3"/><path d="M44 20h9" stroke="#8d959c" stroke-width="3" stroke-linecap="round"/>'],
  tigela: ['#eadff7', '<circle cx="38" cy="38" r="13" fill="#6a2f80"/><circle cx="57" cy="37" r="14" fill="#80409a"/><circle cx="48" cy="27" r="12" fill="#75378d"/><circle cx="33" cy="33" r="5" fill="#e2394b"/><ellipse cx="62" cy="30" rx="7" ry="5" fill="#ffe08a"/><ellipse cx="50" cy="22" rx="7" ry="5" fill="#ffe08a"/><path d="M16 44h64c0 20-12 34-25 34H41C28 78 16 64 16 44z" fill="#fff"/><path d="M19 54h58" stroke="#c7a9dd" stroke-width="4"/>'],
  pudim: ['#ffedc6', '<ellipse cx="48" cy="73" rx="36" ry="8" fill="#fff"/><path d="m31 32-8 38q25 10 50 0l-8-38z" fill="#f7c451"/><path d="M31 32h34l4 17c-3 6-7 5-8 0-2 10-9 10-10 1-2 6-8 6-10 0-2 8-9 8-14-1z" fill="#8e431a"/><ellipse cx="48" cy="32" rx="17" ry="6" fill="#a9541f"/>'],
  bolo: ['#fde0e8', '<path d="M18 48 66 28q12 6 12 20v30H18z" fill="#8a4a2c"/><path d="M18 59h60v7H18z" fill="#ffe9ef"/><path d="M18 48 66 28q12 6 12 20z" fill="#f38ba7"/><path d="M18 48h60v5c-5 7-9 0-13 0-5 8-10 0-15 0-5 7-10 0-15 0-5 6-12 4-17 0z" fill="#f7a3ba"/><circle cx="56" cy="27" r="8" fill="#d42f42"/><path d="M57 20q1-8 8-9" fill="none" stroke="#4d8c36" stroke-width="3" stroke-linecap="round"/>'],
  salgado: ['#ffe8cc', '<path d="M36 20c3 14 19 24 19 40a20 18 0 0 1-40 0c0-16 18-26 21-40z" fill="#d98734"/><path d="M62 32c3 11 18 20 18 33a17 16 0 0 1-34 0c0-13 13-22 16-33z" fill="#eb9f4a"/><path d="M28 52h.1M36 62h.1M27 66h.1M60 56h.1M68 66h.1M58 70h.1" stroke="#ffd79c" stroke-width="4" stroke-linecap="round"/>'],
  prato: ['#e4f1dd', '<circle cx="48" cy="50" r="31" fill="#fff"/><circle cx="48" cy="50" r="23" fill="#eef1ec"/><path d="M30 48a18 16 0 0 1 25-14c-2 8-9 14-25 14z" fill="#fff" stroke="#d9ddd5" stroke-width="2"/><path d="M34 53q14-4 18 14-15 4-18-14z" fill="#7a3d22"/><path d="M56 38q14 5 12 20-14 2-14-8z" fill="#5fa844"/><circle cx="61" cy="59" r="6" fill="#e2483a"/>'],
};

export function desenho(nome, categoria) {
  const [fundo, formas] = D[tipoDeComida(nome, categoria)];
  return `<svg viewBox="0 0 96 96" preserveAspectRatio="xMidYMid meet" style="background:${fundo}" aria-hidden="true">${formas}</svg>`;
}
