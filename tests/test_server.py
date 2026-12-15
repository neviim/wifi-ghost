import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

from servidor import Amostra, consulta


class TestServidor(unittest.TestCase):
    def test_allowlist(self):
        for path in ("/porta/aberta", "http://outro", "/estado?url=1", "/estado/../"):
            with self.assertRaises(ValueError):
                list(consulta(path))

    @patch("servidor.HTTPConnection")
    def test_no_redirect(self, conn):
        resp = conn.return_value.getresponse.return_value
        resp.status = 302
        with self.assertRaises(OSError):
            list(consulta("/estado"))
        conn.return_value.request.assert_called_once_with("GET", "/estado")
        conn.return_value.close.assert_called_once()

    @patch("servidor.consulta")
    def test_shared(self, read):
        read.return_value = [b"{}"]
        amostra = Amostra()
        with ThreadPoolExecutor(4) as pool:
            results = list(pool.map(lambda _: amostra.obter(), range(6)))
        self.assertEqual(results, [b"{}"] * 6)
        self.assertEqual(read.call_count, 1)

    @patch("servidor.consulta")
    def test_failure(self, read):
        a = Amostra()
        read.side_effect = [[b"{}"], OSError(), [b'{"rssi":-30}']]
        a.obter()
        a.validade = 0
        with self.assertRaises(OSError):
            a.obter()
        with self.assertRaises(OSError):
            a.obter()
        a.validade = 0
        self.assertEqual(a.obter(), b'{"rssi":-30}')
