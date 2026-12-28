#!/usr/bin/env python3
"""Loopback-only preview. No answers are accepted or stored by this server."""
import argparse, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
parser=argparse.ArgumentParser(description='FBTI 本地预览')
parser.add_argument('--port',type=int,default=5173)
parser.add_argument('--dist',action='store_true')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
if args.dist: root=root/'dist'
class Handler(SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  self.send_header('X-Content-Type-Options','nosniff')
  super().end_headers()
 def log_message(self, *args): pass
handler=functools.partial(Handler,directory=str(root))
try:
 server=ThreadingHTTPServer(('127.0.0.1',args.port),handler)
except OSError as error:
 raise SystemExit(f'端口 {args.port} 无法使用：{error}。可加 --port 5174 换一个端口。')
print(f'FBTI 本地预览：http://127.0.0.1:{args.port}',flush=True)
print('仅本机可访问。按 Ctrl+C 停止。',flush=True)
try: server.serve_forever()
except KeyboardInterrupt: server.server_close()
