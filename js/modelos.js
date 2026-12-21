// Pontos de partida. Colunas: categoria, produto, descrição, preço, tamanhos, adicionais, foto, disponível.
const EXTRAS = 'Bacon=4,00; Ovo=2,50; Queijo extra=3,00';
const PIZZA = 'Média=42,00; Grande=54,00; Família=68,00';
const BORDA = 'Borda de catupiry=8,00; Borda de cheddar=8,00';
const COPO = '300 ml=14,00; 500 ml=19,00; 700 ml=25,00';
const COMPLEMENTOS = 'Leite em pó=2,00; Banana=2,00; Morango=4,00; Granola=2,00';
const MARMITA = 'Pequena=18,00; Média=22,00; Grande=27,00';

export const MODELOS = {
  Lanchonete: [
    ['Lanches', 'X-Salada', 'Pão, hambúrguer 120 g, queijo, alface e tomate', '18,90', '', EXTRAS, '', 'Sim'],
    ['Lanches', 'X-Bacon', 'Pão, hambúrguer 120 g, queijo e bacon crocante', '22,90', '', EXTRAS, '', 'Sim'],
    ['Porções', 'Batata frita', 'Crocante e sequinha', '', 'Meia=16,00; Inteira=24,00', 'Cheddar e bacon=8,00', '', 'Sim'],
    ['Bebidas', 'Refrigerante lata', '350 ml, bem gelado', '6,00', '', '', '', 'Sim'],
    ['Bebidas', 'Suco de laranja', '500 ml, natural', '9,50', '', '', '', 'Sim'],
    ['Sobremesas', 'Pudim', 'Fatia de pudim de leite', '8,00', '', '', '', 'Não'],
  ],
  Pizzaria: [
    ['Pizzas', 'Pizza calabresa', 'Molho, muçarela, calabresa e cebola', '', PIZZA, BORDA, '', 'Sim'],
    ['Pizzas', 'Pizza marguerita', 'Molho, muçarela, tomate e manjericão', '', PIZZA, BORDA, '', 'Sim'],
    ['Pizzas', 'Pizza portuguesa', 'Muçarela, presunto, ovo, cebola e azeitona', '', PIZZA, BORDA, '', 'Sim'],
    ['Bebidas', 'Refrigerante 2 litros', 'Bem gelado', '14,00', '', '', '', 'Sim'],
    ['Bebidas', 'Cerveja lata', '350 ml', '7,00', '', '', '', 'Sim'],
  ],
  Marmitaria: [
    ['Marmitas', 'Bife acebolado', 'Arroz, feijão, farofa e salada', '', MARMITA, 'Ovo frito=3,00', '', 'Sim'],
    ['Marmitas', 'Frango grelhado', 'Arroz, feijão, legumes e salada', '', MARMITA, 'Ovo frito=3,00', '', 'Sim'],
    ['Bebidas', 'Suco natural', '300 ml', '7,00', '', '', '', 'Sim'],
    ['Bebidas', 'Água', '500 ml, com ou sem gás', '4,00', '', '', '', 'Sim'],
  ],
  Açaiteria: [
    ['Açaí', 'Açaí no copo', 'Açaí cremoso, escolha os complementos', '', COPO, COMPLEMENTOS, '', 'Sim'],
    ['Açaí', 'Açaí com morango', 'Com morango e leite condensado', '', COPO, COMPLEMENTOS, '', 'Sim'],
    ['Bebidas', 'Água', '500 ml', '4,00', '', '', '', 'Sim'],
  ],
  Confeitaria: [
    ['Bolos', 'Bolo de cenoura', 'Com cobertura de chocolate', '', 'Fatia=10,00; Inteiro=75,00', '', '', 'Sim'],
    ['Doces', 'Brigadeiro', 'Feito com chocolate nobre', '4,00', '', '', '', 'Sim'],
    ['Salgados', 'Coxinha', 'De frango com catupiry', '7,50', '', '', '', 'Sim'],
    ['Bebidas', 'Café', 'Coado na hora', '5,00', '', '', '', 'Sim'],
  ],
};

const PISTAS = { Pizzaria: /pizz/i, Marmitaria: /marmit|restaurante|comida|cozinha/i, Açaiteria: /a[cç]a[ií]|sorvet/i, Confeitaria: /confeit|doce|bolo|padaria|caf[eé]/i };
export const modeloPara = nome => Object.keys(PISTAS).find(k => PISTAS[k].test(nome)) ?? 'Lanchonete';
