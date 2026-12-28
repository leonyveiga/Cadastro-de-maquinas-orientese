/* global qrcode */
import { state } from './state.js';
import { $, toast } from './utils.js';

// Dimensões físicas para impressão (largura × altura)
export const LABEL_SPECS = {
  sq: { w: '50mm', h: '65mm' },
  md: { w: '70mm', h: '20mm' },
  st: { w: '50mm', h: '15mm' }
};


export const buildWaLink = m => {
  const phone = String(state.cfg.wa || '').replace(/\D/g, '');
  const text = `${state.cfg.msg}
Máquina: ${m.id}${m.nome ? `
Nome: ${m.nome}` : ''}${m.serie ? `
Série: ${m.serie}` : ''}
Empresa: ${m.empresa}
Setor: ${m.setor}${m.filial ? `
Filial: ${m.filial}` : ''}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
};

const drawLotusIcon = (ctx, x, y, size) => {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 120;
  ctx.scale(s, s);

  ctx.fillStyle = '#7A7D7D';
  ctx.beginPath();
  ctx.moveTo(60, 98); ctx.bezierCurveTo(25, 92, 8, 68, 8, 40); ctx.bezierCurveTo(26, 42, 44, 62, 60, 98);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(60, 98); ctx.bezierCurveTo(95, 92, 112, 68, 112, 40); ctx.bezierCurveTo(94, 42, 76, 62, 60, 98);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(60, 98); ctx.bezierCurveTo(34, 84, 26, 52, 34, 24); ctx.bezierCurveTo(50, 32, 56, 62, 60, 98);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(60, 98); ctx.bezierCurveTo(86, 84, 94, 52, 86, 24); ctx.bezierCurveTo(70, 32, 64, 62, 60, 98);
  ctx.fill();

  ctx.fillStyle = '#E02B27';
  ctx.beginPath();
  ctx.moveTo(60, 98); ctx.bezierCurveTo(36, 70, 36, 32, 60, 6); ctx.bezierCurveTo(84, 32, 84, 70, 60, 98);
  ctx.fill();

  ctx.restore();
};

export const renderLabelCanvas = (m, mode = 'sq', targetCanvas = null) => {
  const canvas = targetCanvas || document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const url = buildWaLink(m);

  const qr = qrcode(0, 'L');
  qr.addData(url);
  qr.make();
  const count = qr.getModuleCount();

  if (mode === 'md') {
    canvas.width = 700;
    canvas.height = 200;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#e02b27';
    ctx.fillRect(0, 0, 10, canvas.height);

    const qrSize = 172;
    const cell = qrSize / count;
    ctx.fillStyle = '#141414';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(22 + c * cell, 14 + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#141414';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(m.id, 212, 44);

    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#e02b27';
    ctx.fillText('Precisa de suporte para este equipamento?', 212, 76);

    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillStyle = '#333636';
    ctx.fillText('Aponte a câmera para o QR code e acione', 212, 104);
    ctx.fillText('o suporte da Oriente-se', 212, 126);

    const wText = ctx.measureText('o suporte da Oriente-se ').width;
    drawLotusIcon(ctx, 212 + wText, 110, 20);
    ctx.fillText('via WhatsApp', 212 + wText + 24, 126);

    ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#7a7d7d';
    const info = [m.empresa, m.setor, m.nome].filter(Boolean).join(' • ');
    ctx.fillText(info.slice(0, 46), 212, 174);
  } else if (mode === 'st') {
    canvas.width = 760;
    canvas.height = 228;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#e02b27';
    ctx.fillRect(0, 0, 12, canvas.height);

    const qrSize = 196;
    const cell = qrSize / count;
    ctx.fillStyle = '#141414';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(26 + c * cell, 16 + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#141414';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(m.id, 244, 50);

    ctx.font = 'bold 18.5px system-ui, sans-serif';
    ctx.fillStyle = '#e02b27';
    ctx.fillText('Precisa de suporte para este equipamento?', 244, 86);

    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillStyle = '#333636';
    ctx.fillText('Aponte a câmera para o QR code e acione', 244, 116);
    ctx.fillText('o suporte da Oriente-se', 244, 140);

    const wText = ctx.measureText('o suporte da Oriente-se ').width;
    drawLotusIcon(ctx, 244 + wText, 123, 22);
    ctx.fillText('via WhatsApp', 244 + wText + 26, 140);

    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = '#7a7d7d';
    const info = [m.empresa, m.setor, m.nome].filter(Boolean).join(' • ');
    ctx.fillText(info.slice(0, 48), 244, 192);
  } else {
    canvas.width = 400;
    canvas.height = 520;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#141414';
    ctx.fillRect(0, 0, canvas.width, 12);
    ctx.fillStyle = '#e02b27';
    ctx.fillRect(0, 12, canvas.width, 5);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e02b27';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Precisa de suporte para este equipamento?', canvas.width / 2, 46);

    const qrSize = 260;
    const offsetX = (canvas.width - qrSize) / 2;
    const cell = qrSize / count;
    ctx.fillStyle = '#141414';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(offsetX + c * cell, 64 + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    ctx.fillStyle = '#141414';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(m.id, canvas.width / 2, 362);

    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillStyle = '#2b2d2d';
    ctx.fillText('Aponte a câmera para o QR code e acione', canvas.width / 2, 396);

    const part1 = 'o suporte da Oriente-se ';
    const part2 = ' via WhatsApp';
    const iconW = 20;
    const totalW = ctx.measureText(part1).width + iconW + ctx.measureText(part2).width;
    const startX = (canvas.width - totalW) / 2;

    ctx.textAlign = 'left';
    ctx.fillText(part1, startX, 419);
    drawLotusIcon(ctx, startX + ctx.measureText(part1).width, 404, iconW);
    ctx.fillText(part2, startX + ctx.measureText(part1).width + iconW, 419);

    ctx.strokeStyle = '#e2e4e4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(28, 444);
    ctx.lineTo(canvas.width - 28, 444);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#5c5f5f';
    const footer = [m.empresa, m.setor, m.nome].filter(Boolean).join(' • ');
    ctx.fillText(footer.slice(0, 42), canvas.width / 2, 474);
  }

  return canvas.toDataURL('image/png');
};

export const getQrDataUrl = (m, mode = 'sq') => {
  const key = `${m.id}|${mode}`;
  if (!state.qrCache.has(key)) state.qrCache.set(key, renderLabelCanvas(m, mode));
  return state.qrCache.get(key);
};

export const downloadLabelImage = (m, mode = $('lbl').value) => {
  if (!m) return;
  const a = document.createElement('a');
  a.href = getQrDataUrl(m, mode);
  a.download = `etiqueta_${m.id}_${mode}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast(`Etiqueta ${m.id} baixada!`);
};

export const printSelected = async () => {
  const items = state.items.filter(m => state.selected.has(m.id));
  if (!items.length) return toast('Selecione pelo menos uma máquina na tabela para imprimir.');

  const lbl = $('lbl').value;
  const paper = $('paper').value;
  const sheet = $('sheet');
  const spec = LABEL_SPECS[lbl] || LABEL_SPECS.sq;

  sheet.className = paper === 'roll' ? 'roll' : '';
  sheet.style.setProperty('--w', spec.w);
  $('pg').textContent = paper === 'roll'
    ? `@page { size: ${spec.w} ${spec.h}; margin: 0; }`
    : '@page { size: A4; margin: 10mm; }';
  sheet.innerHTML = items.map(m => `<figure><img src="${getQrDataUrl(m, lbl)}" alt=""></figure>`).join('');

  await Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode().catch(() => {})));
  window.print();
};
