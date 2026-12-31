// Only the VPM archive accounts for the observed null return in r184.
module.exports = () => `
import { BoxGeometry } from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
const box = new BoxGeometry()
const result = mergeGeometries([box, box.toNonIndexed()])
// @ts-expect-error the actual result here is null
result.dispose()
if (result) result.dispose()
`;
