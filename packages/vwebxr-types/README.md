# vwebxr-types

Browser declarations for the WebXR types referenced by Three.js. The comparison uses `@types/webxr` 0.5.24 and `@types/three` 0.184.1. VentiMath's immersive rooms use the ordinary WebGL renderer. Its type graph imports the WebXR manager even in a scene that never opens a headset session.

The [checks](../../scripts/build-types-conformance#vwebxr-types) cover the renderer, session lifecycle, reference spaces, controller input, poses and frame callbacks. They also exercise depth texture access and reject invalid hand joints. The scope excludes complete device APIs, experimental extensions and hardware verification.

This is a declaration-only package. Three requests `webxr` through a triple-slash reference. Make the declarations available under `webxr/index.d.ts` in a TypeScript type root and keep the normal type roots. A module paths mapping alone does not handle this reference. Load only one copy of these globals. A project using the package directly can import its types with `import type {} from "vwebxr-types"`.

[Compiler measurements](bench) · [Provenance](PROVENANCE.json)
