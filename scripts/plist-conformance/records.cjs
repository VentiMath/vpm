"use strict";
// Synthetic property lists. No project identifiers, signing data or app files.
const info = {
  CFBundleDisplayName: "Example & Friends",
  CFBundleIdentifier: "$(PRODUCT_BUNDLE_IDENTIFIER)",
  CFBundleShortVersionString: "$(MARKETING_VERSION)",
  CFBundleVersion: "$(CURRENT_PROJECT_VERSION)",
  CFBundleURLTypes: [
    {
      CFBundleTypeRole: "Editor",
      CFBundleURLSchemes: ["demo", "com.example.demo"],
    },
  ],
  UIRequiredDeviceCapabilities: ["arm64"],
  UISupportedInterfaceOrientations: [
    "UIInterfaceOrientationPortrait",
    "UIInterfaceOrientationLandscapeLeft",
  ],
  "UISupportedInterfaceOrientations~ipad": [
    "UIInterfaceOrientationPortrait",
    "UIInterfaceOrientationLandscapeRight",
  ],
  UIViewControllerBasedStatusBarAppearance: true,
  UILaunchStoryboardName: "LaunchScreen",
  NSCameraUsageDescription: "Attach a picture 📘",
};
const debug = { ...info, CAPACITOR_DEBUG: "$(CAPACITOR_DEBUG)" };
const extra = {
  items: Array.from({ length: 24 }, (_, i) => ({
    index: i,
    enabled: i % 2 === 0,
    caption: "Item <" + i + ">",
    scale: i + 0.25,
  })),
};
function records() {
  const result = [
    info,
    debug,
    extra,
    {},
    { list: [], blank: "", child: {} },
    {
      data: Buffer.from([0, 1, 2, 255]),
      stamp: new Date("2026-03-14T00:00:00Z"),
    },
  ];
  for (const name of [
    "A",
    "ß",
    "𐀀",
    "設定",
    "A & B",
    "A < B",
    " α β ",
    "🖋️",
    "a.b",
    "x:y",
    "こんにちは",
    "Ω",
  ]) {
    for (const value of [
      true,
      false,
      "",
      "0",
      123,
      -41,
      1.25,
      ["one", "two"],
      { inner: name },
      name + " '\"& <>\n",
    ]) {
      result.push({ [name]: value });
    }
  }
  return result;
}
module.exports = { info, debug, extra, records };
