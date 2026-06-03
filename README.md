# Bondi Novia 🚌

Web app simple que muestra el recorrido y las paradas de la línea **19** de
Pehuenche (Neuquén), usando los endpoints reales de `micronauta.dnsalias.net`.

## Ejecutar

Con Python (recomendado, no requiere instalar nada):

```powershell
cd C:\Users\chapl\proyectos\bondi-novia
python server.py
```

O con Node 18+:

```powershell
node server.js
```

Abrí <http://localhost:5173>.

## Cómo funciona

- `server.js` es un mini servidor estático + proxy. Todo lo que empieza con
  `/api/...` se reenvía a `https://micronauta.dnsalias.net/...` para evitar
  problemas de CORS desde el navegador.
- `public/app.js` consulta `cmd=seleccionatraza` (línea, cliente_id=413,
  conf=nacional) y dibuja:
  - El **recorrido** como polilínea en Leaflet/OpenStreetMap.
  - Las **paradas** como puntos clickeables.
  - Un panel lateral con buscador por nombre/código de parada.

## Próximos arribos ("ya viene")

Todavía no identificamos el nombre del comando de la API para los próximos
arribos. Cuando lo encuentres (DevTools → Network al tocar "Ya viene" en la
web original), editá `public/proximos.js`:

1. `PROXIMOS_HABILITADO = true`
2. Cambiar `CMD` por el nombre real (ej: `'proximaarribo'`)
3. Ajustar `armarBody` con los campos del FormData
4. Ajustar `parsearRespuesta` con la estructura real de la respuesta

La UI ya está lista: al activar el flag, aparecen los próximos arribos debajo
de cada parada en la lista y dentro del popup del mapa.
