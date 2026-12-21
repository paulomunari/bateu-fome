import { reais, totalItem, textoPedido, linkWhatsApp, normal, casaBusca, taxaDoPedido, horariosRetirada, sugestoesTroco, erroTroco, pixCopiaECola, lerPreco, precoTexto, CORES } from './util.js';
import { buscar } from './planilha.js';
import { esc, guardar, ler } from './dom.js';
import { desenho } from './desenhos.js';
import { dinheiro } from './campos.js';
import { situacao } from './horario.js';

// O desenho fica por baixo: se a foto não abrir, é ele que aparece.
export const foto = p => `<span class="foto">${desenho(p.nome, p.categoria)}${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span>`;
export const soltarFotosQuebradas = el => el.querySelectorAll('.foto img, .fundo > img').forEach(i => { i.onerror = () => i.remove(); });
const textoTaxa = loja => loja.taxa === null ? 'Entrega a combinar' : loja.taxa === 0 ? 'Entrega grátis' : `Entrega ${reais(loja.taxa)}`;
const textoGratis = loja => loja.taxa && loja.gratisAcima ? `Grátis acima de ${reais(loja.gratisAcima)}` : '';
let ouvintes;
// Ícones em SVG (emoji vira quadrado no Windows).
const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONES = {
  e: svg('<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h7M3.5 17V9h7l3 5h2M14 9h3l3 5v3"/>'),
  r: svg('<path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 20v-6h6v6M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3"/>'),
  Pix: svg('<path d="M12 2.5l4 4-4 4-4-4zM12 13.5l4 4-4 4-4-4zM2.5 12l4-4 4 4-4 4zM13.5 12l4-4 4 4-4 4z"/>'),
  'Cartão': svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>'),
  Dinheiro: svg('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
}; // refazer a prévia não acumula ouvintes na janela

// Pedido só com a loja ligada no painel e dentro do horário. O link de teste sempre pode.
export const podePedir = (loja, teste) => teste || (loja.aberta && situacao(loja.horario)?.aberta !== false);

// Abas de categoria: com mouse, a roda e as setas levam para os lados.
export function ligarAbas(nav) {
  const fila = nav.querySelector('.abas-cat'), [ant, prox] = nav.querySelectorAll('.seta-cat');
  if (!fila) return;
  const atualizar = () => {
    ant.hidden = fila.scrollLeft < 4;
    prox.hidden = fila.scrollLeft + fila.clientWidth >= fila.scrollWidth - 4;
  };
  fila.addEventListener('scroll', atualizar, { passive: true });
  fila.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && fila.scrollWidth > fila.clientWidth) { e.preventDefault(); fila.scrollLeft += e.deltaY; } }, { passive: false });
  ant.onclick = () => fila.scrollBy({ left: -fila.clientWidth * .7, behavior: 'smooth' });
  prox.onclick = () => fila.scrollBy({ left: fila.clientWidth * .7, behavior: 'smooth' });
  new ResizeObserver(atualizar).observe(fila);
  atualizar();
}

// Parte visível do cardápio, usada também na prévia do guia.
export function miolo({ loja, produtos }, teste = false) {
  const agora = situacao(loja.horario), pode = podePedir(loja, teste);
  const cats = [...new Set(produtos.map(p => p.categoria))];
  const cartao = (p, n) => `
    <button class="prod" data-n="${n}" ${p.disponivel && pode ? '' : 'disabled'}>
      <span class="info"><span class="n">${esc(p.nome)}</span><span class="dica">${esc(p.descricao)}</span><span class="p">${p.disponivel ? precoTexto(p) : 'Esgotado'}</span></span>${foto(p)}
      ${p.disponivel && pode ? '<span class="mais" aria-hidden="true">+</span>' : ''}
    </button>`;
  return `<header class="capa"><div class="fundo${loja.capa ? '' : ' sem-foto'}">${loja.capa ? `<img src="${esc(loja.capa)}" alt="" referrerpolicy="no-referrer">` : ''}</div><span class="marca" aria-hidden="true">${esc([...loja.nome][0]?.toUpperCase())}</span><h1>${esc(loja.nome)}</h1>
      <p class="selos"><span class="estado ${loja.aberta && agora?.aberta !== false ? 'sim' : ''}">${!loja.aberta ? 'Fechada agora' : agora ? agora.texto : 'Recebendo pedidos'}</span><span class="info">${loja.horario ? `<span>${esc(loja.horario)}</span> · ` : ''}<span>${textoTaxa(loja)}</span></span>${textoGratis(loja) ? `<span class="gratis">${textoGratis(loja)}</span>` : ''}</p></header>
    <nav class="cats" aria-label="Categorias">${produtos.length >= 8 ? '<div class="procura"><input id="busca" type="search" placeholder="Buscar no cardápio" aria-label="Buscar no cardápio"></div>' : ''}<div class="trilho"><button type="button" class="seta-cat ant" aria-label="Categorias anteriores" hidden><span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></span></button><div class="abas-cat">${cats.map((c, i) => `<a href="#c${i}">${esc(c)}</a>`).join('')}</div><button type="button" class="seta-cat prox" aria-label="Mais categorias" hidden><span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></button></div></nav>
    <main class="lista">
      ${produtos.length >= 8 ? '<p id="nada" role="status" hidden>Nenhum produto com esse nome.</p>' : ''}
      ${cats.map((c, i) => `<section id="c${i}"><h2>${esc(c)}</h2><div class="grade">${produtos.map((p, n) => p.categoria === c ? cartao(p, n) : '').join('')}</div></section>`).join('')}
    </main>`;
}

// Buscadores: título, descrição e dados estruturados vindos do próprio cardápio.
function indexar(loja, produtos) {
  const cats = [...new Set(produtos.map(p => p.categoria))];
  const meta = (attr, nome, valor) => {
    let m = document.head.querySelector(`meta[${attr}="${nome}"]`);
    if (!m) { m = document.createElement('meta'); m.setAttribute(attr, nome); document.head.append(m); }
    m.content = valor;
  };
  // Até 160 letras, sem cortar palavra: tira produtos do fim até caber.
  let desc, n = 5;
  do desc = `Cardápio de ${loja.nome}: ${cats.slice(0, 5).join(', ')}.${n ? ` ${produtos.slice(0, n).map(p => p.nome).join(', ')} e mais.` : ''} Peça pelo WhatsApp.`;
  while (desc.length > 160 && n-- > 0);
  meta('name', 'description', desc);
  meta('property', 'og:title', document.title);
  meta('property', 'og:description', desc);
  meta('name', 'robots', 'index, follow');
  // A página é da loja: tira as marcações do Bateu Fome (idiomas, dados estruturados e imagem).
  document.head.querySelectorAll('link[rel=alternate], script[type="application/ld+json"], meta[property^="og:image"], meta[name^="twitter:"], meta[property="og:locale:alternate"]').forEach(e => e.remove());
  const url = location.origin + location.pathname + '?l=' + new URLSearchParams(location.search).get('l');
  let c = document.head.querySelector('link[rel=canonical]');
  if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.append(c); }
  c.href = url;
  meta('property', 'og:url', url);
  meta('property', 'og:site_name', loja.nome);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Restaurant', name: loja.nome, url,
    ...(loja.horario ? { openingHours: loja.horario } : {}), ...(loja.capa ? { image: loja.capa } : {}),
    hasMenu: { '@type': 'Menu', hasMenuSection: cats.map(cat => ({ '@type': 'MenuSection', name: cat,
      hasMenuItem: produtos.filter(p => p.categoria === cat).map(p => ({ '@type': 'MenuItem', name: p.nome, ...(p.descricao ? { description: p.descricao } : {}),
        offers: { '@type': 'Offer', price: (p.preco / 100).toFixed(2), priceCurrency: 'BRL', availability: 'https://schema.org/' + (p.disponivel ? 'InStock' : 'OutOfStock') } })) })) },
  };
  let s = document.getElementById('ld-cardapio');
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-cardapio'; document.head.append(s); }
  s.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
}

export async function abrirCardapio(app, id, teste, leitura = buscar(id)) {
  ouvintes?.abort(); ouvintes = new AbortController();
  if (!app.querySelector('.lista')) app.innerHTML = `<p class="centro" role="status">Abrindo o cardápio…</p><div class="vulto" aria-hidden="true">${'<i></i>'.repeat(5)}</div>`;
  const chave = 'cardapio:' + id;
  let dados, copia = false;
  try {
    dados = await leitura;
    if (dados.loja?.whatsapp && dados.produtos.length) guardar(chave, dados);
  } catch { dados = ler(chave); copia = true; }
  if (!dados?.loja || (!dados.loja.whatsapp && id !== 'previa') || !dados.produtos.length) { // a prévia aparece antes de o número ser preenchido
    app.innerHTML = '<div class="centro"><h1>Cardápio indisponível</h1><p>Não consegui abrir este cardápio agora. Confira sua internet ou fale com a loja.</p><button class="bt" id="de-novo">Tentar de novo</button></div>';
    app.querySelector('#de-novo').onclick = () => location.reload();
    return;
  }

  const { loja, produtos } = dados, itens = [], exemplo = id === 'exemplo' || id === 'previa', previa = id === 'previa';
  // O pedido sobrevive a recarregar a página. Refaz com os dados atuais: o que mudou de preço ou acabou não volta errado.
  const sacola = 'sacola:' + id;
  const guardarSacola = () => { try { sessionStorage.setItem(sacola, JSON.stringify(itens)); } catch { /* bloqueado */ } };
  try {
    for (const i of JSON.parse(sessionStorage.getItem(sacola)) ?? []) {
      const p = produtos.find(x => x.nome === i.nome && x.disponivel), t = p?.tamanhos?.find(x => x.nome === i.tamanho);
      const ad = i.adicionais.map(a => p?.adicionais.find(x => x.nome === a.nome));
      if (!p || !podePedir(loja, teste) || ad.includes(undefined) || (p.tamanhos?.length ? !t : i.tamanho)) continue;
      itens.push({ ...i, preco: t ? t.preco : p.preco, adicionais: ad });
    }
  } catch { /* nada guardado */ }
  const cliente = { entrega: true, nome: '', endereco: '', pagamento: 'Pix', ...ler('cliente'), troco: '' };
  const taxa = textoTaxa(loja);
  const subtotal = () => itens.reduce((s, i) => s + totalItem(i), 0);
  document.title = `${loja.nome} | Cardápio e pedido pelo WhatsApp`;
  if (!exemplo) indexar(loja, produtos);
  else { // exemplo e prévia: fora da busca e sem as marcações do Bateu Fome
    document.head.querySelectorAll('link[rel=alternate], link[rel=canonical], script[type="application/ld+json"]').forEach(e => e.remove());
    document.head.querySelector('meta[name=robots]')?.setAttribute('content', 'noindex');
  }

  app.classList.add('loja');
  app.style.setProperty('--cor', CORES[loja.cor] ?? CORES.Vermelho);
  document.querySelector('meta[name=theme-color]').content = CORES[loja.cor] ?? CORES.Vermelho;
  app.innerHTML = `
    ${(teste || exemplo) && !previa ? `<div class="faixa">${exemplo ? 'Cardápio de exemplo: nenhum pedido é enviado.' : 'Modo de teste: o pedido vai marcado como teste.'}</div>` : ''}
    ${copia ? '<div class="faixa">Sem conexão com a planilha. Este é o último cardápio salvo, e os preços podem ter mudado.</div>' : ''}
    ${podePedir(loja, teste) ? '' : `<div class="faixa fechada"><b>${!loja.aberta ? 'Loja fechada agora' : esc(situacao(loja.horario).texto)}.</b> Dá para ver o cardápio, mas os pedidos só abrem no horário.</div>`}
    ${miolo(dados, teste)}
    <div class="barra" hidden><button class="bt" id="ver"><span id="qt"></span><span id="tt"></span></button></div>
    <dialog aria-labelledby="dt"></dialog>`;

  const dlg = app.querySelector('dialog'), barra = app.querySelector('.barra');
  soltarFotosQuebradas(app);

  // A busca fixa deixa o topo mais alto: o título da categoria para logo abaixo dele.
  const fixo = app.querySelector('.cats');
  const medir = () => app.style.setProperty('--topo-fixo', fixo.offsetHeight + 8 + 'px');
  new ResizeObserver(medir).observe(fixo);

  // Marca a categoria que está na tela.
  ligarAbas(app.querySelector('.cats'));
  const secoes = [...app.querySelectorAll('.lista section')], links = [...app.querySelectorAll('.cats a')];
  const marcar = () => {
    const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const n = fim && scrollY > 0 ? secoes.length - 1 : Math.max(0, secoes.findLastIndex(s => s.getBoundingClientRect().top < fixo.offsetHeight + 80));
    links.forEach((l, i) => {
      if (l.classList.toggle('ativa', i === n) && l.dataset.v !== '1') l.parentElement.scrollTo({ left: l.offsetLeft - 60 });
      l.dataset.v = i === n ? '1' : '';
    });
  };
  addEventListener('scroll', marcar, { passive: true, signal: ouvintes.signal });
  marcar();
  if (previa) { const y = sessionStorage.getItem('previaRolagem'); if (y) scrollTo(0, +y); }

  const busca = app.querySelector('#busca');
  if (busca) busca.oninput = () => {
    const t = normal(busca.value);
    app.querySelectorAll('.prod').forEach(b => { const p = produtos[b.dataset.n]; b.hidden = !casaBusca(p.nome + ' ' + p.descricao + ' ' + p.categoria, busca.value); });
    secoes.forEach(s => { s.hidden = !s.querySelector('.prod:not([hidden])'); });
    app.querySelector('#nada').hidden = secoes.some(s => !s.hidden);
    // Leva ao começo da lista para ver o resultado, com a busca ainda à vista.
    const lista = app.querySelector('.lista'), nav = app.querySelector('.cats');
    if (lista.getBoundingClientRect().top < nav.offsetHeight) scrollTo({ top: lista.offsetTop - nav.offsetHeight });
  };
  // Fecha só com clique que começou e terminou fora da janela: selecionar texto e soltar fora não fecha.
  let comecouFora = false;
  dlg.addEventListener('pointerdown', e => { comecouFora = e.target === dlg; });
  dlg.addEventListener('click', e => { if ((e.target === dlg && comecouFora) || e.target.closest('[data-x]')) dlg.close(); comecouFora = false; });
  const foraDoHorario = () => situacao(loja.horario)?.aberta === false;
  const mostrar = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); };
  const topo = t => `<div class="topo"><h2 id="dt">${esc(t)}</h2><button type="button" class="x" data-x aria-label="Fechar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;

  function atualizarBarra() {
    const n = itens.reduce((s, i) => s + i.qtd, 0);
    guardarSacola();
    // A barra dá um pulinho quando entra item novo.
    if (n > (atualizarBarra.n ?? n)) { const b = barra.querySelector('.bt'); b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); }
    atualizarBarra.n = n;
    barra.hidden = !n;
    barra.querySelector('#qt').textContent = `Ver pedido (${n} ${n === 1 ? 'item' : 'itens'})`;
    barra.querySelector('#tt').textContent = reais(subtotal());
  }

  function abrirProduto(p) {
    let qtd = 1;
    mostrar(`<form>${foto(p)}${topo(p.nome)}${p.descricao ? `<p>${esc(p.descricao)}</p>` : ''}
      ${p.tamanhos?.length ? `<fieldset><legend>Escolha o tamanho</legend>${p.tamanhos.map((t, i) => `<div class="linha"><label><input type="radio" name="tamanho" required value="${i}" ${p.tamanhos.length === 1 ? 'checked' : ''}>${esc(t.nome)}</label><span>${reais(t.preco)}</span></div>`).join('')}</fieldset>` : ''}
      ${p.adicionais.length ? `<fieldset><legend>Adicionais</legend>${p.adicionais.map((a, i) => `<div class="linha"><label><input type="checkbox" value="${i}">${esc(a.nome)}</label><span>${a.preco ? '+ ' + reais(a.preco) : 'grátis'}</span></div>`).join('')}</fieldset>` : ''}
      <label>Alguma observação?<textarea name="obs" rows="2" maxlength="200" placeholder="Ex.: sem cebola"></textarea></label>
      <div class="pe"><div class="qtd"><button type="button" data-d="-1" aria-label="Diminuir"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg></button><span id="q" aria-live="polite">1</span><button type="button" data-d="1" aria-label="Aumentar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button></div>
      <button class="bt" id="add"></button></div></form>`);
    soltarFotosQuebradas(dlg);
    const f = dlg.querySelector('form');
    const tam = () => p.tamanhos?.[f.elements.tamanho?.value || -1];
    const item = () => ({
      nome: p.nome, tamanho: tam()?.nome ?? '', preco: tam()?.preco ?? p.preco, qtd, obs: f.obs.value.trim().replace(/\s+/g, ' '),
      adicionais: [...f.querySelectorAll('[type=checkbox]:checked')].map(c => p.adicionais[c.value]),
    });
    const pintar = () => {
      f.querySelector('#q').textContent = qtd;
      f.querySelector('#add').textContent = p.tamanhos?.length && !tam() ? 'Escolha o tamanho' : `Adicionar ${reais(totalItem(item()))}`;
    };
    f.onclick = e => {
      const d = Number(e.target.dataset.d);
      if (d) { qtd = Math.min(99, Math.max(1, qtd + d)); pintar(); }
    };
    f.onchange = pintar;
    f.onsubmit = e => {
      e.preventDefault();
      const novo = item(), marca = i => JSON.stringify([i.nome, i.tamanho, i.preco, i.obs, i.adicionais]);
      const igual = itens.find(i => marca(i) === marca(novo));
      if (igual) igual.qtd = Math.min(99, igual.qtd + novo.qtd); else itens.push(novo);
      atualizarBarra();
      dlg.close();
    };
    pintar();
  }

  function abrirPedido() {
    const opcoes = (nome, lista, atual) => lista.map(([v, t]) => `<label><input type="radio" name="${nome}" value="${v}" ${v === atual ? 'checked' : ''}>${ICONES[v] ?? ''}<span>${t}</span></label>`).join('');
    mostrar(`<form>${topo('Seu pedido')}
      <p class="esvaziar"><button type="button" class="texto" id="esvaziar">Esvaziar pedido</button></p>
      ${foraDoHorario() ? `<p class="msg"><b>${situacao(loja.horario).texto}.</b> A loja pode responder só quando abrir.</p>` : ''}
      <div>${itens.map((i, n) => `<div class="linha"><span><b>${esc(i.nome)}${i.tamanho ? ` (${esc(i.tamanho)})` : ''}</b><br><span class="dica">${esc([...i.adicionais.map(a => '+ ' + a.nome), i.obs].filter(Boolean).join(', '))}</span><br>${reais(totalItem(i))}</span>
        <span class="qtd"><button type="button" data-n="${n}" data-d="-1" aria-label="Tirar um ${esc(i.nome)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg></button>${i.qtd}<button type="button" data-n="${n}" data-d="1" aria-label="Pôr mais um ${esc(i.nome)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button></span></div>`).join('')}</div>
      <fieldset><legend>Como você quer receber?</legend><div class="opcoes">${opcoes('modo', [['e', 'Entrega'], ['r', 'Retirar na loja']], cliente.entrega ? 'e' : 'r')}</div></fieldset>
      <label>Seu nome<input name="nome" required maxlength="60" autocomplete="name" value="${esc(cliente.nome)}"></label>
      ${loja.preparo ? (() => {
        const hs = horariosRetirada(loja.preparo, new Date(), situacao(loja.horario)?.faltam ?? 180);
        const ate = h => { const [a, b] = h.split(':').map(Number), m = (a * 60 + b + 15) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
        const linha = (v, t, s) => `<label class="hora"><input type="radio" name="retirada" value="${v}" ${v ? '' : 'checked'}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`;
        return `<fieldset id="lret"><legend>Quando você vem buscar?</legend>
        <button type="button" class="escolha-hora" aria-expanded="false"><span><b id="hesc">O quanto antes</b><small id="hsub">pronto em ~${loja.preparo} min</small></span>${hs.length ? '<span class="trocar">Agendar</span>' : ''}</button>
        <div class="lista-horas" hidden>${linha('', 'O quanto antes', `pronto em ~${loja.preparo} min`)}${hs.map(h => linha(h, `${h} às ${ate(h)}`, '')).join('')}</div></fieldset>`; })() : ''}
      <label id="lend">Endereço completo<input name="endereco" maxlength="200" autocomplete="street-address" placeholder="Rua, número, bairro e complemento" value="${esc(cliente.endereco)}"></label>
      ${ler('cliente') ? '<p class="dica">Seus dados ficaram salvos só neste aparelho. <button type="button" class="texto" id="esquecer">Apagar</button></p>' : ''}
      <fieldset><legend>Pagamento</legend><div class="opcoes">${opcoes('pagamento', ['Pix', 'Cartão', 'Dinheiro'].map(x => [x, x]), cliente.pagamento)}</div></fieldset>
      <label id="ltroco">Troco para quanto? (opcional)<input name="troco" maxlength="20" inputmode="decimal" placeholder="Ou digite o valor" value="${esc(cliente.troco)}"></label><div class="atalhos solto" id="trs"></div><p class="dica" id="trm" role="status"></p>
      <div class="resumo"><p class="linha-resumo"><span>Subtotal</span><span id="sub"></span></p><p class="linha-resumo"><span id="txl">Entrega</span><span id="tx"></span></p><p class="falta-gratis" id="fg" hidden></p><p class="total"><span>Total</span><span id="tot"></span></p></div>
      <button class="bt">${exemplo ? 'Ver a mensagem' : 'Enviar pelo WhatsApp'}</button>
      ${exemplo ? '' : '<p class="dica">O WhatsApp abre com o pedido escrito. Toque em enviar lá para concluir.</p>'}</form>`);
    const f = dlg.querySelector('form'), campo = n => f.elements[n];
    dinheiro(campo('troco'));
    // Troco aceita só valor: números, vírgula e ponto.
    // Máscara de caixa: os números entram pelos centavos (5 → R$ 0,05, 500 → R$ 5,00, 50000 → R$ 500,00).
    campo('troco').addEventListener('input', e => { const n = e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7); e.target.value = n ? reais(Number(n)) : ''; e.target.setCustomValidity(''); });
    f.querySelector('#esquecer')?.addEventListener('click', e => {
      try { localStorage.removeItem('cliente'); } catch { /* bloqueado */ }
      campo('nome').value = campo('endereco').value = '';
      colher();
      e.target.parentElement.textContent = 'Dados apagados deste aparelho.';
      campo('nome').focus();
    });
    const colher = () => {
      Object.assign(cliente, {
        entrega: campo('modo').value === 'e', nome: campo('nome').value.trim(), endereco: campo('endereco').value.trim(),
        pagamento: campo('pagamento').value, troco: campo('troco').value.trim(), retirada: campo('retirada')?.value ?? '',
      });
      const lr = f.querySelector('#lret'); if (lr) lr.hidden = cliente.entrega;
      f.querySelector('#lend').hidden = !cliente.entrega;
      campo('endereco').required = cliente.entrega;
      for (const id of ['#ltroco', '#trs', '#trm']) f.querySelector(id).hidden = cliente.pagamento !== 'Dinheiro';
      const tx = taxaDoPedido(loja, subtotal()), falta = loja.taxa && loja.gratisAcima ? loja.gratisAcima - subtotal() : 0;
      f.querySelector('#txl').textContent = cliente.entrega ? 'Entrega' : 'Retirada na loja';
      f.querySelector('#tx').textContent = !cliente.entrega ? 'sem taxa' : tx === 0 ? 'Grátis' : tx === null ? 'a combinar' : reais(tx);
      f.querySelector('#tx').classList.toggle('selo-gratis', cliente.entrega && tx === 0 && !!loja.taxa);
      const fg = f.querySelector('#fg'); fg.hidden = !(cliente.entrega && falta > 0); fg.textContent = `Faltam ${reais(Math.max(falta, 0))} para a entrega grátis`;
      const total = subtotal() + (cliente.entrega ? tx ?? 0 : 0);
      f.querySelector('#tot').textContent = reais(total);
      f.querySelector('#sub').textContent = reais(subtotal());
      // Notas que fazem sentido para este total, e aviso na hora se o valor não fizer.
      const trs = f.querySelector('#trs'), chave = String(total);
      if (trs.dataset.total !== chave) {
        trs.dataset.total = chave;
        trs.innerHTML = ['Não preciso', ...sugestoesTroco(total).map(reais)].map(v => `<button type="button" data-troco="${v === 'Não preciso' ? '' : v}">${v}</button>`).join('');
      }
      trs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.troco === cliente.troco));
      const erro = erroTroco(cliente.troco, total), lt = lerPreco(cliente.troco);
      f.querySelector('#trm').textContent = erro || (lt ? `Seu troco: ${reais(lt - total)}` : '');
      f.querySelector('#trm').classList.toggle('erro-texto', !!erro);
    };
    // Retirada no jeito dos apps de entrega: a escolha atual numa linha; tocando, abre a lista de horários.
    const lret = f.querySelector('#lret');
    if (lret) {
      const lista = lret.querySelector('.lista-horas'), bt = lret.querySelector('.escolha-hora');
      bt.onclick = () => { lista.hidden = !lista.hidden; bt.setAttribute('aria-expanded', !lista.hidden); };
      lista.onchange = e => {
        const r = e.target, ag = !!r.value;
        lret.querySelector('#hesc').textContent = ag ? `Agendado às ${r.value}` : "O quanto antes";
        lret.querySelector('#hsub').textContent = ag ? 'toque para trocar' : `pronto em ~${loja.preparo} min`;
        const tr = lret.querySelector('.trocar'); if (tr) tr.textContent = ag ? 'Trocar' : 'Agendar';
        lista.hidden = true; bt.setAttribute('aria-expanded', false);
        colher();
      };
    }
    f.querySelector('#trs').onclick = e => { const b = e.target.closest('[data-troco]'); if (!b) return; campo('troco').value = b.dataset.troco; colher(); };
    f.querySelector('#esvaziar').onclick = e => {
      if (!e.target.dataset.certeza) { e.target.dataset.certeza = 1; e.target.textContent = 'Toque de novo para tirar tudo'; setTimeout(() => { if (e.target.isConnected) { delete e.target.dataset.certeza; e.target.textContent = 'Esvaziar pedido'; } }, 4000); return; }
      itens.length = 0; atualizarBarra(); dlg.close();
    };
    f.oninput = colher;
    f.onclick = e => {
      const b = e.target.closest('[data-n]');
      if (!b) return;
      colher();
      const n = Number(b.dataset.n);
      itens[n].qtd = Math.min(99, itens[n].qtd + Number(b.dataset.d));
      if (itens[n].qtd < 1) itens.splice(n, 1);
      atualizarBarra();
      if (itens.length) abrirPedido(); else dlg.close();
    };
    f.onsubmit = e => {
      e.preventDefault();
      colher();
      // Só espaços passam pelo "required" do navegador.
      const vazio = [campo('nome'), ...(cliente.entrega ? [campo('endereco')] : [])].find(c => !c.value.trim());
      if (vazio) { vazio.value = ''; vazio.reportValidity(); return; }
      const total = subtotal() + (cliente.entrega ? taxaDoPedido(loja, subtotal()) ?? 0 : 0);
      if (cliente.pagamento === 'Dinheiro' && cliente.troco) {
        const c = campo('troco');
        c.setCustomValidity(erroTroco(cliente.troco, total));
        if (!c.reportValidity()) return;
      }
      if (!exemplo) guardar('cliente', { entrega: cliente.entrega, nome: cliente.nome, endereco: cliente.endereco, pagamento: cliente.pagamento });
      const texto = textoPedido({ loja, itens, ...cliente, troco: cliente.pagamento === 'Dinheiro' ? cliente.troco : '', retirada: cliente.entrega ? '' : cliente.retirada, teste });
      const link = linkWhatsApp(loja.whatsapp, texto);
      const pix = cliente.pagamento === 'Pix' && loja.pix ? pixCopiaECola({ chave: loja.pix, nome: loja.nome, centavos: total }) : '';
      if (!exemplo) window.open(link, '_blank', 'noopener');
      mostrar(`<form>${topo(exemplo ? 'A mensagem chega assim' : 'Falta enviar no WhatsApp')}
        ${exemplo ? '' : '<p>O pedido só chega à loja depois que você tocar em enviar no WhatsApp.</p>'}<pre>${esc(texto)}</pre>
        ${pix ? `<div class="pix"><b>Pague com Pix: ${reais(total)}</b><p class="dica">Copie o código e cole no app do banco, em Pix copia e cola. O valor já vem preenchido. Depois de pagar, mande o comprovante na mesma conversa do WhatsApp com a loja.</p><input readonly value="${esc(pix)}" aria-label="Código Pix copia e cola"><button type="button" class="bt leve" id="cpix">Copiar código Pix</button></div>` : ''}
        ${exemplo ? '' : `<a class="bt" target="_blank" rel="noopener" href="${esc(link)}">Abrir o WhatsApp de novo</a>`}
        <button type="button" class="bt leve" id="limpar">${exemplo ? 'Voltar ao cardápio' : 'Já enviei, limpar o pedido'}</button>
        ${exemplo ? '' : '<button type="button" class="texto" data-x>Voltar sem limpar</button>'}</form>`);
      dlg.querySelector('#cpix')?.addEventListener('click', async e => { try { await navigator.clipboard.writeText(pix); e.target.textContent = 'Código copiado ✓'; } catch { dlg.querySelector('.pix input').select(); } });
      dlg.querySelector('#limpar').onclick = () => { itens.length = 0; atualizarBarra(); dlg.close(); };
    };
    colher();
  }

  app.querySelector('.lista').onclick = e => { const b = e.target.closest('.prod'); if (b) abrirProduto(produtos[b.dataset.n]); };
  barra.querySelector('#ver').onclick = abrirPedido;
  atualizarBarra();
}
