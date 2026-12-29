import { PerspectiveCamera, Scene, WebGLRenderer, Raycaster } from "three";
const renderer = new WebGLRenderer({ alpha: true, antialias: true });
const camera = new PerspectiveCamera(65, 2, 0.1, 200);
const scene = new Scene();
renderer.render(scene, camera);
const manager = renderer.xr;
manager.setReferenceSpaceType("local-floor");
const controller = manager.getController(0);
new Raycaster().setFromXRController(controller);
const active: XRSession | null = manager.getSession();
renderer.setAnimationLoop((stamp, frame) => {
  const reference = manager.getReferenceSpace();
  if (reference) {
    const viewer = frame.getViewerPose(reference);
    for (const view of viewer?.views ?? []) {
      const matrix: Float32Array = view.projectionMatrix;
      const depth = manager.getBinding().getDepthInformation(view);
      const texture: WebGLTexture | undefined = depth?.texture;
    }
  }
  renderer.render(scene, camera);
});
async function connect() {
  const session = await navigator.xr?.requestSession("immersive-vr", {
    optionalFeatures: ["hand-tracking"],
  });
  if (!session) return;
  await manager.setSession(session);
  const floor = await session.requestReferenceSpace("local-floor");
  session.addEventListener("select", (e) => {
    const hand: XRHandedness = e.inputSource.handedness;
    e.frame.getPose(e.inputSource.targetRaySpace, floor);
  });
  const frame = session.requestAnimationFrame((time, sample) => {
    const pose = sample.getViewerPose(floor);
    if (pose) camera.matrix.fromArray(pose.transform.matrix);
  });
  session.cancelAnimationFrame(frame);
  session.updateRenderState({ depthFar: 100 });
  await session.end();
}
const joint: XRHandJoint = "index-finger-tip";
// @ts-expect-error Unknown reference space.
manager.setReferenceSpaceType("ceiling");
// @ts-expect-error A controller index is not an XR session.
manager.setSession(0);
// @ts-expect-error A loop takes the XR frame as its second argument.
renderer.setAnimationLoop((time, frame: string) => {});
// @ts-expect-error There might not be a current session.
manager.getSession().end();
// @ts-expect-error Fingers use the joint vocabulary.
const invalid: XRHandJoint = "thumb-phalanx-intermediate";
// @ts-expect-error The environment blend mode is read-only.
manager.getFrame().session.environmentBlendMode = "additive";
// @ts-expect-error Unsupported browser session mode.
navigator.xr?.requestSession("stereo");
