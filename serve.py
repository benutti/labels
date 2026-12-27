"""Serve the local label designer over localhost for Web Bluetooth."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import socket


class QuietHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


os.chdir(Path(__file__).resolve().parent)
server = ThreadingHTTPServer(("0.0.0.0", 8765), QuietHandler)

hostname = socket.gethostname()
addresses = sorted({
    info[4][0]
    for info in socket.getaddrinfo(hostname, None, socket.AF_INET)
    if not info[4][0].startswith("127.")
})
print("Vintage Label Studio:")
print("  http://127.0.0.1:8765")
for address in addresses:
    print(f"  http://{address}:8765")
server.serve_forever()
