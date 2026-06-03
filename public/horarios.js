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
export function diaHoy() {
  return DIA_HOY[new Date().getDay()];
}
