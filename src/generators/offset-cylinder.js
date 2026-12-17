// Port of OffsetCylinderGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter } from '../map.js';

export default {
  id: 'offset-cylinder',
  javaClass: 'OffsetCylinderGenerator',
  title: 'Offset cylinder',
  description: 'A quarter of an upright cylinder with every vertex rotated half a slice counter-clockwise (for seams that mesh with other generators).',
  params: [
    { name: 'outerRadius', type: 'int', default: 128 },
    { name: 'innerRadius', type: 'int', default: 64 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'height', type: 'int', default: 64 },
    { name: 'overlappingBrushes', type: 'bool', default: false },
    { name: 'generateOnlySeam', type: 'bool', default: false },
    { name: 'adjustSeamForJoining', type: 'bool', default: false },
  ],
  run(p) {
    const w = new MapWriter();
    const n = p.slices;
    const outer = new Array(n + 1);
    const inner = new Array(n + 1);
    const ptOuter = new Point3D(p.outerRadius, 0, 0);
    const ptInner = new Point3D(p.innerRadius, 0, 0);
    const offsetRadians = Math.PI / (4 * n);
    for (let i = 0; i <= n; i++) {
      const rot = axisRotation(Z_AXIS, offsetRadians + (Math.PI * i) / (2 * n));
      outer[i] = rot.transform(ptOuter);
      inner[i] = rot.transform(ptInner);
    }
    if (p.adjustSeamForJoining) {
      outer[n] = new Point3D(0, p.outerRadius, 0);
      inner[n] = new Point3D(0, p.innerRadius, 0);
    }
    w.startMap();
    for (let i = 0; i < n; i++) {
      if (p.generateOnlySeam && i !== n - 1) continue;
      // Degenerate brushes are possible as innerRadius approaches 0 (as in the original).
      if (p.innerRadius === 0.0) {
        w.triPrism('z', -p.height, outer[i], inner[i], outer[i + 1], false);
      } else {
        const pt1 = outer[i];
        const pt4 = outer[i + 1];
        let pt2, pt3;
        if (!p.overlappingBrushes) {
          pt2 = inner[i];
          pt3 = inner[i + 1];
        } else {
          const r = Math.round;
          const pt2x = r(inner[i].x), pt2y = r(inner[i].y);
          const pt3x = r(inner[i + 1].x), pt3y = r(inner[i + 1].y);
          const z = inner[i].z;
          pt2 = new Point3D(pt2x + (pt2x - pt3x), pt2y + (pt2y - pt3y), z);
          pt3 = new Point3D(pt3x + (pt3x - pt2x), pt3y + (pt3y - pt2y), z);
        }
        w.quadPrism('z', -p.height, pt1, pt2, pt3, pt4);
      }
    }
    w.endMap();
    return w;
  },
};
