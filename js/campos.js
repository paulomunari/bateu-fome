import { normal, mascaraTelefone, lerPreco, reais } from './util.js';

const mudar = (campo, valor) => {
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
};

// Formata enquanto digita. No meio do texto espera sair do campo, para o cursor não pular.
export function telefone(campo) {
  const formatar = () => { campo.value = mascaraTelefone(campo.value); };
  campo.addEventListener('input', () => { if (campo.selectionStart === campo.value.length) formatar(); });
  campo.addEventListener('blur', formatar);
  formatar();
}

export function dinheiro(campo) {
  const formatar = () => { const c = lerPreco(campo.value); if (c !== null) campo.value = reais(c); };
  campo.addEventListener('blur', formatar);
  formatar();
}

// Mostra em cinza a sugestão que combina com o que foi digitado.
// Tab (ou o botão, no celular) completa; Esc dispensa.
export function sugerir(campo, sugestoes, { noVazio = true } = {}) {
  const caixa = document.createElement('span'), fantasma = document.createElement('span'), botao = document.createElement('button');
  caixa.className = 'sug'; fantasma.className = 'fantasma'; fantasma.setAttribute('aria-hidden', 'true'); fantasma.translate = false; // é o valor que entra no campo
  botao.type = 'button'; botao.tabIndex = -1;
  botao.innerHTML = '<kbd>Tab</kbd><span>Usar</span>';
  campo.replaceWith(caixa);
  caixa.append(fantasma, campo, botao);
  if (noVazio) campo.placeholder = '';
  let atual = null, dispensada = false;

  const pintar = () => {
    const v = campo.value;
    atual = dispensada || (!v && !noVazio) ? null
      : sugestoes.find(s => s.length > v.length && normal(s.slice(0, v.length)) === normal(v)) ?? null;
    fantasma.textContent = atual ? v + atual.slice(v.length) : '';
    botao.hidden = !atual;
    if (atual) botao.setAttribute('aria-label', `Usar sugestão: ${atual.trim()}`);
  };
  const aceitar = () => { mudar(campo, atual); campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length); };
  campo.addEventListener('input', () => { dispensada = false; pintar(); });
  campo.addEventListener('blur', () => { dispensada = false; pintar(); });
  campo.addEventListener('keydown', e => {
    if (!atual) return;
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); aceitar(); }
    else if (e.key === 'Escape') { dispensada = true; pintar(); }
  });
  botao.addEventListener('mousedown', e => e.preventDefault());
  botao.addEventListener('click', e => { e.preventDefault(); if (atual) aceitar(); });
  pintar();
}

// Botões de escolha rápida logo abaixo do campo.
export function atalhos(caixa, campo, lista) {
  for (const [rotulo, valor] of lista) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: rotulo });
    b.onclick = () => { mudar(campo, valor); campo.dispatchEvent(new Event('blur')); };
    caixa.append(b);
  }
}
