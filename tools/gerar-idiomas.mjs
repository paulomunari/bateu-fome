// Gera en/index.html e es/index.html a partir do index.html, com o HTML já traduzido para a busca.
// Uso: npm run idiomas. Falha se algum texto da página ficar sem tradução.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const BASE = 'https://paulomunari.com.br/bateu-fome/';
const CAB = {
  en: {
    lang: 'en', loc: 'en_US', outros: ['pt_BR', 'es_LA'],
    title: 'Bateu Fome | Free digital menu with WhatsApp ordering',
    desc: 'Create a digital menu for your snack bar, pizzeria or restaurant and get orders ready on WhatsApp. Free, with no monthly fee and no fee per order. Link and QR code to share.',
    og: 'Bateu Fome: free digital menu with WhatsApp ordering',
    alt: 'Bateu Fome dashboard with a snack bar menu on a phone',
    nome: 'Bateu Fome: digital menu with WhatsApp ordering',
    aviso: 'The dashboard is in English. The menu your customers see and the WhatsApp order message are in Portuguese.',
    recursos: ['Digital menu with photos, search and categories', 'Order ready on the store\'s WhatsApp', 'Delivery, store pickup and scheduled time', 'Pix copy-and-paste, card and cash with change', 'Free delivery above an amount', 'Link and QR code with a printable poster', 'Products kept in the store\'s own Google spreadsheet', 'No monthly fee and no fee per order'],
    so: 'Any (browser)',
  },
  es: {
    lang: 'es', loc: 'es_LA', outros: ['pt_BR', 'en_US'],
    title: 'Bateu Fome | Menú digital gratis con pedidos por WhatsApp',
    desc: 'Crea el menú digital de tu cafetería, pizzería o restaurante y recibe los pedidos listos en WhatsApp. Gratis, sin mensualidad y sin comisión por pedido. Enlace y código QR para compartir.',
    og: 'Bateu Fome: menú digital gratis con pedidos por WhatsApp',
    alt: 'Panel de Bateu Fome con el menú de una cafetería en el celular',
    nome: 'Bateu Fome: menú digital con pedidos por WhatsApp',
    aviso: 'El panel está en español. El menú que ven tus clientes y el mensaje del pedido por WhatsApp están en portugués.',
    recursos: ['Menú digital con fotos, búsqueda y categorías', 'Pedido listo en el WhatsApp de la tienda', 'Envío, retiro en la tienda y horario programado', 'Pix copia y pega, tarjeta y efectivo con cambio', 'Envío gratis a partir de un monto', 'Enlace y código QR con cartel para imprimir', 'Productos guardados en una hoja de cálculo de Google de la propia tienda', 'Sin mensualidad y sin comisión por pedido'],
    so: 'Cualquiera (navegador)',
  },
};

const src = readFileSync('index.html', 'utf8');
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const NUM = /\d+(?:[.,:]\d+)*/g;
// Iguais em todos os idiomas: nomes, endereços e a licença.
const MANTER = new Set(['paulomunari.com.br', 'contato@paulomunari.com.br', 'LinkedIn', 'English', 'Español', 'EN', 'ES', 'PT', 'PolyForm Internal Use 1.0.0', 'cookies']);

for (const [l, c] of Object.entries(CAB)) {
  const D = JSON.parse(readFileSync(`i18n/${l}.json`, 'utf8'));
  const tr = s => {
    const n = s.replace(/\s+/g, ' ').trim();
    if (MANTER.has(n)) return n;
    if (D[n] != null) return D[n];
    const nums = []; const k = n.replace(NUM, x => (nums.push(x), '{n}'));
    if (D[k] != null) { let i = 0; return D[k].replace(/\{n\}/g, () => nums[i++] ?? ''); }
    return null;
  };
  const falta = new Set();
  const url = BASE + l + '/';
  let h = src;
  const troca = (de, para) => { if (!h.includes(de)) throw new Error(`[${l}] não achei: ${de.slice(0, 80)}`); h = h.split(de).join(para); };

  // Cabeça
  troca('<html lang="pt-BR">', `<html lang="${c.lang}">`);
  troca('relatar/?projeto=bateu-fome&amp;lang=pt', `relatar/?projeto=bateu-fome&amp;lang=${l}`);
  troca('<meta charset="utf-8">', `<meta charset="utf-8">\n<base href="../">`);
  troca('<title>Bateu Fome | Cardápio digital grátis com pedido pelo WhatsApp</title>', `<title>${c.title}</title>`);
  const descPt = src.match(/<meta name="description" content="([^"]*)">/)[1];
  const ogPt = src.match(/<meta property="og:title" content="([^"]*)">/)[1];
  const altPt = src.match(/<meta property="og:image:alt" content="([^"]*)">/)[1];
  troca(`content="${descPt}"`, `content="${attr(c.desc)}"`);
  troca(`content="${ogPt}"`, `content="${attr(c.og)}"`);
  troca(`content="${altPt}"`, `content="${attr(c.alt)}"`);
  troca(`<link rel="canonical" href="${BASE}">`, `<link rel="canonical" href="${url}">`);
  troca(`<meta property="og:url" content="${BASE}">`, `<meta property="og:url" content="${url}">`);
  troca('<meta property="og:locale" content="pt_BR">\n<meta property="og:locale:alternate" content="en_US">\n<meta property="og:locale:alternate" content="es_LA">',
    `<meta property="og:locale" content="${c.loc}">\n` + c.outros.map(o => `<meta property="og:locale:alternate" content="${o}">`).join('\n'));

  // Dados estruturados
  const ld = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const g = JSON.parse(ld[1]);
  for (const n of g['@graph']) {
    if (n['@type'] === 'WebPage') Object.assign(n, { '@id': url + '#pagina', url, name: c.title, description: c.desc, inLanguage: c.lang, about: { '@id': BASE + '#app' } });
    if (n['@type'] === 'WebApplication') Object.assign(n, { alternateName: c.nome, description: c.desc, featureList: c.recursos, operatingSystem: c.so });
  }
  h = h.replace(ld[0], `<script type="application/ld+json">${JSON.stringify(g)}</script>`);
  JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); // confere

  // Corpo: textos e atributos visíveis, fora de scripts e do que é translate="no"
  const ini = h.indexOf('<body>'), fim = h.lastIndexOf('</body>');
  let corpo = h.slice(ini, fim);
  const pedacos = corpo.split(/(<script[\s\S]*?<\/script>|<[^>]+translate="no"[^>]*>[\s\S]*?<\/(?:a|div)>)/);
  corpo = pedacos.map((p, i) => {
    if (i % 2) return p;
    p = p.replace(/\b(title|aria-label|placeholder|alt)="([^"]*)"/g, (m, a, v) => {
      if (!/[A-Za-zÀ-ú]{2}/.test(v)) return m;
      const t = tr(v); if (t == null) { falta.add(v); return m; }
      return `${a}="${attr(t)}"`;
    });
    return p.replace(/>([^<]+)</g, (m, txt) => {
      const n = txt.replace(/&nbsp;/g, ' ').trim();
      if (!/[A-Za-zÀ-ú]{2}/.test(n)) return m;
      const t = tr(n); if (t == null) { falta.add(n); return m; }
      return '>' + txt.replace(txt.trim(), t) + '<';
    });
  }).join('');
  // Aviso honesto: o cardápio do cliente fica em português.
  corpo = corpo.replace('<div id="app"></div>', `<p class="aviso-idioma" data-nosnippet>${c.aviso}</p>\n<div id="app"></div>`);
  h = h.slice(0, ini) + corpo + h.slice(fim);

  if (falta.size) throw new Error(`[${l}] sem tradução:\n- ` + [...falta].join('\n- '));
  mkdirSync(l, { recursive: true });
  writeFileSync(`${l}/index.html`, h);
  console.log(`${l}/index.html pronto`);
}
