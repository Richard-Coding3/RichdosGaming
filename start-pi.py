#!/usr/bin/env python3
"""Serve the gaming website on this computer only."""

import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = "127.0.0.1"
PORT = 5501


def main():
    os.chdir(Path(__file__).resolve().parent)
    if not Path("index.html").is_file():
        raise SystemExit("Cannot find index.html next to start-pi.py.")

    try:
        server = ThreadingHTTPServer((HOST, PORT), SimpleHTTPRequestHandler)
    except OSError as error:
        raise SystemExit(f"Could not start the website on {HOST}:{PORT}: {error}")

    with server:
        print(f"Open http://{HOST}:{PORT}/ in your browser.", flush=True)
        print("Keep this terminal open. Press Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nWebsite stopped.")


if __name__ == "__main__":
    main()
