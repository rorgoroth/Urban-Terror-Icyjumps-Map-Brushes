// Port of SineWaveGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D } from '../math.js';
import { MapWriter } from '../map.js';

export default {
  id: 'sine-wave',
  javaClass: 'SineWaveGenerator',
  title: 'Sine wave surface',
  description: 'A rectangular surface whose left and right edges follow independent sine waves.',
  params: [
    { name: 'surfaceLength', type: 'int', default: 1024 },
    { name: 'surfaceWidth', type: 'int', default: 512 },
    { name: 'slicesLength', type: 'int', default: 32 },
    { name: 'slicesWidth', type: 'int', default: 8 },
    { name: 'leftHeight', type: 'int', default: 0 },
    { name: 'leftAmplitude', type: 'int', default: 64 },
    { name: 'leftWavelength', type: 'int', default: 512 },
    { name: 'leftPhase', type: 'float', default: 0 },
    { name: 'rightHeight', type: 'int', default: 0 },
    { name: 'rightAmplitude', type: 'int', default: 64 },
    { name: 'rightWavelength', type: 'int', default: 512 },
    { name: 'rightPhase', type: 'float', default: 0.5 },
  ],
  run(p) {
    const w = new MapWriter();
    const nL = p.slicesLength;
    const nW = p.slicesWidth;
    const mesh = Array.from({ length: nL + 1 }, () => new Array(nW + 1));
    {
      const left = [];
      const right = [];
      const step = p.surfaceLength / nL;
      const leftThetaPerStep = (2.0 * Math.PI) / (p.leftWavelength / step);
      const rightThetaPerStep = (2.0 * Math.PI) / (p.rightWavelength / step);
      let leftTheta = p.leftPhase * 2.0 * Math.PI;
      let rightTheta = p.rightPhase * 2.0 * Math.PI;
      for (let i = 0; i <= nL; i++) {
        left[i] = new Point3D(0, i * step, p.leftHeight + Math.sin(leftTheta) * p.leftAmplitude);
        right[i] = new Point3D(p.surfaceWidth, i * step, p.rightHeight + Math.sin(rightTheta) * p.rightAmplitude);
        leftTheta += leftThetaPerStep;
        rightTheta += rightThetaPerStep;
      }
      for (let i = 0; i <= nL; i++) {
        for (let j = 0; j <= nW; j++) {
          const t = j / nW;
          mesh[i][j] = new Point3D(
            left[i].x + (right[i].x - left[i].x) * t,
            left[i].y + (right[i].y - left[i].y) * t,
            left[i].z + (right[i].z - left[i].z) * t);
        }
      }
    }
    w.startMap();
    for (let i = 0; i < nL; i++) {
      for (let j = 0; j < nW; j++) {
        w.triPrism('z', 0, mesh[i][j + 1], mesh[i][j], mesh[i + 1][j], false);
        w.triPrism('z', 0, mesh[i + 1][j], mesh[i + 1][j + 1], mesh[i][j + 1], false);
      }
    }
    w.endMap();
    return w;
  },
};
