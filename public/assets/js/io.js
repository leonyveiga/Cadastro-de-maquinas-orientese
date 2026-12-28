/* global XLSX */
import { state } from './state.js';
import { $, sn, toast } from './utils.js';
import { api } from './api.js';
import { buildWaLink } from './labels.js';
import { renderList } from './table.js';

export const syncConfigInputs = () => {
  for (const k of ['wa', 'msg', 'lbl', 'paper']) $(k).value = state.cfg[k];
};

export const refresh = async () => {
  const data = await api.load();
  state.items = data.items;
  state.cfg = data.cfg;
  state.qrCache.clear();
  syncConfigInputs();
  renderList();
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const toRows = () => state.items.map(m => ({
  ID: m.id,
  Empresa: m.empresa,
  Sigla_Empresa: m.emp,
  Setor: m.setor,
  Sigla_Setor: m.set,
  Filial: m.filial,
  Nome_Maquina: m.nome,
  Numero_Serie: m.serie,
  Descricao: m.desc,
  Computador: sn(m.comp),
  Processador: m.cpu,
  Quantidade_RAM_GB: m.ramQ || '',
  Tipo_RAM: m.ramT,
  Frequencia_RAM_MHz: m.ramF,
  Sistema_Operacional: m.so,
  Notebook: sn(m.nb),
  Teclado_Auxiliar: sn(m.tec),
  Mouse_Auxiliar: sn(m.mou),
  Link_WhatsApp: buildWaLink(m)
}));

export const exportXLSX = () => {
  if (!state.items.length) return toast('Não há dados para exportar.');
  const ws = XLSX.utils.json_to_sheet(toRows());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Maquinas');
  XLSX.writeFile(wb, `oriente-se_maquinas_${new Date().toISOString().slice(0, 10)}.xlsx`);
};

export const exportCSV = () => {
  if (!state.items.length) return toast('Não há dados para exportar.');
  const rows = toRows();
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(';'),
    ...rows.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(';'))
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, `oriente-se_maquinas_${new Date().toISOString().slice(0, 10)}.csv`);
};

export const exportJSON = () => {
  const blob = new Blob([JSON.stringify({ cfg: state.cfg, items: state.items }, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `oriente-se_backup_${new Date().toISOString().slice(0, 10)}.json`);
};

const parseCsvRows = text => {
  const cleanText = String(text || '').replace(/^\uFEFF/, '');
  const lines = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    if (ch === '"') {
      if (inQuotes && cleanText[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && cleanText[i + 1] === '\n') i++;
      if (cur.trim()) lines.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) lines.push(cur);
  if (lines.length < 2) return [];

  const firstLine = lines[0];
  const sep = (firstLine.split(';').length >= firstLine.split(',').length) ? ';' : ',';
  const splitCsvLine = line => {
    const cols = [];
    let val = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (q && line[i + 1] === '"') { val += '"'; i++; }
        else q = !q;
      } else if (c === sep && !q) {
        cols.push(val.trim());
        val = '';
      } else {
        val += c;
      }
    }
    cols.push(val.trim());
    return cols;
  };

  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map(line => {
    const vals = splitCsvLine(line);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] ?? ''; });
    return obj;
  });
};

const sendRows = async (rows, { mode = 'merge', cfg, autoSelect = false, source }) => {
  const { added, skipped, ids } = await api.importRows(rows, mode, cfg);
  if (mode === 'replace') state.selected.clear();
  if (autoSelect) ids.forEach(id => state.selected.add(id));
  await refresh();
  toast(`${added} máquina(s) importada(s) de ${source}.${skipped ? ` ${skipped} ignorada(s) (nome duplicado ou dados incompletos).` : ''}`, 4500);
};

const readAndImport = async (file, handler) => {
  if (!file) return;
  try {
    await handler(file);
  } catch (err) {
    console.error(err);
    toast(`Não foi possível importar: ${err.message}`, 5000);
  }
};

export const importBackup = file => readAndImport(file, async f => {
  const parsed = JSON.parse((await f.text()).replace(/^\uFEFF/, ''));
  if (!Array.isArray(parsed.items)) throw new Error('arquivo sem a lista de máquinas');
  if (!confirm(`Isso SUBSTITUI as ${state.items.length} máquinas do banco pelas ${parsed.items.length} do backup. Continuar?`)) return;
  await sendRows(parsed.items, { mode: 'replace', cfg: parsed.cfg, source: 'backup' });
});

export const importAppCollection = file => readAndImport(file, async f => {
  const raw = (await f.text()).replace(/^\uFEFF/, '');
  let rows;
  if (f.name.toLowerCase().endsWith('.json') || /^\s*[[{]/.test(raw)) {
    const parsed = JSON.parse(raw);
    rows = Array.isArray(parsed) ? parsed : (parsed.items ?? []);
  } else {
    rows = parseCsvRows(raw);
  }
  if (!rows.length) return toast('Nenhuma máquina encontrada no arquivo do app.');
  await sendRows(rows, { autoSelect: true, source: 'coleta do App' });
});

export const importXLSX = file => readAndImport(file, async f => {
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
  if (!rows.length) return toast('A planilha está vazia.');
  await sendRows(rows, { source: 'planilha' });
});
