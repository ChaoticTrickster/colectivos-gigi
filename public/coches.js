// Coches en ruta (posicion GPS en vivo) - endpoint Pehuenche.
// cmd=consultacocheporruta en /usuario/urbano2_cmd.php (via proxy /api).

const CMD = 'consultacocheporruta';

export async function obtenerCoches({ conf, ruta, cliente }) {
  const body = new URLSearchParams({
    ruta: String(ruta),
    coche: '0',
    cliente: String(cliente),
    parada_seleccionada: '',
    conf: String(conf),
  });
  const r = await fetch(`/api/usuario/urbano2_cmd.php/?cmd=${encodeURIComponent(CMD)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  const arr = Array.isArray(data?.coches) ? data.coches : [];
  return arr
    .map(c => ({
      coche: c.coche,
      ruta: c.ruta,
      linea: c.linea,
      sentido: c.sentido,
      lat: Number(c.lat),
      lon: Number(c.lon),
      curso: Number(c.curso),
      color: c.color || null,
      fechayhora: c.itinerario_fechayhora || null,
      raw: c,
    }))
    .filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon));
}
