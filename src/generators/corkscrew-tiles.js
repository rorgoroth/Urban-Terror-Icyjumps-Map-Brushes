// Port of CorkscrewTilesGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_NONE, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

export default {
  id: 'corkscrew-tiles',
  javaClass: 'CorkscrewTilesGenerator',
  title: 'Corkscrew tiles',
  description: 'Thin tetrahedral "tiles" that surface a corkscrew ramp.',
  params: [
    { name: 'outerRadius', type: 'int', default: 256 },
    { name: 'innerRadius', type: 'int', default: 128 },
    { name: 'altitude', type: 'int', default: 128 },
    { name: 'lip', type: 'int', default: 8 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
    { name: 'reverseTileDirection', type: 'bool', default: false },
    { name: 'offsetAngle', type: 'float', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const n = p.slices;
    const adj = p.adjustForOverlappingCylinderCuts ? ADJUST_FOR_OVERLAPPING_PIPE_CUTS : ADJUST_NONE;
    const mesh = Array.from({ length: n + 1 }, () => [null, null]);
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
        mesh[i][0] = new Point3D(outer[i].x, outer[i].y, outer[i].z + i * stepsPerSlice);
        mesh[i][1] = new Point3D(inner[i].x, inner[i].y, inner[i].z + i * stepsPerSlice - p.lip);
      }
    }
    const f = (a, b, c) => w.writeFace(a, b, c);
    const raise = (pt) => new Point3D(pt.x, pt.y, pt.z + 1);
    w.startMap();
    if (!p.reverseTileDirection) {
      for (let i = 0; i < n; i++) {
        w.startBrush();
        let raised = raise(mesh[i + 1][0]);
        f(raised, mesh[i][0], mesh[i][1]);
        f(mesh[i][1], mesh[i][0], mesh[i + 1][0]);
        f(mesh[i][1], mesh[i + 1][0], raised);
        f(raised, mesh[i + 1][0], mesh[i][0]);
        w.endBrush();
        w.startBrush();
        raised = raise(mesh[i + 1][1]);
        f(mesh[i][1], raised, mesh[i + 1][0]);
        f(mesh[i + 1][0], mesh[i + 1][1], mesh[i][1]);
        f(mesh[i][1], mesh[i + 1][1], raised);
        f(raised, mesh[i + 1][1], mesh[i + 1][0]);
        w.endBrush();
      }
    } else {
      for (let i = 0; i < n; i++) {
        w.startBrush();
        let raised = raise(mesh[i][0]);
        f(mesh[i + 1][0], raised, mesh[i][1]);
        f(mesh[i][1], mesh[i][0], mesh[i + 1][0]);
        f(raised, mesh[i][0], mesh[i][1]);
        f(mesh[i + 1][0], mesh[i][0], raised);
        w.endBrush();
        w.startBrush();
        raised = raise(mesh[i][1]);
        f(raised, mesh[i + 1][1], mesh[i + 1][0]);
        f(mesh[i + 1][0], mesh[i + 1][1], mesh[i][1]);
        f(raised, mesh[i][1], mesh[i + 1][1]);
        f(mesh[i + 1][0], mesh[i][1], raised);
        w.endBrush();
      }
    }
    w.endMap();
    return w;
  },
};
