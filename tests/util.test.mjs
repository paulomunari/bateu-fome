import test from 'node:test';
import assert from 'node:assert/strict';
import * as u from '../js/util.js';
import { celulas } from '../js/google.js';
import { tipoDeComida } from '../js/desenhos.js';
import { situacao } from '../js/horario.js';
import { MODELOS } from '../js/modelos.js';

const loja = { nome: 'Lanchonete do Zé', whatsapp: '(11) 98765-4321', horario: '18h às 23h', taxa: '5,00' };

test('CSV com aspas, vírgula e quebra de linha', () => {
  assert.deepEqual(u.lerCSV('a,"b, ""c""\nd"\r\n1,2'), [['a', 'b, "c"\nd'], ['1', '2']]);
});
test('preços', () => {
  for (const [e, s] of [['18,90', 1890], ['R$ 1.234,50', 123450], ['12.5', 1250], ['1.234', 123400], ['0', 0], ['R$ 8,00', 800], ['abc', null], ['', null], ['-5', null]]) assert.equal(u.lerPreco(e), s, e);
  assert.equal(u.reais(123450), 'R$ 1.234,50');
});
test('telefones', () => {
  assert.equal(u.lerTelefone('(11) 98765-4321'), '5511987654321');
  assert.equal(u.lerTelefone('+55 11 98765-4321'), '5511987654321');
  assert.equal(u.lerTelefone('(55) 99876-5432'), '5555998765432');
  assert.equal(u.lerTelefone('98765-4321'), null);
  assert.equal(u.formatarTelefone('5511987654321'), '(11) 98765-4321');
});
test('máscara do telefone', () => {
  for (const [e, s] of [['4', '(4'], ['11', '(11'], ['(11) ', '(11'], ['119', '(11) 9'], ['11987654', '(11) 98765-4'], ['11987654321', '(11) 98765-4321'], ['1133334444', '(11) 3333-4444'], ['+55 11 98765-4321', '(11) 98765-4321'], ['', '']]) assert.equal(u.mascaraTelefone(e), s, e);
});
test('links de foto', () => {
  const id = '1AbCdEfGhIjKlMnOpQrStUvWx', certo = `https://drive.google.com/thumbnail?id=${id}&sz=w800`;
  assert.equal(u.linkFoto(`https://drive.google.com/file/d/${id}/view?usp=sharing`), certo);
  assert.equal(u.linkFoto(`https://drive.google.com/open?id=${id}`), certo);
  assert.equal(u.linkFoto('https://site.com/a.jpg'), 'https://site.com/a.jpg');
  for (const ruim of ['', 'foto.jpg', 'http://site.com/a.jpg', 'https://photos.app.goo.gl/abc', 'javascript:alert(1)']) assert.equal(u.linkFoto(ruim), '', ruim);
});
test('cor da loja', () => {
  const l = u.linhasModelo({ ...loja, cor: 'Verde' });
  assert.equal(u.lerPlanilha(u.paraCSV(l)).loja.cor, 'Verde');
  l.find(r => r[0] === 'Cor')[1] = 'Bege';
  assert.match(u.lerPlanilha(u.paraCSV(l)).avisos[0], /cor "Bege"/);
});
test('desenho pelo nome ou pela categoria', () => {
  for (const [n, c, t] of [['X-Bacon', '', 'burger'], ['Batata frita', 'Porções', 'batata'], ['Refrigerante lata', '', 'lata'], ['Suco de laranja', 'Bebidas', 'suco'], ['Café', '', 'cafe'], ['Açaí 500 ml', '', 'tigela'], ['Espaguete à bolonhesa', 'Massas', 'prato'], ['Da casa', 'Pizzas', 'pizza'], ['Bife na chapa', '', 'prato']]) assert.equal(tipoDeComida(n, c), t, n);
});
test('link da planilha', () => {
  const id = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';
  assert.equal(u.idDaPlanilha(`https://docs.google.com/spreadsheets/d/${id}/edit?gid=0#gid=0`), id);
  assert.equal(u.idDaPlanilha(`https://docs.google.com/spreadsheets/u/1/d/${id}/edit`), id);
  assert.equal(u.idDaPlanilha('https://docs.google.com/spreadsheets/d/e/2PACX-1vabcdefghijklmnopqrstu/pubhtml'), null);
  assert.equal(u.idDaPlanilha('https://google.com'), null);
});
test('modelo lido de volta sem erros', () => {
  const r = u.lerPlanilha(u.paraCSV(u.linhasModelo(loja)));
  assert.deepEqual(r.erros, []); assert.deepEqual(r.avisos, []);
  assert.equal(r.produtos.length, 6);
  assert.equal(r.loja.taxa, 500);
  assert.deepEqual(r.produtos[0].adicionais[0], { nome: 'Bacon', preco: 400 });
  assert.equal(r.produtos[5].disponivel, false);
});
test('erro aponta a linha certa', () => {
  const l = u.linhasModelo(loja), i = l.findIndex(r => r[1] === 'X-Salada'); l[i][2] = '';
  assert.deepEqual(u.lerPlanilha(u.paraCSV(l)).erros, [`Linha ${i + 1}: X-Salada está sem preço.`]);
});
test('tamanhos', () => {
  const r = u.lerPlanilha(u.paraCSV(u.linhasModelo({ ...loja, nome: 'Pizzaria Bella' })));
  assert.deepEqual(r.erros.concat(r.avisos), []);
  assert.equal(r.produtos[0].preco, 4200);
  assert.deepEqual(r.produtos[0].tamanhos[1], { nome: 'Grande', preco: 5400 });
  assert.equal(u.precoTexto(r.produtos[0]), 'a partir de R$ 42,00');
});
test('vários jeitos de preencher a planilha', () => {
  const r = u.lerPlanilha('Nome da loja,Zé\nTelefone,(11) 98765-4321\nTaxa,5 reais\nNome,Valor,Tamanho,Extras,Disponível\n'
    + 'Suco,"R$ 8,00",,"Gelo\nHortelã: 1,00\nMel R$ 2,00\nLimão = 1",FALSE\nAçaí,,"300 ml 14,00; 500 ml R$ 1.019,50",,TRUE');
  assert.deepEqual(r.erros.concat(r.avisos), []);
  assert.equal(r.loja.taxa, 500);
  assert.deepEqual(r.produtos[0].adicionais, [{ nome: 'Gelo', preco: 0 }, { nome: 'Hortelã', preco: 100 }, { nome: 'Mel', preco: 200 }, { nome: 'Limão', preco: 100 }]);
  assert.deepEqual(r.produtos.map(p => p.disponivel), [false, true]);
  assert.deepEqual(r.produtos[1].tamanhos, [{ nome: '300 ml', preco: 1400 }, { nome: '500 ml', preco: 101950 }]);
});
test('tabela colorida protege o texto', () => {
  const p = u.produtosDoModelo('Lanchonete'); p[0].nome = '<b>X & Y</b>';
  const t = u.paraTabela(u.linhasModelo(loja, p));
  assert.ok(t.includes('&#60;b&#62;X &#38; Y')); assert.ok(!t.includes('<b>'));
  // toda linha ocupa as 8 colunas, contando as juntadas
  for (const l of t.split('<tr').slice(1)) assert.equal([...l.matchAll(/<td(?: colspan="(\d)")?/g)].reduce((s, m) => s + Number(m[1] ?? 1), 0), 8);
});
test('planilha antiga, sem a coluna de tamanhos', () => {
  const r = u.lerPlanilha('Loja,Zé\nWhatsApp,(11) 98765-4321\nCategoria,Produto,Preço\nLanches,X-Tudo,"25,00"');
  assert.deepEqual(r.erros, []); assert.deepEqual(r.produtos[0].tamanhos, []);
});
test('produtos do editor vão e voltam iguais', () => {
  for (const m of Object.keys(MODELOS)) {
    const p = u.produtosDoModelo(m);
    const r = u.lerPlanilha(u.paraCSV(u.linhasModelo(loja, p)));
    assert.deepEqual(r.erros.concat(r.avisos), [], m);
    assert.deepEqual(r.produtos.map(({ linha, ...x }) => x), p, m);
  }
});
test('cardápio colado como texto', () => {
  const r = u.lerLista('*LANCHES*\n- X-Salada (pão, queijo e salada) ..... R$ 18,90\n• X-Bacon 22,90\npão, queijo e bacon\n\nBebidas:\nCoca-Cola 2L - 14\nÁgua 500ml R$4,00\nCombo família: 1.250,00');
  assert.deepEqual(r.map(p => [p.categoria, p.nome, p.descricao, p.preco]), [
    ['LANCHES', 'X-Salada', 'pão, queijo e salada', 1890], ['LANCHES', 'X-Bacon', 'pão, queijo e bacon', 2290],
    ['Bebidas', 'Coca-Cola 2L', '', 1400], ['Bebidas', 'Água 500ml', '', 400], ['Bebidas', 'Combo família', '', 125000]]);
  assert.deepEqual(u.lerLista('só texto\n\n123'), []);
});
test('loja aberta ou fechada pelo horário', () => {
  const em = (d, h, m = 0) => new Date(2026, 11, 13 + d, h, m); // 13/12/2026 é domingo
  const h = 'Terça a domingo, das 18h às 23h';
  assert.deepEqual(situacao(h, em(2, 19)), { aberta: true, texto: 'Aberta até 23h', faltam: 240 });
  assert.deepEqual(situacao(h, em(2, 10)), { aberta: false, texto: 'Abre hoje às 18h' });
  assert.deepEqual(situacao(h, em(0, 23)), { aberta: false, texto: 'Abre terça às 18h' });
  assert.deepEqual(situacao(h, em(1, 20)), { aberta: false, texto: 'Abre amanhã às 18h' });
  const n = 'Sexta a domingo, das 18h30 às 2h';
  assert.equal(situacao(n, em(6, 1)).aberta, true);   // madrugada de sexta para sábado
  assert.equal(situacao(n, em(5, 1)).aberta, false);
  assert.equal(situacao('Sexta a domingo, das 18h à meia-noite', em(5, 23, 59)).texto, 'Aberta até meia-noite');
  assert.equal(situacao('Todos os dias, das 10:00 às 22:00', em(3, 12)).aberta, true);
  assert.equal(situacao('Sábado e domingo, das 11h às 22h', em(6, 12)).aberta, true);
  for (const x of ['', 'Só por encomenda', 'Seg a sex 18h', 'Terça a domingo, das 11h às 14h e das 18h às 23h']) assert.equal(situacao(x, em(2, 19)), null, x);
});
test('planilha que não é o modelo', () => assert.match(u.lerPlanilha('a,b\n1,2').erros[0], /linha de títulos/));
test('texto do pedido', () => {
  const l = { nome: 'Zé', taxa: 500 };
  const itens = [{ nome: 'X-Salada', preco: 1890, qtd: 2, obs: 'sem tomate', adicionais: [{ nome: 'Bacon', preco: 400 }] }];
  const base = { itens, nome: 'Ana', endereco: 'Rua A, 10', pagamento: 'Pix' };
  const t = u.textoPedido({ ...base, loja: l, entrega: true });
  assert.match(t, /2x X-Salada - R\$ 45,80/); assert.match(t, /\*Total: R\$ 50,80\*/);
  assert.match(u.textoPedido({ ...base, loja: { ...l, taxa: null }, entrega: true }), /\+ entrega/);
  assert.match(u.textoPedido({ ...base, loja: l, entrega: false }), /Total: R\$ 45,80[^]*Retirar na loja/);
});
test('taxa digitada de qualquer jeito fica igual na planilha e no guia', () => {
  const p = u.produtosDoModelo(Object.keys(MODELOS)[0]);
  for (const taxa of ['', '0', '5', '5,00', 'R$ 5,00']) {
    const l = { ...loja, taxa, cor: 'Verde', capa: '' }, linhas = u.linhasModelo(l, p);
    const d = u.lerPlanilha(u.paraCSV(linhas));
    assert.equal(u.paraTSV(u.linhasModelo(u.lojaParaCampos(d.loja), d.produtos)), u.paraTSV(linhas), taxa);
  }
});
test('planilha criada pelo painel: volta igual, sem fórmula e com listas fechadas', () => {
  const p = u.produtosDoModelo(Object.keys(MODELOS)[0]);
  p[0].nome = '=1+1';
  const l = { ...loja, taxa: '5', cor: 'Verde', capa: '', aberta: false }, c = celulas(u.linhasModelo(l, p), '#1b6e3c');
  const csv = c.map(r => r.values.map(x => `"${(x.userEnteredValue?.stringValue ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const d = u.lerPlanilha(csv);
  assert.deepEqual(d.erros.concat(d.avisos), []); assert.equal(d.loja.aberta, false);
  assert.deepEqual(d.produtos.map(({ linha, ...x }) => x), p);
  assert.ok(c.flatMap(r => r.values).every(x => !x.userEnteredValue || Object.keys(x.userEnteredValue)[0] === 'stringValue'));
  assert.equal(c.flatMap(r => r.values).filter(x => x.dataValidation?.strict).length, p.length + 2);
});

test('busca entende sinônimos, espaços e ordem', () => {
  assert.ok(u.casaBusca('Hot Dog Simples', 'cachorro quente'));
  assert.ok(u.casaBusca('Hot Dog Simples', 'hotdog'));
  assert.ok(u.casaBusca('X-Salada', 'xsalada'));
  assert.ok(u.casaBusca('Refrigerante Lata', 'refri'));
  assert.ok(u.casaBusca('Pizza Calabresa', 'calabresa pizza'));
  assert.ok(!u.casaBusca('Pizza Calabresa', 'frango'));
});

test('entrega grátis a partir de um valor', () => {
  const r = u.lerPlanilha(u.paraCSV(u.linhasModelo({ ...loja, gratis: '50' })));
  assert.equal(r.loja.gratisAcima, 5000);
  assert.equal(u.taxaDoPedido(r.loja, 4990), 500);
  assert.equal(u.taxaDoPedido(r.loja, 5000), 0);
  assert.equal(u.lojaParaCampos(r.loja).gratis, 'R$ 50,00');
});

test('Pix copia e cola igual ao exemplo do Banco Central', () => {
  // Exemplo do manual do BR Code (sem valor). "Fulano de Tal" vira maiúsculo aqui, então só confere a estrutura e o CRC calculado.
  const p = u.pixCopiaECola({ chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'BRASILIA' });
  assert.equal(p, '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913FULANO DE TAL6008BRASILIA62070503***6304' + p.slice(-4));
  const comValor = u.pixCopiaECola({ chave: 'loja@exemplo.com', nome: 'Lanches Teste', centavos: 6080 });
  assert.match(comValor, /540560\.80/);
});

test('horário de retirada', () => {
  const r = u.lerPlanilha(u.paraCSV(u.linhasModelo({ ...loja, preparo: '30 min' })));
  assert.equal(r.loja.preparo, 30);
  assert.deepEqual(u.horariosRetirada(30, new Date(2026, 0, 1, 19, 7)).slice(0, 2), ['19:45', '20:00']);
  const t = u.textoPedido({ loja: r.loja, itens: [], entrega: false, nome: 'a', pagamento: 'Pix', retirada: '19:45' });
  assert.match(t, /Retirar na loja às 19:45/);
});

test('retirada só até a loja fechar', () => {
  // 22:00, preparo de 30 min, fecha às 23h: 22:30, 22:45 e 23:00.
  assert.deepEqual(u.horariosRetirada(30, new Date(2026, 0, 1, 22, 0), 60), ['22:30', '22:45', '23:00']);
  assert.deepEqual(u.horariosRetirada(30, new Date(2026, 0, 1, 22, 50), 10), []);
});

test('busca enquanto digita acha pelo sinônimo', () => {
  assert.ok(u.casaBusca('Hot Dog Especial', 'cacho'));
  assert.ok(u.casaBusca('Hot Dog Especial', 'cachorro q'));
  assert.ok(!u.casaBusca('X-Salada', 'cacho'));
});

test('troco com limites', () => {
  assert.equal(u.erroTroco('R$ 0,50', 5180).startsWith('Precisa'), true);
  assert.match(u.erroTroco('R$ 500,00', 5180), /até R\$ 200,00/);
  assert.equal(u.erroTroco('R$ 100,00', 5180), '');
  assert.deepEqual(u.sugestoesTroco(5180), [6000, 10000, 20000]);
});
