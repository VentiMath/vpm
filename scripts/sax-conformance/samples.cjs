"use strict";
const manifest =
  '<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n<application android:label="@string/app_name" android:allowBackup="false"><activity android:name=".MainActivity" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application>\n<uses-permission android:name="android.permission.INTERNET"/>\n</manifest>';
function sdk(level) {
  return (
    '<?xml version="1.0"?><repo:repository xmlns:repo="urn:sdk" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><localPackage path="platforms;android-' +
    level +
    '"><type-details xsi:type="repo:platformType"><api-level>' +
    level +
    "</api-level></type-details><revision><major>1</major><minor>2</minor><micro>0</micro></revision><display-name>SDK " +
    level +
    " &amp; tools</display-name></localPackage></repo:repository>"
  );
}
const plugin =
  '<plugin xmlns="urn:plugin" id="example.Camera"><name>Camera</name><description><![CDATA[x < y && α]]></description><platform name="ios"><config-file target="Info.plist"><string>A &amp; B</string></config-file></platform></plugin>';
const ordered = {
  explicitChildren: true,
  trim: true,
  preserveChildrenOrder: true,
};
const configs = [
  manifest,
  plugin,
  "<resources/>",
  "<root><x>hi<!--ignore-->&#10;there</x></root>",
  '<?xml version="1.0"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "https://example.invalid/list.dtd">\n<plist version="1.0"><dict><key>Mode</key><true/></dict></plist>',
  '<config xmlns:p="urn:example"><p:field p:name="entry">Ω&#x1f4d2;</p:field><empty/></config>',
];
for (let i = 0; i < 48; i++) {
  const rows = Array.from(
    { length: (i % 8) + 1 },
    (_, j) =>
      '<string name="key_' +
      j +
      '">' +
      [
        " A &amp; B ",
        "<![CDATA[<X>]]>",
        "&#x1F34E;",
        "42",
        "é",
        "a&#10;b",
        "",
        "⚙",
      ][j] +
      "</string>",
  );
  configs.push(
    '<resources id="' +
      i +
      '">' +
      rows.join(i % 2 ? "\n" : "") +
      "</resources>",
  );
}
module.exports = { manifest, plugin, sdk, ordered, configs };
