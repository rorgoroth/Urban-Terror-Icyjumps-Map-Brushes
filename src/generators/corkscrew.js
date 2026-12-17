// Port of CorkscrewGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_NONE, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

export default {
  id: 'corkscrew',
  javaClass: 'CorkscrewGenerator',
  title: 'Corkscrew',
  description: 'A rising helical ramp (quarter turn): outer/inner radius, altitude gain, lip and thicknesses.',
  params: [
    { name: 'outerRadius', type: 'int', default: 256 },
    { name: 'innerRadius', type: 'int', default: 128 },
    { name: 'altitude', type: 'int', default: 128 },
    { name: 'lip', type: 'int', default: 8 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'outerThickness', type: 'int', default: 16 },
    { name: 'innerThickness', type: 'int', default: 16 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
    { name: 'offsetAngle', type: 'float', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const n = p.slices;
    const adj = p.adjustForOverlappingCylinderCuts ? ADJUST_FOR_OVERLAPPING_PIPE_CUTS : ADJUST_NONE;
    // mesh[i][0|1 = outer|inner][0|1 = top|bottom]
    const mesh = Array.from({ length: n + 1 }, () => [[null, null], [null, null]]);
    {
      const outer = w.generatePipeCurve(p.outerRadius, n, 0, 0.0, adj);
      const inner = w.generatePipeCurve(p.innerRadius, n, 0, 0.0, adj);
      let rot = axisRotation(X_AXIS, Math.PI / 2);
      for (let i = 0; i <= n; i++) {
        outer[i] = rot.transform(outer[i]);
        inner[i] = rot.transform(inner[i]);
      }
      if (p.offsetAngle !== 0) {
        rot = axisRotation(Z_AXIS, (Math.PI * p.offsetAngle) / 180);
        for (let i = 0; i <= n; i++) {
          outer[i] = rot.transform(outer[i]);
          inner[i] = rot.transform(inner[i]);
        }
      }
      const stepsPerSlice = p.altitude / n;
      for (let i = 0; i <= n; i++) {
        mesh[i][0][0] = new Point3D(outer[i].x, outer[i].y, outer[i].z + i * stepsPerSlice);
        mesh[i][0][1] = new Point3D(outer[i].x, outer[i].y, outer[i].z + i * stepsPerSlice - p.outerThickness);
        mesh[i][1][0] = new Point3D(inner[i].x, inner[i].y, inner[i].z + i * stepsPerSlice - p.lip);
        mesh[i][1][1] = new Point3D(inner[i].x, inner[i].y, inner[i].z + i * stepsPerSlice - (p.innerThickness + p.lip));
      }
    }
    const f = (a, b, c) => w.writeFace(a, b, c);
    w.startMap();
    for (let i = 0; i < n; i++) {
      const a = mesh[i], b = mesh[i + 1];
      w.startBrush();
      f(a[0][0], a[1][0], b[0][0]);
      if (p.outerThickness !== 0) f(a[0][0], a[0][1], a[1][1]);
      else f(a[0][0], a[1][1], a[1][0]);
      if (p.outerThickness !== 0) f(a[0][0], b[0][0], b[0][1]);
      if (p.innerThickness !== 0) f(b[0][0], a[1][0], a[1][1]);
      else f(b[0][0], a[1][0], b[0][1]);
      f(a[0][1], b[0][1], a[1][1]);
      w.endBrush();
      w.startBrush();
      f(b[0][0], a[1][0], b[1][0]);
      if (p.outerThickness !== 0) f(b[0][0], b[0][1], a[1][1]);
      else f(b[0][0], a[1][1], a[1][0]);
      if (p.innerThickness !== 0) f(b[0][0], b[1][0], b[1][1]);
      else f(b[0][0], b[1][0], b[0][1]);
      if (p.innerThickness !== 0) f(a[1][0], a[1][1], b[1][1]);
      f(b[0][1], b[1][1], a[1][1]);
      w.endBrush();
    }
    w.endMap();
    return w;
  },
};
