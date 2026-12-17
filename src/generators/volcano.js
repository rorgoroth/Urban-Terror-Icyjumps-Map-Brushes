// Port of VolcanoGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_FOR_OVERLAPPING_BOWL_CUTS, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

// GenerationUtils.equals: equal after rounding to integers.
const equals = (a, b) =>
  Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y) && Math.round(a.z) === Math.round(b.z);

export default {
  id: 'volcano',
  javaClass: 'VolcanoGenerator',
  title: 'Volcano',
  description: 'A quarter-pipe profile swept around a circle, sloping inwards: a volcano / crater made of triangular brushes.',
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

    const staggered = (i) => (!offTop ? i % 2 === 1 : i % 2 === 0);

    const mesh = Array.from({ length: nC + 1 }, () => new Array(nS + 1));
    for (let i = 0; i <= nS; i++) mesh[0][i] = curve[i];
    let rot = axisRotation(Z_AXIS, Math.PI / (4 * nC));
    for (let i = 0; i <= nS; i++) {
      if (staggered(i)) mesh[0][i] = rot.transform(mesh[0][i]);
    }
    for (let i = 1; i <= nC; i++) {
      rot = axisRotation(Z_AXIS, (Math.PI * i) / (2 * nC));
      for (let j = 0; j <= nS; j++) mesh[i][j] = rot.transform(mesh[0][j]);
    }
    if (p.adjustSeamForJoining) {
      for (let i = 0; i < curve.length; i++) {
        if (staggered(i)) mesh[nC][i] = new Point3D(0, curve[i].x, curve[i].z);
      }
    }

    const half = Math.trunc((nS + 1) / 2);
    const cross = p.crossSection;

    w.startMap();
    for (let i = 0; i < nC * 2; i++) {
      if (p.generateOnlySeam && i !== nC * 2 - 1) continue;
      const h = Math.trunc(i / 2);
      for (let j = 0; j < nS; j++) {
        let bottomPiece = false;
        // pt1 and pt2 are always at the same elevation (z). For bottomPiece, pt1 is right of pt2.
        let pt1, pt2, pt3;
        const jEven = !offTop ? j % 2 === 0 : j % 2 === 1;
        if (i % 2 === 0) {
          if (jEven) {
            pt1 = mesh[h][j]; pt2 = mesh[h + 1][j]; pt3 = mesh[h][j + 1];
          } else {
            pt1 = mesh[h + 1][j + 1]; pt2 = mesh[h][j + 1]; pt3 = mesh[h][j];
            bottomPiece = true;
          }
        } else if (jEven) {
          pt1 = mesh[h + 1][j + 1]; pt2 = mesh[h][j + 1]; pt3 = mesh[h + 1][j];
          bottomPiece = true;
        } else {
          pt1 = mesh[h][j]; pt2 = mesh[h + 1][j]; pt3 = mesh[h + 1][j + 1];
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
            pt4 = oddSlices ? mesh[hc + 1][j + 1] : mesh[hc][j];
          } else {
            pt4 = oddSlices ? mesh[hc + 1][j] : mesh[hc][j + 1];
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
        if (bottomPiece && j === half - 1) {
          if (i < nC - 2 || i > nC) {
            if (i === nC * 2 - 1 && !p.adjustSeamForJoining) {
              w.startBrush();
              w.writeFace(pt1, pt2, pt5);
              w.writeFace(pt1, new Point3D(pt1.x, pt1.y, -cross), pt2);
              w.writeFace(pt2, new Point3D(pt2.x, pt2.y, -cross), pt5);
              w.writeFace(pt5, new Point3D(pt5.x, pt5.y, -cross), pt4);
              w.writeFace(pt4, new Point3D(pt4.x, pt4.y, -cross), pt1);
              w.writeFace(new Point3D(pt5.x, pt5.y, -cross),
                          new Point3D(pt2.x, pt2.y, -cross),
                          new Point3D(pt1.x, pt1.y, -cross));
              w.writeFace(new Point3D(128, -128, 0), new Point3D(0, 0, 0), new Point3D(0, 0, -128));
              w.endBrush();
            } else {
              w.quadPrism('z', -cross, pt1, pt2, pt5, pt4);
            }
          } else if (i === nC - 1) { // Middle piece.
            w.triPrism('z', -cross, pt1, pt2, pt5, false);
          } else if (i === nC - 2) {
            w.triPrism('z', -cross, pt1, pt2, pt5, false);
          } else { // i === nC
            w.triPrism('z', -cross, pt1, pt2, pt4, false);
          }
        }
      }
    }
    w.endMap();
    return w;
  },
};
