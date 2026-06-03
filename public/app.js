// App: muestra recorrido + paradas + próximos arribos de una línea del transporte urbano (Pehuenche NQN).
// UI: Material Web Components + Leaflet (OpenStreetMap).

import { obtenerProximos } from './proximos.js';
import { obtenerHorarios, DIAS, diaHoy, ahoraAR } from './horarios.js';
import { obtenerCoches } from './coches.js';

const CLIENTE_ID = 413;
const CONF = 'nacional';
const CACHE_MS = 20_000;
const REFRESH_COCHES_MS = 15_000;

// Rutas a fusionar por sentido (segun el dataset Pehuenche NQN).
const RUTAS_POR_SENTIDO = {
  I: ['19', '48'],
  V: ['105', '17'],
};

const dlgHorarios       = document.getElementById('dlg-horarios');
const dlgHorariosTitulo = document.getElementById('dlg-horarios-titulo');
const dlgHorariosBody   = document.getElementById('dlg-horarios-body');

const $ = sel => document.querySelector(sel);
const selSentido  = $('#sel-sentido');
const btnRefresh  = $('#btn-refrescar');
const buscador    = $('#buscador');
const numLinea    = $('#num-linea');
const estado      = $('#estado');
const listaEl     = $('#lista-paradas');
const fabToggle   = $('#fab-toggle');
const btnCerrarPanel = $('#btn-cerrar-panel');

const esMovil = () => window.matchMedia('(max-width: 820px)').matches;
const abrirPanel  = () => document.body.classList.add('panel-abierto');
const cerrarPanel = () => document.body.classList.remove('panel-abierto');

const mapa = L.map('mapa').setView([-38.95, -68.06], 13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap',
  maxZoom: 19,
}).addTo(mapa);

let trazaLayer = null;
let paradasLayer = null;
let cochesLayer = null;
let paradasActuales = [];
let rutasActuales = [];
let refreshCochesId = null;
const marcadores = new Map();      // codigo -> circleMarker
const marcadoresCoches = new Map(); // coche -> L.marker
const cacheArribos = new Map();    // codigo -> { ts, arribos }

// ---------------------------------------------------------------- carga linea

async function fetchTraza(ruta) {
  const fd = new URLSearchParams({
    ruta,
    cliente_id: String(CLIENTE_ID),
    conf: CONF,
  });
  const r = await fetch('/api/usuario/urbano2_cmd.php/?cmd=seleccionatraza', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: fd,
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} (ruta ${ruta})`);
  return r.json();
}

async function cargarLinea() {
  const sentido = selSentido.value;
  const rutas = RUTAS_POR_SENTIDO[sentido] || [];
  rutasActuales = rutas;
  numLinea.textContent = rutas.join('+');
  estado.textContent = `Cargando ${sentido === 'I' ? 'Ida' : 'Vuelta'} (${rutas.join(', ')})…`;
  listaEl.innerHTML = '';
  marcadores.clear();
  cacheArribos.clear();
  detenerRefreshCoches();

  try {
    const datasets = await Promise.all(rutas.map(fetchTraza));
    renderTraza(datasets);
    estado.textContent = `${sentido === 'I' ? 'Ida' : 'Vuelta'} · ${rutas.join(' + ')} · ${paradasActuales.length} paradas`;
    iniciarRefreshCoches();
  } catch (err) {
    estado.textContent = `Error: ${err.message}`;
  }
}

// ---------------------------------------------------------------- mapa

function calcularRumbo(lat1, lon1, lat2, lon2) {
  const toRad = d => d * Math.PI / 180;
  const toDeg = r => r * 180 / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
            Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function iconoParada(color, rumbo, activa = false) {
  const c = color || '#006d3a';
  const rot = Number.isFinite(rumbo) ? rumbo : null;
  const flecha = rot != null
    ? `<span class="parada-flecha material-symbols-rounded" style="transform: rotate(${rot}deg)">navigation</span>`
    : '';
  return L.divIcon({
    className: 'parada-divicon' + (activa ? ' activa' : ''),
    html: `<div class="parada-marker" style="--parada-color:${c}">${flecha}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function renderTraza(datasets) {
  if (trazaLayer) mapa.removeLayer(trazaLayer);
  if (paradasLayer) mapa.removeLayer(paradasLayer);
  if (cochesLayer) mapa.removeLayer(cochesLayer);

  trazaLayer = L.layerGroup().addTo(mapa);
  paradasLayer = L.layerGroup().addTo(mapa);
  cochesLayer = L.layerGroup().addTo(mapa);
  marcadoresCoches.clear();
  const paradas = [];
  const vistas = new Set();
  const bounds = L.latLngBounds([]);

  for (const data of datasets) {
    const color = data.color || '#006d3a';

    const puntos = (data.traza || [])
      .filter(p => Array.isArray(p) && p.length >= 2)
      .map(([lon, lat]) => [lat, lon]);
    if (puntos.length) {
      const linea = L.polyline(puntos, { color, weight: 5, opacity: 0.8 }).addTo(trazaLayer);
      bounds.extend(linea.getBounds());
    }

    const lista = (data.paradas || []);
    for (let i = 0; i < lista.length; i++) {
      const p = lista[i];
      if (vistas.has(p.codigo)) continue;
      vistas.add(p.codigo);
      // Rumbo hacia la siguiente parada de la misma ruta (si existe).
      let rumbo = null;
      const lat = parseFloat(p.lat);
      const lon = parseFloat(p.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        for (let j = i + 1; j < lista.length; j++) {
          const lat2 = parseFloat(lista[j].lat);
          const lon2 = parseFloat(lista[j].lon);
          if (Number.isFinite(lat2) && Number.isFinite(lon2)) {
            rumbo = calcularRumbo(lat, lon, lat2, lon2);
            break;
          }
        }
      }
      paradas.push({ ...p, _color: color, _rumbo: rumbo });
    }
  }

  paradasActuales = paradas;

  for (const p of paradas) {
    const lat = parseFloat(p.lat);
    const lon = parseFloat(p.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue;

    const m = L.marker([lat, lon], {
      icon: iconoParada(p._color, p._rumbo),
    }).addTo(paradasLayer);

    const popup = L.popup({
      className: 'popup-parada',
      autoClose: false,
      closeOnClick: false,
      maxWidth: 340,
      minWidth: 260,
    }).setContent(buildPopupNode(p));
    m.bindPopup(popup);

    m.on('popupopen', () => {
      seleccionarParada(p.codigo);
      const root = popup.getElement();
      if (!root) return;
      cargarArribosEnNodo(root.querySelector('[data-rol="proximos"]'), p);
    });

    marcadores.set(p.codigo, m);
  }

  if (bounds.isValid()) {
    mapa.fitBounds(bounds, { padding: [20, 20] });
  }

  renderLista(paradas);
}

// ---------------------------------------------------------------- coches en vivo

function iconoBus(color, curso) {
  const c = color || '#006d3a';
  const rot = Number.isFinite(curso) ? curso : 0;
  const html = `
    <div class="bus-marker" style="--bus-color:${c}; transform: rotate(${rot}deg)">
      <span class="material-symbols-rounded">navigation</span>
    </div>`;
  return L.divIcon({
    className: 'bus-divicon',
    html,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

async function refrescarCoches() {
  if (!cochesLayer || !rutasActuales.length) return;
  try {
    const lotes = await Promise.all(rutasActuales.map(ruta =>
      obtenerCoches({ conf: CONF, ruta, cliente: CLIENTE_ID })
        .catch(() => [])
    ));
    const coches = [];
    const vistos = new Set();
    for (const lote of lotes) {
      for (const c of lote) {
        if (vistos.has(c.coche)) continue;
        vistos.add(c.coche);
        coches.push(c);
      }
    }
    pintarCoches(coches);
  } catch (err) {
    // No interrumpe la UI; solo loguea.
    console.warn('refrescarCoches:', err);
  }
}

function pintarCoches(coches) {
  const vivos = new Set();
  for (const c of coches) {
    if (!c.coche) continue;
    const id = String(c.coche);
    vivos.add(id);
    let m = marcadoresCoches.get(id);
    if (!m) {
      m = L.marker([c.lat, c.lon], { icon: iconoBus(c.color, c.curso), zIndexOffset: 1000 })
        .addTo(cochesLayer);
      m.bindTooltip('', { direction: 'top', offset: [0, -12] });
      marcadoresCoches.set(id, m);
    } else {
      m.setLatLng([c.lat, c.lon]);
      m.setIcon(iconoBus(c.color, c.curso));
    }
    const hora = c.fechayhora ? c.fechayhora.split(' ')[1]?.slice(0,5) : '';
    m.setTooltipContent(
      `Coche ${escapeHTML(id)} · Ruta ${escapeHTML(String(c.ruta))}` +
      (hora ? ` · ${escapeHTML(hora)}` : '')
    );
  }
  // limpiar los que ya no estan
  for (const [id, m] of marcadoresCoches) {
    if (!vivos.has(id)) {
      cochesLayer.removeLayer(m);
      marcadoresCoches.delete(id);
    }
  }
}

function iniciarRefreshCoches() {
  detenerRefreshCoches();
  refrescarCoches();
  refreshCochesId = setInterval(refrescarCoches, REFRESH_COCHES_MS);
}

function detenerRefreshCoches() {
  if (refreshCochesId != null) {
    clearInterval(refreshCochesId);
    refreshCochesId = null;
  }
  if (cochesLayer) cochesLayer.clearLayers();
  marcadoresCoches.clear();
}

// Pausar el polling cuando la pestania no esta visible.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (refreshCochesId != null) {
      clearInterval(refreshCochesId);
      refreshCochesId = null;
    }
  } else if (rutasActuales.length) {
    iniciarRefreshCoches();
  }
});

// ---------------------------------------------------------------- popup

function buildPopupNode(p) {
  const div = document.createElement('div');
  div.className = 'popup-parada';
  div.innerHTML = `
    <div class="titulo">${escapeHTML(p.parada_nombre)}</div>
    <div class="meta">${p.codigo} · Línea ${escapeHTML(String(p.linea))}</div>
    <div class="proximos" data-rol="proximos">Consultando…</div>
    <div class="acciones">
      <md-text-button data-rol="horarios">
        <span slot="icon" class="material-symbols-rounded">schedule</span>
        Horarios
      </md-text-button>
      <md-text-button data-rol="refrescar">
        <span slot="icon" class="material-symbols-rounded">refresh</span>
        Refrescar
      </md-text-button>
    </div>
  `;
  div.querySelector('[data-rol="refrescar"]').addEventListener('click', e => {
    e.preventDefault();
    cacheArribos.delete(p.codigo);
    cargarArribosEnNodo(div.querySelector('[data-rol="proximos"]'), p);
  });
  div.querySelector('[data-rol="horarios"]').addEventListener('click', e => {
    e.preventDefault();
    abrirHorarios(p);
  });
  return div;
}

// ---------------------------------------------------------------- lista

function renderLista(paradas) {
  listaEl.innerHTML = '';
  const q = (buscador.value || '').trim().toLowerCase();
  const filtradas = q
    ? paradas.filter(p =>
        p.parada_nombre.toLowerCase().includes(q) ||
        p.codigo.toLowerCase().includes(q))
    : paradas;

  for (const p of filtradas) {
    const card = document.createElement('div');
    card.className = 'parada-card';
    card.dataset.codigo = p.codigo;
    card.innerHTML = `
      <div class="top-row">
        <span class="stop-icon material-symbols-rounded">directions_bus</span>
        <div class="info">
          <div class="nombre">${escapeHTML(p.parada_nombre)}</div>
          <div class="codigo">${p.codigo}</div>
        </div>
      </div>
      <div class="acciones">
        <md-text-button data-rol="ver">
          <span slot="icon" class="material-symbols-rounded">directions_bus</span>
          Próximos
        </md-text-button>
        <md-text-button data-rol="horarios">
          <span slot="icon" class="material-symbols-rounded">schedule</span>
          Horarios
        </md-text-button>
      </div>
      <div class="proximos" data-rol="proximos"></div>
    `;
    card.addEventListener('click', () => {
      seleccionarParada(p.codigo);
      const m = marcadores.get(p.codigo);
      if (m) {
        if (esMovil()) cerrarPanel();
        mapa.setView(m.getLatLng(), 16);
        m.openPopup();
      }
    });
    card.querySelector('[data-rol="ver"]').addEventListener('click', e => {
      e.stopPropagation();
      cacheArribos.delete(p.codigo);
      const nodo = card.querySelector('[data-rol="proximos"]');
      nodo.classList.add('visible');
      cargarArribosEnNodo(nodo, p);
    });
    card.querySelector('[data-rol="horarios"]').addEventListener('click', e => {
      e.stopPropagation();
      abrirHorarios(p);
    });
    listaEl.appendChild(card);
  }
}

function seleccionarParada(codigo) {
  document.querySelectorAll('.parada-card').forEach(c => {
    c.classList.toggle('activa', c.dataset.codigo === codigo);
  });
}

// ---------------------------------------------------------------- arribos

async function cargarArribosEnNodo(nodo, parada) {
  if (!nodo) return;
  nodo.classList.remove('error');
  nodo.classList.add('visible');
  nodo.innerHTML = '<div class="item"><span class="material-symbols-rounded">hourglass_top</span>Consultando…</div>';

  const cached = cacheArribos.get(parada.codigo);
  if (cached && Date.now() - cached.ts < CACHE_MS) {
    pintarArribos(nodo, cached.arribos);
    return;
  }

  try {
    const arribos = await obtenerProximos({ conf: CONF, parada: parada.codigo });
    cacheArribos.set(parada.codigo, { ts: Date.now(), arribos });
    pintarArribos(nodo, arribos);
  } catch (err) {
    nodo.classList.add('error');
    nodo.textContent = 'Error: ' + err.message;
  }
}

function pintarArribos(nodo, arribos) {
  if (!arribos || arribos.length === 0) {
    nodo.innerHTML = '<div class="item"><span class="material-symbols-rounded">do_not_disturb_on</span>Sin arribos próximos</div>';
    return;
  }
  const lista = arribos.slice(0, 5);
  nodo.innerHTML = lista
    .map(a => `<div class="item"><span class="material-symbols-rounded">directions_bus</span>${escapeHTML(a.texto)}</div>`)
    .join('');
}

// ---------------------------------------------------------------- horarios

async function abrirHorarios(parada) {
  dlgHorariosTitulo.textContent = parada.parada_nombre;
  dlgHorariosBody.innerHTML = '<div class="horarios-vacio">Consultando…</div>';
  dlgHorarios.show();
  try {
    const data = await obtenerHorarios({
      linea: parada.linea,
      codigo: parada.codigo,
      cliente: parada.cliente ?? CLIENTE_ID,
      sentido: parada.sentido,
      conf: CONF,
    });
    pintarHorarios(parada, data);
  } catch (err) {
    dlgHorariosBody.innerHTML = `<div class="horarios-vacio">Error: ${escapeHTML(err.message)}</div>`;
  }
}

function pintarHorarios(parada, data) {
  const hoy = diaHoy();
  const linea = data.linea_nombre ? `${data.linea_nombre} · ` : '';
  let html = `
    <div class="horarios-linea">${escapeHTML(linea)}Línea ${escapeHTML(String(parada.linea))} · ${escapeHTML(parada.codigo)}</div>
    <md-tabs class="horarios-tabs" id="tabs-horarios">
      ${DIAS.map(d => `<md-primary-tab data-key="${d.key}" ${d.key === hoy ? 'active' : ''}>${d.label}</md-primary-tab>`).join('')}
    </md-tabs>
    <div id="horarios-contenido"></div>
  `;
  dlgHorariosBody.innerHTML = html;
  const tabs = document.getElementById('tabs-horarios');
  const cont = document.getElementById('horarios-contenido');
  const _ar = ahoraAR();
  const ahoraMin = _ar.h * 60 + _ar.min;

  const render = key => {
    const lista = Array.isArray(data[key]) ? data[key] : [];
    if (!lista.length) {
      cont.innerHTML = '<div class="horarios-vacio">Sin servicios</div>';
      return;
    }
    const esHoy = key === hoy;
    cont.innerHTML = '<div class="horarios-grid">' +
      lista.map(h => {
        const [hh, mm] = h.split(':').map(Number);
        const min = (hh || 0) * 60 + (mm || 0);
        const proxima = esHoy && min >= ahoraMin;
        return `<div class="hora${proxima ? ' proxima' : ''}">${escapeHTML(h)}</div>`;
      }).join('') + '</div>';
  };
  render(hoy);
  tabs.addEventListener('change', () => {
    const activeTab = tabs.activeTab;
    if (activeTab) render(activeTab.dataset.key);
  });
}

// ---------------------------------------------------------------- utils

function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// ---------------------------------------------------------------- eventos

btnRefresh.addEventListener('click', () => {
  cargarLinea();
});
selSentido.addEventListener('change', cargarLinea);
buscador.addEventListener('input', () => renderLista(paradasActuales));

if (fabToggle) fabToggle.addEventListener('click', abrirPanel);
if (btnCerrarPanel) btnCerrarPanel.addEventListener('click', cerrarPanel);
// Refrescar tamaño del mapa al cambiar el viewport (drawer en móvil).
window.addEventListener('resize', () => mapa.invalidateSize());

cargarLinea();
