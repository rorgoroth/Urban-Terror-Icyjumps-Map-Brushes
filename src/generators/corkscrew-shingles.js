// Port of CorkscrewShinglesGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, axisRotation } from '../math.js';
import {
  MapWriter, ADJUST_NONE, ADJUST_FOR_OVERLAPPING_PIPE_CUTS,
  SHINGLES_TYPE_RAMP_SQTOP, SHINGLES_TYPE_RAMP_TRITOP,
} from '../map.js';

export default {
  id: 'corkscrew-shingles',
  javaClass: 'CorkscrewShinglesGenerator',
  title: 'Corkscrew shingles',
  description: 'Shingle brushes that smooth the stepped surface of a corkscrew ramp (type 0 = cylinder, 1 = ramp with square top, 2 = ramp with triangular top).',
  params: [
    { name: 'innerRadius', type: 'int', default: 128 },
    { name: 'altitude', type: 'int', default: 256 },
    { name: 'lip', type: 'int', default: 0 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'innerThickness', type: 'int', default: 16 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
    { name: 'shinglesType', type: 'int', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const { slices, altitude, lip, innerThickness } = p;
    const mesh = Array.from({ length: slices + 1 }, () => [null, null]);
    {
      const inner = w.generatePipeCurve(p.innerRadius, slices, 0, 0.0,
        p.adjustForOverlappingCylinderCuts ? ADJUST_FOR_OVERLAPPING_PIPE_CUTS : ADJUST_NONE);
      const rot = axisRotation(X_AXIS, Math.PI / 2);
      for (let i = 0; i <= slices; i++) inner[i] = rot.transform(inner[i]);
      const stepsPerSlice = altitude / slices;
      for (let i = 0; i <= slices; i++) {
        mesh[i][0] = new Point3D(inner[i].x, inner[i].y, inner[i].z + i * stepsPerSlice - lip);
        mesh[i][1] = new Point3D(inner[i].x, inner[i].y, inner[i].z + i * stepsPerSlice - (innerThickness + lip));
      }
    }
    const half = Math.trunc(slices / 2);
    const ramp = p.shinglesType === SHINGLES_TYPE_RAMP_SQTOP || p.shinglesType === SHINGLES_TYPE_RAMP_TRITOP;
    w.startMap();
    for (let i = 0; i < slices; i++) {
      let hi, lo;
      const nHi = mesh[i + 1][0], nLo = mesh[i + 1][1];
      if (ramp) {
        // Avoid degenerate brushes (as in the original).
        if (mesh[i][0].y >= mesh[i + 1][0].y) continue;
        hi = new Point3D(nHi.x - 1, nHi.y, nHi.z);
        lo = new Point3D(nLo.x - 1, nLo.y, nLo.z);
      } else if (i < half) { // assume SHINGLES_TYPE_CYL
        hi = new Point3D(nHi.x - 1, nHi.y, nHi.z);
        lo = new Point3D(nLo.x - 1, nLo.y, nLo.z);
      } else {
        hi = new Point3D(nHi.x, nHi.y - 1, nHi.z);
        lo = new Point3D(nLo.x, nLo.y - 1, nLo.z);
      }
      w.startBrush();
      w.writeFace(mesh[i][0], mesh[i + 1][0], mesh[i + 1][1]);
      if (i === 0 && p.shinglesType === SHINGLES_TYPE_RAMP_SQTOP) {
        const ptTemp = new Point3D(mesh[i][0].x - 1, mesh[i][0].y, mesh[i][0].z);
        w.writeFace(ptTemp, mesh[i][0], mesh[i][1]);
        w.writeFace(lo, hi, ptTemp);
      } else {
        w.writeFace(mesh[i][0], mesh[i][1], lo);
      }
      w.writeFace(mesh[i + 1][1], mesh[i + 1][0], hi);
      w.writeFace(hi, mesh[i + 1][0], mesh[i][0]);
      w.writeFace(mesh[i][1], mesh[i + 1][1], lo);
      w.endBrush();
    }
    w.endMap();
    return w;
  },
};
