// Próximos arribos ("ya viene") - endpoint del transporte urbano Pehuenche.
// cmd=proximos_arribos en /usuario/urbano2_cmd.php (via proxy /api).

export const PROXIMOS_HABILITADO = true;

const CMD = 'proximos_arribos';

export async function obtenerProximos({ conf, parada }) {
  const body = new URLSearchParams({
    codigo: String(parada),
    conf: String(conf),
    show80min: 'false',
    onlygps: 'true',
  });
  const r = await fetch(`/api/usuario/urbano2_cmd.php/?cmd=${encodeURIComponent(CMD)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  return parsearRespuesta(data);
}

function parsearRespuesta(data) {
  const arr = Array.isArray(data?.proximos_arribos) ? data.proximos_arribos : [];
  return arr.map(item => {
    // distancia viene en minutos (puede ser decimal). proximo es texto tipo "12min".
    const minutos = Number(item.distancia);
    const textoMin = Number.isFinite(minutos)
      ? `${Math.round(minutos)} min`
      : (item.proximo || '?');
    const ruta = item.ruta_siguiente || item.ruta || '';
    const partes = [];
    if (ruta) partes.push(`Línea ${ruta}`);
    partes.push(textoMin);
    if (item.hora_salida) partes.push(`(sale ${item.hora_salida})`);
    return {
      texto: partes.join(' · '),
      minutos: Number.isFinite(minutos) ? minutos : null,
      coche: item.coche,
      linea: ruta,
      hora_salida: item.hora_salida,
      raw: item,
    };
  });
}
