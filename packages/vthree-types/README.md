# vthree-types

TypeScript declarations for the Three.js r184 scenes in VentiMath’s campus, board and immersive practice views. Keep the existing `three` runtime. Install this package for development, add `vthree-types` to `compilerOptions.types` and remove `@types/three` from that project. The application imports `three` as before.

The declarations cover the scene graph, cameras, lights, transforms, raycasting, geometry, materials, textures, instancing and WebGL renderer operations used by those scenes. The three example imports are `OrbitControls.js`, `RectAreaLightUniformsLib.js` and `mergeGeometries` from `BufferGeometryUtils.js`. Mesh types preserve geometry and material parameters. Geometry merging can return null.

No JavaScript ships here. WebGPU, XR sessions, third-party physics and tween libraries, other examples and the rest of the Three.js API are outside this scope. The package does not need renderer hardware to check the [consumer](test/consumer.mts).

[Checks](../../scripts/build-types-conformance#vthree-types) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)
