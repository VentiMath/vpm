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

## Emulator and ADB output

Run `scripts/native-run-conformance/lines.cjs` with Node and Bun.
Compare every two-part byte split of the sample transcripts against
split2 4.2.0, including UTF-8, CRLF, blank lines and unterminated errors.
Check the optional length policy separately where the control changes
behavior with the write boundary.

The native-run 2.0.3 ADB installer and emulator launcher consume paired
synthetic process streams. Compare the result and the exact error code
and message for seven installation failures and three startup failures
on each emulator channel at three write sizes. A successful installation
response brings the total to 40 outcomes. The harness replaces process
creation and SDK lookup. It never launches an emulator or installs an APK.

For fresh and frozen installs run
`node scripts/testing-library-conformance/leaf-archives.cjs vsplit2 scripts/native-run-conformance/lines.cjs`.
Measurements include stream creation through the final readable end
event. The process, SDK and terminal are outside the timed region.
