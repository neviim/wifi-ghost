"""Extract just the geometry of Mint's CC0 anatomical-human-brain.glb."""
import json
import struct
import sys
from pathlib import Path

source = Path(sys.argv[1]).read_bytes()
assert source[:4] == b"glTF"
length = struct.unpack_from("<I", source, 12)[0]
model = json.loads(source[20:20+length])
buffer = source[28+length:]
primitive = model["meshes"][0]["primitives"][0]


def values(index):
    accessor = model["accessors"][index]
    view = model["bufferViews"][accessor["bufferView"]]
    offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    assert "byteStride" not in view
    fmt = {5126: "3f", 5125: "I"}[accessor["componentType"]]
    return [struct.unpack_from("<"+fmt, buffer, offset + i*struct.calcsize(fmt))
            for i in range(accessor["count"])]


positions, normals = [values(primitive["attributes"][name]) for name in ("POSITION", "NORMAL")]
indices = values(primitive["indices"])
target = Path(__file__).resolve().parents[1] / "public" / "cortex.bin"
with target.open("wb") as out:
    out.write(struct.pack("<II", len(positions), len(indices)))
    for vectors in (positions, normals):
        for vec in vectors:
            out.write(struct.pack("<hhh", *(round(x*32767) for x in vec)))
    for index, in indices:
        out.write(struct.pack("<H", index))
