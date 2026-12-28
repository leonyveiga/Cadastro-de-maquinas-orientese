export const $ = id => document.getElementById(id);

const stripAccents = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const clean = s => stripAccents(s).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
export const normSearch = s => stripAccents(s).toLowerCase();
export const sigla = (name, len) => clean(name).slice(0, len);
export const sn = v => (v ? 'Sim' : 'Não');
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const debounce = (fn, delay = 200) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

let toastTimer;
export const toast = (msg, ms = 2500) => {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
};
