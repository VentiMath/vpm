# vnative-run

List Android and iOS targets and launch an already built app on one
explicitly selected target. This independent implementation covers the
native-run 2.0.3 command shapes used by the optional Capacitor 8.2.0 run
command. The project's sync commands and standalone Android device tests
do not use this launcher.

~~~sh
vnative-run android --list --json
vnative-run ios --list --json
vnative-run android --app ./app-debug.apk --target example-test --forward 8100:3010
vnative-run ios --app ./Example.app --target SIMULATOR_UDID
~~~

Use the exact id from discovery. Missing and ambiguous ids fail without
installing. List output includes devices, virtualDevices and errors. If one
transport fails, the other can still return targets. The JavaScript entry
exports an async run(argv, host?) function returning JSON for discovery and
an empty string after successful launch. Tests can replace the host with a
complete set of I/O adapters.

- Android needs platform-tools, stable build-tools with aapt and the
  emulator for cold starts. Set ANDROID_HOME or ANDROID_SDK_ROOT, or make
  the tools available on PATH. Virtual devices come from ANDROID_AVD_HOME
  or the local Android configuration directory. The launcher resolves the
  running emulator by AVD name and waits for boot. Each --forward device:host
  requests an ADB reverse TCP mapping. Mappings persist after launch.
- iOS needs macOS and Xcode with xcdevice, simctl and devicectl. Use a
  built .app with a binary or XML Info.plist, signed for the selected device.
  Simulators boot as needed. Signing, pairing and provisioning stay with Xcode.

This package ships bin/vnative-run. Capacitor's current resolver asks for
native-run/bin/native-run and needs an explicit mapping to this executable.
It does not take over the upstream name. Interactive selection, SDK setup,
IPA archives, attached sessions and general native-run flags are out of scope.

[Caller checks](../../scripts/native-run-conformance#native-device-commands)
use synthetic inventories and recorded tool invocations. Hardware and live
simulator launches remain unverified. [Benchmarks](bench/results) measure
target discovery and JSON formatting with in-memory I/O. They exclude tool
startup, builds, installation and device latency.
