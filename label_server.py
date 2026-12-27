"""Serve the label designer and its shared LAN label library."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote
import json
import os
import re
import socket
import ssl


ROOT = Path(__file__).resolve().parent
SAVED = ROOT / "saved_labels"
SAVED.mkdir(exist_ok=True)
os.chdir(ROOT)


def safe_name(name):
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "-", str(name).strip()).strip("-")
    return cleaned[:80] or "label"


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, value):
        body = json.dumps(value).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_HEAD(self):
        self.do_GET_headers_only()

    def do_GET_headers_only(self):
        relative = unquote(self.path.split("?", 1)[0]).lstrip("/")
        path = (ROOT / (relative or "index.html")).resolve()
        if ROOT not in path.parents and path != ROOT:
            self.send_response(404)
            self.end_headers()
            return
        if not path.is_file():
            self.send_response(404)
            self.end_headers()
            return
        data = path.read_bytes()
        mime = {
            ".html": "text/html",
            ".css": "text/css",
            ".js": "text/javascript",
            ".json": "application/json",
            ".svg": "image/svg+xml",
        }.get(path.suffix.lower(), "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/labels":
            names = sorted(path.stem for path in SAVED.glob("*.json"))
            self.send_json(200, names)
            return
        if self.path.startswith("/api/labels/"):
            name = safe_name(unquote(self.path[len("/api/labels/"):]))
            path = SAVED / f"{name}.json"
            if not path.exists():
                self.send_json(404, {"error": "not found"})
                return
            self.send_json(200, json.loads(path.read_text(encoding="utf-8")))
            return

        relative = unquote(self.path.split("?", 1)[0]).lstrip("/")
        path = (ROOT / (relative or "index.html")).resolve()
        if ROOT not in path.parents and path != ROOT:
            self.send_response(404)
            self.end_headers()
            return
        if not path.is_file():
            self.send_response(404)
            self.end_headers()
            return
        data = path.read_bytes()
        mime = {
            ".html": "text/html",
            ".css": "text/css",
            ".js": "text/javascript",
            ".json": "application/json",
            ".svg": "image/svg+xml",
            ".png": "image/png",
        }.get(path.suffix.lower(), "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != "/api/labels":
            self.send_json(404, {"error": "not found"})
            return
        length = int(self.headers.get("Content-Length", "0"))
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            name = safe_name(payload["name"])
            state = payload["state"]
            (SAVED / f"{name}.json").write_text(
                json.dumps(state, ensure_ascii=False),
                encoding="utf-8",
            )
            self.send_json(200, {"name": name})
        except Exception as error:
            self.send_json(400, {"error": str(error)})

    def log_message(self, fmt, *args):
        pass


hostname = socket.gethostname()
addresses = sorted({
    info[4][0]
    for info in socket.getaddrinfo(hostname, None, socket.AF_INET)
    if not info[4][0].startswith("127.")
})
port = int(os.environ.get("PORT", "8766"))
server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
certificate = ROOT / "server.crt"
key = ROOT / "server.key"
if certificate.exists() and key.exists():
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certificate, key)
    server.socket = context.wrap_socket(server.socket, server_side=True)
    scheme = "https"
else:
    scheme = "http"
    print("HTTPS certificate missing; Web Bluetooth requires HTTPS.")

print("Vintage Label Studio:")
for address in addresses:
    print(f"{scheme}://{address}:{port}")

server.serve_forever()
