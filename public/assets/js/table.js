import { state } from './state.js';
import { $, esc, sn, normSearch } from './utils.js';
import { buildWaLink, getQrDataUrl } from './labels.js';

const formatSpec = m => {
  if (!m.comp) return 'Equipamento / Periférico';
  const ramInfo = [
    m.ramQ ? `${m.ramQ}GB` : '',
    m.ramT || '',
    m.ramF ? `${m.ramF}MHz` : ''
  ].filter(Boolean).join(' ');

  const parts = [
    m.cpu,
    ramInfo,
    m.so,
    m.nb ? `Notebook (Tec: ${sn(m.tec)}, Mouse: ${sn(m.mou)})` : 'Desktop'
  ].filter(Boolean);
  return parts.join(' • ');
};

export const renderList = () => {
  const container = $('list');
  const q = normSearch(state.search.trim());

  const filtered = state.items.filter(m => {
    if (!q) return true;
    const hay = normSearch(`${m.id} ${m.empresa} ${m.setor} ${m.filial} ${m.nome} ${m.serie} ${m.desc}`);
    return hay.includes(q);
  });

  $('count').textContent = filtered.length;

  if (!filtered.length) {
    container.innerHTML = `<p class="empty">${
      state.items.length
        ? 'Nenhuma máquina encontrada para a busca atual.'
        : 'Nenhuma máquina cadastrada ainda.'
    }</p>`;
    return;
  }

  const allSelected = filtered.every(m => state.selected.has(m.id));

  const rows = filtered.map(m => {
    const checked = state.selected.has(m.id) ? 'checked' : '';
    const thumb = getQrDataUrl(m, 'sq');
    const waUrl = buildWaLink(m);
    return `
      <tr data-id="${esc(m.id)}">
        <td><input type="checkbox" class="row-chk" value="${esc(m.id)}" ${checked} aria-label="Selecionar ${esc(m.id)}"></td>
        <td><img class="qr-thumb" src="${thumb}" alt="QR ${esc(m.id)}" loading="lazy"></td>
        <td><span class="id-tag">${esc(m.id)}</span>${m.serie ? `<br><small class="muted">SN: ${esc(m.serie)}</small>` : ''}</td>
        <td>${esc(m.empresa)}${m.filial ? `<br><small class="muted">${esc(m.filial)}</small>` : ''}</td>
        <td>${esc(m.setor)}</td>
        <td>${esc(m.nome || '—')}${m.desc ? `<br><small class="muted">${esc(m.desc)}</small>` : ''}</td>
        <td class="spec">${esc(formatSpec(m))}</td>
        <td class="acts">
          <button type="button" class="sec btn-sm" data-edit="${esc(m.id)}" title="Editar dados da máquina">Editar</button>
          <button type="button" class="btn-dark btn-sm" data-dl="${esc(m.id)}" title="Baixar imagem PNG da etiqueta">Baixar QR</button>
          <a href="${esc(waUrl)}" target="_blank" class="btn btn-sm" rel="noopener noreferrer">Testar WA</a>
          <button type="button" class="btn-del btn-sm" data-del="${esc(m.id)}">Excluir</button>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th><input type="checkbox" id="chkAll" ${allSelected ? 'checked' : ''} aria-label="Selecionar todas"></th>
          <th>Etiqueta</th>
          <th>ID / Série</th>
          <th>Empresa</th>
          <th>Setor</th>
          <th>Máquina</th>
          <th>Especificações</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
};
