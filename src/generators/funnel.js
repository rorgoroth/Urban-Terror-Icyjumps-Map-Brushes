// Port of FunnelGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter } from '../map.js';

export default {
  id: 'funnel',
  javaClass: 'FunnelGenerator',
  title: 'Funnel',
  description: 'A quarter of a funnel / cone frustum between a top and a bottom radius.',
  params: [
    { name: 'topRadius', type: 'int', default: 256 },
    { name: 'bottomRadius', type: 'int', default: 128 },
    { name: 'height', type: 'int', default: 128 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'crossSection', type: 'int', default: 64 },
    { name: 'offsetTopInsteadOfBottom', type: 'bool', default: false },
    { name: 'extendDownInsteadOfSquare', type: 'bool', default: false },
    { name: 'overlappingBrushes', type: 'bool', default: false },
    { name: 'generateOnlySeam', type: 'bool', default: false },
    { name: 'adjustSeamForJoining', type: 'bool', default: false },
    { name: 'offsetAngle', type: 'float', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const n = p.slices;
    const offTop = p.offsetTopInsteadOfBottom;
    const cross = p.crossSection;

    // STEP 1: top and bottom curves through 3-space.
    const topCurve = new Array(n + 1);
    const bottomCurve = new Array(n + 1);
    {
      const topPt = new Point3D(p.topRadius, 0, 0);
      const bottomPt = new Point3D(p.bottomRadius, 0, -p.height);
      let rot = axisRotation(Z_AXIS, Math.PI / (4 * n));
      if (!offTop) {
        topCurve[0] = topPt;
        bottomCurve[0] = rot.transform(bottomPt);
      } else {
        topCurve[0] = rot.transform(topPt);
        bottomCurve[0] = bottomPt;
      }
      for (let i = 1; i <= n; i++) {
        rot = axisRotation(Z_AXIS, (Math.PI * i) / (2 * n));
        topCurve[i] = rot.transform(topCurve[0]);
        bottomCurve[i] = rot.transform(bottomCurve[0]);
      }
      if (p.adjustSeamForJoining) {
        if (!offTop) bottomCurve[n] = new Point3D(0, p.bottomRadius, -p.height);
        else topCurve[n] = new Point3D(0, p.topRadius, 0);
      }
      if (p.offsetAngle !== 0 && p.extendDownInsteadOfSquare) {
        rot = axisRotation(Z_AXIS, (Math.PI * p.offsetAngle) / 180);
        for (let i = 0; i <= n; i++) {
          topCurve[i] = rot.transform(topCurve[i]);
          bottomCurve[i] = rot.transform(bottomCurve[i]);
        }
      }
    }

    const brush = (pt1, pt2, pt3, pastHalfway) => {
      if (!p.extendDownInsteadOfSquare) {
        w.triPrism(!pastHalfway ? 'x' : 'y', cross, pt1, pt2, pt3, p.overlappingBrushes);
      } else {
        w.triPrism('z', -cross, pt1, pt2, pt3, p.overlappingBrushes);
      }
    };

    w.startMap();
    for (let i = 0; i < n * 2; i++) {
      if (p.generateOnlySeam && i !== n * 2 - 1) continue;
      const h = Math.trunc(i / 2);
      if (i % 2 === 0) {
        if (!offTop) {
          if (p.topRadius !== 0) brush(topCurve[h], bottomCurve[h], topCurve[h + 1], i >= n);
        } else if (p.bottomRadius !== 0) {
          brush(bottomCurve[h], bottomCurve[h + 1], topCurve[h], i >= n);
        }
      } else if (!offTop) {
        if (p.bottomRadius !== 0) brush(topCurve[h + 1], bottomCurve[h], bottomCurve[h + 1], i >= n);
      } else if (p.topRadius !== 0) {
        brush(topCurve[h], bottomCurve[h + 1], topCurve[h + 1], i >= n);
      }
      if (i === n && !p.extendDownInsteadOfSquare && !p.overlappingBrushes) {
        let tempTopPt, tempBottomPt;
        if (i % 2 === 0) {
          tempTopPt = topCurve[h];
          tempBottomPt = bottomCurve[h];
        } else if (!offTop) {
          tempTopPt = topCurve[h + 1];
          tempBottomPt = bottomCurve[h];
        } else {
          tempTopPt = topCurve[h];
          tempBottomPt = bottomCurve[h + 1];
        }
        w.quadPrism('y', cross, tempTopPt,
          new Point3D(cross, tempTopPt.y, tempTopPt.z),
          new Point3D(cross, tempBottomPt.y, tempBottomPt.z),
          tempBottomPt);
      }
    }
    w.endMap();
    return w;
  },
};
