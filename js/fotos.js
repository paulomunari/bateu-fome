import { icone } from './icones.js';
// Foto escolhida no aparelho: diminui na hora e só vai para o Drive ao publicar.
const LADO = 800;

async function encolher(arquivo) {
  const img = await createImageBitmap(arquivo);
  const k = Math.min(1, LADO / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); // PNG transparente viraria preto
  x.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL('image/jpeg', .75);
}

export const htmlFoto = (nome, rotulo, valor) => `<fieldset class="pegafoto"><legend>${rotulo}</legend><input type="hidden" name="${nome}" value="${valor}"><div class="acoes"><button type="button" class="bt leve" data-escolher></button><button type="button" class="bt leve" data-tirar>${icone('remover')}Remover</button></div><input type="file" accept="image/*" hidden><p class="dica" role="status"></p></fieldset>`;

export function ligarFoto(form) {
  const caixa = form.querySelector('.pegafoto');
  if (!caixa) return;
  const valor = caixa.querySelector('[type=hidden]'), arquivo = caixa.querySelector('[type=file]'), aviso = caixa.querySelector('.dica');
  const escolher = caixa.querySelector('[data-escolher]'), tirar = caixa.querySelector('[data-tirar]');
  const pintar = () => { escolher.innerHTML = icone('foto') + (valor.value ? 'Trocar foto' : 'Escolher foto'); tirar.hidden = !valor.value; };
  const por = v => { valor.value = v; pintar(); for (const t of ['input', 'change']) valor.dispatchEvent(new Event(t, { bubbles: true })); };
  escolher.onclick = () => arquivo.click();
  tirar.onclick = () => { aviso.textContent = ''; por(''); escolher.focus(); };
  arquivo.onchange = async e => {
    e.stopPropagation();
    const a = arquivo.files[0];
    if (!a) return;
    aviso.textContent = 'Preparando a foto…';
    try { por(await encolher(a)); aviso.textContent = 'Foto pronta ✓'; }
    catch { aviso.textContent = 'Não consegui abrir essa foto. Tente uma em JPG ou PNG.'; }
    arquivo.value = '';
  };
  arquivo.oninput = e => e.stopPropagation();
  pintar();
}
