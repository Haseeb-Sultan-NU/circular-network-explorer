"""Start the dashboard: python3 serve.py [port]   (opens http://localhost:8000 in your browser)
Browsers refuse to read data files from disk, so the page must be served; this uses only the Python standard library."""
import http.server, socketserver, webbrowser, os, sys, functools
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", port), functools.partial(H, directory=root)) as httpd:
    url = f"http://localhost:{port}/index.html"; print("Serving", root, "\nOpen", url, "\nCtrl+C to stop"); webbrowser.open(url)
    try: httpd.serve_forever()
    except KeyboardInterrupt: pass
