// Port of CylinderGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_NONE, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

export default {
  id: 'cylinder',
  javaClass: 'CylinderGenerator',
  title: 'Cylinder',
  description: 'A quarter of an upright cylinder (hollow or solid).',
  params: [
    { name: 'outerRadius', type: 'int', default: 128 },
    { name: 'innerRadius', type: 'int', default: 64 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'height', type: 'int', default: 64 },
    { name: 'overlappingBrushes', type: 'bool', default: false },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
    { name: 'offsetAngle', type: 'float', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const adj = p.adjustForOverlappingCylinderCuts ? ADJUST_FOR_OVERLAPPING_PIPE_CUTS : ADJUST_NONE;
    const outer = w.generatePipeCurve(p.outerRadius, p.slices, 0, 0.0, adj);
    const inner = w.generatePipeCurve(p.innerRadius, p.slices, 0, 0.0, adj);
    let rot = axisRotation(X_AXIS, Math.PI / 2);
    for (let i = 0; i <= p.slices; i++) {
      outer[i] = rot.transform(outer[i]);
      inner[i] = rot.transform(inner[i]);
    }
    if (p.offsetAngle !== 0) {
      rot = axisRotation(Z_AXIS, (Math.PI * p.offsetAngle) / 180);
      for (let i = 0; i <= p.slices; i++) {
        outer[i] = rot.transform(outer[i]);
        inner[i] = rot.transform(inner[i]);
      }
    }
    w.startMap();
    for (let i = 0; i < p.slices; i++) {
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
