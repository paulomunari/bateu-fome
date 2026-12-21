// Funções puras: leitura da planilha, preços e texto do pedido.
import { MODELOS, modeloPara } from './modelos.js';

export function lerCSV(texto) {
  const linhas = [];
  let linha = [], campo = '', aspas = false;
  const t = texto.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas;
}

export const normal = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

// Devolve centavos, ou null se não for um preço.
export function lerPreco(s) {
  let t = String(s ?? '').replace(/R\$|\s|reais$/gi, '');
  if (!/^\d[\d.]*(,\d{1,2})?$/.test(t)) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export const reais = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Devolve o número com 55 na frente, ou null.
export function lerTelefone(s) {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  return /^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(d) ? '55' + d : null;
}

export function formatarTelefone(t) {
  const d = t.slice(2), meio = d.length - 4;
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`;
}

// Formata o que já foi digitado: "(11", "(11) 98765", "(11) 98765-4321".
export function mascaraTelefone(s) {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d ? '(' + d : '';
  const corte = d[2] === '9' ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > corte ? '-' + d.slice(corte) : ''}`;
}

// Contraste suficiente para texto branco por cima.
export const CORES = { Vermelho: '#b3261e', Laranja: '#b54708', Verde: '#1b6e3c', Azul: '#1f5fbf', Roxo: '#6d3bb0', Rosa: '#b5276b', Preto: '#2b2727' };

// Aceita o link comum do Google Drive e do Dropbox. Devolve '' se não servir como foto.
export function linkFoto(s) {
  const t = String(s ?? '').trim();
  if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(t)) return t; // escolhida no aparelho, ainda não publicada
  if (!/^https:\/\/\S+$/i.test(t)) return '';
  const drive = t.match(/^https:\/\/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|(?:open|uc|thumbnail)\?(?:.*&)?id=)([\w-]{20,})/i);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w800`;
  if (/^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com|drive\.google\.com)\//i.test(t)) return '';
  if (/^https:\/\/www\.dropbox\.com\//i.test(t)) return t.replace(/([?&])dl=0/, '$1raw=1');
  return t;
}

export const idValido = id => /^[\w-]{20,100}$/.test(id ?? '');

export function idDaPlanilha(link) {
  const t = String(link ?? '').trim();
  const m = t.match(/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]+)/);
  return m && idValido(m[1]) ? m[1] : null;
}

// "Bacon R$ 4,00; Ovo R$ 2,50" vira uma lista. Também aceita =, dois-pontos e uma opção por linha.
// Tamanho precisa de preço; adicional sem preço é grátis.
function lerOpcoes(texto, linha, avisos, tamanho) {
  return String(texto ?? '').split(/[;\n]/).map(x => x.trim()).filter(Boolean).flatMap(x => {
    const m = x.match(/^(.+?)\s*[=:]\s*(.*)$/) ?? x.match(/^(.+?)[\s-]+(R\$\s*\S+|\d[\d.]*,\d{2})$/i);
    const nome = m ? m[1].trim() : x;
    const preco = m ? lerPreco(m[2]) : tamanho ? null : 0;
    if (preco === null) {
      avisos.push(`Linha ${linha}: não entendi ${tamanho ? 'o tamanho' : 'o adicional'} "${x}". Escreva assim: ${tamanho ? 'Média R$ 42,00; Grande R$ 54,00' : 'Bacon R$ 4,00; Ovo R$ 2,50'}`);
      return [];
    }
    return [{ nome, preco }];
  });
}

// Nomes parecidos que as pessoas usam nos títulos.
const APELIDOS = { valor: 'preco', nome: 'produto', item: 'produto', tamanho: 'tamanhos', adicional: 'adicionais', extras: 'adicionais', imagem: 'foto', 'nome da loja': 'loja', telefone: 'whatsapp', taxa: 'taxa de entrega', capa: 'foto de capa' };
const titulo = s => { const t = normal(s).replace(/[:*]+$/, '').trim(); return APELIDOS[t] ?? t; };
// Inclui FALSE e FALSO, que é o que uma caixa de seleção desmarcada escreve.
const negado = s => /^(nao|n|0|false|falso|fechada|fechado|esgotado|acabou|em falta)$/.test(normal(s));

export function lerPlanilha(csv) {
  const linhas = lerCSV(csv), erros = [], avisos = [], produtos = [], dados = {};
  const topo = linhas.findIndex(l => l.some(c => titulo(c) === 'produto') && l.some(c => titulo(c) === 'preco'));
  if (topo < 0) {
    return { loja: null, produtos, avisos, erros: ['Não achei a linha de títulos com "Produto" e "Preço". Copie o modelo de novo e cole na célula A1.'] };
  }
  for (const l of linhas.slice(0, topo)) if (l[0]) dados[titulo(l[0])] = (l[1] ?? '').trim();

  const taxaTexto = dados['taxa de entrega'] ?? '', gratisTexto = dados['entrega gratis a partir de'] ?? '';
  const loja = {
    nome: dados['loja'] || '',
    whatsapp: lerTelefone(dados['whatsapp']),
    horario: dados['horario'] || '',
    taxa: taxaTexto ? lerPreco(taxaTexto) : null, // null = a combinar
    cor: Object.keys(CORES).find(c => normal(c) === normal(dados['cor'])) ?? 'Vermelho',
    capa: linkFoto(dados['foto de capa']),
    aberta: !negado(dados['aberta']),
    pix: (dados['chave pix'] || '').trim(),
    preparo: Math.min(240, parseInt(dados['tempo de preparo'], 10) || 0), // minutos; 0 = não informado
    gratisAcima: gratisTexto ? lerPreco(gratisTexto) : null, // pedido a partir deste valor não paga entrega
  };
  if (!loja.nome) erros.push('Falta o nome da loja, no começo da planilha.');
  if (!loja.whatsapp) erros.push('O WhatsApp da loja está vazio ou incompleto. Use DDD e número: (11) 98765-4321');
  if (gratisTexto && loja.gratisAcima === null) erros.push(`Não entendi o valor da entrega grátis "${gratisTexto}". Use só o valor, como 50,00, ou deixe vazio.`);
  if (taxaTexto && loja.taxa === null) erros.push(`Não entendi a taxa de entrega "${taxaTexto}". Use só o valor, como 5,00, ou deixe vazio.`);

  const AJUDA_FOTO = 'Use o link de uma foto do Google Drive ou um link que começa com https://';
  if (dados['foto de capa'] && !loja.capa) avisos.push(`A foto de capa não pode ser usada. ${AJUDA_FOTO}`);
  if (dados['cor'] && normal(loja.cor) !== normal(dados['cor'])) avisos.push(`Não conheço a cor "${dados['cor']}". Use ${Object.keys(CORES).join(', ')}.`);

  const col = {};
  linhas[topo].forEach((c, i) => { col[titulo(c)] ??= i; });
  for (let i = topo + 1; i < linhas.length; i++) {
    const v = nome => (linhas[i][col[nome]] ?? '').trim(), n = i + 1;
    const nome = v('produto');
    if (!nome) {
      if (v('preco') || v('descricao')) erros.push(`Linha ${n}: está sem o nome do produto.`);
      continue;
    }
    const tamanhos = lerOpcoes(v('tamanhos'), n, avisos, true);
    const preco = tamanhos.length ? Math.min(...tamanhos.map(t => t.preco)) : lerPreco(v('preco'));
    if (preco === null) {
      erros.push(v('preco') ? `Linha ${n}: não entendi o preço "${v('preco')}" de ${nome}.` : `Linha ${n}: ${nome} está sem preço.`);
      continue;
    }
    const foto = v('foto');
    if (foto && !linkFoto(foto)) avisos.push(`Linha ${n}: a foto de ${nome} não pode ser usada. ${AJUDA_FOTO}`);
    produtos.push({
      linha: n, nome, preco, categoria: v('categoria') || 'Outros', descricao: v('descricao'),
      tamanhos, adicionais: lerOpcoes(v('adicionais'), n, avisos),
      foto: linkFoto(foto),
      disponivel: !negado(v('disponivel')),
    });
  }
  if (!produtos.length && !erros.length) erros.push('A planilha ainda não tem nenhum produto.');
  return { loja, produtos, erros, avisos };
}

export const precoTexto = p => (p.tamanhos?.length > 1 ? 'a partir de ' : '') + reais(p.preco);

const opcoes = lista => lista.map(o => o.preco ? `${o.nome} ${reais(o.preco)}` : o.nome).join('; ');
// O que muda todo dia vem primeiro, para aparecer no celular sem rolar para o lado.
const COLUNAS = ['Disponível', 'Produto', 'Preço', 'Categoria', 'Tamanhos', 'Adicionais', 'Descrição', 'Foto'];
const linhaProduto = p => [
  p.disponivel ? 'Sim' : 'Não', p.nome, p.tamanhos.length ? '' : reais(p.preco), p.categoria,
  p.tamanhos.map(t => `${t.nome} ${reais(t.preco)}`).join('; '), opcoes(p.adicionais), p.descricao, p.foto,
];

const COLUNAS_MODELO = ['Categoria', 'Produto', 'Descrição', 'Preço', 'Tamanhos', 'Adicionais', 'Foto', 'Disponível'];
export const produtosDoModelo = nome => lerPlanilha(paraCSV([COLUNAS_MODELO, ...MODELOS[nome]])).produtos.map(({ linha, ...p }) => p);

// "produtos" vem do editor; sem ele, usa o exemplo que combina com o nome da loja.
// A terceira coluna do começo é só ajuda: a leitura ignora.
export function linhasModelo(loja, produtos) {
  const taxa = lerPreco(loja.taxa), gratis = lerPreco(loja.gratis);
  return [
    ['MINHA LOJA', '', 'Mude as células brancas quando quiser. O cardápio muda junto.'],
    ['Loja', loja.nome],
    ['WhatsApp', loja.whatsapp, 'Com DDD. É para onde vão os pedidos.'],
    ['Horário', loja.horario, 'Como: Terça a domingo, das 18h às 23h'],
    ['Taxa de entrega', taxa === null ? '' : reais(taxa), 'Vazio é a combinar. 0 é grátis.'],
    ['Entrega grátis a partir de', gratis ? reais(gratis) : '', 'Pedido a partir deste valor não paga entrega. Vazio: sempre paga.'],
    ['Tempo de preparo', loja.preparo ? `${parseInt(loja.preparo, 10)} min` : '', 'Em minutos. O cliente escolhe a hora de retirar a partir dele.'],
    ['Chave Pix', loja.pix || '', 'Opcional. O cliente recebe o Pix copia e cola com o valor do pedido.'],
    ['Aberta', loja.aberta === false ? 'Não' : 'Sim', 'Ponha Não para parar de receber pedidos.'],
    ['Cor', loja.cor || 'Vermelho', Object.keys(CORES).join(', ')],
    ['Foto de capa', linkFoto(loja.capa), 'Link de uma foto do Google Drive, se quiser.'],
    [],
    ['MEUS PRODUTOS', '', 'Um por linha. Acabou? Ponha Não em Disponível.'],
    [...COLUNAS],
    ...(produtos?.length ? produtos : produtosDoModelo(modeloPara(loja.nome))).map(linhaProduto),
  ];
}

// Volta a loja lida da planilha para o formato dos campos do guia.
export const lojaParaCampos = l => ({
  nome: l.nome, whatsapp: l.whatsapp ? formatarTelefone(l.whatsapp) : '', horario: l.horario,
  taxa: l.taxa === null ? '' : reais(l.taxa), cor: l.cor, capa: l.capa, aberta: l.aberta,
  gratis: l.gratisAcima ? reais(l.gratisAcima) : '', pix: l.pix || '', preparo: l.preparo ? `${l.preparo} min` : '',
});

// Horários para retirar: a partir de agora + preparo, de 15 em 15 minutos, pelas próximas 3 horas
// ou até a loja fechar ("faltam" = minutos até fechar), o que vier antes.
export function horariosRetirada(preparo, agora = new Date(), faltam = 180) {
  const fim = agora.getTime() + Math.min(faltam, 180) * 60000;
  const t = new Date(agora.getTime() + preparo * 60000), lista = [];
  t.setSeconds(0, 0); t.setMinutes(Math.ceil(t.getMinutes() / 15) * 15);
  for (let i = 0; i < 12 && t.getTime() <= fim; i++, t.setMinutes(t.getMinutes() + 15)) lista.push(`${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`);
  return lista;
}

// Taxa que vale para este pedido: some quando o subtotal chega ao valor da entrega grátis.
export const taxaDoPedido = (loja, sub) => loja.gratisAcima && sub >= loja.gratisAcima ? 0 : loja.taxa;

// Entende um cardápio colado como texto: "X-Salada (pão e queijo) ... R$ 18,90".
// Linha sem preço vira categoria, ou descrição quando vem logo abaixo de um produto.
export function lerLista(texto) {
  const achados = [];
  let categoria = 'Outros', anterior = null;
  for (const crua of String(texto ?? '').split('\n')) {
    const l = crua.replace(/[*_~\t]+/g, ' ').replace(/\s+/g, ' ').replace(/^[^\p{L}\d(]+/u, '').trim();
    if (!l) { anterior = null; continue; }
    const m = l.match(/^(.*?\p{L}.*?)[\s.…:=–—-]*(?:R\$ ?|(?<=[\s.…:=–—-]))(\d{1,3}(?:\.\d{3})+,\d{2}|\d{1,4}(?:[.,]\d{1,2})?)(?: ?reais)?$/iu);
    const preco = m && lerPreco(m[2]);
    if (m && preco !== null) {
      const partes = m[1].match(/^(.+?) ?\((.+)\)$/);
      anterior = { categoria, nome: partes ? partes[1] : m[1], descricao: partes ? partes[2] : '', preco, tamanhos: [], adicionais: [], foto: '', disponivel: true };
      achados.push(anterior);
    } else if (anterior && !anterior.descricao && (/^[(\p{Ll}]/u.test(l) || l.includes(','))) {
      anterior.descricao = l.replace(/^\(|\)$/g, '');
    } else { categoria = l.replace(/[\s:–—-]+$/, '').slice(0, 40); anterior = null; }
  }
  return achados;
}

// Sem tabulação nem quebra dentro da célula; = + - @ no começo virariam fórmula.
const celula = s => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/^[=+\-@]+/, '');
export const paraTSV = linhas => linhas.map(l => l.map(celula).join('\t')).join('\n');
export const paraCSV = linhas => linhas.map(l => l.map(c => `"${celula(c).replace(/"/g, '""')}"`).join(',')).join('\n');

// A mesma planilha como tabela colorida. O Google Planilhas aproveita as cores ao colar.
const LARGURAS = [130, 210, 110, 120, 270, 300, 300, 220];
export function paraTabela(linhas, cor = CORES.Vermelho) {
  const e = s => celula(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const base = 'padding:5px 8px;vertical-align:middle;font-family:Arial;font-size:10pt;overflow:hidden;white-space:nowrap;';
  const faixa = `background-color:${cor};color:#ffffff;font-weight:bold;`, borda = 'border:1px solid #d9d2ca;';
  const topo = linhas.findIndex(l => l[1] === 'Produto');
  const titulo = l => l.length > 0 && !l[1] && l[0] === l[0].toUpperCase();
  // Antes dos produtos, o título e a ajuda ocupam várias colunas para não sair cortados.
  const junta = (l, n, c) => n >= topo || !l.length ? 1 : c === 2 ? LARGURAS.length - 2 : c === 0 && titulo(l) ? 2 : 1;
  const coberta = (l, n, c) => n < topo && l.length > 0 && (c > 2 || (c === 1 && titulo(l)));
  const estilo = (l, n, c) => {
    if (n === topo) return faixa + borda;
    if (n > topo) return borda + (c === 0 ? 'text-align:center;' + (l[0] === 'Não' ? 'background-color:#fdecea;color:#a3241c;font-weight:bold;' : 'background-color:#e7f5ec;color:#1b7a43;') : c === 1 ? 'font-weight:bold;' : '');
    if (!l.length) return '';
    if (titulo(l)) return c < 2 ? `color:${cor};font-weight:bold;font-size:13pt;` : 'color:#74675e;font-style:italic;';
    return c === 0 ? borda + 'background-color:#f3ece4;font-weight:bold;' : c === 1 ? borda : 'color:#74675e;font-style:italic;';
  };
  return `<table style="border-collapse:collapse;table-layout:fixed" cellspacing="0"><colgroup>${LARGURAS.map(w => `<col width="${w}">`).join('')}</colgroup><tbody>${linhas.map((l, n) => `<tr style="height:28px">${LARGURAS.map((_, c) => coberta(l, n, c) ? '' : `<td${junta(l, n, c) > 1 ? ` colspan="${junta(l, n, c)}"` : ''} style="${base}${estilo(l, n, c)}">${e(l[c])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

export const totalItem = i => (i.preco + i.adicionais.reduce((s, a) => s + a.preco, 0)) * i.qtd;

export function textoPedido({ loja, itens, entrega, nome, endereco, pagamento, troco, teste, retirada }) {
  const sub = itens.reduce((s, i) => s + totalItem(i), 0);
  const taxa = entrega ? taxaDoPedido(loja, sub) : 0;
  const t = [teste ? `*PEDIDO DE TESTE - ${loja.nome}*` : `*Novo pedido - ${loja.nome}*`, ''];
  for (const i of itens) {
    t.push(`${i.qtd}x ${i.nome}${i.tamanho ? ` (${i.tamanho})` : ''} - ${reais(totalItem(i))}`);
    for (const a of i.adicionais) t.push(`   + ${a.nome}`);
    if (i.obs) t.push(`   Obs.: ${i.obs}`);
  }
  t.push('', `Subtotal: ${reais(sub)}`);
  if (entrega) t.push(`Entrega: ${taxa === null ? 'a combinar' : taxa === 0 ? 'grátis' : reais(taxa)}`);
  t.push(`*Total: ${reais(sub + (taxa ?? 0))}${taxa === null ? ' + entrega' : ''}*`, '', `Nome: ${nome}`);
  t.push(entrega ? `Entregar em: ${endereco}` : retirada ? `*Retirar na loja às ${retirada}*` : `Retirar na loja${loja.preparo ? ` o quanto antes (pronto em uns ${loja.preparo} min)` : ''}`);
  const totalFinal = sub + (taxa ?? 0), trocoC = lerPreco(troco ?? '');
  t.push(`Pagamento: ${pagamento}${trocoC ? ` (troco para ${reais(trocoC)}${trocoC > totalFinal ? `: levar ${reais(trocoC - totalFinal)} de troco` : ''})` : troco ? ` (troco para ${troco})` : ''}`);
  if (pagamento === 'Pix') t.push('Comprovante do Pix: mando aqui nesta conversa.');
  return t.join('\n');
}

export const linkWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

// Busca do cliente: ignora acento, espaço e hífen, aceita as palavras em qualquer ordem
// e entende nomes comuns do mesmo produto ("cachorro quente" acha "Hot Dog").
const SINONIMOS = [
  ['cachorro quente', 'hot dog', 'hotdog', 'dogao'], ['refri', 'refrigerante'], ['batata', 'fritas'],
  ['xis', 'x '], ['hamburguer', 'burger', 'lanche'], ['acai', 'assai'], ['suco', 'natural'],
  ['milkshake', 'milk shake', 'shake'], ['sorvete', 'gelato'], ['coca', 'coca cola'], ['agua', 'mineral'],
];
const junto = s => normal(s).replace(/[\s\-_.]+/g, '');
export function casaBusca(alvo, consulta) {
  const a = ' ' + normal(alvo).replace(/[\-_.]+/g, ' ') + ' ', aj = junto(alvo), q = normal(consulta).replace(/[\-_.]+/g, ' ').trim();
  if (!q) return true;
  if (aj.includes(junto(q))) return true;
  // Troca cada sinônimo da consulta por "qualquer um do grupo".
  let partes = [q];
  for (const g of SINONIMOS) {
    const achou = g.find(s => q.includes(s.trim()));
    if (achou) partes = partes.flatMap(p => g.map(s => p.replace(achou.trim(), s.trim())));
    // Ainda digitando: "cacho" já vale por "cachorro quente" e pelos sinônimos dele.
    else if (q.length >= 3 && g.some(s => s.startsWith(q))) partes.push(...g.map(s => s.trim()));
  }
  return partes.some(p => p.split(' ').filter(Boolean).every(w => a.includes(w) || aj.includes(junto(w))));
}

// Troco: só faz sentido de um valor acima do total até uma nota razoável.
// Até R$ 200 para pedidos abaixo disso; acima, até a próxima centena + R$ 100.
export const trocoMaximo = total => Math.max(20000, Math.ceil(total / 10000) * 10000 + 10000);
export function sugestoesTroco(total) {
  const s = new Set([1000, 5000, 10000].map(n => Math.ceil((total + 1) / n) * n).concat([20000]));
  return [...s].filter(v => v > total && v <= trocoMaximo(total)).sort((a, b) => a - b).slice(0, 4);
}
export function erroTroco(troco, total) {
  const t = lerPreco(troco ?? '');
  if (!troco) return '';
  if (t === null) return 'Escreva só o valor, como 100,00.';
  if (t <= total) return `Precisa ser mais que ${reais(total)}. Se tiver o valor certo, deixe vazio.`;
  if (t > trocoMaximo(total)) return `Para este pedido, o troco vai até ${reais(trocoMaximo(total))}.`;
  return '';
}

// Pix copia e cola (BR Code estático) com o valor do pedido, no padrão do Banco Central.
const campoEMV = (id, v) => id + String(v.length).padStart(2, '0') + v;
const semAcento = (s, n) => normal(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, n) || 'LOJA';
function crc16(s) {
  let c = 0xFFFF;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
export function pixCopiaECola({ chave, nome, cidade = 'BRASIL', centavos, txid = '***' }) {
  const p = campoEMV('00', '01') + campoEMV('26', campoEMV('00', 'br.gov.bcb.pix') + campoEMV('01', chave.trim()))
    + campoEMV('52', '0000') + campoEMV('53', '986') + (centavos ? campoEMV('54', (centavos / 100).toFixed(2)) : '')
    + campoEMV('58', 'BR') + campoEMV('59', semAcento(nome, 25)) + campoEMV('60', semAcento(cidade, 15))
    + campoEMV('62', campoEMV('05', txid)) + '6304';
  return p + crc16(p);
}
