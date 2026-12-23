// Ajuda do lojista (botão "?") e novidades, na mesma janela. "so-novidades" mostra só a lista.
// Carregado só no painel: o cardápio do cliente, o exemplo e a prévia não baixam este arquivo.
import { LANG, LOC } from './i18n.js';
import { guardar, ler } from './dom.js';

// A mais recente fica em cima; a data dela é o que faz a janela abrir sozinha uma vez.
const NOVIDADES = [
  ['2026-12-23', 'O botão "?" reúne a ajuda, as novidades, onde ficam seus dados e como relatar um problema.'],
  ['2026-12-21', 'O botão de tema mostra um sol no claro e uma lua no escuro.'],
  ['2026-12-21', 'Primeira versão: cardápio com link e QR Code, e pedido pronto no WhatsApp.'],
];
const CHAVE = 'novidadeCardapio', ATUAL = NOVIDADES[0][0];
const data = d => new Date(d + 'T12:00:00').toLocaleDateString(LOC, { day: '2-digit', month: '2-digit', year: 'numeric' });

// Lido antes de o guia gravar: ele salva o rascunho vazio logo na primeira visita.
const vista = ler(CHAVE), guia = ler('guiaCardapio');
const jaUsava = !!(vista || guia?.id || guia?.produtos?.length || guia?.loja?.nome);

const dlg = Object.assign(document.createElement('dialog'), { id: 'dlgAjuda' });
dlg.setAttribute('aria-labelledby', 'tAjuda');
dlg.dataset.nosnippet = '';
dlg.innerHTML = `<div class="topo"><h2 id="tAjuda">Ajuda</h2><button type="button" class="x" data-x aria-label="Fechar">×</button></div>
  <section>
    <h3>Como usar</h3>
    <ol>
      <li>Em <b>Sua loja</b>, escreva o nome e o WhatsApp que recebe os pedidos.</li>
      <li>Em <b>Produtos</b>, comece por um exemplo pronto, cole uma lista ou adicione um por um.</li>
      <li>Em <b>Publicar</b>, entre com o Google. O site cria a planilha na sua conta e o link do cardápio. Prefere não entrar? Em <b>Outras opções</b>, copie o cardápio para uma planilha sua e cole o endereço dela no guia.</li>
      <li>Em <b>Divulgar</b>, faça um pedido de teste. Depois mande o link ou imprima o cartaz com o QR Code.</li>
      <li>O cliente escolhe e toca em enviar. O pedido chega pronto no seu WhatsApp, e você combina tudo por lá.</li>
      <li>Mudou um preço ou acabou um produto? Mude no painel e toque em <b>Publicar mudanças</b>. Se você fez a planilha à mão, mude direto nela.</li>
    </ol>
  </section>
  <section class="novidades">
    <h3>Novidades</h3>
    <ul>${NOVIDADES.map(([d, t]) => `<li><time datetime="${d}" translate="no">${data(d)}</time><span>${t}</span></li>`).join('')}</ul>
  </section>
  <section>
    <h3>Onde ficam meus dados</h3>
    <p><b>Cardápio publicado:</b> <span>fica numa planilha do Google na sua conta. As fotos enviadas pelo painel ficam no seu Google Drive. Quem tem o link do cardápio pode ver a planilha inteira, inclusive a chave Pix, mas não pode mudar nada. Não ponha nela senhas, custos nem dados de clientes.</span></p>
    <p><b>O que falta publicar:</b> <span>fica só neste navegador. Se você limpar os dados dele antes de publicar, isso some.</span></p>
    <p><b>Login do Google:</b> <span>o acesso fica só na memória desta página e vale cerca de uma hora. O site só mexe nos arquivos que ele mesmo criou.</span></p>
    <p><b>Pedidos:</b> <span>vão pelo WhatsApp do cliente para o seu. O Bateu Fome não tem servidor próprio e não recebe os pedidos nem os dados da loja.</span></p>
    <p><b>Limpou o navegador ou trocou de aparelho?</b> <span>O cardápio publicado continua no ar, com o mesmo link. Para voltar ao painel, toque em "Já fiz meu cardápio antes", no começo do guia, e entre com a mesma conta: ele abre o cardápio mais recente dela. Se você fez a planilha à mão, continue mudando direto nela.</span></p>
    <p><b>Quer uma cópia?</b> <span>Abra a planilha do cardápio no seu Google Drive e baixe pelo menu Arquivo.</span></p>
  </section>
  <section>
    <h3>Relatar problema</h3>
    <p>Algo não funcionou ou ficou confuso? Conte o que aconteceu. Os dados da sua loja não vão junto.</p>
    <div class="acoes"><a class="bt leve" href="https://paulomunari.com.br/relatar/?projeto=bateu-fome&amp;lang=${LANG}" target="_blank" rel="noopener">Relatar problema</a></div>
  </section>
  <div class="acoes fixas"><button type="button" class="bt" data-x>Entendi</button></div>`;
document.body.append(dlg);

const botao = Object.assign(document.createElement('button'), { type: 'button', className: 'ico-topo', id: 'bAjuda', title: 'Ajuda' });
botao.setAttribute('aria-label', 'Ajuda');
botao.setAttribute('aria-haspopup', 'dialog');
botao.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4M12 17.4v.1"/></svg>';
document.querySelector('#bMenu').before(botao);

function abrir(soNovidades) {
  dlg.classList.toggle('so-novidades', soNovidades);
  dlg.querySelector('h2').textContent = soNovidades ? 'Novidades' : 'Ajuda';
  dlg.showModal(); dlg.scrollTop = 0;
  dlg.querySelector(soNovidades ? '.fixas button' : '.x').focus();
  guardar(CHAVE, ATUAL);
}
botao.onclick = () => abrir(false);
dlg.addEventListener('close', () => { if (!dlg.classList.contains('so-novidades')) botao.focus(); });

// Fecha no toque fora. Quem começa a selecionar um texto dentro e solta fora não fecha a janela.
const fora = e => { const r = dlg.getBoundingClientRect(); return e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
let comecouFora = false;
dlg.addEventListener('pointerdown', e => { comecouFora = fora(e); });
dlg.addEventListener('click', e => { if (e.target.closest('[data-x]') || (comecouFora && fora(e))) dlg.close(); });

// Novidades: uma vez, só para quem já usava. Com outro aviso na tela, ficam para a próxima abertura.
if (!jaUsava) guardar(CHAVE, ATUAL);
else if (vista !== ATUAL) setTimeout(() => {
  if (!document.querySelector('dialog[open], #avisoLgpd:not([hidden]), #sugereIdioma:not([hidden])')) abrir(true);
}, 400);
