// Port of OverlappingVolcanoGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_FOR_OVERLAPPING_BOWL_CUTS, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

// GenerationUtils.equals: equal after rounding to integers.
const equals = (a, b) =>
  Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y) && Math.round(a.z) === Math.round(b.z);

export default {
  id: 'overlapping-volcano',
  javaClass: 'OverlappingVolcanoGenerator',
  title: 'Overlapping volcano',
  description: 'Volcano variant whose slope brushes are extended so neighbours overlap (optionally cut flush at top/bottom).',
  params: [
    { name: 'topCircumferenceRadius', type: 'int', default: 256 },
    { name: 'slopeRadius', type: 'int', default: 128 },
    { name: 'slicesCircumference', type: 'int', default: 8 },
    { name: 'slicesSlope', type: 'int', default: 8 },
    { name: 'crossSection', type: 'int', default: 64 },
    { name: 'offsetTopInsteadOfBottom', type: 'bool', default: false },
    { name: 'extrudeTopNSlices', type: 'int', default: 0 },
    { name: 'extrudeRadiusFactor', type: 'float', default: 0 },
    { name: 'adjustForOverlappingPipeCuts', type: 'bool', default: false },
    { name: 'adjustForOverlappingBowlCuts', type: 'bool', default: false },
    { name: 'invertSlopeVertices', type: 'bool', default: false },
    { name: 'generateOnlySeam', type: 'bool', default: false },
    { name: 'adjustSeamForJoining', type: 'bool', default: false },
    { name: 'cutTop', type: 'bool', default: true },
    { name: 'cutBottom', type: 'bool', default: true },
  ],
  run(p) {
    const w = new MapWriter();
    const nC = p.slicesCircumference;
    const nS = p.slicesSlope;
    const offTop = p.offsetTopInsteadOfBottom;
    let mask = 0;
    if (p.adjustForOverlappingBowlCuts) mask |= ADJUST_FOR_OVERLAPPING_BOWL_CUTS;
    if (p.adjustForOverlappingPipeCuts) mask |= ADJUST_FOR_OVERLAPPING_PIPE_CUTS;
    let curve = w.generatePipeCurve(p.slopeRadius, nS, p.extrudeTopNSlices, p.extrudeRadiusFactor, mask);
    if (p.invertSlopeVertices) {
      const nc = [];
      for (let i = 0; i < curve.length; i++) {
        nc[curve.length - i - 1] = new Point3D(-curve[i].z, curve[i].y, -curve[i].x);
      }
      curve = nc;
    }
    for (let i = 0; i < curve.length; i++) {
      curve[i] = new Point3D(curve[i].x - (p.topCircumferenceRadius + p.slopeRadius), curve[i].y, curve[i].z);
    }

    const extCurve = Array.from({ length: nS }, () => new Array(2));
    const mesh = Array.from({ length: nC + 1 }, () => Array.from({ length: nS }, () => new Array(2)));
    for (let i = 0; i < nS; i++) {
      if (i === 0 && p.cutTop) {
        extCurve[i][0] = curve[i];
      } else {
        extCurve[i][0] = new Point3D(curve[i].x + (curve[i].x - curve[i + 1].x),
                                     curve[i].y + (curve[i].y - curve[i + 1].y),
                                     curve[i].z + (curve[i].z - curve[i + 1].z));
      }
      mesh[0][i][0] = extCurve[i][0];
      if (i === nS - 1 && p.cutBottom) {
        extCurve[i][1] = curve[i + 1];
      } else {
        extCurve[i][1] = new Point3D(curve[i + 1].x + (curve[i + 1].x - curve[i].x),
                                     curve[i + 1].y + (curve[i + 1].y - curve[i].y),
                                     curve[i + 1].z + (curve[i + 1].z - curve[i].z));
      }
      mesh[0][i][1] = extCurve[i][1];
    }
    let rot = axisRotation(Z_AXIS, Math.PI / (4 * nC));
    for (let i = 0; i < nS; i++) {
      const k = !offTop ? (i + 1) % 2 : (i + 0) % 2;
      mesh[0][i][k] = rot.transform(mesh[0][i][k]);
    }
    for (let i = 1; i <= nC; i++) {
      rot = axisRotation(Z_AXIS, (Math.PI * i) / (2 * nC));
      for (let j = 0; j < nS; j++) {
        mesh[i][j][0] = rot.transform(mesh[0][j][0]);
        mesh[i][j][1] = rot.transform(mesh[0][j][1]);
      }
    }
    if (p.adjustSeamForJoining) {
      for (let i = 0; i < nS; i++) {
        if (!offTop) {
          mesh[nC][i][(i + 1) % 2] = new Point3D(0, extCurve[i][(i + 1) % 2].x, extCurve[i][(i + 1) % 2].z);
        } else {
          // Note: the original takes z from index (i + 1) % 2 here, not (i + 0) % 2 like x.
          // Looks like a copy-paste slip; preserved so output matches.
          mesh[nC][i][(i + 0) % 2] = new Point3D(0, extCurve[i][(i + 0) % 2].x, extCurve[i][(i + 1) % 2].z);
        }
      }
    }

    const half = Math.trunc((nS + 1) / 2);
    const cross = p.crossSection;

    w.startMap();
    for (let i = 0; i < nC * 2; i++) {
      if (p.generateOnlySeam && i !== nC * 2 - 1) continue;
      const h = Math.trunc(i / 2);
      for (let j = 0; j < nS; j++) {
        // pt1 and pt2 are always at the same elevation (z).
        let pt1, pt2, pt3;
        const jEven = !offTop ? j % 2 === 0 : j % 2 === 1;
        if (i % 2 === 0) {
          if (jEven) {
            pt1 = mesh[h][j][0]; pt2 = mesh[h + 1][j][0]; pt3 = mesh[h][j][1];
          } else {
            pt1 = mesh[h + 1][j][1]; pt2 = mesh[h][j][1]; pt3 = mesh[h][j][0];
          }
        } else if (jEven) {
          pt1 = mesh[h + 1][j][1]; pt2 = mesh[h][j][1]; pt3 = mesh[h + 1][j][0];
        } else {
          pt1 = mesh[h][j][0]; pt2 = mesh[h + 1][j][0]; pt3 = mesh[h + 1][j][1];
        }

        if (j >= half) {
          w.triPrism('z', -cross, pt1, pt2, pt3, false);
          continue;
        }

        let pt4, pt5, pt6;
        if (i < nC - 1) {
          pt4 = new Point3D(pt1.y, pt1.y, pt1.z);
          pt5 = new Point3D(pt2.y, pt2.y, pt2.z);
          pt6 = new Point3D(pt3.y, pt3.y, pt3.z);
        } else if (i > nC - 1) {
          pt4 = new Point3D(pt1.x, pt1.x, pt1.z);
          pt5 = new Point3D(pt2.x, pt2.x, pt2.z);
          pt6 = new Point3D(pt3.x, pt3.x, pt3.z);
        } else { // Middle piece.
          pt6 = null;
          const offset = offTop ? 1 : 0;
          const oddRow = j % 2 === 0 ? 0 : 1;
          const oddSlices = nC % 2 !== 0;
          const hc = Math.trunc(nC / 2);
          if ((offset ^ oddRow) !== 0) {
            pt4 = oddSlices ? mesh[hc + 1][j][1] : mesh[hc][j][0];
          } else {
            pt4 = oddSlices ? mesh[hc + 1][j][0] : mesh[hc][j][1];
          }
          pt5 = new Point3D(pt4.x, pt4.x, pt4.z);
          w.startBrush();
          w.writeFace(pt1, pt2, pt3);
          w.writeFace(pt1, pt5, pt2);
          w.writeFace(pt2, pt5, pt3);
          w.writeFace(pt3, pt5, pt1);
          w.endBrush();
        }
        if (pt6 !== null) {
          w.startBrush();
          w.writeFace(pt1, pt2, pt3);
          w.writeFace(pt4, pt6, pt5);
          if (equals(pt1, pt4)) w.writeFace(pt2, pt1, pt5); else w.writeFace(pt2, pt1, pt4);
          if (equals(pt2, pt5)) w.writeFace(pt3, pt2, pt6); else w.writeFace(pt3, pt2, pt5);
          if (equals(pt3, pt6)) w.writeFace(pt1, pt3, pt4); else w.writeFace(pt1, pt3, pt6);
          if (i === nC * 2 - 1 && !p.adjustSeamForJoining) {
            w.writeFace(new Point3D(128, -128, 0), new Point3D(0, 0, 0), new Point3D(0, 0, -128));
          }
          w.endBrush();
        }
      }
    }
    w.endMap();
    return w;
  },
};
