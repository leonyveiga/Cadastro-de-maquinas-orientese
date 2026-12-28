const ENDPOINT = 'api/index.php';

async function request(method, route, { id, body } = {}) {
  const url = `${ENDPOINT}?r=${route}${id ? `&id=${encodeURIComponent(id)}` : ''}`;
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || `Falha no servidor (HTTP ${res.status}).`);
  return data;
}

export const api = {
  load: () => request('GET', 'data'),
  create: machine => request('POST', 'machines', { body: machine }),
  update: (id, machine) => request('PUT', 'machines', { id, body: machine }),
  remove: id => request('DELETE', 'machines', { id }),
  saveConfig: cfg => request('PUT', 'config', { body: cfg }),
  importRows: (rows, mode, cfg) => request('POST', 'import', { body: { rows, mode, cfg } })
};
