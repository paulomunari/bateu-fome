// Cria e atualiza a planilha na conta do comerciante, direto do navegador.
// A permissão drive.file só alcança arquivos criados por este site.
import { CLIENTE_GOOGLE } from './config.js';
import { CORES } from './util.js';

const ESCOPO = 'https://www.googleapis.com/auth/drive.file';
const DRIVE = 'https://www.googleapis.com/drive/v3/files', PLANILHAS = 'https://sheets.googleapis.com/v4/spreadsheets';
const falha = (tipo, texto) => Object.assign(new Error(texto), { tipo });

let carregando, acesso = null;

// Chamar antes do clique: se o script ainda estiver baixando, o navegador bloqueia a janela do Google.
export function preparar() {
  carregando ??= new Promise((ok, erro) => {
    document.head.append(Object.assign(document.createElement('script'), {
      src: 'https://accounts.google.com/gsi/client', onload: ok,
      onerror: () => { carregando = null; erro(falha('offline', 'Não consegui abrir o login do Google. Confira a internet, ou se algum bloqueador está impedindo.')); },
    }));
  });
  return carregando;
}

// O acesso vale cerca de uma hora e fica só na memória.
export async function entrar() {
  if (acesso && acesso.ate > Date.now()) return;
  await preparar();
  await new Promise((ok, erro) => {
    google.accounts.oauth2.initTokenClient({
      client_id: CLIENTE_GOOGLE, scope: ESCOPO,
      callback: r => {
        if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, ESCOPO)) return erro(falha('negado', 'O Google não liberou o acesso. Tente de novo e deixe marcada a permissão de arquivos.'));
        acesso = { token: r.access_token, ate: Date.now() + (r.expires_in - 60) * 1000 };
        ok();
      },
      error_callback: e => erro(e.type === 'popup_failed_to_open'
        ? falha('popup', 'O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.')
        : falha('negado', 'A janela do Google foi fechada antes de terminar. Tente de novo.')),
    }).requestAccessToken({ prompt: '' });
  });
}

async function chamar(url, { method = 'POST', corpo, body, tipo = 'application/json' } = {}) {
  let r;
  try {
    r = await fetch(url, { method, headers: { Authorization: `Bearer ${acesso.token}`, 'Content-Type': tipo }, body: corpo ? JSON.stringify(corpo) : body });
  } catch { throw falha('offline', 'Sem resposta do Google. Confira a internet e tente de novo.'); }
  if (r.ok) return r.json();
  if (r.status === 401) { acesso = null; throw falha('negado', 'O acesso ao Google venceu. Toque de novo para continuar.'); }
  if (r.status === 404) throw falha('sumiu', 'Não encontrei a planilha deste cardápio nesta conta do Google.');
  if (r.status === 429 || r.status >= 500) throw falha('google', 'O Google está ocupado. Espere um minuto e tente de novo.');
  throw falha('google', `O Google recusou a operação (código ${r.status}). Tente de novo.`);
}

const LARGURAS = [110, 220, 120, 130, 280, 280, 300, 240];
const rgb = h => ({ red: parseInt(h.slice(1, 3), 16) / 255, green: parseInt(h.slice(3, 5), 16) / 255, blue: parseInt(h.slice(5, 7), 16) / 255 });

// Tudo vai como texto, então nada digitado vira fórmula. Listas impedem valor errado.
export function celulas(linhas, cor = CORES.Vermelho) {
  const topo = linhas.findIndex(l => l[1] === 'Produto');
  const lista = valores => ({ strict: true, showCustomUi: true, condition: { type: 'ONE_OF_LIST', values: valores.map(v => ({ userEnteredValue: v })) } });
  return linhas.map((l, n) => ({
    values: LARGURAS.map((_, c) => {
      const v = String(l[c] ?? ''), cel = { userEnteredFormat: { numberFormat: { type: 'TEXT' }, wrapStrategy: n >= topo ? 'WRAP' : 'OVERFLOW_CELL', verticalAlignment: 'MIDDLE' } }, f = cel.userEnteredFormat;
      if (v) cel.userEnteredValue = { stringValue: v };
      if (n === topo) { f.backgroundColor = rgb(cor); f.textFormat = { bold: true, foregroundColor: rgb('#ffffff') }; }
      else if (n > topo) { if (c === 0) cel.dataValidation = lista(['Sim', 'Não']); if (c === 1) f.textFormat = { bold: true }; }
      else if (c > 1) f.textFormat = { italic: true, foregroundColor: rgb('#74675e') };
      else if (c === 0) f.textFormat = l[1] === '' && v === v.toUpperCase() ? { bold: true, fontSize: 13, foregroundColor: rgb(cor) } : { bold: true };
      else if (l[0] === 'Aberta') cel.dataValidation = lista(['Sim', 'Não']);
      else if (l[0] === 'Cor') cel.dataValidation = lista(Object.keys(CORES));
      return cel;
    }),
  }));
}

export async function criar(nome) {
  const r = await chamar(`${PLANILHAS}?fields=spreadsheetId`, { corpo: { properties: { title: `Cardápio: ${nome}`, locale: 'pt_BR' }, sheets: [{ properties: { sheetId: 0, title: 'Cardápio' } }] } });
  return r.spreadsheetId;
}

// Uma vez só por planilha: larguras, aviso contra mudança sem querer, leitura pública e a marca para achar depois.
export async function preparaPlanilha(id) {
  await chamar(`${PLANILHAS}/${id}:batchUpdate`, { corpo: { requests: [
    ...LARGURAS.map((w, i) => ({ updateDimensionProperties: { range: { sheetId: 0, dimension: 'COLUMNS', startIndex: i, endIndex: i + 1 }, properties: { pixelSize: w }, fields: 'pixelSize' } })),
    { addProtectedRange: { protectedRange: { range: { sheetId: 0 }, description: 'Mude pelo painel do cardápio', warningOnly: true } } },
  ] } });
  await chamar(`${DRIVE}/${id}?fields=id`, { method: 'PATCH', corpo: { appProperties: { cardapio: '1' } } });
  await liberar(id);
}

// Uma operação só: ou troca tudo, ou não muda nada. O que sobrar de antes é apagado.
export const gravar = (id, linhas, cor) => chamar(`${PLANILHAS}/${id}:batchUpdate`, { corpo: { requests: [
  { updateCells: { range: { sheetId: 0 }, rows: celulas(linhas, cor), fields: 'userEnteredValue,userEnteredFormat,dataValidation' } },
] } });

const liberar = id => chamar(`${DRIVE}/${id}/permissions?fields=id`, { corpo: { type: 'anyone', role: 'reader' } });

export async function enviarFoto(dados, nome) {
  const limite = 'cardapio' + crypto.randomUUID();
  const body = `--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: `Cardápio: ${nome}.jpg` })}\r\n--${limite}\r\nContent-Type: image/jpeg\r\nContent-Transfer-Encoding: base64\r\n\r\n${dados.split(',')[1]}\r\n--${limite}--`;
  const { id } = await chamar('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { body, tipo: `multipart/related; boundary=${limite}` });
  await liberar(id);
  return `https://drive.google.com/thumbnail?id=${id}&sz=w800`;
}

// Vai para a lixeira do Drive: dá para recuperar por 30 dias.
export const lixeira = id => chamar(`${DRIVE}/${id}?fields=id`, { method: 'PATCH', corpo: { trashed: true } });

// O cardápio mais recente feito por este site, para continuar em outro aparelho.
export async function achar() {
  const q = encodeURIComponent("appProperties has { key='cardapio' and value='1' } and trashed=false");
  const r = await chamar(`${DRIVE}?q=${q}&orderBy=modifiedTime desc&pageSize=1&fields=files(id)`, { method: 'GET' });
  return r.files[0]?.id ?? null;
}
