import { lerPlanilha, paraCSV, linhasModelo, idValido } from './util.js';

const LOJA_EXEMPLO = { nome: 'Lanchonete Exemplo', whatsapp: '(11) 99999-9999', horario: 'Terça a domingo, das 18h às 23h', taxa: '5,00' };

// tipo: 'offline' | 'fechada' | 'nao-existe' | 'google'
const falha = tipo => Object.assign(new Error(tipo), { tipo });

export async function buscar(id) {
  if (id === 'exemplo') return lerPlanilha(paraCSV(linhasModelo(LOJA_EXEMPLO)));
  if (!idValido(id)) throw falha('nao-existe');
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv`, {
      credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(12000),
    });
    if (r.status === 404 || r.status === 410) throw falha('nao-existe');
    if (r.status === 401 || r.status === 403) throw falha('fechada');
    if (!r.ok) throw falha('google');
    if (!(r.headers.get('content-type') || '').includes('text/csv')) throw falha('fechada');
    return lerPlanilha(await r.text());
  } catch (e) {
    if (e.tipo) throw e;
    if (!navigator.onLine) throw falha('offline');
    // Planilha fechada pode redirecionar para o login do Google, que o navegador bloqueia.
    throw falha(e.name === 'TimeoutError' ? 'google' : 'fechada');
  }
}
