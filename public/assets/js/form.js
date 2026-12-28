import { state } from './state.js';
import { $, esc, toast, clean } from './utils.js';
import { api } from './api.js';
import { buildWaLink, renderLabelCanvas } from './labels.js';
import { renderList } from './table.js';

// Frequências por perfil de DDR (MHz)
const RAM_PROFILES = {
  DDR3: ['800', '1066', '1333', '1600', '1866', '2133'],
  DDR4: ['2133', '2400', '2666', '2933', '3000', '3200', '3600'],
  DDR5: ['4800', '5200', '5600', '6000', '6400', '6800', '7200']
};

export const syncRamFrequencies = (selectedFreq = '') => {
  const ddr = $('ramT').value;
  const freqSelect = $('ramF');
  const freqs = RAM_PROFILES[ddr] || [];

  if (!freqs.length) {
    freqSelect.innerHTML = '<option value="">Selecione o tipo de RAM primeiro</option>';
    freqSelect.disabled = true;
    freqSelect.value = '';
    return;
  }

  freqSelect.disabled = false;
  const options = freqs.map(f => `<option value="${f}">${f} MHz</option>`);

  if (selectedFreq && !freqs.includes(String(selectedFreq))) {
    options.push(`<option value="${esc(selectedFreq)}">${esc(selectedFreq)} MHz</option>`);
  }

  freqSelect.innerHTML = `<option value="">Selecione a frequência (${ddr})</option>` + options.join('');
  if (selectedFreq) freqSelect.value = String(selectedFreq);
};

// --- Manipulação do Formulário ---
export const syncCompRequirements = () => {
  const isComp = $('comp').checked;
  $('compBox').hidden = !isComp;
  document.querySelectorAll('[data-comp-req]').forEach(el => {
    el.required = isComp;
  });
  if (!isComp) {
    $('nb').checked = false;
    $('nbBox').hidden = true;
    syncRamFrequencies();
  }
};

export const resetForm = () => {
  const empVal = $('emp').value;
  const empSVal = $('empS').value;
  $('formMaquina').reset();
  $('emp').value = empVal;
  $('empS').value = empSVal;
  state.editingId = null;
  state.manualSigla.set = false;
  $('sec-cadastro').textContent = 'Nova máquina';
  $('add').textContent = 'Cadastrar e gerar QR';
  syncRamFrequencies();
  syncCompRequirements();
};

export const startEdit = id => {
  const m = state.items.find(item => item.id === id);
  if (!m) return;
  state.editingId = m.id;
  $('emp').value = m.empresa || '';
  $('empS').value = m.emp || '';
  $('set').value = m.setor || '';
  $('setS').value = m.set || '';
  state.manualSigla.emp = Boolean(m.emp);
  state.manualSigla.set = Boolean(m.set);
  $('fil').value = m.filial || '';
  $('nome').value = m.nome || '';
  $('serie').value = m.serie || '';
  $('desc').value = m.desc || '';
  $('comp').checked = Boolean(m.comp);
  syncCompRequirements();
  if (m.comp) {
    $('cpu').value = m.cpu || '';
    $('ramQ').value = m.ramQ || '';
    $('ramT').value = m.ramT || '';
    syncRamFrequencies(m.ramF || '');
    $('so').value = m.so || '';
    $('nb').checked = Boolean(m.nb);
    $('nbBox').hidden = !m.nb;
    $('tec').checked = Boolean(m.tec);
    $('mou').checked = Boolean(m.mou);
  }
  $('sec-cadastro').textContent = `Editando máquina ${m.id}`;
  $('add').textContent = 'Salvar alterações';
  $('formMaquina').scrollIntoView({ behavior: 'smooth', block: 'start' });
  toast(`Editando ${m.id}. Altere os campos e salve.`);
};

export const handleSubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const isComp = $('comp').checked;
  const val = id => $(id).value.trim();

  if (!val('emp') || !clean(val('empS')) || !val('set') || !clean(val('setS'))) {
    toast('Preencha Empresa, Sigla da empresa, Setor e Sigla do setor.');
    return form.reportValidity();
  }
  if (isComp && !form.checkValidity()) {
    toast('Preencha todos os campos obrigatórios do computador.');
    return form.reportValidity();
  }

  const machine = {
    empresa: val('emp'), emp: clean(val('empS')), setor: val('set'), set: clean(val('setS')),
    filial: val('fil'), nome: val('nome'), serie: val('serie'), desc: val('desc'),
    comp: isComp, cpu: val('cpu'), ramQ: val('ramQ'), ramT: val('ramT'), ramF: val('ramF'), so: val('so'),
    nb: $('nb').checked, tec: $('tec').checked, mou: $('mou').checked
  };

  const editingId = state.editingId;
  $('add').disabled = true;
  try {
    const { item } = editingId ? await api.update(editingId, machine) : await api.create(machine);
    const idx = state.items.findIndex(m => m.id === item.id);
    if (idx >= 0) state.items[idx] = item;
    else state.items.unshift(item);

    state.qrCache.clear();
    state.selected.add(item.id);
    state.lastPreviewItem = item;
    renderList();

    $('prev').hidden = false;
    $('pid').textContent = item.id;
    $('plink').textContent = buildWaLink(item);
    renderLabelCanvas(item, $('lbl').value, $('pc'));

    resetForm();
    toast(`Máquina ${item.id} ${editingId ? 'atualizada' : 'cadastrada'} com sucesso!`);
  } catch (err) {
    toast(err.message, 4500);
  } finally {
    $('add').disabled = false;
  }
};
