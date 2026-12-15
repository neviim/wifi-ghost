"""Servidor local do Ghost. Não opera o ADB ou o banco de dados do monitor."""

import argparse
import json
import os
import threading
import time
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from mimetypes import guess_type
from pathlib import Path

DIST = Path(__file__).resolve().parent / "dist"
ROTAS = {"/estado", "/leituras.csv", "/observacoes.csv"}


def consulta(rota):
    if rota not in ROTAS:
        raise ValueError("Rota inválida")
    conexao = HTTPConnection("127.0.0.1", 8766, timeout=4)
    try:
        conexao.request("GET", rota)
        resposta = conexao.getresponse()
        if resposta.status != 200:
            raise OSError("Monitor indisponível")
        if rota == "/estado":
            dados = resposta.read(2_000_001)
            if len(dados) > 2_000_000 or not isinstance(json.loads(dados), dict):
                raise ValueError("Resposta inválida")
            yield dados
        else:
            while bloco := resposta.read(65536):
                yield bloco
    finally:
        conexao.close()


class Amostra:
    def __init__(self):
        self.lock = threading.Lock()
        self.validade = 0
        self.dados = None

    def obter(self):
        with self.lock:
            if time.monotonic() >= self.validade:
                self.dados = None
                try:
                    self.dados = b"".join(consulta("/estado"))
                finally:
                    self.validade = time.monotonic() + 1.90
            if self.dados is None:
                raise OSError("Monitor indisponível")
            return self.dados


class Ghost(BaseHTTPRequestHandler):
    amostra = Amostra()

    def log_message(self, *_):
        pass

    def iniciar(self, tipo, tamanho=None):
        self.send_response(200)
        self.send_header("Content-Type", tipo)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; worker-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
        )
        if tamanho is not None:
            self.send_header("Content-Length", str(tamanho))
        self.end_headers()

    def do_GET(self):
        if self.headers.get("Host") not in {
            f"{h}:{self.server.server_port}" for h in ("localhost", "127.0.0.1")
        }:
            return self.send_error(403)
        rota = self.path.split("?")[0]
        try:
            if rota == "/api/estado":
                dados = self.amostra.obter()
                self.iniciar("application/json", len(dados))
                self.wfile.write(dados)
            elif rota.startswith("/api/") and rota[4:] in ROTAS:
                fluxo = consulta(rota[4:])
                primeiro = next(fluxo, None)
                if not primeiro:
                    return self.send_error(502)
                self.iniciar("text/csv; charset=utf-8")
                try:
                    self.wfile.write(primeiro)
                    for bloco in fluxo:
                        self.wfile.write(bloco)
                except (OSError, HTTPException):
                    self.close_connection = True
            else:
                arq = (DIST / (rota.lstrip("/") or "index.html")).resolve()
                if not arq.is_relative_to(DIST) or not arq.is_file():
                    return self.send_error(404)
                dados = arq.read_bytes()
                self.iniciar(
                    guess_type(arq)[0] or "application/octet-stream", len(dados)
                )
                self.wfile.write(dados)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except (ValueError, OSError, HTTPException):
            self.send_error(503, "Monitor indisponivel")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--porta", type=int, default=8767)
    args = parser.parse_args()
    os.umask(0o077)
    if not (DIST / "index.html").is_file():
        parser.error("Execute npm run build antes de iniciar")
    with ThreadingHTTPServer(("127.0.0.1", args.porta), Ghost) as http:
        print(f"http://127.0.0.1:{args.porta}/", flush=True)
        http.serve_forever()
