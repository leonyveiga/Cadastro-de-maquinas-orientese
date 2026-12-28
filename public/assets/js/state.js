export const state = {
  cfg: { wa: '', msg: '', lbl: 'sq', paper: 'a4' },
  items: [],
  selected: new Set(),
  search: '',
  qrCache: new Map(),
  manualSigla: { emp: false, set: false },
  editingId: null,
  lastPreviewItem: null
};
