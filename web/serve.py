"""Serve only the web directory. Use --lan on trusted Wi-Fi for a phone."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket

class BenchmarkServer(ThreadingHTTPServer):
    # Two browsers can each open several connections while fetching the offline bundle.
    request_queue_size = 128


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--lan", action="store_true", help="allow connections on all IPv4 interfaces")
    p.add_argument("--port", type=int, default=8000)
    args = p.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent))
    with BenchmarkServer(("0.0.0.0" if args.lan else "127.0.0.1", args.port), handler) as server:
        port = server.server_port
        print(f"Desktop   http://127.0.0.1:{port}/", flush=True)
        if args.lan:
            for address in sorted({r[4][0] for r in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)}):
                if not address.startswith("127."):
                    print(f"Phone     http://{address}:{port}/", flush=True)
            print("Use the computer's Wi-Fi address on the same trusted network.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

