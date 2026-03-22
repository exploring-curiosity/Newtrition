import struct, zlib, os

def create_png(size):
    width = height = size
    cx, cy = width / 2, height / 2
    r = width * 0.4
    raw = b""
    for y in range(height):
        raw += b"\x00"
        for x in range(width):
            dx, dy = x - cx, y - cy
            dist = (dx * dx + dy * dy) ** 0.5
            if dist <= r:
                raw += b"\x6d\x28\xd9\xff"
            else:
                raw += b"\x00\x00\x00\x00"

    def chunk(ctype, data):
        c = ctype + data
        crc = zlib.crc32(c) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + c + struct.pack(">I", crc)

    sig = b"\x89PNG\r\n\x1a\n"
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return sig + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")

base = os.path.dirname(os.path.abspath(__file__))
for s in [16, 48, 128]:
    path = os.path.join(base, "icon%d.png" % s)
    with open(path, "wb") as f:
        f.write(create_png(s))
    print("Created icon%d.png" % s)
