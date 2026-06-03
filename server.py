"""Mini servidor estatico + proxy para evitar CORS contra micronauta.dnsalias.net.

Uso:
    python server.py
Luego abrir http://localhost:5173

El proxy mantiene una sesion PHP por valor de "conf": antes de la primera
llamada a /usuario/urbano2_cmd.php visita /usuario/urbano2.php?conf=<conf>
para que el upstream registre la sesion (sin esto devuelve 408).
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib import request as urlreq
from urllib.parse import urlparse, parse_qs
from urllib.error import URLError, HTTPError
from http.cookiejar import CookieJar
from pathlib import Path
from threading import Lock
import mimetypes

PORT = 5173
UPSTREAM = "https://micronauta.dnsalias.net"
PUBLIC_DIR = (Path(__file__).parent / "public").resolve()

BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36"
)

mimetypes.add_type("text/javascript", ".js")

# --- sesion compartida por "conf" ------------------------------------------
_sessions = {}   # conf -> opener (con su CookieJar)
_sessions_lock = Lock()


def _get_session(conf):
    """Devuelve un opener con cookies inicializadas para ese conf."""
    with _sessions_lock:
        opener = _sessions.get(conf)
        if opener is not None:
            return opener
        opener = urlreq.build_opener(urlreq.HTTPCookieProcessor(CookieJar()))
        init_url = f"{UPSTREAM}/usuario/urbano2.php?conf={conf}"
        req = urlreq.Request(init_url, headers={"User-Agent": BROWSER_UA})
        try:
            opener.open(req, timeout=30).read()
        except Exception as e:
            print(f"[warn] no pude inicializar sesion para conf={conf}: {e}")
        _sessions[conf] = opener
        return opener


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))

    def _serve_static(self):
        path = self.path.split("?", 1)[0]
        if path in ("", "/"):
            path = "/index.html"
        target = (PUBLIC_DIR / path.lstrip("/")).resolve()
        if not str(target).startswith(str(PUBLIC_DIR)):
            self.send_error(403)
            return
        if not target.is_file():
            self.send_error(404)
            return
        ctype, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _proxy(self):
        upstream_path = self.path[len("/api"):]
        url = UPSTREAM + upstream_path
        length = int(self.headers.get("Content-Length", "0") or "0")
        body = self.rfile.read(length) if length else None

        conf = self._extract_conf(body, upstream_path)
        opener = _get_session(conf)
        referer = f"{UPSTREAM}/usuario/urbano2.php?conf={conf}"

        req = urlreq.Request(
            url,
            data=body,
            method=self.command,
            headers={
                "Content-Type": self.headers.get(
                    "Content-Type", "application/x-www-form-urlencoded"
                ),
                "User-Agent": BROWSER_UA,
                "Referer": referer,
                "Origin": UPSTREAM,
                "Accept": "*/*",
                "X-Requested-With": "XMLHttpRequest",
            },
        )
        try:
            with opener.open(req, timeout=30) as resp:
                payload = resp.read()
                self.send_response(resp.status)
                self.send_header(
                    "Content-Type",
                    resp.headers.get("Content-Type", "application/octet-stream"),
                )
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
        except HTTPError as e:
            payload = e.read() or b""
            self.send_response(e.code)
            self.send_header(
                "Content-Type",
                e.headers.get("Content-Type", "application/octet-stream"),
            )
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(payload)
        except URLError as e:
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(f'{{"error":"proxy_error","message":"{e}"}}'.encode())

    @staticmethod
    def _extract_conf(body, path):
        if body:
            try:
                params = parse_qs(body.decode("utf-8", errors="ignore"))
                if params.get("conf"):
                    return params["conf"][0]
            except Exception:
                pass
        qs = parse_qs(urlparse(path).query)
        if qs.get("conf"):
            return qs["conf"][0]
        return "nacional"

    def do_GET(self):
        if self.path.startswith("/api/"):
            self._proxy()
        else:
            self._serve_static()

    def do_POST(self):
        if self.path.startswith("/api/"):
            self._proxy()
        else:
            self.send_error(405)


if __name__ == "__main__":
    print(f"\n  bondi-novia listo: http://localhost:{PORT}\n")
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
