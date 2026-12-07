#!/usr/bin/env python3
"""Local preview at /preview.html; bypasses release caches without changing saved data."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import json
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent


def preview_html():
    html = (ROOT / 'index.html').read_text()
    # A preview does not install or activate production service workers.
    html = re.sub(r'\s*<script src="app-update\.js[^\"]*"></script>', '', html)

    def fresh_asset(match):
        attribute, url = match.groups()
        path = url.split('?')[0]
        asset = ROOT / path
        if not asset.is_file():
            return match.group(0)
        digest = sha256(asset.read_bytes()).hexdigest()[:16]
        return f'{attribute}="{path}?local-preview={digest}"'

    return re.sub(r'(src|href)="([^":]+\.(?:js|css)(?:\?[^\"]*)?)"', fresh_asset, html).encode()


class PreviewHandler(SimpleHTTPRequestHandler):
    share_only = False

    def send_head(self):
        if self.share_only:
            target = Path(self.translate_path(self.path)).resolve()
            try:
                relative = target.relative_to(ROOT).as_posix()
            except ValueError:
                self.send_error(404)
                return None
            shell = {url.removeprefix('./').split('?')[0] for url in json.loads((ROOT / 'tools/pwa-shell.json').read_text())}
            allowed_tree = relative.startswith(('assets/branding/', 'assets/vendor/leaflet/', 'original-data/', 'korean-data/'))
            allowed_file = relative in shell or relative == 'assets/journeys/nagoya-2027/report.pdf'
            if not target.is_file() or not (allowed_tree or allowed_file) or relative == 'sw.js':
                self.send_error(404)
                return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        if urlsplit(self.path).path == '/preview.html' or (self.share_only and urlsplit(self.path).path in ('/', '/index.html')):
            body = preview_html()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--share-only', action='store_true', help='Serve only application assets, without directory listings or development files')
    args = parser.parse_args()
    PreviewHandler.share_only = args.share_only
    server = ThreadingHTTPServer(('127.0.0.1', args.port), partial(PreviewHandler, directory=str(ROOT)))
    print(f'Local preview: http://localhost:{args.port}/preview.html', flush=True)
    server.serve_forever()
