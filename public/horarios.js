// Horarios de paso por parada - cmd=ver_horarios en /usuario/urbano2_cmd.php

export async function obtenerHorarios({ linea, codigo, cliente, sentido, conf }) {
  const body = new URLSearchParams({
    linea: String(linea),
    codigo: String(codigo),
    cliente: String(cliente),
    sentido: String(sentido),
    conf: String(conf),
  });
  const r = await fetch('/api/usuario/urbano2_cmd.php/?cmd=ver_horarios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export const DIAS = [
  { key: 'lu', label: 'Lunes' },
  { key: 'ma', label: 'Martes' },
  { key: 'mi', label: 'Miércoles' },
  { key: 'ju', label: 'Jueves' },
  { key: 'vi', label: 'Viernes' },
  { key: 'sa', label: 'Sábado' },
  { key: 'do', label: 'Domingo' },
  { key: 'fe', label: 'Feriados' },
];

// dia actual segun JS (0=domingo .. 6=sabado) mapeado a las keys de la API
const DIA_HOY = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sa'];

export const TZ_AR = 'America/Argentina/Buenos_Aires';

// Devuelve { y, m, d, h, min, dow } en hora de Argentina (independiente del SO del usuario).
export function ahoraAR() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ_AR,
    weekday: 'short',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = t => partes.find(p => p.type === t)?.value;
  const dowMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    y: Number(get('year')),
    m: Number(get('month')),
    d: Number(get('day')),
    h: Number(get('hour')) % 24,
    min: Number(get('minute')),
    dow: dowMap[get('weekday')] ?? 0,
  };
}

export function diaHoy() {
  return DIA_HOY[ahoraAR().dow];
}
