"""Local preview server for the Fizio Perform landing page.

Python's built-in server on Windows sends .webp files as application/octet-stream,
so browsers download them instead of showing them. This adds the right types and
turns off caching so every refresh shows the latest files.

Usage:  python serve.py            (serves http://localhost:5510)
"""
import http.server
import mimetypes
import os
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5510
ROOT = os.path.dirname(os.path.abspath(__file__))

mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/avif", ".avif")
mimetypes.add_type("text/javascript", ".js")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map)
    extensions_map.update({
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
    })

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    # Works on old and new Python 3 versions alike (no directory= / ThreadingHTTPServer needed).
    os.chdir(ROOT)
    httpd = Server(("127.0.0.1", PORT), Handler)
    print("Serving %s at http://localhost:%d" % (ROOT, PORT))
    sys.stdout.flush()
    httpd.serve_forever()
