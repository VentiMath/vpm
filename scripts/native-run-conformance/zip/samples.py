"""Make independent ZIP interoperability fixtures with the standard library."""
import io
from pathlib import Path
from struct import pack
import sys
import zipfile

root = Path(sys.argv[1])
stamp = (2026, 1, 2, 3, 4, 6)


def write(z, name, data, method):
    info = zipfile.ZipInfo(name, stamp)
    info.comment = b"note"
    info.extra = pack("<HH4s", 0x1234, 4, b"test")
    z.writestr(info, data, compress_type=method)


def sample(out):
    with zipfile.ZipFile(out, "w") as z:
        z.comment = b"sample"
        for i in range(12):
            write(z, f"assets/第{i}.txt", bytes(range(251)) * i,
                  zipfile.ZIP_DEFLATED if i % 2 else zipfile.ZIP_STORED)


class Streaming(io.BytesIO):
    def seekable(self):
        return False

    def seek(self, *args):
        raise io.UnsupportedOperation


sample(root / "regular.zip")
stream = Streaming()
sample(stream)
(root / "descriptor.zip").write_bytes(stream.getvalue())
with zipfile.ZipFile(root / "long.zip", "w") as z:
    z.comment = b"x" * 65535
    write(z, "files/empty", b"", zipfile.ZIP_STORED)
with zipfile.ZipFile(root / "many.zip", "w") as z:
    for i in range(1536):
        write(z, f"res/drawable/image-{i:04d}.png", str(i).encode(),
              zipfile.ZIP_STORED)

# Lower Python's writer thresholds so ZIP64 test data fits in a few KiB.
zipfile.ZIP64_LIMIT = 128
zipfile.ZIP_FILECOUNT_LIMIT = 3
sample(root / "wide.zip")
