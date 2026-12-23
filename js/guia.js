import { RAIZ } from './i18n.js';
import { icone } from './icones.js';
import { lerTelefone, formatarTelefone, lerPreco, idDaPlanilha, linhasModelo, paraTSV, paraCSV, paraTabela, lerPlanilha, reais, linkWhatsApp, lojaParaCampos, produtosDoModelo, linkFoto, CORES } from './util.js';
import { buscar } from './planilha.js';
import { esc, guardar, ler } from './dom.js';
import { montarEditor } from './editor.js';
import { situacao } from './horario.js';
import { telefone, dinheiro, sugerir, atalhos } from './campos.js';
import { htmlFoto, ligarFoto } from './fotos.js';
import { CLIENTE_GOOGLE } from './config.js';
import * as conta from './google.js';

const CHAVE = 'guiaCardapio';
const TIPOS = ['Lanchonete ', 'Pizzaria ', 'Hamburgueria ', 'Marmitaria ', 'Confeitaria ', 'Cafeteria ', 'Padaria ', 'Pastelaria ', 'Açaiteria ', 'Restaurante ', 'Doceria ', 'Sorveteria ', 'Churrascaria ', 'Espetinhos '];
const HORARIOS = ['Terça a domingo, das 18h às 23h', 'Segunda a sexta, das 11h às 14h', 'Segunda a sábado, das 8h às 18h', 'Todos os dias, das 10h às 22h', 'Quarta a domingo, das 18h às 23h30', 'Quinta a domingo, das 18h às 23h', 'Sexta a domingo, das 18h à meia-noite', 'Sábado e domingo, das 11h às 22h'];

export function abrirGuia(app) {
  const salvo = ler(CHAVE) ?? {};
  // Guia salvo antes de o passo dos produtos vir para cá: volta ao começo, com os dados mantidos.
  if (!salvo.produtos) { salvo.passo = 0; salvo.feito = Math.min(salvo.feito ?? 0, 1); }
  const g = { passo: 0, feito: 0, id: '', produtos: [], ...salvo, loja: { nome: '', whatsapp: '', horario: '', taxa: '', gratis: '', pix: '', preparo: '', cor: 'Vermelho', capa: '', aberta: true, ...salvo.loja } };
  // Planilha colada na mão continua assim: o site não tem acesso a ela.
  if (g.id && !g.doApp && g.manual === undefined) g.manual = true;
  const auto = () => !!CLIENTE_GOOGLE && !g.manual;
  const noPainel = () => auto() && g.doApp;
  const retrato = () => paraTSV(linhasModelo(g.loja, g.produtos));
  // "vez" descarta respostas de um passo que já saiu da tela.
  let vez = 0, relogio, aoVoltar = null;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aoVoltar?.(); });

  let aoSalvar = null;
  const salvar = () => { guardar(CHAVE, g); aoSalvar?.(); };
  const endereco = () => `${RAIZ}?l=${g.id}`;
  const linkPlanilha = () => `https://docs.google.com/spreadsheets/d/${g.id}/edit`;
  const nav = (pode = true) => `<div class="nav"><button class="bt leve" data-voltar>Voltar</button><button class="bt" data-seguir ${pode ? '' : 'disabled'}>Continuar</button></div>`;
  const aviso = (el, tipo, html) => {
    if (el.dataset.h === tipo + html) return; // não repete o mesmo aviso no leitor de tela
    el.dataset.h = tipo + html; el.className = 'msg ' + tipo; el.innerHTML = html;
  };

  function ir(p) {
    g.passo = p; g.feito = Math.max(g.feito, p);
    salvar(); desenhar(); scrollTo(0, 0);
    app.querySelector('.passo h2').focus();
  }

  // Troca só a coluna da esquerda: o celular continua no lugar, sem piscar ao mudar de passo ou de aba.
  function montar(html, rotulo) {
    const aside = app.querySelector('.palco > aside.previa');
    if (aside) { app.querySelector('.palco > .guia').outerHTML = html; aside.querySelector('p').textContent = rotulo; }
    else app.innerHTML = `<div class="palco">${html}<aside class="previa"><p>${rotulo}</p><div class="tela loja"></div></aside></div>`;
  }

  // O celular mostra o próprio cardápio numa moldura, com tudo funcionando (sem enviar pedido).
  function previa() {
    const caixa = app.querySelector('.tela');
    if (!caixa) return;
    const l = g.loja, dados = lerPlanilha(paraCSV(linhasModelo({ ...l, nome: l.nome || 'Nome da sua loja' }, g.produtos)));
    try { localStorage.setItem('previaCardapio', JSON.stringify(dados)); } catch { /* sem espaço */ }
    if (!caixa.querySelector('iframe')) caixa.innerHTML = '<iframe src="?l=previa" title="Prévia do cardápio no celular"></iframe>';
  }

  function desenhar() {
    vez++; clearInterval(relogio); aoVoltar = aoSalvar = null;
    if (auto()) conta.preparar().catch(() => {});
    if (noPainel()) return desenharPainel();
    const telas = fluxo(), NOMES = telas.map(t => t[0]);
    montar(`<div class="guia"><header><h1>Cardápio digital grátis, com pedido no WhatsApp</h1>
      <p>O cliente escolhe no celular e o pedido chega pronto no seu WhatsApp. <a href="?l=exemplo" target="_blank">Ver um exemplo</a></p></header>
      ${barra()}
      <ol class="passos">${NOMES.map((n, i) => `<li class="${i < g.feito ? 'feito' : ''}" ${i === g.passo ? 'aria-current="step"' : ''}><button data-p="${i}" ${i > g.feito ? 'disabled' : ''} aria-label="Passo ${i + 1}: ${n}">${i < g.feito ? '✓' : i + 1} <span>${n}</span></button></li>`).join('')}</ol>
      <p class="onde">Passo ${g.passo + 1} de ${NOMES.length}: <b>${NOMES[g.passo]}</b></p>
      <section class="passo"></section>
      <p class="dica" id="onde-dados">${!auto() && g.id ? 'O cliente vê o que está na sua planilha. O que você mudar aqui só vale depois de copiar para ela.' : 'Você pode sair e continuar depois: este guia fica salvo só neste navegador. Se você limpar os dados dele antes de publicar, tudo some.'}</p></div>`, 'Seu cardápio no celular');
    app.querySelector('.passos').onclick = e => { const b = e.target.closest('button'); if (b) ir(Number(b.dataset.p)); };
    ligarBarra();
    const s = app.querySelector('.passo');
    telas[g.passo][1](s);
    previa();
    s.querySelector('h2').tabIndex = -1;
    s.querySelector('[data-voltar]')?.addEventListener('click', () => ir(g.passo - 1));
    s.querySelector('[data-seguir]')?.addEventListener('click', () => ir(g.passo + 1));
  }

  // Com "html", leva também as cores. Quem cola num lugar sem cor recebe só o texto.
  async function copiar(texto, botao, html) {
    let ok = true;
    try {
      if (html && window.ClipboardItem) {
        const blob = (t, type) => new Blob([t], { type });
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': blob(html, 'text/html'), 'text/plain': blob(texto, 'text/plain') })]);
      } else await navigator.clipboard.writeText(texto);
    } catch {
      const t = Object.assign(document.createElement('textarea'), { value: texto });
      document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove();
    }
    botao.dataset.t ??= botao.textContent;
    botao.textContent = ok ? 'Copiado ✓' : 'Não consegui copiar';
    setTimeout(() => { botao.textContent = botao.dataset.t; }, 2500);
  }

  function telaLoja(s) {
    const l = g.loja;
    s.innerHTML = `<h2>Conte sobre a sua loja</h2><form>
      <label>Nome da loja<input name="nome" required maxlength="60" value="${esc(l.nome)}" placeholder="Ex.: Lanchonete do Zé" autocomplete="organization"></label>
      <label>WhatsApp que recebe os pedidos<input name="whatsapp" required type="tel" autocomplete="tel-national" value="${esc(l.whatsapp)}" placeholder="(11) 98765-4321"></label>
      <p class="dica" id="zap" role="status"></p>
      <label>Horário (opcional)<input name="horario" maxlength="80" value="${esc(l.horario)}"></label><div class="atalhos" id="hs"></div><p class="dica" id="hz" role="status"></p>
      <label>Taxa de entrega (opcional)<input name="taxa" inputmode="decimal" value="${esc(l.taxa)}" placeholder="A combinar"></label><div class="atalhos" id="ts"></div>
      <label>Entrega grátis a partir de (opcional)<input name="gratis" inputmode="decimal" value="${esc(l.gratis ?? '')}" placeholder="Sempre cobra a taxa"></label><div class="atalhos" id="gs"></div>
      <label>Tempo de preparo (opcional)<input name="preparo" inputmode="numeric" maxlength="7" value="${esc(l.preparo ?? '')}" placeholder="Ex.: 30 min"><span class="dica">Quem vai retirar escolhe a hora a partir deste tempo.</span></label><div class="atalhos" id="ps"></div>
      <label>Chave Pix (opcional)<input name="pix" maxlength="77" value="${esc(l.pix ?? '')}" placeholder="CPF, CNPJ, e-mail, celular ou chave aleatória" autocomplete="off"><span class="dica">Quem escolher Pix recebe o código copia e cola já com o valor do pedido.</span></label>
      <fieldset><legend>Cor do cardápio</legend><div class="cores">${Object.entries(CORES).map(([n, c]) => `<label style="--c:${c}" title="${n}"><input type="radio" name="cor" value="${n}" aria-label="${n}" ${n === l.cor ? 'checked' : ''}></label>`).join('')}</div></fieldset>
      ${auto() ? htmlFoto('capa', 'Foto de capa (opcional)', esc(l.capa)) : `<label>Foto de capa (opcional)<input name="capa" inputmode="url" value="${esc(l.capa)}" placeholder="Cole o link de uma foto do Google Drive"></label>`}
      ${noPainel() ? '' : `<div class="nav"><span></span><button class="bt">Continuar</button></div><p class="msg erro" id="et" role="alert" hidden></p>`}</form>`;
    const f = s.querySelector('form'), campo = n => f.elements[n];
    const conferir = () => {
      for (const k of Object.keys(l)) if (campo(k)) l[k] = campo(k).value.trim().replace(/\s+/g, ' ');
      const tel = lerTelefone(l.whatsapp);
      campo('nome').setCustomValidity(l.nome ? '' : 'Escreva o nome da loja.');
      campo('whatsapp').setCustomValidity(tel ? '' : 'Use o DDD e o número, como (11) 98765-4321.');
      campo('taxa').setCustomValidity(!l.taxa || lerPreco(l.taxa) !== null ? '' : 'Use só o valor, como 5,00.');
      campo('gratis').setCustomValidity(!l.gratis || lerPreco(l.gratis) !== null ? '' : 'Use só o valor, como 50,00.');
      campo('capa').setCustomValidity(!l.capa || linkFoto(l.capa) ? '' : 'Use o link de uma foto do Google Drive ou um que comece com https://');
      const quando = situacao(l.horario);
      s.querySelector('#hz').textContent = !l.horario ? '' : quando ? `Agora o cardápio mostra: ${quando.texto}.` : 'O horário aparece como você escreveu. Para mostrar sozinho se está aberta, escreva como: Terça a domingo, das 18h às 23h.';
      s.querySelector('#zap').innerHTML = tel ? `Número completo: <b>${formatarTelefone(tel)}</b>. <a target="_blank" rel="noopener" href="${linkWhatsApp(tel, 'Teste do meu cardápio digital')}">Testar no WhatsApp</a>` : '';
      salvar();
      previa();
    };
    telefone(campo('whatsapp'));
    dinheiro(campo('taxa'));
    dinheiro(campo('gratis'));
    campo('taxa').addEventListener('blur', () => conferir());
    sugerir(campo('nome'), TIPOS, { noVazio: false });
    sugerir(campo('horario'), HORARIOS);
    atalhos(s.querySelector('#hs'), campo('horario'), [['Noite', HORARIOS[0]], ['Almoço', HORARIOS[1]], ['Comercial', HORARIOS[2]], ['Todos os dias', HORARIOS[3]]]);
    atalhos(s.querySelector('#ts'), campo('taxa'), [['A combinar', ''], ['Grátis', '0'], ['R$ 5,00', '5'], ['R$ 8,00', '8']]);
    atalhos(s.querySelector('#ps'), campo('preparo'), [['Não informar', ''], ['15 min', '15 min'], ['30 min', '30 min'], ['45 min', '45 min'], ['1 hora', '60 min']]);
    atalhos(s.querySelector('#gs'), campo('gratis'), [['Não tem', ''], ['R$ 50,00', '50'], ['R$ 80,00', '80'], ['R$ 100,00', '100']]);
    ligarFoto(f);
    if (noPainel()) {
      s.insertAdjacentHTML('beforeend', '<details class="perigo"><summary>Apagar ou recriar o cardápio</summary><p class="dica">Apagar manda a planilha para a lixeira do seu Google Drive, onde fica por 30 dias. O link e o QR Code param de funcionar.</p><div class="acoes"><button type="button" class="bt leve" id="apagar">Apagar este cardápio</button><button type="button" class="bt leve" id="sair">Só sair deste aparelho</button></div><p class="msg erro" id="ea" role="alert" hidden></p></details>');
      s.querySelector('#sair').onclick = e => zerar(e.target, 'Toque de novo: o cardápio continua no ar, só sai daqui');
      s.querySelector('#apagar').onclick = async e => {
        const b = e.target, r = s.querySelector('#ea');
        if (!b.dataset.certeza) { b.dataset.certeza = '1'; b.textContent = 'Toque de novo para apagar'; return; }
        b.disabled = true; r.hidden = true;
        try { await conta.entrar(); await conta.lixeira(g.id); zerar(); }
        catch (x) {
          if (x.tipo === 'sumiu') return zerar();
          r.textContent = x.tipo ? x.message : 'Não consegui apagar agora. Tente de novo.'; r.hidden = false; b.disabled = false;
        }
      };
    }
    f.oninput = conferir;
    f.onsubmit = e => { e.preventDefault(); if (noPainel()) return; l.whatsapp = formatarTelefone(lerTelefone(l.whatsapp)); ir(1); };
    conferir();
  }

  function telaProdutos(s) {
    s.innerHTML = `<h2>${noPainel() ? 'Produtos' : 'Monte seu cardápio'}</h2>${noPainel() ? '<p class="dica">Acabou algum? Desligue a chave ao lado dele.</p>' : ''}<div id="ed"></div>${noPainel() ? '' : nav(g.produtos.length > 0)}`;
    montarEditor(s.querySelector('#ed'), g.produtos, {
      modelos: produtosDoModelo, arquivo: auto(),
      mudou: () => { salvar(); previa(); const b = s.querySelector('[data-seguir]'); if (b) b.disabled = !g.produtos.length; },
    });
  }

  function telaPlanilha(s) {
    const tem = !!g.id;
    s.innerHTML = `<h2>${tem ? 'Atualize sua planilha' : 'Guarde tudo na sua planilha'}</h2>
      <p>${tem ? 'Só precisa copiar de novo se você mudou algo nos passos anteriores.' : 'O cardápio fica numa planilha do Google na sua conta, de graça. Você vai copiar, colar e pegar o endereço.'}</p>
      <ol><li>Copie o seu cardápio pronto.<div class="acoes"><button class="bt" id="cop">Copiar meu cardápio</button></div></li>
      <li>${tem ? 'Abra sua planilha, apague tudo (Ctrl + A e Delete), clique na primeira célula e cole.' : 'Abra uma planilha nova, clique na primeira célula, a A1, e cole.'} <span class="dica">No computador, <kbd>Ctrl + V</kbd>. No celular, toque e segure na célula e escolha Colar.</span><div class="acoes"><a class="bt leve" href="${tem ? linkPlanilha() : 'https://sheets.new'}" target="_blank" rel="noopener">${tem ? 'Abrir minha planilha' : 'Abrir planilha nova'}</a></div></li>
      <li>Confira se ficou parecido com isto:<div class="amostra" translate="no" tabindex="0" role="region" aria-label="Como a planilha deve ficar">${paraTabela(linhasModelo(g.loja, g.produtos).slice(0, 14), CORES[g.loja.cor])}</div><span class="dica">Tudo numa coluna só? Desfaça com Ctrl + Z, clique uma vez só na A1, sem entrar na célula, e cole de novo.</span></li>
      <li><label>Cole aqui o endereço da planilha<span class="dica">No computador, está na barra do navegador. No app do celular, use Compartilhar e Copiar link.</span><input id="link" inputmode="url" placeholder="https://docs.google.com/spreadsheets/d/..." value="${tem ? linkPlanilha() : ''}"></label></li></ol>
      <div id="r" role="status" class="msg" hidden></div>${nav(tem)}`;
    s.querySelector('#cop').onclick = e => { const l = linhasModelo(g.loja, g.produtos); copiar(paraTSV(l), e.target, paraTabela(l, CORES[g.loja.cor])); };
    s.querySelector('#link').oninput = e => {
      const r = s.querySelector('#r'), id = idDaPlanilha(e.target.value) ?? '';
      if (id !== g.id) { g.id = id; g.feito = 2; salvar(); }
      s.querySelector('[data-seguir]').disabled = !id;
      r.hidden = !e.target.value.trim();
      aviso(r, id ? 'ok' : 'erro', id ? 'Link certo. Pode continuar.' : 'Este não é o endereço de uma planilha do Google. Ele começa com <b>docs.google.com/spreadsheets/d/</b>');
    };
  }

  function telaLiberar(s) {
    s.innerHTML = `<h2>Libere a leitura da planilha</h2>
      <p>Assim o cardápio consegue mostrar seus produtos. Quem tem o link só consegue ver, não mudar.</p>
      <div class="acoes"><a class="bt" href="${linkPlanilha()}" target="_blank" rel="noopener">Abrir minha planilha</a></div>
      <ol><li>Toque em <b>Compartilhar</b>, no canto de cima.</li><li>Em "Acesso geral", troque "Restrito" por <b>Qualquer pessoa com o link</b>.</li><li>Confira se ao lado está <b>Leitor</b> e toque em Concluído.</li></ol>
      <div class="desenho" aria-hidden="true"><span>Acesso geral</span><div><b>Qualquer pessoa com o link ▾</b><b>Leitor ▾</b></div></div>
      <p class="dica">Quem tiver o link pode ver a planilha inteira. Não ponha nela senhas, dados de clientes nem custos.</p>
      <div id="r" class="msg" role="status">Conferindo…</div><div id="dif"></div>${nav(false)}`;
    const minha = vez, r = s.querySelector('#r'), seguir = s.querySelector('[data-seguir]'), dif = s.querySelector('#dif');
    const lista = x => `<ul>${x.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    let ocupado = false;
    const testar = async () => {
      if (ocupado || document.hidden) return;
      ocupado = true;
      try {
        const d = await buscar(g.id);
        if (minha !== vez) return;
        seguir.disabled = d.erros.length > 0;
        const extra = d.avisos.length ? `<br>Vale arrumar, mas não impede de continuar:${lista(d.avisos)}` : '';
        dif.innerHTML = '';
        if (d.erros.length) {
          g.feito = 3; salvar();
          aviso(r, 'erro', `<b>Já consigo ler a planilha, mas ${d.erros.length === 1 ? 'falta arrumar uma coisa' : `falta arrumar ${d.erros.length} coisas`}:</b>${lista(d.erros)}${extra}`);
          return;
        }
        const n = d.produtos.length;
        aviso(r, 'ok', `<b>Funcionou!</b> Achei ${n === 1 ? '1 produto' : `${n} produtos`}, e os pedidos vão para ${formatarTelefone(d.loja.whatsapp)}.${extra}`);
        const daPlanilha = lojaParaCampos(d.loja);
        if (paraTSV(linhasModelo(daPlanilha, d.produtos)) === paraTSV(linhasModelo(g.loja, g.produtos))) return;
        dif.innerHTML = '<div class="msg"><b>A planilha está diferente do que você montou aqui.</b> O cliente vê o que está na planilha.<div class="acoes"><button class="bt leve" id="usar">Trazer da planilha para cá</button><button class="bt leve" id="colar">Copiar daqui para a planilha</button></div></div>';
        dif.querySelector('#colar').onclick = () => ir(2);
        dif.querySelector('#usar').onclick = () => {
          g.loja = daPlanilha;
          g.produtos.splice(0, g.produtos.length, ...d.produtos.map(({ linha, ...p }) => p));
          salvar(); previa(); dif.innerHTML = '<p class="msg ok">Pronto, agora está tudo igual.</p>';
        };
      } catch (e) {
        if (minha !== vez) return;
        seguir.disabled = true;
        aviso(r, e.tipo === 'fechada' ? '' : 'erro', {
          fechada: 'Ainda não consigo ler a planilha. Siga os passos acima: eu confiro sozinho e aviso aqui quando der certo.',
          'nao-existe': 'Não encontrei essa planilha. Volte um passo e copie o endereço de novo.',
          offline: 'Você está sem internet. Assim que voltar, eu confiro de novo.',
        }[e.tipo] ?? 'O Google demorou para responder. Vou tentar de novo em instantes.');
      } finally {
        ocupado = false;
        // Deu certo: para de perguntar a cada 5 s e confere só quando a pessoa voltar à aba.
        if (minha === vez && !seguir.disabled) clearInterval(relogio);
      }
    };
    aoVoltar = testar; relogio = setInterval(testar, 5000); testar();
  }

  function telaTestar(s) {
    s.innerHTML = `<h2>Faça um pedido de teste</h2>
      <p>Abra o cardápio como se fosse um cliente, escolha um produto e envie. O pedido vai marcado como teste.</p>
      <div class="acoes"><a class="bt" href="${endereco()}&teste=1" target="_blank">Abrir cardápio de teste</a></div>
      <label class="check"><input type="checkbox" id="ok"> O pedido chegou no WhatsApp da loja</label>
      <p class="dica">Não chegou? Confira se você tocou em enviar dentro do WhatsApp e se o número na planilha está certo.</p>${nav(false)}`;
    s.querySelector('#ok').onchange = e => { s.querySelector('[data-seguir]').disabled = !e.target.checked; };
  }

  async function telaDivulgar(s) {
    const minha = vez, painel = noPainel(), titulo = painel ? 'Divulgue seu cardápio' : 'Pronto! Agora é só divulgar';
    s.innerHTML = `<h2>${titulo}</h2><div id="corpo"><p role="status">Criando o QR Code…</p></div>${painel ? '' : '<div class="nav"><button class="bt leve" data-voltar>Voltar</button></div>'}`;
    if (!window.qrcode) await new Promise((ok, erro) => { document.head.append(Object.assign(document.createElement('script'), { src: 'vendor/qrcode.min.js', onload: ok, onerror: erro })); }).catch(() => {});
    if (minha !== vez) return;
    if (!window.qrcode) { s.querySelector('p').textContent = 'Não consegui criar o QR Code. Confira a internet e recarregue a página.'; return; }
    const q = qrcode(0, 'M');
    q.addData(endereco()); q.make();
    s.querySelector('#corpo').innerHTML = `${(() => { const k = g.cartaz ??= { nome: true, passos: true, horario: true, link: false }; return `<div translate="no" class="cartaz ${Object.keys(k).filter(x => !k[x]).map(x => 'sem-' + x).join(' ')}" style="--c:${CORES[g.loja.cor] ?? CORES.Vermelho}"><div class="faixa-cartaz"><strong>${esc(g.loja.nome)}</strong><span>Cardápio e pedido pelo celular</span></div><div class="qr"><img src="${q.createDataURL(8, 16)}" alt="QR Code do cardápio"></div><b class="chamada">Aponte a câmera do celular</b><ol><li>Escolha o que quer</li><li>Confira o pedido</li><li>Envie pelo WhatsApp</li></ol>${g.loja.horario ? `<small class="hora-cartaz">${esc(g.loja.horario)}</small>` : ''}<small class="link-cartaz">${esc(endereco().replace(/^https?:\/\//, ''))}</small></div>
      <div class="itens-cartaz" role="group" aria-label="O que aparece no cartaz, além do QR Code"><span>No cartaz:</span>${[['nome', 'Nome da loja'], ['passos', 'Os 3 passos'], ['horario', 'Horário'], ['link', 'Link escrito']].map(([v, n]) => `<button type="button" data-ck="${v}" aria-pressed="${!!k[v]}">${n}</button>`).join('')}</div>`; })()}
      <label>Link do cardápio<input readonly id="lk" value="${esc(endereco())}"></label>
      <h3 class="sub">Mandar para os clientes</h3>
      <div class="acoes grade3"><a class="bt zap" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Faça seu pedido na ${g.loja.nome}: ${endereco()}`)}">${icone('zap')}Mandar no WhatsApp</a><button class="bt leve" id="cop">${icone('link')}Copiar link</button><button class="bt leve" id="imp">${icone('imprimir')}Imprimir cartaz</button></div>
      <h3 class="sub">Conferir</h3>
      ${painel ? `<p class="msg aviso" id="pend" ${retrato() !== g.publicado ? '' : 'hidden'}><b>Falta publicar.</b> O cardápio no ar ainda não tem suas últimas mudanças (como capa, preços ou produtos novos). Toque em <b>Publicar mudanças</b>, embaixo, e depois abra o cardápio.</p>` : ''}
      <div class="abrir-cardapio"><a class="bt leve" id="ver" href="${endereco()}" target="_blank">${icone('olho')}Abrir o cardápio</a><label class="como-teste"><input type="checkbox" role="switch" class="liga" id="comoteste"><span>Como pedido de teste</span></label></div>
      ${painel ? `<p class="dica">Pedido de teste chega marcado como teste e funciona mesmo com a loja fechada. O link e o QR Code não mudam quando você muda produtos e preços.</p>` : `<a class="bt leve" href="${linkPlanilha()}" target="_blank" rel="noopener">Mudar produtos</a></div>
      <div class="msg ok"><b>No dia a dia, mexa direto na planilha:</b> o cardápio muda junto, e o link e o QR Code continuam os mesmos.<ul><li><b>Acabou um produto?</b> Ponha Não na coluna Disponível.</li><li><b>Vai fechar hoje?</b> Ponha Não em Aberta, no começo.</li><li><b>Mudou o preço?</b> Escreva o novo por cima.</li></ul></div>`}`;
    s.querySelector('#cop').onclick = e => copiar(endereco(), e.target);
    s.querySelector('#imp').onclick = () => print();
    s.querySelector('.itens-cartaz').onclick = e => { const b = e.target.closest('[data-ck]'); if (!b) return; const v = b.dataset.ck, on = !g.cartaz[v]; g.cartaz[v] = on; salvar(); b.setAttribute('aria-pressed', on); s.querySelector('.cartaz').classList.toggle('sem-' + v, !on); };
    const ver = s.querySelector('#ver'), ct = s.querySelector('#comoteste');
    ct.onchange = () => { ver.href = endereco() + (ct.checked ? '&teste=1' : ''); };
    s.querySelector('#lk').onfocus = e => e.target.select();
  }

  function telaPublicar(s) {
    s.innerHTML = `<h2>Publique seu cardápio</h2>
      <p>Entre com sua conta do Google e pronto: eu guardo o cardápio nela e crio o seu link. Não precisa mexer em planilha.</p>
      <div class="acoes"><button class="bt grande" id="pub">Entrar com o Google e publicar</button></div>
      <p class="msg" id="r" role="status" hidden></p>
      <ul class="dica"><li>É de graça, e tudo fica na sua conta.</li><li>O site só alcança os arquivos que ele mesmo cria. Seus outros arquivos ficam fora.</li><li>Qualquer pessoa com o link vê o cardápio, e só você muda.</li></ul>
      <div class="nav"><button class="bt leve" data-voltar>Voltar</button><span></span></div>
      <details class="outras"><summary>Outras opções</summary><p class="dica">Sem login no Google: você mesmo cola o cardápio numa planilha e copia o link. Dá mais trabalho.</p><button type="button" class="bt leve" id="mao">Fazer a planilha na mão</button></details>`;
    s.querySelector('#pub').onclick = e => publicar(e.target, s.querySelector('#r'));
    s.querySelector('#mao').onclick = () => {
      g.manual = true;
      // Sem a conta do Google não há para onde enviar as fotos do aparelho.
      for (const p of g.produtos) if (p.foto.startsWith('data:')) p.foto = '';
      if (g.loja.capa.startsWith('data:')) g.loja.capa = '';
      ir(2);
    };
  }

  // Cada parte que dá certo fica salva: se cair no meio, o próximo toque continua dali.
  async function publicar(botao, r) {
    const l = g.loja, texto = botao.textContent;
    const dizer = (t, tipo = '') => { r.hidden = false; r.className = 'msg ' + tipo; r.textContent = t; };
    if (!l.nome || !lerTelefone(l.whatsapp) || (l.taxa && lerPreco(l.taxa) === null)) {
      if (noPainel()) { aba = 'loja'; desenhar(); app.querySelector('.passo form').reportValidity(); } else ir(0);
      return;
    }
    if (!g.produtos.length) return dizer('Adicione pelo menos um produto antes de publicar.', 'erro');
    l.whatsapp = formatarTelefone(lerTelefone(l.whatsapp));
    botao.disabled = true; botao.textContent = 'Publicando…'; ocupado = true;
    const novo = !g.doApp, minha = vez;
    try {
      dizer('Esperando o Google…');
      await conta.entrar();
      const comFoto = [[l, 'capa', 'capa'], ...g.produtos.map(p => [p, 'foto', p.nome])].filter(([o, k]) => o[k].startsWith('data:'));
      for (const [i, [o, k, nome]] of comFoto.entries()) {
        dizer(`Enviando foto ${i + 1} de ${comFoto.length}…`);
        const antes = o[k], link = await conta.enviarFoto(antes, nome);
        if (o[k] === antes) o[k] = link;
        salvar();
      }
      dizer('Guardando o cardápio…');
      if (!g.id) { g.id = await conta.criar(l.nome); g.manual = false; salvar(); }
      const foi = retrato();
      const linhas = linhasModelo(l, g.produtos);
      linhas[0][2] = 'Feita pelo painel do cardápio. Prefira mudar por lá.';
      await conta.gravar(g.id, linhas, CORES[l.cor]);
      if (!g.pronta) { await conta.preparaPlanilha(g.id); g.pronta = true; }
      ocupado = false; g.doApp = true; g.publicado = foi; salvar();
      if (novo && minha === vez) { aba = 'divulgar'; desenhar(); scrollTo(0, 0); app.querySelector('.passo h2').focus(); }
    } catch (e) {
      dizer(e.tipo ? e.message : 'Algo deu errado. Tente de novo.', 'erro');
      if (e.tipo === 'sumiu' && g.doApp) {
        r.insertAdjacentHTML('beforeend', ' <button type="button" class="texto">Criar outra (o link muda)</button>');
        r.querySelector('button').onclick = () => { Object.assign(g, { id: '', doApp: false, pronta: false, publicado: '', passo: 2, feito: 2 }); ir(2); };
      }
    } finally {
      ocupado = false;
      if (botao.isConnected) { botao.disabled = false; botao.textContent = texto; aoSalvar?.(true); }
    }
  }

  // Continua em outro aparelho: procura na conta o cardápio feito por este site.
  async function recuperar(botao, r) {
    botao.disabled = true; r.hidden = true;
    try {
      await conta.entrar();
      const id = await conta.achar();
      if (!id) throw Object.assign(new Error('Não achei nenhum cardápio nesta conta. Confira se é a mesma conta de antes, ou crie um novo aqui.'), { tipo: 'vazio' });
      const d = await buscar(id);
      if (!d.loja || !d.produtos.length) throw Error();
      trazer(d);
      Object.assign(g, { id, doApp: true, pronta: true, publicado: retrato() });
      salvar(); aba = 'produtos'; desenhar();
    } catch (e) {
      r.textContent = e.tipo && e.message.length > 12 ? e.message : 'Não consegui abrir o cardápio agora. Tente de novo.';
      r.hidden = false; botao.disabled = false;
    }
  }
  const trazer = d => { g.loja = lojaParaCampos(d.loja); g.produtos.splice(0, g.produtos.length, ...d.produtos.map(({ linha, ...p }) => p)); };

  // Painel do dia a dia, depois da primeira publicação.
  const ABAS = { produtos: ['Produtos', telaProdutos], loja: ['Loja', telaLoja], divulgar: ['Divulgar', telaDivulgar] };
  let aba = 'produtos', ocupado = false, conferido = false;
  function desenharPainel() {
    montar(`<div class="guia"><header class="painel"><h1></h1><label class="chave"><input type="checkbox" role="switch" class="liga" id="aberta" ${g.loja.aberta ? 'checked' : ''}><span></span></label></header>
      <nav class="abas" aria-label="Partes do painel">${Object.entries(ABAS).map(([k, [n]]) => `<button type="button" data-a="${k}" ${k === aba ? 'aria-current="page"' : ''}>${icone(k)}${n}</button>`).join('')}</nav>
      <section class="passo"></section>
      <div class="publicar"><p id="r" class="msg" role="status" hidden></p><button class="bt grande" id="pub">Publicar mudanças</button></div></div>`, 'Como o cliente vê');
    const pub = app.querySelector('#pub'), r = app.querySelector('#r'), chave = app.querySelector('#aberta');
    app.querySelector('.abas').onclick = e => { const a = e.target.dataset.a; if (a && a !== aba) { aba = a; desenhar(); app.querySelector('.passo h2').focus({ preventScroll: true }); } };
    chave.onchange = () => { g.loja.aberta = chave.checked; salvar(); previa(); };
    pub.onclick = () => publicar(pub, r);
    aoSalvar = manterAviso => {
      app.querySelector('.painel h1').textContent = g.loja.nome || 'Sua loja';
      app.querySelector('.chave span').textContent = g.loja.aberta ? 'Recebendo pedidos' : 'Loja fechada';
      if (ocupado) return;
      const mudou = retrato() !== g.publicado;
      pub.hidden = !mudou;
      const pd = app.querySelector('#pend'); if (pd) pd.hidden = !mudou;
      if (manterAviso && mudou) return;
      r.hidden = false; r.className = mudou ? 'msg' : 'msg ok';
      r.textContent = mudou ? 'Há mudanças por publicar. Por enquanto, elas estão só neste navegador.' : 'Tudo publicado ✓ Guardado na sua planilha do Google.';
    };
    const s = app.querySelector('.passo');
    ABAS[aba][1](s);
    s.querySelector('h2').tabIndex = -1;
    aoSalvar(); previa();
    if (conferido) return;
    conferido = true;
    // Mudou em outro aparelho ou na planilha: traz para cá, desde que não haja nada por publicar.
    const minha = vez;
    buscar(g.id).then(d => {
      if (minha !== vez || ocupado || retrato() !== g.publicado || !d.loja || d.erros.length || !d.produtos.length) return;
      if (paraTSV(linhasModelo(lojaParaCampos(d.loja), d.produtos)) === g.publicado) return;
      trazer(d); g.publicado = retrato(); salvar(); desenhar();
    }, () => {});
  }

  // As escolhas que mudam tudo ficam juntas no topo, com palavras simples.
  function barra() {
    const b = [];
    if (CLIENTE_GOOGLE && !auto()) b.push(['auto', 'Usar o jeito fácil, com o Google', 'Sem copiar e colar planilha', true]);
    if (auto()) b.push(['tenho', 'Já fiz meu cardápio antes', 'Abrir o que está no seu Google']);
    if (g.feito || g.produtos.length || g.loja.nome) b.push(['zerar', 'Começar do zero', 'Apaga o que está nesta tela']);
    return b.length ? `<div class="opcoes-topo">${b.map(([id, t, d, forte]) => `<button type="button" id="${id}" class="${forte ? 'forte' : ''}"><b>${t}</b><span>${d}</span></button>`).join('')}</div><p class="msg erro" id="eb" role="alert" hidden></p>` : '';
  }
  function ligarBarra() {
    const q = s => app.querySelector('.opcoes-topo ' + s);
    q('#auto')?.addEventListener('click', () => {
      Object.assign(g, { manual: false, id: '', doApp: false, pronta: false, publicado: '', feito: 2 });
      for (const p of g.produtos) if (p.foto.startsWith('data:')) p.foto = '';
      ir(2);
    });
    q('#tenho')?.addEventListener('click', e => recuperar(e.currentTarget, app.querySelector('#eb')));
    q('#zerar')?.addEventListener('click', e => zerar(e.currentTarget, 'Toque de novo para apagar'));
  }

  // Sem segundo toque não apaga. O cardápio que já está no Google continua lá.
  function zerar(botao, pergunta) {
    if (botao && !botao.dataset.certeza) { botao.dataset.certeza = '1'; (botao.querySelector('b') ?? botao).textContent = pergunta; return; }
    try { localStorage.removeItem(CHAVE); } catch { /* bloqueado */ }
    Object.assign(g, { passo: 0, feito: 0, id: '', doApp: false, pronta: false, publicado: '', manual: undefined, produtos: [], loja: { nome: '', whatsapp: '', horario: '', taxa: '', gratis: '', pix: '', preparo: '', cor: 'Vermelho', capa: '', aberta: true } });
    aba = 'produtos'; conferido = false;
    desenhar(); scrollTo(0, 0);
  }

  const fluxo = () => auto()
    ? [['Sua loja', telaLoja], ['Produtos', telaProdutos], ['Publicar', telaPublicar]]
    : [['Sua loja', telaLoja], ['Produtos', telaProdutos], ['Planilha', telaPlanilha], ['Liberar', telaLiberar], ['Testar', telaTestar], ['Divulgar', telaDivulgar]];
  // Sem planilha não há como ficar nos passos seguintes.
  if (!g.id || auto()) { g.passo = Math.min(g.passo, 2); g.feito = Math.min(g.feito, 2); }
  desenhar();
}
