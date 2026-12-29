// Opt in from a browser project. Three's public renderer signatures reference
// the session even when a scene is drawn only to an ordinary canvas.
export {};
type Side = "left" | "right";
type Finger = "index-finger" | "middle-finger" | "ring-finger" | "pinky-finger";
type EndJoint = "metacarpal" | "phalanx-distal" | "tip";
type Interaction = "select" | "squeeze";
type SpaceName =
  | "viewer"
  | "local"
  | "local-floor"
  | "bounded-floor"
  | "unbounded";

declare global {
  type XRHandedness = Side | "none";
  type XRHandJoint =
    | "wrist"
    | `thumb-${EndJoint | "phalanx-proximal"}`
    | `${Finger}-${EndJoint | "phalanx-proximal" | "phalanx-intermediate"}`;
  type XRInputSourceEventType = `${Interaction}${"" | "start" | "end"}`;
  type XRSessionEventType =
    | "end"
    | "visibilitychange"
    | "inputsourceschange"
    | "frameratechange";
  type XRReferenceSpaceType = SpaceName;
  type XREnvironmentBlendMode = "opaque" | "additive" | "alpha-blend";
  type XRSessionMode = "inline" | "immersive-ar" | "immersive-vr";
  type XRFrameRequestCallback = (
    time: DOMHighResTimeStamp,
    frame: XRFrame,
  ) => void;

  interface XRSessionInit {
    optionalFeatures?: string[];
    requiredFeatures?: string[];
    domOverlay?: { root: Element };
  }
  interface XRSystem extends EventTarget {
    isSessionSupported(mode: XRSessionMode): Promise<boolean>;
    requestSession(
      mode: XRSessionMode,
      init?: XRSessionInit,
    ): Promise<XRSession>;
  }
  interface Navigator {
    readonly xr?: XRSystem;
  }
  interface XRSpace extends EventTarget {}
  interface XRReferenceSpace extends XRSpace {
    getOffsetReferenceSpace(offset: XRRigidTransform): XRReferenceSpace;
    onreset: ((event: Event) => void) | null;
  }
  interface XRRigidTransform {
    readonly matrix: Float32Array;
    readonly position: DOMPointReadOnly;
    readonly orientation: DOMPointReadOnly;
    readonly inverse: XRRigidTransform;
  }
  var XRRigidTransform: {
    new (position?: DOMPointInit, orientation?: DOMPointInit): XRRigidTransform;
    readonly prototype: XRRigidTransform;
  };
  interface XRJointSpace extends XRSpace {
    readonly jointName: XRHandJoint;
  }
  interface XRHand extends ReadonlyMap<XRHandJoint, XRJointSpace> {}
  interface XRInputSource {
    readonly handedness: XRHandedness;
    readonly targetRayMode:
      | "gaze"
      | "tracked-pointer"
      | "screen"
      | "transient-pointer";
    readonly targetRaySpace: XRSpace;
    readonly gripSpace?: XRSpace | null;
    readonly profiles: readonly string[];
    readonly hand?: XRHand | null;
    readonly gamepad?: Gamepad | null;
  }
  interface XRPose {
    readonly transform: XRRigidTransform;
    readonly emulatedPosition: boolean;
  }
  interface XRViewerPose extends XRPose {
    readonly views: readonly XRView[];
  }
  interface XRView {
    readonly eye: XRHandedness;
    readonly projectionMatrix: Float32Array;
    readonly transform: XRRigidTransform;
  }
  interface XRPlane {
    readonly planeSpace: XRSpace;
    readonly polygon: readonly DOMPointReadOnly[];
    readonly lastChangedTime: number;
    readonly orientation: "horizontal" | "vertical" | null;
  }
  interface XRPlaneSet extends ReadonlySet<XRPlane> {}
  interface XRFrame {
    readonly session: XRSession;
    readonly detectedPlanes?: XRPlaneSet;
    getViewerPose(space: XRReferenceSpace): XRViewerPose | null;
    getPose(space: XRSpace, relativeTo: XRSpace): XRPose | null;
  }
  interface XRViewport {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  }
  interface XRLayer extends EventTarget {}
  interface XRWebGLLayer extends XRLayer {
    readonly framebufferWidth: number;
    readonly framebufferHeight: number;
    readonly framebuffer: WebGLFramebuffer;
    getViewport(view: XRView): XRViewport;
  }
  interface XRProjectionLayer extends XRLayer {
    readonly textureWidth: number;
    readonly textureHeight: number;
    readonly textureArrayLength: number;
    readonly ignoreDepthValues: boolean;
  }
  interface XRWebGLDepthInformation {
    readonly width: number;
    readonly height: number;
    readonly texture: WebGLTexture;
    readonly rawValueToMeters: number;
    readonly normDepthBufferFromNormView: XRRigidTransform;
  }
  interface XRWebGLBinding {
    getDepthInformation(view: XRView): XRWebGLDepthInformation | null;
    createProjectionLayer(options?: {
      scaleFactor?: number;
      colorFormat?: GLenum;
      depthFormat?: GLenum;
    }): XRProjectionLayer;
  }
  interface XRRenderState {
    readonly baseLayer?: XRWebGLLayer;
    readonly depthNear: number;
    readonly depthFar: number;
    readonly inlineVerticalFieldOfView?: number;
    readonly layers?: readonly XRLayer[];
  }
  interface XRInputSourceEvent extends Event {
    readonly frame: XRFrame;
    readonly inputSource: XRInputSource;
  }
  interface XRSessionEvent extends Event {
    readonly session: XRSession;
  }
  interface XRInputSourcesChangeEvent extends XRSessionEvent {
    readonly added: readonly XRInputSource[];
    readonly removed: readonly XRInputSource[];
  }
  interface XRSession extends EventTarget {
    readonly inputSources: ArrayLike<XRInputSource> & Iterable<XRInputSource>;
    readonly environmentBlendMode: XREnvironmentBlendMode;
    readonly visibilityState: "visible" | "visible-blurred" | "hidden";
    readonly renderState: XRRenderState;
    requestReferenceSpace(
      kind: XRReferenceSpaceType,
    ): Promise<XRReferenceSpace>;
    requestAnimationFrame(callback: XRFrameRequestCallback): number;
    cancelAnimationFrame(handle: number): void;
    updateRenderState(options?: Partial<XRRenderState>): void;
    end(): Promise<void>;
    addEventListener<K extends XRInputSourceEventType | XRSessionEventType>(
      type: K,
      listener: (
        this: XRSession,
        event: K extends XRInputSourceEventType
          ? XRInputSourceEvent
          : K extends "inputsourceschange"
            ? XRInputSourcesChangeEvent
            : XRSessionEvent,
      ) => void,
      options?: boolean | AddEventListenerOptions,
    ): void;
    addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ): void;
  }
}
