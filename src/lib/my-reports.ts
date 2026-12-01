// Reportes enviados desde este teléfono (solo se guardan en el navegador del vecino).
const KEY = 'transitando_mis_reportes';

export interface MyReport { code: string; type: string; at: string }

export function loadMyReports(): MyReport[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((r) => r && typeof r.code === 'string') : [];
  } catch { return []; }
}

export function saveMyReport(r: MyReport) {
  try {
    const list = [r, ...loadMyReports().filter((x) => x.code !== r.code)].slice(0, 30);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* sin storage */ }
}
