import assert from "node:assert/strict";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";

const root = new T.Scene();
const geo = new T.BoxGeometry(2, 2, 2);
const paint = new T.MeshStandardMaterial({
  color: 0x103444,
  roughness: 0.3,
  metalness: 0.5,
});
const box = new T.Mesh(geo, paint);
root.add(box);
box.material.color.lerp(new T.Color("white"), 0.25);
assert.equal(box.geometry.parameters.depth, 2);
const size = new T.Box3().setFromObject(root).getSize(new T.Vector3());
assert.deepEqual(size.toArray(), [2, 2, 2]);
const camera = new T.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.z = 6;
camera.lookAt(box.position);
camera.updateMatrixWorld();
const picker = new T.Raycaster();
picker.setFromCamera(new T.Vector2(), camera);
const hit = picker.intersectObject(box)[0];
assert.equal(hit.object, box);
assert.equal(hit.distance, 5);
assert.equal(hit.point.z, 1);
const instances = new T.InstancedMesh(geo, paint, 2);
instances.setMatrixAt(0, new T.Matrix4().makeTranslation(2, 3, 4));
instances.instanceMatrix.needsUpdate = true;
const pose = new T.Matrix4();
instances.getMatrixAt(0, pose);
assert.deepEqual(
  new T.Vector3().setFromMatrixPosition(pose).toArray(),
  [2, 3, 4],
);
const parts = mergeGeometries([geo, geo.clone().translate(0, 3, 0)], true);
assert(parts);
assert.equal(parts.groups.length, 2);
// r184 signals incompatible indexed and non-indexed inputs by returning null.
assert.equal(mergeGeometries([geo, geo.toNonIndexed()]), null);
assert.equal(parts.getAttribute("position").count, 48);
let events = 0;
parts.addEventListener("dispose", () => events++);
parts.dispose();
assert.equal(events, 1);
const orbit = new OrbitControls(camera);
orbit.target.set(0, 0, 0);
orbit.update();
assert.equal(typeof RectAreaLightUniformsLib.init, "function");

function browser(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const paper = new T.CanvasTexture(canvas);
  paper.colorSpace = T.SRGBColorSpace;
  const photo = new T.Texture<HTMLImageElement>(image);
  const p = new T.Mesh(
    new T.PlaneGeometry(5, 4),
    new T.MeshLambertMaterial({ map: paper }),
  );
  p.material.map = photo;
  const lamp = new T.DirectionalLight(0xffffff);
  lamp.shadow.camera.updateProjectionMatrix();
  root.add(lamp, p);
  renderer.render(root, camera);
  renderer.dispose();
  // @ts-expect-error a light cannot act as the camera
  renderer.render(root, lamp);
  // @ts-expect-error material inference must preserve numeric roughness
  box.material.roughness = "0.5";
  // @ts-expect-error the box has no spherical radius
  box.geometry.parameters.radius;
  // @ts-expect-error numeric buffers need a typed array
  new T.BufferAttribute([1, 2, 3], 3);
  // @ts-expect-error only the material instance accepts the color
  new T.Mesh(geo, 0xffaabb);
  // @ts-expect-error world projection needs a camera
  new T.Vector3().project(root);
}
