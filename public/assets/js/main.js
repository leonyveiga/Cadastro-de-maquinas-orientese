import { state } from './state.js';
import { $, clean, sigla, debounce, toast } from './utils.js';
import { api } from './api.js';
import { renderLabelCanvas, downloadLabelImage, printSelected } from './labels.js';
import { renderList } from './table.js';
import { syncRamFrequencies, syncCompRequirements, resetForm, startEdit, handleSubmit } from './form.js';
import { refresh, exportXLSX, exportCSV, exportJSON, importBackup, importAppCollection, importXLSX } from './io.js';

const persistConfig = async () => {
  try {
    await api.saveConfig(state.cfg);
  } catch (err) {
    toast(err.message, 4500);
  }
};

const bindSigla = (nameId, siglaId, key, len) => {
  $(nameId).addEventListener('input', e => {
    if (!state.manualSigla[key]) $(siglaId).value = sigla(e.target.value, len);
  });
  $(siglaId).addEventListener('input', e => {
    state.manualSigla[key] = e.target.value.trim().length > 0;
    e.target.value = clean(e.target.value);
  });
};

const bindFile = (buttonId, inputId, handler) => {
  $(buttonId).addEventListener('click', () => $(inputId).click());
  $(inputId).addEventListener('change', e => {
    handler(e.target.files[0]);
    e.target.value = '';
  });
};

const removeMachine = async id => {
  if (!confirm(`Deseja realmente excluir a máquina ${id}?`)) return;
  try {
    await api.remove(id);
    state.items = state.items.filter(m => m.id !== id);
    state.selected.delete(id);
    if (state.editingId === id) resetForm();
    renderList();
    toast(`Máquina ${id} removida.`);
  } catch (err) {
    toast(err.message, 4500);
  }
};

const bindEvents = () => {
  bindSigla('emp', 'empS', 'emp', 4);
  bindSigla('set', 'setS', 'set', 3);

  $('comp').addEventListener('change', syncCompRequirements);
  $('ramT').addEventListener('change', () => syncRamFrequencies());
  $('nb').addEventListener('change', e => {
    $('nbBox').hidden = !e.target.checked;
    if (!e.target.checked) $('tec').checked = $('mou').checked = false;
  });

  $('formMaquina').addEventListener('submit', handleSubmit);
  $('clear').addEventListener('click', () => {
    resetForm();
    $('prev').hidden = true;
    state.lastPreviewItem = null;
    toast('Formulário limpo.');
  });
  $('dlPrev').addEventListener('click', () => downloadLabelImage(state.lastPreviewItem));

  $('search').addEventListener('input', debounce(e => {
    state.search = e.target.value;
    renderList();
  }, 180));
  $('clearSearch').addEventListener('click', () => {
    $('search').value = state.search = '';
    renderList();
  });

  $('list').addEventListener('change', e => {
    const boxes = e.target.id === 'chkAll' ? [...document.querySelectorAll('.row-chk')]
      : e.target.classList.contains('row-chk') ? [e.target] : [];
    boxes.forEach(cb => {
      if (e.target.checked) state.selected.add(cb.value);
      else state.selected.delete(cb.value);
    });
    renderList();
  });
  $('list').addEventListener('click', e => {
    const { edit, dl, del } = e.target.dataset;
    if (edit) startEdit(edit);
    else if (dl) downloadLabelImage(state.items.find(m => m.id === dl));
    else if (del) removeMachine(del);
  });

  $('print').addEventListener('click', printSelected);
  $('lbl').addEventListener('change', e => {
    state.cfg.lbl = e.target.value;
    persistConfig();
    if (state.lastPreviewItem && !$('prev').hidden) {
      renderLabelCanvas(state.lastPreviewItem, e.target.value, $('pc'));
    }
  });
  $('paper').addEventListener('change', e => {
    state.cfg.paper = e.target.value;
    persistConfig();
  });

  const saveTexts = debounce(() => {
    state.cfg.wa = $('wa').value.trim();
    state.cfg.msg = $('msg').value.trim();
    state.qrCache.clear();
    renderList();
    persistConfig();
  }, 500);
  $('wa').addEventListener('input', saveTexts);
  $('msg').addEventListener('input', saveTexts);

  $('xlsx').addEventListener('click', exportXLSX);
  $('csv').addEventListener('click', exportCSV);
  $('json').addEventListener('click', exportJSON);
  bindFile('imp', 'file', importBackup);
  bindFile('impApp', 'fileApp', importAppCollection);
  bindFile('impx', 'filex', importXLSX);
};

syncRamFrequencies();
bindEvents();
refresh().catch(err => toast(err.message, 8000));
