import { normal } from './util.js';

const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function lerDias(t) {
  if (t === 'todos os dias' || t === 'todo dia') return [0, 1, 2, 3, 4, 5, 6];
  const faixa = t.match(/^(\w+) a (\w+)$/);
  if (faixa) {
    const a = DIAS.indexOf(faixa[1]), b = DIAS.indexOf(faixa[2]);
    if (a < 0 || b < 0) return null;
    return Array.from({ length: (b - a + 7) % 7 + 1 }, (_, i) => (a + i) % 7);
  }
  const dias = t.split(/, | e /).map(d => DIAS.indexOf(d));
  return dias.includes(-1) ? null : dias;
}

function lerHora(t) {
  if (t === 'meia-noite') return 0;
  if (t === 'meio-dia') return 720;
  const m = t.match(/^(\d{1,2})(?:h|:)(\d{2})?h?$/);
  if (!m || m[1] > 24 || (m[2] ?? 0) > 59) return null;
  return (m[1] * 60 + Number(m[2] ?? 0)) % 1440;
}

const escrever = m => m === 0 ? 'meia-noite' : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
const as = m => `${m < 120 && m !== 0 && m < 60 ? 'às' : m < 120 ? 'à' : 'às'} ${escrever(m)}`;

// Entende frases como "Terça a domingo, das 18h às 23h30".
// Devolve null se não entender: aí o cardápio mostra só o texto, sem adivinhar.
export function situacao(horario, agora = new Date()) {
  const t = normal(horario).replace(/-feira/g, '').replace(/\s+/g, ' ').replace(/\.$/, '');
  const m = t.match(/^(.+?),? (?:das|da|de) (\S+) (?:as|a|ate|ate as|ate a|ao) (\S+)$/);
  if (!m) return null;
  const dias = lerDias(m[1]), abre = lerHora(m[2]), fecha = lerHora(m[3]);
  if (!dias || abre === null || fecha === null || abre === fecha) return null;

  const hoje = agora.getDay(), min = agora.getHours() * 60 + agora.getMinutes(), vira = fecha < abre;
  const abertaHoje = dias.includes(hoje) && min >= abre && (vira || min < fecha);
  const desdeOntem = vira && dias.includes((hoje + 6) % 7) && min < fecha;
  if (abertaHoje || desdeOntem) return { aberta: true, texto: `Aberta até ${escrever(fecha)}`, faltam: (fecha - min + 1440) % 1440 || 1440 };
  for (let i = 0; i <= 7; i++) {
    const d = (hoje + i) % 7;
    if (!dias.includes(d) || (i === 0 && min >= abre)) continue;
    return { aberta: false, texto: `Abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : NOMES[d]} ${as(abre)}` };
  }
  return null;
}
