"use strict";
const index = {
  "avd.ini.encoding": "UTF-8",
  path: "/example/sdk/avd/Test.avd",
  "path.rel": "avd/Test.avd",
  target: "android-36",
};
const base = {
  AvdId: "Test",
  "avd.ini.displayname": "Test Device",
  "avd.ini.encoding": "UTF-8",
  "hw.lcd.density": "420",
  "hw.lcd.width": "1080",
  "hw.lcd.height": "2400",
  "image.sysdir.1": "system-images/android-36/default/arm64-v8a/",
  "hw.cpu.arch": "arm64",
  "hw.keyboard": "yes",
  "hw.gpu.enabled": "yes",
  "disk.dataPartition.size": "6442450944",
  "fastboot.forceColdBoot": "no",
  "skin.name": "1080x2400",
  "tag.id": "default",
  showDeviceFrame: false,
};
const config = { ...base };
for (let i = 0; i < 124; i++)
  config["hw.example.setting." + i] = String(100 + i);
module.exports = { index, base, config };
