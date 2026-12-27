"""Synthetic iOS messages encoded independently with Python's standard library."""
from base64 import b64encode
from datetime import datetime
import json
import plistlib
import sys


def device(i):
    return {
        "DeviceID": i,
        "Properties": {
            "ConnectionType": "USB" if i % 2 else "Network",
            "LocationID": 1024 + i,
            "SerialNumber": f"example-{i}",
            "DeviceName": f"Demo {i} 📱",
        },
    }


def pair(i):
    return {
        "HostID": f"test-{i}",
        "SystemBUID": "sample",
        "Label": "Test 🖥️",
        "Data": bytes(range(256)) * (i + 1),
    }


def dump(value):
    return b64encode(plistlib.dumps(value, fmt=plistlib.FMT_BINARY)).decode("ascii")


samples = {
    "progress": {"Status": "Installing", "PercentComplete": 50},
    "devices": {"DeviceList": [device(i) for i in range(4)]},
    "record": pair(3),
}
if "--bench" not in sys.argv:
    for i in range(32):
        samples[f"status-{i}"] = {
            "Status": ["Complete", "Copying", "Installing"][i % 3],
            "PercentComplete": i * 3,
            "Extra": [True, False, None, -i, i / 8, datetime(2026, 1, i % 28 + 1)],
        }
        samples[f"devices-{i}"] = {"DeviceList": [device(n) for n in range(i)]}
        samples[f"record-{i}"] = pair(i)
        samples[f"text-{i}"] = ["é" * i, "漢字" * i, "abc" * i, "😀" * i, bytes(i)]
    samples["large"] = {"DeviceList": [device(i) for i in range(512)]}
    samples["uid"] = [plistlib.UID(i) for i in (1, 255, 256, 65535)]
    samples["integers"] = [
        2**31, 2**32 - 1, 2**32, -(2**48), 2**53 - 1, 2**53 + 1, 2**64 - 1
    ]
print(json.dumps({k: dump(v) for k, v in samples.items()}))
