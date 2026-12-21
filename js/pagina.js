// Partes do site em volta do painel: tema, menu, idioma e aviso de cookies.
import { LANG, RAIZ, urlIdioma, traduzirPagina } from './i18n.js';

const $ = s => document.querySelector(s);
const raiz = document.documentElement;

// Endereço antigo com ?lang=: vai para a pasta do idioma.
const pedido = new URLSearchParams(location.search).get('lang');
if ((pedido === 'en' || pedido === 'es') && pedido !== LANG) location.replace(urlIdioma(pedido));

traduzirPagina();

// Tema claro/escuro, guardado como no resto do site.
const corTema = () => { $('meta[name=theme-color]').content = raiz.dataset.tema === 'escuro' ? '#161514' : '#fafafa'; };
corTema();
$('#bTema').onclick = () => {
  const t = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
  raiz.dataset.tema = t; corTema();
  try { localStorage.setItem('tema', t); } catch { /* navegador sem espaço */ }
};

// Menu: fecha ao escolher um item ou ao tocar fora.
const menu = a => { $('#menu').hidden = !a; $('#bMenu').setAttribute('aria-expanded', a); };
$('#bMenu').onclick = e => { e.stopPropagation(); menu($('#menu').hidden); };
addEventListener('pointerdown', e => { if (!e.target.closest('#menu, #bMenu')) menu(false); });
$('#menu').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

// Links que precisam sair da pasta do idioma.
document.querySelectorAll('a[href^="?l="]').forEach(a => { a.href = RAIZ + a.getAttribute('href'); });
document.querySelectorAll('[data-termos]').forEach(a => { a.href = RAIZ + 'termos.html' + (LANG === 'pt' ? '' : '#' + LANG); });
document.querySelectorAll('a[href="LICENSE.md"]').forEach(a => { a.href = RAIZ + 'LICENSE.md'; });
document.querySelector('.titulo').href = urlIdioma(LANG);

// Seletor de idioma, com setas do teclado.
const idiomas = [...document.querySelectorAll('.idiomas a')];
idiomas.forEach((a, i) => {
  a.setAttribute('aria-checked', a.dataset.lang === LANG);
  a.tabIndex = a.dataset.lang === LANG ? 0 : -1;
  a.href = urlIdioma(a.dataset.lang);
  a.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); idiomas[(i + d + idiomas.length) % idiomas.length].focus(); }
  });
});

// Sugestão discreta de idioma pela língua do navegador (nunca redireciona).
try {
  const nav = (navigator.language || '').slice(0, 2), quer = { en: 'en', es: 'es', pt: 'pt' }[nav];
  if (quer && quer !== LANG && !localStorage.getItem('idiomaVisto')) {
    const TX = { en: ['Bateu Fome is also in English.', 'Use English'], es: ['Bateu Fome también está en español.', 'Usar español'], pt: ['O Bateu Fome também está em português.', 'Usar português'] }[quer];
    const s = $('#sugereIdioma'), a = s.querySelector('a');
    s.querySelector('span').textContent = TX[0];
    a.textContent = TX[1]; a.href = urlIdioma(quer);
    const visto = () => { try { localStorage.setItem('idiomaVisto', '1'); } catch { /* sem espaço */ } };
    a.addEventListener('click', visto);
    s.querySelector('button').addEventListener('click', () => { visto(); s.hidden = true; });
    s.hidden = false;
    setTimeout(() => { s.hidden = true; }, 12000);
  }
} catch { /* navegador sem localStorage */ }

// Aviso de cookies (LGPD): só na primeira visita; o link "cookies" do rodapé reabre.
const lgpd = $('#avisoLgpd');
const consentir = v => {
  try { localStorage.setItem('consentimento', v); } catch { /* sem espaço */ }
  window.gtag?.('consent', 'update', { analytics_storage: v === 'sim' ? 'granted' : 'denied' });
  lgpd.hidden = true;
};
$('#lgpdSim').onclick = () => consentir('sim');
$('#lgpdNao').onclick = () => consentir('nao');
$('#abreCookies').onclick = e => { e.preventDefault(); lgpd.hidden = false; };
let escolheu = null; try { escolheu = localStorage.getItem('consentimento'); } catch { /* sem localStorage */ }
if (!escolheu) lgpd.hidden = false;

/** Evento do Analytics (só sai se a pessoa aceitou). */
export function evento(nome, dados = {}) { try { window.gtag?.('event', nome, dados); } catch { /* sem Analytics */ } }
