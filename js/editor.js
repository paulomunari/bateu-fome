import { icone } from './icones.js';
import { reais, lerPreco, lerLista, linkFoto, precoTexto, normal } from './util.js';
import { MODELOS } from './modelos.js';
import { esc } from './dom.js';
import { foto, soltarFotosQuebradas } from './cardapio.js';
import { dinheiro, sugerir } from './campos.js';
import { htmlFoto, ligarFoto } from './fotos.js';

const CATEGORIAS = ['Lanches', 'Pizzas', 'Porções', 'Marmitas', 'Pratos', 'Bebidas', 'Sobremesas', 'Salgados', 'Doces', 'Bolos', 'Combos', 'Açaí'];
// ; e = separam as opções na planilha, então não podem estar no nome.
const limpar = s => s.replace(/[;=]/g, ' ').replace(/\s+/g, ' ').trim();

// Editor de produtos. "lista" é alterada no lugar; "mudou" avisa a cada alteração.
export function montarEditor(caixa, lista, { modelos, mudou, arquivo = false }) {
  let ordenando = false, busca = '';
  // Lista grande começa recolhida; guarda quais categorias a pessoa abriu.
  const abertas = new Set(), fechadas = new Set();
  const aberta = c => busca || abertas.has(c) || (!fechadas.has(c) && lista.length <= 12);
  caixa.innerHTML = '<div class="itens"></div><dialog aria-labelledby="et"></dialog>';
  const itens = caixa.querySelector('.itens'), dlg = caixa.querySelector('dialog');
  dlg.addEventListener('click', e => { if (e.target.closest('[data-x]')) dlg.close(); });
  const topo = t => `<div class="topo"><h2 id="et">${t}</h2><button type="button" class="x" data-x aria-label="Fechar">×</button></div>`;
  const categorias = () => [...new Set(lista.map(p => p.categoria))];
  // Mantém juntos os produtos da mesma categoria, na ordem em que aparecem.
  const trocar = (nova, ordem = [...new Set(nova.map(p => p.categoria))]) => {
    lista.splice(0, lista.length, ...ordem.flatMap(c => nova.filter(p => p.categoria === c)));
    pintar(); mudou();
  };

  function pintar() {
    if (!lista.length) {
      itens.innerHTML = `<p><b>Como você quer começar?</b></p>
        <p class="dica">Com um exemplo pronto, você só troca os nomes e os preços.</p>
        <div class="atalhos solto">${Object.keys(MODELOS).map(m => `<button type="button" data-m="${m}">${m}</button>`).join('')}</div>
        <div class="acoes"><button type="button" class="bt" data-novo>${icone('mais')}Adicionar produto</button><button type="button" class="bt leve" data-colar>${icone('colar')}Colar uma lista pronta</button></div>`;
      return;
    }
    const cats = categorias();
    itens.innerHTML = `<div class="acoes"><button type="button" class="bt" data-novo>${icone('mais')}Adicionar produto</button><button type="button" class="bt leve" data-colar>${icone('colar')}Colar uma lista pronta</button><button type="button" class="bt leve icone" data-limpar title="Apagar todos os produtos" aria-label="Apagar todos os produtos">${icone('remover')}</button></div>
      ${lista.length > 8 ? `<input type="search" class="filtro" placeholder="Achar produto pelo nome" aria-label="Achar produto pelo nome" value="${esc(busca)}">` : ''}
      <div class="ferramentas">${cats.length > 1 && !ordenando ? `<button type="button" class="texto" data-tudo>${icone('abrir')}${cats.every(aberta) ? 'Recolher categorias' : 'Abrir todas as categorias'}</button>` : ''}${lista.length > 1 ? `<button type="button" class="texto" data-ordenar>${icone('ordem')}${ordenando ? 'Pronto, terminei de ordenar' : 'Mudar a ordem'}</button>` : ''}</div>
      ${cats.map((c, ci) => `<details class="cat" data-cat="${esc(c)}" ${aberta(c) ? 'open' : ''}><summary class="grupo"><h3>${esc(c)} <small>${lista.filter(p => p.categoria === c).length}</small></h3>${ordenando && cats.length > 1 ? setas(`data-c="${ci}"`, `a categoria ${c}`, ci === 0, ci === cats.length - 1) : ''}</summary>
        ${lista.map((p, n) => p.categoria !== c ? '' : `<div class="item ${p.disponivel ? '' : 'fora'}">
          <button type="button" class="abrir" data-e="${n}" aria-label="Editar ${esc(p.nome)}">${foto(p)}<span><b>${esc(p.nome)}</b><small>${p.disponivel ? precoTexto(p) : 'Esgotado'}${p.adicionais.length ? ` · ${p.adicionais.length} ${p.adicionais.length === 1 ? 'adicional' : 'adicionais'}` : ''}</small></span><span class="lapis">Editar</span></button>
          ${ordenando ? setas(`data-n="${n}"`, p.nome, lista[n - 1]?.categoria !== c, lista[n + 1]?.categoria !== c) : `<input type="checkbox" role="switch" class="liga" data-v="${n}" ${p.disponivel ? 'checked' : ''} aria-label="${esc(p.nome)} disponível">`}</div>`).join('')}</details>`).join('')}
      <p class="dica" data-nada hidden>Nenhum produto com esse nome.</p>
`;
    soltarFotosQuebradas(itens);
    filtrar();
  }
  // Esconde o que não bate com a busca, sem redesenhar (o cursor fica no campo).
  function filtrar() {
    const q = normal(busca);
    let algum = false;
    for (const d of itens.querySelectorAll('.cat')) {
      let vis = 0;
      for (const i of d.querySelectorAll('.item')) { const ok = !q || normal(i.querySelector('b').textContent).includes(q); i.hidden = !ok; vis += ok; }
      d.hidden = !vis; algum ||= vis > 0;
      if (q) d.open = true; else d.open = aberta(d.dataset.cat);
    }
    const nada = itens.querySelector('[data-nada]'); if (nada) nada.hidden = algum || !q;
  }
  itens.addEventListener('input', e => { if (e.target.classList.contains('filtro')) { busca = e.target.value; filtrar(); } });
  itens.addEventListener('toggle', e => {
    const c = e.target.dataset?.cat; if (c === undefined || busca) return;
    if (e.target.open) { abertas.add(c); fechadas.delete(c); } else { fechadas.add(c); abertas.delete(c); }
    const t = itens.querySelector('[data-tudo]'); if (t) t.innerHTML = icone('abrir') + (categorias().every(aberta) ? 'Recolher categorias' : 'Abrir todas as categorias');
  }, true);
  const setas = (dado, nome, primeiro, ultimo) => `<span class="setas"><button type="button" ${dado} data-d="-1" ${primeiro ? 'disabled' : ''} aria-label="Subir ${esc(nome)}">↑</button><button type="button" ${dado} data-d="1" ${ultimo ? 'disabled' : ''} aria-label="Descer ${esc(nome)}">↓</button></span>`;

  itens.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('summary')) e.preventDefault();
    const { m, n, c, d, e: editar } = b.dataset;
    if (m) trocar(structuredClone(modelos(m)));
    else if ('novo' in b.dataset) abrir(null);
    else if ('colar' in b.dataset) colar();
    else if ('tudo' in b.dataset) {
      const abrirTudo = !categorias().every(aberta);
      for (const c of categorias()) (abrirTudo ? abertas : fechadas).add(c), (abrirTudo ? fechadas : abertas).delete(c);
      pintar();
    }
    else if ('ordenar' in b.dataset) { ordenando = !ordenando; pintar(); itens.querySelector('[data-ordenar]').focus(); }
    else if ('limpar' in b.dataset) {
      if (b.dataset.certeza) trocar([]);
      else {
        // Pede confirmação no mesmo lugar, com como desistir; volta sozinho depois de 6 s.
        b.dataset.certeza = '1'; b.classList.remove('icone');
        for (const irmao of b.parentElement.children) if (irmao !== b) irmao.hidden = true;
        b.insertAdjacentHTML('beforebegin', `<span class="pergunta">${lista.length === 1 ? 'Apagar o produto?' : `Apagar os ${lista.length} produtos?`}</span>`);
        b.textContent = 'Apagar';
        const nao = Object.assign(document.createElement('button'), { type: 'button', className: 'bt leve', textContent: 'Não' });
        b.after(nao);
        const desistir = () => { clearTimeout(tempo); pintar(); };
        const tempo = setTimeout(desistir, 6000);
        nao.onclick = desistir;
      }
    } else if (editar) abrir(Number(editar));
    else if (n) {
      const nova = [...lista], i = Number(n);
      [nova[i], nova[i + Number(d)]] = [nova[i + Number(d)], nova[i]];
      trocar(nova);
      focar(`[data-n="${i + Number(d)}"][data-d="${d}"]`);
    } else if (c) {
      const ordem = categorias(), i = Number(c);
      [ordem[i], ordem[i + Number(d)]] = [ordem[i + Number(d)], ordem[i]];
      trocar([...lista], ordem);
      focar(`[data-c="${i + Number(d)}"][data-d="${d}"]`);
    }
  };
  itens.onchange = e => {
    const v = e.target.dataset.v;
    if (v === undefined) return;
    lista[v].disponivel = e.target.checked;
    pintar(); mudou();
    itens.querySelector(`[data-v="${v}"]`).focus();
  };
  const focar = s => (itens.querySelector(`${s}:not(:disabled)`) ?? itens.querySelector(`${s.replace(/\[data-d.*/, '')}:not(:disabled)`))?.focus();

  function abrir(n) {
    const p = n === null ? { nome: '', categoria: lista.at(-1)?.categoria ?? '', descricao: '', preco: null, tamanhos: [], adicionais: [], foto: '', disponivel: true } : lista[n];
    dlg.innerHTML = `<form novalidate>${topo(n === null ? 'Novo produto' : 'Editar produto')}
      <label>Nome<input name="nome" maxlength="80" value="${esc(p.nome)}" placeholder="Ex.: X-Salada"></label>
      <label>Categoria<input name="categoria" maxlength="40" value="${esc(p.categoria)}"></label>
      <label id="lp">Preço<input name="preco" inputmode="decimal" value="${p.preco === null || p.tamanhos.length ? '' : reais(p.preco)}" placeholder="R$ 0,00"></label>
      <label>Descrição (opcional)<textarea name="descricao" rows="2" maxlength="200" placeholder="O que vem no produto">${esc(p.descricao)}</textarea></label>
      <fieldset data-op="tamanhos"><legend>Tamanhos</legend><p class="dica">Para pizza, açaí, marmita: cada tamanho tem seu preço, e o cliente escolhe um.</p><div></div><button type="button" class="bt leve" data-mais>Adicionar tamanho</button></fieldset>
      <fieldset data-op="adicionais"><legend>Adicionais</legend><p class="dica">O cliente pode marcar quantos quiser. Sem preço, fica grátis.</p><div></div><button type="button" class="bt leve" data-mais>Adicionar opção</button></fieldset>
      ${arquivo ? htmlFoto('foto', 'Foto (opcional)', esc(p.foto)) : ''}${arquivo ? '<div class="verfoto"></div>' : `<label>Foto (opcional)<input name="foto" inputmode="url" value="${esc(p.foto)}" placeholder="Cole o link da foto"></label>
      <div class="verfoto"></div>
      <details><summary>Como pegar o link da foto</summary><ol><li>Envie a foto para o seu Google Drive.</li><li>Nela, abra Compartilhar e escolha <b>Qualquer pessoa com o link</b>.</li><li>Toque em <b>Copiar link</b> e cole aqui.</li></ol><p class="dica">Dica: guarde todas numa pasta do Drive e compartilhe a pasta uma vez só. Links do Google Fotos não funcionam.</p></details>`}
      <label class="check"><input type="checkbox" name="disponivel" ${p.disponivel ? 'checked' : ''}> Disponível para pedir</label>
      <p class="msg erro" role="alert" hidden></p>
      <div class="nav">${n === null ? '<span></span>' : '<button type="button" class="bt leve" data-apagar>Apagar</button>'}<button class="bt">Salvar produto</button></div></form>`;
    const f = dlg.querySelector('form'), campo = k => f.elements[k], erro = f.querySelector('.erro');
    const linhas = k => f.querySelector(`[data-op=${k}] > div`);

    const novaLinha = (k, o = { nome: '', preco: null }) => {
      const d = document.createElement('div');
      d.className = 'op';
      d.innerHTML = `<input maxlength="40" aria-label="Nome" placeholder="${k === 'tamanhos' ? 'Ex.: Grande' : 'Ex.: Bacon'}" value="${esc(o.nome)}"><input inputmode="decimal" aria-label="Preço" placeholder="R$ 0,00" value="${o.preco === null ? '' : reais(o.preco)}"><button type="button" class="x" aria-label="Tirar">×</button>`;
      dinheiro(d.children[1]);
      d.children[2].onclick = () => { d.remove(); ajustar(); };
      linhas(k).append(d);
      return d;
    };
    const ajustar = () => { f.querySelector('#lp').hidden = linhas('tamanhos').children.length > 0; };
    for (const k of ['tamanhos', 'adicionais']) {
      p[k].forEach(o => novaLinha(k, o));
      f.querySelector(`[data-op=${k}] [data-mais]`).onclick = () => { novaLinha(k).children[0].focus(); ajustar(); };
    }
    ajustar();
    dinheiro(campo('preco'));
    sugerir(campo('categoria'), [...new Set([...categorias(), ...CATEGORIAS])], { noVazio: false });

    const verFoto = () => {
      const url = linkFoto(campo('foto').value), c = f.querySelector('.verfoto'), tem = campo('foto').value.trim();
      c.innerHTML = `${foto({ nome: campo('nome').value, categoria: campo('categoria').value, foto: url })}<span class="dica">${!tem ? 'Sem foto, aparece este desenho.' : url ? 'Abrindo a foto…' : 'Este link não serve. Use o do Google Drive ou um que comece com https://'}</span>`;
      const i = c.querySelector('img'), t = c.querySelector('.dica');
      if (!i) return;
      i.onload = () => { t.textContent = 'Foto certa ✓'; };
      i.onerror = () => { i.remove(); t.textContent = 'A foto não abriu. Confira se ela está liberada para qualquer pessoa com o link.'; };
    };
    if (arquivo) ligarFoto(f);
    for (const k of ['nome', 'categoria', 'foto']) campo(k).addEventListener('change', verFoto);
    verFoto();

    f.querySelector('[data-apagar]')?.addEventListener('click', e => {
      if (!e.target.dataset.certeza) { e.target.dataset.certeza = '1'; e.target.textContent = 'Apagar mesmo?'; return; }
      dlg.close();
      trocar(lista.filter((_, i) => i !== n));
    });
    f.onsubmit = e => {
      e.preventDefault();
      const falhar = (texto, c) => { erro.textContent = texto; erro.hidden = false; c.focus(); };
      const colher = k => [...linhas(k).children].map(d => ({ nome: limpar(d.children[0].value), texto: d.children[1].value.trim(), preco: lerPreco(d.children[1].value), d })).filter(o => o.nome || o.texto);
      const tamanhos = colher('tamanhos'), adicionais = colher('adicionais');
      const novo = {
        nome: campo('nome').value.trim().replace(/\s+/g, ' '), categoria: campo('categoria').value.trim().replace(/\s+/g, ' ') || 'Outros',
        descricao: campo('descricao').value.trim().replace(/\s+/g, ' '), foto: campo('foto').value.trim(), disponivel: campo('disponivel').checked,
      };
      // "bebidas" e "Bebidas" são a mesma categoria.
      novo.categoria = categorias().find(c => normal(c) === normal(novo.categoria)) ?? novo.categoria;
      if (!novo.nome) return falhar('Escreva o nome do produto.', campo('nome'));
      for (const o of [...tamanhos, ...adicionais]) {
        if (!o.nome) return falhar('Falta o nome de uma opção.', o.d.children[0]);
        if (o.preco === null && (o.texto || tamanhos.includes(o))) return falhar(`Confira o preço de "${o.nome}".`, o.d.children[1]);
      }
      const preco = tamanhos.length ? Math.min(...tamanhos.map(o => o.preco)) : lerPreco(campo('preco').value);
      if (preco === null) return falhar('Escreva o preço, como 18,90.', campo('preco'));
      if (novo.foto && !linkFoto(novo.foto)) return falhar('O link da foto não serve. Corrija ou deixe vazio.', campo('foto'));
      const so = o => ({ nome: o.nome, preco: o.preco ?? 0 });
      Object.assign(novo, { preco, tamanhos: tamanhos.map(so), adicionais: adicionais.map(so), foto: linkFoto(novo.foto) });
      dlg.close();
      trocar(n === null ? [...lista, novo] : lista.map((x, i) => i === n ? novo : x));
    };
    dlg.showModal();
    dlg.scrollTop = 0;
    if (n === null) campo('nome').focus();
  }

  function colar() {
    dlg.innerHTML = `<form>${topo('Colar uma lista pronta')}
      <p>Copie seu cardápio do WhatsApp, do Word ou de onde estiver e cole aqui. Eu separo nomes, preços e categorias.</p>
      <label>Seu cardápio<textarea name="t" rows="9" placeholder="Lanches&#10;X-Salada (pão, queijo e salada) 18,90&#10;X-Bacon 22,90&#10;&#10;Bebidas&#10;Refrigerante lata 6,00"></textarea></label>
      <div class="msg" role="status">Um produto por linha, com o preço no fim.</div>
      <div class="acoes fixas">${lista.length ? '<button class="bt" value="trocar" disabled>Usar só esta lista</button><button class="bt leve" value="juntar" disabled>Juntar aos que já tenho</button>' : '<button class="bt" value="trocar" disabled>Adicionar ao cardápio</button>'}</div>
      ${lista.length ? `<p class="dica">Você já tem ${lista.length === 1 ? '1 produto' : `${lista.length} produtos`}. "Usar só esta lista" apaga os que estão lá e fica só com os colados.</p>` : ''}</form>`;
    const f = dlg.querySelector('form'), bs = f.querySelectorAll('.acoes .bt'), m = f.querySelector('.msg');
    let achados = [];
    f.oninput = () => {
      achados = lerLista(f.elements.t.value);
      for (const b of bs) b.disabled = !achados.length;
      m.className = 'msg' + (achados.length ? ' ok' : '');
      m.innerHTML = achados.length
        ? `<b>${achados.length === 1 ? 'Achei 1 produto' : `Achei ${achados.length} produtos`} em ${new Set(achados.map(p => p.categoria)).size === 1 ? '1 categoria' : `${new Set(achados.map(p => p.categoria)).size} categorias`}:</b>${[...new Set(achados.map(p => p.categoria))].map(c => { const ps = achados.filter(p => p.categoria === c); return `<details><summary><b>${esc(c)}</b> (${ps.length})</summary><ul>${ps.map(p => `<li><b>${esc(p.nome)}</b>, ${reais(p.preco)}${p.descricao ? `<br><small>${esc(p.descricao)}</small>` : ''}</li>`).join('')}</ul></details>`; }).join('')}`
        : 'Um produto por linha, com o preço no fim.';
    };
    f.onsubmit = e => { e.preventDefault(); dlg.close(); trocar(e.submitter?.value === 'juntar' ? [...lista, ...achados] : achados); };
    dlg.showModal();
    f.elements.t.focus();
  }

  pintar();
}
