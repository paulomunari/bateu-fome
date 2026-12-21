// Tudo que vem da planilha entra como texto, nunca como HTML.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço ou bloqueado */ } };
export const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
