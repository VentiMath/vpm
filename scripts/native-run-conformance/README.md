# Android device tooling comparisons

Install the test controls with
`npm ci --prefix scripts/native-run-conformance --ignore-scripts`.
The fixture runs the native-run 2.0.3 callers with the selected module
and synthetic I/O. It needs no running emulator or connected device.

## Emulator settings

Run `scripts/native-run-conformance/ini.cjs` with Node and Bun. Compare
54 settings objects in four formats with ini 4.1.3 and 7.0.0. Then
exercise the native-run index and configuration readers, discovery
filters and INI writer with eight virtual devices and two invalid
records. Three path cases document where a control loses characters
and check that both controls read the corrected output.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vini scripts/native-run-conformance/ini.cjs`.
The benchmark times the codec against 4.1.3 on a four-field index and
a synthetic 139-field configuration. It excludes filesystem access.
