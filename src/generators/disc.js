// Port of DiscGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, X_AXIS, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

function generateCurveNormally(radius, faces) {
  const pt = new Point3D(radius, 0, 0);
  const curve = new Array(faces + 1);
  for (let i = 0; i <= faces; i++) {
    curve[i] = axisRotation(Z_AXIS, (Math.PI * i) / faces).transform(pt);
  }
  return curve;
}

export default {
  id: 'disc',
  javaClass: 'DiscGenerator',
  title: 'Disc',
  description: 'Half of a flat disc.',
  params: [
    { name: 'radius', type: 'int', default: 256 },
    { name: 'faces', type: 'int', default: 16 },
    { name: 'height', type: 'int', default: 64 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
    { name: 'offsetAngle', type: 'float', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const faces = p.faces;
    let curve;
    if (p.adjustForOverlappingCylinderCuts) {
      if (faces % 2 !== 0) {
        w.warnings.push('WARNING: Cannot adjust for overlapping cylinder cuts when number of faces\n' +
                        'in half-disc is odd.');
        curve = generateCurveNormally(p.radius, faces);
      } else {
        const curveTemp = w.generatePipeCurve(p.radius, Math.trunc(faces / 2), 0, 0.0, ADJUST_FOR_OVERLAPPING_PIPE_CUTS);
        curve = new Array(faces + 1);
        let rot = axisRotation(X_AXIS, Math.PI / 2);
        for (let i = 0; i < curveTemp.length; i++) curve[i] = rot.transform(curveTemp[i]);
        rot = axisRotation(Z_AXIS, Math.PI / 2);
        for (let i = curveTemp.length; i <= faces; i++) {
          curve[i] = rot.transform(curve[i - curveTemp.length + 1]);
        }
      }
    } else {
      curve = generateCurveNormally(p.radius, faces);
    }
    if (p.offsetAngle !== 0) {
      const rot = axisRotation(Z_AXIS, (Math.PI * p.offsetAngle) / 180);
      for (let i = 0; i <= faces; i++) curve[i] = rot.transform(curve[i]);
    }

    const halfFaces = Math.trunc(faces / 2);
    w.startMap();
    for (let i = 0; i < halfFaces; i++) {
      if (i + 1 === halfFaces) {
        if (faces % 2 === 1) {
          w.quadPrism('z', -p.height, curve[i], curve[i + 3], curve[i + 2], curve[i + 1]);
        } else {
          w.triPrism('z', -p.height, curve[i], curve[i + 2], curve[i + 1], false);
        }
      } else {
        const vert = faces - i;
        w.quadPrism('z', -p.height, curve[i], curve[vert], curve[vert - 1], curve[i + 1]);
      }
    }
    w.endMap();
    return w;
  },
};
