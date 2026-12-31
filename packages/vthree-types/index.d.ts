// Scene and asset types for the r184 frontend. The application imports three at runtime.
declare module "three" {
  export const ACESFilmicToneMapping: 4,
    AdditiveBlending: 2,
    BackSide: 1,
    BasicShadowMap: 0,
    DoubleSide: 2,
    EquirectangularReflectionMapping: 303,
    FrontSide: 0,
    LinearFilter: 1006,
    NoColorSpace: "",
    NoToneMapping: 0,
    PCFShadowMap: 1,
    RepeatWrapping: 1000,
    SRGBColorSpace: "srgb";
  type NumericArray =
    | Float32Array
    | Float64Array
    | Uint8Array
    | Int8Array
    | Uint16Array
    | Int16Array
    | Uint32Array
    | Int32Array
    | Uint8ClampedArray;
  export type ColorRepresentation = number | string | Color;
  type XY = { x: number; y: number };
  type XYZ = XY & { z: number };
  type EulerOrder = "YXZ" | "XYZ" | "YZX" | "ZXY" | "XZY" | "ZYX";
  export namespace MathUtils {
    function degToRad(degrees: number): number;
    function lerp(a: number, b: number, t: number): number;
    function clamp(value: number, min: number, max: number): number;
    function denormalize(value: number, array: NumericArray): number;
  }
  export class Color {
    constructor(color?: ColorRepresentation);
    constructor(r: number, g: number, b: number);
    r: number;
    g: number;
    b: number;
    set(color: ColorRepresentation): this;
    setRGB(r: number, g: number, b: number): this;
    multiply(v: Color): this;
    toArray<T extends number[] | NumericArray>(buffer: T, offset?: number): T;
    setHex(hex: number): this;
    setHSL(h: number, s: number, l: number): this;
    getHex(): number;
    getHexString(): string;
    copy(c: Color): this;
    clone(): this;
    multiplyScalar(factor: number): this;
    lerp(target: Color, t: number): this;
    toArray(): [number, number, number];
  }
  export class Vector2 {
    constructor(x?: number, y?: number);
    x: number;
    y: number;
    set(x: number, y: number): this;
    lerp(v: XY, t: number): this;
    copy(v: XY): this;
    clone(): this;
    multiplyScalar(factor: number): this;
    sub(v: XY): this;
    add(v: XY): this;
    length(): number;
    normalize(): this;
    distanceTo(v: XY): number;
    toArray(): [number, number];
  }
  export class Vector3 {
    constructor(x?: number, y?: number, z?: number);
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z?: number): this;
    setScalar(n: number): this;
    setX(v: number): this;
    setY(v: number): this;
    setZ(v: number): this;
    setFromMatrixScale(m: Matrix4): this;
    setFromMatrixPosition(m: Matrix4): this;
    fromBufferAttribute(attribute: Attribute, index: number): this;
    fromArray(values: ArrayLike<number>, offset?: number): this;
    toArray(): [number, number, number];
    toArray<T extends number[] | NumericArray>(array: T, offset?: number): T;
    clone(): this;
    copy(v: XYZ): this;
    equals(v: XYZ): boolean;
    add(v: XYZ): this;
    addScaledVector(v: XYZ, scale: number): this;
    addVectors(a: XYZ, b: XYZ): this;
    sub(v: XYZ): this;
    subVectors(a: XYZ, b: XYZ): this;
    multiplyScalar(n: number): this;
    multiply(v: XYZ): this;
    divideScalar(n: number): this;
    negate(): this;
    dot(v: XYZ): number;
    cross(v: XYZ): this;
    crossVectors(a: XYZ, b: XYZ): this;
    angleTo(v: Vector3): number;
    distanceTo(v: XYZ): number;
    distanceToSquared(v: XYZ): number;
    length(): number;
    lengthSq(): number;
    normalize(): this;
    lerp(v: XYZ, t: number): this;
    lerpVectors(a: XYZ, b: XYZ, t: number): this;
    applyMatrix3(m: Matrix3): this;
    applyNormalMatrix(m: Matrix3): this;
    applyMatrix4(m: Matrix4): this;
    applyEuler(e: Euler): this;
    applyQuaternion(q: Quaternion): this;
    transformDirection(m: Matrix4): this;
    project(camera: Camera): this;
    unproject(camera: Camera): this;
  }
  export class Vector4 {
    constructor(x?: number, y?: number, z?: number, w?: number);
    x: number;
    y: number;
    z: number;
    w: number;
    set(x: number, y: number, z: number, w: number): this;
    applyMatrix4(m: Matrix4): this;
    clone(): this;
  }
  export class Euler {
    constructor(x?: number, y?: number, z?: number, order?: EulerOrder);
    x: number;
    y: number;
    z: number;
    order: EulerOrder;
    set(x: number, y: number, z: number, order?: EulerOrder): this;
    clone(): this;
    copy(e: Euler): this;
    setFromQuaternion(q: Quaternion, order?: EulerOrder): this;
    reorder(order: EulerOrder): this;
  }
  export class Quaternion {
    constructor(x?: number, y?: number, z?: number, w?: number);
    x: number;
    y: number;
    z: number;
    w: number;
    copy(q: Quaternion): this;
    clone(): this;
    invert(): this;
    multiply(q: Quaternion): this;
    slerp(q: Quaternion, t: number): this;
    slerpQuaternions(a: Quaternion, b: Quaternion, t: number): this;
    angleTo(target: Quaternion): number;
    identity(): this;
    setFromAxisAngle(axis: Vector3, angle: number): this;
    setFromUnitVectors(from: Vector3, to: Vector3): this;
    setFromEuler(e: Euler): this;
    setFromRotationMatrix(m: Matrix4): this;
  }
  export class Matrix3 {
    elements: number[];
    getNormalMatrix(m: Matrix4): this;
  }
  export class Matrix4 {
    elements: number[];
    identity(): this;
    copy(m: Matrix4): this;
    fromArray(values: ArrayLike<number>, offset?: number): this;
    determinant(): number;
    lookAt(eye: Vector3, target: Vector3, up: Vector3): this;
    clone(): this;
    invert(): this;
    multiply(m: Matrix4): this;
    multiplyMatrices(a: Matrix4, b: Matrix4): this;
    premultiply(m: Matrix4): this;
    compose(position: Vector3, rotation: Quaternion, scale: Vector3): this;
    decompose(position: Vector3, rotation: Quaternion, scale: Vector3): this;
    makeScale(x: number, y: number, z: number): this;
    makeTranslation(x: number, y: number, z: number): this;
    makeRotationY(angle: number): this;
    setPosition(v: Vector3): this;
    setPosition(x: number, y: number, z: number): this;
  }
  export class Box3 {
    constructor(min?: Vector3, max?: Vector3);
    min: Vector3;
    max: Vector3;
    setFromObject(obj: Object3D, precise?: boolean): this;
    getSize(target: Vector3): Vector3;
    getCenter(target: Vector3): Vector3;
    expandByPoint(v: Vector3): this;
    makeEmpty(): this;
    expandByObject(obj: Object3D, precise?: boolean): this;
    intersectsBox(box: Box3): boolean;
    containsPoint(v: Vector3): boolean;
    clone(): this;
    applyMatrix4(m: Matrix4): this;
  }
  export class Plane {
    constructor(normal?: Vector3, constant?: number);
    normal: Vector3;
    constant: number;
    setFromNormalAndCoplanarPoint(normal: Vector3, point: Vector3): this;
    distanceToPoint(point: Vector3): number;
  }
  export class Ray {
    origin: Vector3;
    direction: Vector3;
    intersectPlane(plane: Plane, target: Vector3): Vector3 | null;
    at(distance: number, target: Vector3): Vector3;
  }
  export interface Intersection<T extends Object3D = Object3D> {
    distance: number;
    point: Vector3;
    object: T;
    instanceId?: number;
    uv?: Vector2;
    faceIndex?: number;
    face?: {
      normal: Vector3;
      a: number;
      b: number;
      c: number;
      materialIndex: number;
    } | null;
  }
  export class Raycaster {
    constructor(
      origin?: Vector3,
      direction?: Vector3,
      near?: number,
      far?: number,
    );
    ray: Ray;
    near: number;
    far: number;
    setFromCamera(coords: XY, camera: Camera): void;
    set(origin: Vector3, direction: Vector3): void;
    intersectObject<T extends Object3D = Object3D>(
      object: Object3D,
      recursive?: boolean,
      results?: Intersection<T>[],
    ): Intersection<T>[];
    intersectObjects<T extends Object3D = Object3D>(
      objects: Object3D[],
      recursive?: boolean,
      results?: Intersection<T>[],
    ): Intersection<T>[];
  }
  export abstract class Curve<T extends Vector2 | Vector3> {
    getPoint(t: number, target?: T): T;
    getPoints(divisions?: number): T[];
    getLength(): number;
  }
  export class CurvePath<T extends Vector2 | Vector3> extends Curve<T> {
    curves: Curve<T>[];
    add(curve: Curve<T>): void;
  }
  export class LineCurve3 extends Curve<Vector3> {
    constructor(start?: Vector3, end?: Vector3);
  }
  export class QuadraticBezierCurve3 extends Curve<Vector3> {
    constructor(a?: Vector3, b?: Vector3, c?: Vector3);
  }
  export class Path extends CurvePath<Vector2> {
    constructor(points?: Vector2[]);
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    quadraticCurveTo(cx: number, cy: number, x: number, y: number): this;
    bezierCurveTo(
      ax: number,
      ay: number,
      bx: number,
      by: number,
      x: number,
      y: number,
    ): this;
    absarc(
      x: number,
      y: number,
      r: number,
      start: number,
      end: number,
      clockwise?: boolean,
    ): this;
    closePath(): this;
  }
  export class Shape extends Path {
    holes: Path[];
  }

  export class BufferAttribute {
    constructor(values: NumericArray, itemSize: number, normalized?: boolean);
    array: NumericArray;
    count: number;
    itemSize: number;
    normalized: boolean;
    set needsUpdate(value: boolean);
    getX(i: number): number;
    getY(i: number): number;
    getZ(i: number): number;
    getW(i: number): number;
    setXYZ(i: number, x: number, y: number, z: number): this;
    setXY(i: number, x: number, y: number): this;
    setX(i: number, x: number): this;
    setY(i: number, y: number): this;
    setZ(i: number, z: number): this;
  }
  export class Float32BufferAttribute extends BufferAttribute {
    constructor(
      values: ArrayLike<number> | number,
      itemSize: number,
      normalized?: boolean,
    );
  }
  export class InterleavedBufferAttribute {
    constructor(
      data: { array: NumericArray; stride: number },
      itemSize: number,
      offset: number,
      normalized?: boolean,
    );
    readonly isInterleavedBufferAttribute: true;
    array: NumericArray;
    count: number;
    itemSize: number;
    normalized: boolean;
    offset: number;
    data: { array: NumericArray; stride: number };
    set needsUpdate(value: boolean);
    getX(i: number): number;
    getY(i: number): number;
    getZ(i: number): number;
    getW(i: number): number;
    setXYZ(i: number, x: number, y: number, z: number): this;
    setXY(i: number, x: number, y: number): this;
    setX(i: number, x: number): this;
    setY(i: number, y: number): this;
    setZ(i: number, z: number): this;
  }
  type Attribute = BufferAttribute | InterleavedBufferAttribute;
  type DisposeEvent<T> = { type: "dispose"; target: T };
  interface Disposable {
    dispose(): void;
    addEventListener(
      type: "dispose",
      listener: (event: DisposeEvent<this>) => void,
    ): void;
  }
  export interface BufferGeometry extends Disposable {}
  export class BufferGeometry {
    name: string;
    id: number;
    uuid: string;
    userData: Record<string, any>;
    index: BufferAttribute | null;
    attributes: Record<string, Attribute>;
    groups: { start: number; count: number; materialIndex?: number }[];
    boundingBox: Box3 | null;
    boundingSphere: { radius: number; center: Vector3 } | null;
    clone(): this;
    setIndex(index: BufferAttribute | number[] | null): this;
    getIndex(): BufferAttribute | null;
    getAttribute(name: string): Attribute;
    setAttribute(name: string, attribute: Attribute): this;
    setFromPoints(points: Vector2[] | Vector3[]): this;
    addGroup(start: number, count: number, materialIndex?: number): void;
    clearGroups(): void;
    computeVertexNormals(): void;
    computeBoundingBox(): void;
    computeBoundingSphere(): void;
    center(): this;
    toNonIndexed(): BufferGeometry;
    applyMatrix4(m: Matrix4): this;
    rotateX(angle: number): this;
    rotateY(angle: number): this;
    rotateZ(angle: number): this;
    translate(x: number, y: number, z: number): this;
    scale(x: number, y: number, z: number): this;
  }
  interface PlaneSize {
    width: number;
    height: number;
    widthSegments: number;
    heightSegments: number;
  }
  export class BoxGeometry extends BufferGeometry {
    constructor(
      width?: number,
      height?: number,
      depth?: number,
      widthSegments?: number,
      heightSegments?: number,
      depthSegments?: number,
    );
    parameters: PlaneSize & { depth: number; depthSegments: number };
  }
  export class PlaneGeometry extends BufferGeometry {
    constructor(
      width?: number,
      height?: number,
      widthSegments?: number,
      heightSegments?: number,
    );
    parameters: PlaneSize;
  }
  export class CircleGeometry extends BufferGeometry {
    constructor(
      radius?: number,
      segments?: number,
      start?: number,
      length?: number,
    );
    parameters: {
      radius: number;
      segments: number;
      thetaStart: number;
      thetaLength: number;
    };
  }
  export class CylinderGeometry extends BufferGeometry {
    constructor(
      top?: number,
      bottom?: number,
      height?: number,
      radialSegments?: number,
      heightSegments?: number,
      openEnded?: boolean,
      start?: number,
      length?: number,
    );
    parameters: {
      radiusTop: number;
      radiusBottom: number;
      height: number;
      radialSegments: number;
      heightSegments: number;
      openEnded: boolean;
      thetaStart: number;
      thetaLength: number;
    };
  }
  export class ConeGeometry extends BufferGeometry {
    parameters: {
      radius: number;
      height: number;
      radialSegments: number;
      heightSegments: number;
      openEnded: boolean;
      thetaStart: number;
      thetaLength: number;
    };
    constructor(
      radius?: number,
      height?: number,
      radialSegments?: number,
      heightSegments?: number,
      openEnded?: boolean,
      start?: number,
      length?: number,
    );
  }
  export class SphereGeometry extends BufferGeometry {
    constructor(
      radius?: number,
      widthSegments?: number,
      heightSegments?: number,
      phiStart?: number,
      phiLength?: number,
      thetaStart?: number,
      thetaLength?: number,
    );
    parameters: {
      radius: number;
      widthSegments: number;
      heightSegments: number;
      phiStart: number;
      phiLength: number;
      thetaStart: number;
      thetaLength: number;
    };
  }
  export class RingGeometry extends BufferGeometry {
    constructor(
      inner?: number,
      outer?: number,
      thetaSegments?: number,
      phiSegments?: number,
      start?: number,
      length?: number,
    );
    parameters: {
      innerRadius: number;
      outerRadius: number;
      thetaSegments: number;
      phiSegments: number;
      thetaStart: number;
      thetaLength: number;
    };
  }
  export class CapsuleGeometry extends BufferGeometry {
    constructor(
      radius?: number,
      length?: number,
      capSegments?: number,
      radialSegments?: number,
      heightSegments?: number,
    );
  }
  export class TorusGeometry extends BufferGeometry {
    constructor(
      radius?: number,
      tube?: number,
      radialSegments?: number,
      tubularSegments?: number,
      arc?: number,
    );
  }
  export class TubeGeometry extends BufferGeometry {
    constructor(
      path?: Curve<Vector3>,
      segments?: number,
      radius?: number,
      radialSegments?: number,
      closed?: boolean,
    );
  }
  export class IcosahedronGeometry extends BufferGeometry {
    constructor(radius?: number, detail?: number);
  }
  export class DodecahedronGeometry extends BufferGeometry {
    constructor(radius?: number, detail?: number);
  }
  export class LatheGeometry extends BufferGeometry {
    constructor(
      points?: XY[],
      segments?: number,
      start?: number,
      length?: number,
    );
  }
  export class ShapeGeometry extends BufferGeometry {
    constructor(shapes?: Shape | Shape[], curveSegments?: number);
  }
  interface Extrusion {
    depth?: number;
    bevelEnabled?: boolean;
    bevelThickness?: number;
    bevelSize?: number;
    bevelSegments?: number;
    bevelOffset?: number;
    steps?: number;
    curveSegments?: number;
    extrudePath?: Curve<Vector3>;
  }
  export class ExtrudeGeometry extends BufferGeometry {
    constructor(shapes?: Shape | Shape[], options?: Extrusion);
    parameters: { shapes: Shape | Shape[]; options: Extrusion };
  }

  export interface Texture<Image = unknown> extends Disposable {}
  export class Texture<Image = unknown> {
    constructor(image?: Image);
    center: Vector2;
    rotation: number;
    id: number;
    uuid: string;
    name: string;
    image: Image;
    wrapS: number;
    wrapT: number;
    mapping: number;
    minFilter: number;
    magFilter: number;
    anisotropy: number;
    generateMipmaps: boolean;
    colorSpace: string;
    offset: Vector2;
    repeat: Vector2;
    set needsUpdate(value: boolean);
    clone(): this;
  }
  export class CanvasTexture extends Texture<
    HTMLCanvasElement | OffscreenCanvas
  > {
    constructor(canvas: HTMLCanvasElement | OffscreenCanvas);
  }
  export class TextureLoader {
    load(
      url: string,
      loaded?: (image: Texture<HTMLImageElement>) => void,
      progress?: (event: ProgressEvent) => void,
      failed?: (error: unknown) => void,
    ): Texture<HTMLImageElement>;
    loadAsync(url: string): Promise<Texture>;
  }
  type Side = 0 | 1 | 2;
  interface Surface {
    name: string;
    visible: boolean;
    opacity: number;
    transparent: boolean;
    side: Side;
    shadowSide: Side | null;
    alphaTest: number;
    vertexColors: boolean;
    depthWrite: boolean;
    depthTest: boolean;
    blending: number;
    polygonOffset: boolean;
    polygonOffsetFactor: number;
    polygonOffsetUnits: number;
    toneMapped: boolean;
  }
  export interface Material extends Surface, Disposable {}
  export class Material {
    id: number;
    uuid: string;
    userData: Record<string, any>;
    set needsUpdate(value: boolean);
    clone(): this;
  }
  interface Paint {
    color: Color;
    map: Texture | null;
    fog: boolean;
  }
  interface Lit extends Paint {
    emissive: Color;
    emissiveIntensity: number;
    emissiveMap: Texture | null;
    bumpMap: Texture | null;
    bumpScale: number;
  }
  interface Metallic extends Lit {
    metalness: number;
    roughness: number;
  }
  type Options<P> = Partial<Surface> & {
    [K in keyof P]?: P[K] extends Color ? ColorRepresentation : P[K];
  };
  export interface MeshBasicMaterial extends Paint {}
  export class MeshBasicMaterial extends Material {
    constructor(options?: Options<Paint>);
  }
  export interface MeshLambertMaterial extends Lit {}
  export class MeshLambertMaterial extends Material {
    constructor(options?: Options<Lit>);
  }
  export interface MeshStandardMaterial extends Metallic {}
  export class MeshStandardMaterial extends Material {
    constructor(options?: Options<Metallic>);
  }
  export interface PointsMaterial extends Paint {}
  export class PointsMaterial extends Material {
    constructor(
      options?: Options<Paint> & { size?: number; sizeAttenuation?: boolean },
    );
    size: number;
    sizeAttenuation: boolean;
  }
  export interface SpriteMaterial extends Paint {}
  export class SpriteMaterial extends Material {
    constructor(
      options?: Options<Paint> & {
        rotation?: number;
        sizeAttenuation?: boolean;
      },
    );
  }
  export interface LineBasicMaterial extends Paint {}
  export class LineBasicMaterial extends Material {
    constructor(options?: Options<Paint> & { linewidth?: number });
  }
  export interface IUniform<T = any> {
    value: T;
  }
  interface Shader {
    uniforms: Record<string, IUniform>;
    vertexShader: string;
    fragmentShader: string;
    fog: boolean;
  }
  export interface ShaderMaterial extends Shader {}
  export class ShaderMaterial extends Material {
    constructor(options?: Options<Shader>);
  }

  export class Object3D {
    id: number;
    uuid: string;
    name: string;
    type: string;
    userData: Record<string, any>;
    children: Object3D[];
    parent: Object3D | null;
    position: Vector3;
    rotation: Euler;
    quaternion: Quaternion;
    scale: Vector3;
    up: Vector3;
    matrix: Matrix4;
    matrixWorld: Matrix4;
    matrixAutoUpdate: boolean;
    visible: boolean;
    frustumCulled: boolean;
    renderOrder: number;
    castShadow: boolean;
    receiveShadow: boolean;
    add(...nodes: Object3D[]): this;
    remove(...nodes: Object3D[]): this;
    removeFromParent(): this;
    clear(): this;
    attach(node: Object3D): this;
    clone(recursive?: boolean): this;
    traverse(visitor: (node: Object3D) => void): void;
    getObjectByName(name: string): Object3D | undefined;
    getObjectsByProperty(
      name: string,
      value: unknown,
      target?: Object3D[],
    ): Object3D[];
    getObjectById(id: number): Object3D | undefined;
    lookAt(v: Vector3): void;
    lookAt(x: number, y: number, z: number): void;
    updateMatrix(): void;
    updateMatrixWorld(force?: boolean): void;
    updateWorldMatrix(parents: boolean, children: boolean): void;
    localToWorld(point: Vector3): Vector3;
    worldToLocal(point: Vector3): Vector3;
    getWorldDirection(target: Vector3): Vector3;
    getWorldPosition(target: Vector3): Vector3;
    getWorldQuaternion(target: Quaternion): Quaternion;
    getWorldScale(target: Vector3): Vector3;
    rotateX(angle: number): this;
    rotateY(angle: number): this;
    rotateZ(angle: number): this;
  }
  export class Group extends Object3D {
    readonly isGroup: true;
  }
  export class Scene extends Object3D {
    background: Color | Texture | null;
    environment: Texture | null;
    environmentIntensity: number;
    fog: Fog | null;
  }
  export class Fog {
    constructor(color: ColorRepresentation, near?: number, far?: number);
    color: Color;
    near: number;
    far: number;
  }
  type Materials = Material | Material[];
  export class Mesh<
    G extends BufferGeometry = BufferGeometry,
    M extends Materials = Materials,
  > extends Object3D {
    constructor(geometry?: G, material?: M);
    readonly isMesh: true;
    geometry: G;
    material: M;
  }
  export class InstancedMesh<
    G extends BufferGeometry = BufferGeometry,
    M extends Materials = Materials,
  > extends Mesh<G, M> {
    constructor(geometry: G, material: M, count: number);
    count: number;
    instanceMatrix: BufferAttribute;
    instanceColor: BufferAttribute | null;
    addEventListener(
      type: "dispose",
      listener: (event: DisposeEvent<this>) => void,
    ): void;
    setMatrixAt(index: number, matrix: Matrix4): void;
    getMatrixAt(index: number, matrix: Matrix4): void;
    setColorAt(index: number, color: Color): void;
    getColorAt(index: number, color: Color): void;
    computeBoundingSphere(): void;
    dispose(): this;
  }
  export class Sprite extends Object3D {
    readonly isSprite: true;
    constructor(material?: SpriteMaterial);
    material: SpriteMaterial;
    center: Vector2;
  }
  export class Points<
    G extends BufferGeometry = BufferGeometry,
    M extends Materials = Materials,
  > extends Object3D {
    constructor(geometry?: G, material?: M);
    geometry: G;
    material: M;
    readonly isPoints: true;
  }
  export class Line<
    G extends BufferGeometry = BufferGeometry,
    M extends Materials = Materials,
  > extends Object3D {
    constructor(geometry?: G, material?: M);
    geometry: G;
    material: M;
    readonly isLine: true;
  }
  export class LineSegments<
    G extends BufferGeometry = BufferGeometry,
    M extends Materials = Materials,
  > extends Line<G, M> {
    readonly isLineSegments: true;
  }
  export class GridHelper extends LineSegments<
    BufferGeometry,
    LineBasicMaterial
  > {
    constructor(
      size?: number,
      divisions?: number,
      center?: ColorRepresentation,
      color?: ColorRepresentation,
    );
    dispose(): void;
  }

  export class Camera extends Object3D {
    readonly isCamera: true;
    matrixWorldInverse: Matrix4;
    projectionMatrix: Matrix4;
    projectionMatrixInverse: Matrix4;
  }
  export class PerspectiveCamera extends Camera {
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    aspect: number;
    near: number;
    far: number;
    fov: number;
    zoom: number;
    updateProjectionMatrix(): void;
  }
  export class OrthographicCamera extends Camera {
    constructor(
      left?: number,
      right?: number,
      top?: number,
      bottom?: number,
      near?: number,
      far?: number,
    );
    top: number;
    bottom: number;
    left: number;
    right: number;
    near: number;
    far: number;
    zoom: number;
    updateProjectionMatrix(): void;
  }
  interface Shadow<C extends Camera> {
    camera: C;
    mapSize: Vector2;
    bias: number;
    normalBias: number;
    radius: number;
  }
  export class Light extends Object3D {
    constructor(color?: ColorRepresentation, intensity?: number);
    color: Color;
    intensity: number;
    dispose(): void;
  }
  export class DirectionalLight extends Light {
    target: Object3D;
    shadow: Shadow<OrthographicCamera>;
  }
  export class AmbientLight extends Light {
    readonly isAmbientLight: true;
  }
  export class PointLight extends Light {
    constructor(
      color?: ColorRepresentation,
      intensity?: number,
      distance?: number,
      decay?: number,
    );
    distance: number;
    decay: number;
    shadow: Shadow<PerspectiveCamera>;
  }
  export class SpotLight extends Light {
    constructor(
      color?: ColorRepresentation,
      intensity?: number,
      distance?: number,
      angle?: number,
      penumbra?: number,
      decay?: number,
    );
    target: Object3D;
    distance: number;
    decay: number;
    angle: number;
    penumbra: number;
    shadow: Shadow<PerspectiveCamera>;
  }
  export class HemisphereLight extends Light {
    constructor(
      sky?: ColorRepresentation,
      ground?: ColorRepresentation,
      intensity?: number,
    );
    groundColor: Color;
  }
  export class RectAreaLight extends Light {
    constructor(
      color?: ColorRepresentation,
      intensity?: number,
      width?: number,
      height?: number,
    );
    width: number;
    height: number;
  }
  export class WebGLRenderer {
    constructor(options?: {
      antialias?: boolean;
      canvas?: HTMLCanvasElement | OffscreenCanvas;
      powerPreference?: WebGLPowerPreference;
      alpha?: boolean;
      preserveDrawingBuffer?: boolean;
    });
    domElement: HTMLCanvasElement;
    autoClear: boolean;
    outputColorSpace: string;
    toneMapping: number;
    toneMappingExposure: number;
    capabilities: { getMaxAnisotropy(): number };
    shadowMap: { enabled: boolean; type: number };
    getContext(): WebGLRenderingContext | WebGL2RenderingContext;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    setPixelRatio(ratio: number): void;
    setViewport(x: number, y: number, width: number, height: number): void;
    clear(color?: boolean, depth?: boolean, stencil?: boolean): void;
    clearDepth(): void;
    render(scene: Object3D, camera: Camera): void;
    dispose(): void;
    resetState(): void;
  }
  export class WebGLRenderTarget {
    constructor(width?: number, height?: number);
    texture: Texture;
    width: number;
    height: number;
    dispose(): void;
  }
  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer);
    fromScene(
      scene: Scene,
      sigma?: number,
      near?: number,
      far?: number,
    ): WebGLRenderTarget;
    fromEquirectangular(texture: Texture): WebGLRenderTarget;
    dispose(): void;
  }
  export class Timer {
    connect(document: Document): void;
    update(timestamp?: number): this;
    getDelta(): number;
    getElapsed(): number;
    dispose(): void;
  }
}
declare module "three/examples/jsm/controls/OrbitControls.js" {
  import type { Camera, Vector3 } from "three";
  export class OrbitControls {
    constructor(camera: Camera, element?: HTMLElement | null);
    target: Vector3;
    enableDamping: boolean;
    maxPolarAngle: number;
    minDistance: number;
    maxDistance: number;
    update(deltaTime?: number): boolean;
    dispose(): void;
  }
}
declare module "three/examples/jsm/lights/RectAreaLightUniformsLib.js" {
  export class RectAreaLightUniformsLib {
    static init(): void;
  }
}
declare module "three/examples/jsm/utils/BufferGeometryUtils.js" {
  import type { BufferGeometry } from "three";
  export function mergeGeometries(
    parts: BufferGeometry[],
    groups?: boolean,
  ): BufferGeometry | null;
}
