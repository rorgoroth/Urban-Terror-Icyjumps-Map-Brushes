// Port of OffsetPipeGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Y_AXIS, axisRotation } from '../math.js';
import { MapWriter } from '../map.js';

export default {
  id: 'offset-pipe',
  javaClass: 'OffsetPipeGenerator',
  title: 'Offset pipe',
  description: 'A quarter pipe ramp with every vertex rotated half a slice down (for joining with bowls/volcanoes).',
  params: [
    { name: 'radius', type: 'int', default: 256 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'crossSection', type: 'int', default: 64 },
    { name: 'length', type: 'int', default: 128 },
    { name: 'overlappingBrushes', type: 'bool', default: false },
    { name: 'generateOnlySeam', type: 'bool', default: false },
    { name: 'adjustSeamForJoining', type: 'bool', default: false },
  ],
  run(p) {
    const w = new MapWriter();
    const { slices, length, crossSection, radius } = p;
    const curve = new Array(slices + 1);
    const pt = new Point3D(radius, 0, 0);
    let rot = axisRotation(Y_AXIS, Math.PI / (4 * slices));
    curve[0] = rot.transform(pt);
    for (let i = 1; i <= slices; i++) {
      rot = axisRotation(Y_AXIS, (Math.PI * i) / (2 * slices));
      curve[i] = rot.transform(curve[0]);
    }
    if (p.adjustSeamForJoining) curve[slices] = new Point3D(0, 0, -radius);
    const half = Math.trunc(slices / 2);
    w.startMap();
    for (let i = 0; i < slices; i++) {
      if (p.generateOnlySeam && i !== slices - 1) continue;
      let pt1, pt2, pt3, pt4;
      if (!p.overlappingBrushes) {
        pt1 = curve[i];
        pt2 = curve[i + 1];
        pt3 = new Point3D(pt2.x, pt2.y + length, pt2.z);
        pt4 = new Point3D(pt1.x, pt2.y + length, pt1.z);
      } else {
        const r = Math.round;
        const pt1x = r(curve[i].x), pt1z = r(curve[i].z);
        const pt2x = r(curve[i + 1].x), pt2z = r(curve[i + 1].z);
        const y = curve[i].y;
        pt1 = new Point3D(pt1x + (pt1x - pt2x), y, pt1z + (pt1z - pt2z));
        pt2 = new Point3D(pt2x + (pt2x - pt1x), y, pt2z + (pt2z - pt1z));
        pt3 = new Point3D(pt2.x, y + length, pt2.z);
        pt4 = new Point3D(pt1.x, y + length, pt1.z);
      }
      if (i < half) {
        w.quadPrism('x', crossSection, pt1, pt2, pt3, pt4);
      } else {
        w.quadPrism('z', -crossSection, pt1, pt2, pt3, pt4);
        if (i === half && !p.overlappingBrushes) {
          w.quadPrism('z', -crossSection,
            curve[i],
            new Point3D(curve[i].x, curve[i].y + length, curve[i].z),
            new Point3D(crossSection, curve[i].y + length, curve[i].z),
            new Point3D(crossSection, curve[i].y, curve[i].z));
        }
      }
    }
    w.endMap();
    return w;
  },
};
