"""Create small local ZIPs for native-run, with no application data."""
from binascii import crc32
from pathlib import Path
from struct import pack
import sys
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo


def manifest():
    """Minimal Android binary XML with a package and one launch activity."""
    names = ["manifest", "package", "org.example.demo", "application",
             "activity", "name", ".Demo"]
    pool = bytearray()
    offsets = bytearray()
    for name in names:
        offsets.extend(pack("<I", len(pool)))
        pool.extend(bytes([len(name), len(name)]) + name.encode() + b"\0")
    pool.extend(bytes(-len(pool) % 4))
    positions = 28 + len(offsets)
    data = bytearray(pack("<HHIIIIII", 1, 28, positions + len(pool),
                          len(names), 0, 0x100, positions, 0) + offsets + pool)

    def element(tag, attr=None):
        fields = b""
        if attr is not None:
            fields = pack("<iIIHBBI", -1, attr, attr + 1, 8, 0, 3, attr + 1)
        data.extend(pack("<HHIIiiI6H", 0x102, 16, 36 + len(fields), 1,
                         -1, -1, tag, 20, 20, int(bool(fields)), 0, 0, 0))
        data.extend(fields)

    element(0, 1)
    element(3)
    element(4, 5)
    for tag in (4, 3, 0):
        data.extend(pack("<HHIIiiI", 0x103, 16, 24, 1, -1, -1, tag))
    return pack("<HHI", 3, 8, len(data) + 8) + data


def entry(archive, raw, alternate, contents, *, stale=False, version=1):
    record = ZipInfo(raw)
    checksum = crc32(raw.encode("ascii")) ^ int(stale)
    payload = pack("<BI", version, checksum) + alternate.encode("utf-8")
    record.extra = pack("<HH", 0x7075, len(payload)) + payload
    archive.writestr(record, contents, compress_type=archive.compression)


dest = Path(sys.argv[1])
for variant, compression in enumerate((ZIP_STORED, ZIP_DEFLATED)):
    with ZipFile(dest / f"{variant}.apk", "w", compression) as apk:
        entry(apk, "old.xml", "AndroidManifest.xml", b"ignore", stale=True)
        entry(apk, "next.xml", "AndroidManifest.xml", b"ignore", version=2)
        entry(apk, "manifest.bin", "AndroidManifest.xml", manifest())
    with ZipFile(dest / f"{variant}.ipa", "w", compression) as ipa:
        root = "Payload/Demo.app/"
        label = "Payload/練習📱.app/"
        entry(ipa, root, label, b"")
        entry(ipa, root + "notes.txt", label + "résumé.txt", b"demo")
        entry(ipa, root + "fallback.txt", label + "ignored.txt", b"old", stale=True)
        entry(ipa, root + "extra.bin", label + "data.bin", bytes(range(256)) * 512)
