// Port of CylinderCapGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
// The Java simply delegates to CorkscrewCapGenerator with innerRadius-less, altitude 0.
import corkscrewCap from './corkscrew-cap.js';

export default {
  id: 'cylinder-cap',
  javaClass: 'CylinderCapGenerator',
  title: 'Cylinder cap',
  description: 'Solid cap for the outer wall of an upright cylinder (a corkscrew cap with zero altitude).',
  params: [
    { name: 'outerRadius', type: 'int', default: 256 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'height', type: 'int', default: 64 },
    { name: 'adjustForOverlappingCylinderCuts', type: 'bool', default: true },
  ],
  run(p) {
    return corkscrewCap.run({
      outerRadius: p.outerRadius,
      altitude: 0,
      slices: p.slices,
      outerThickness: p.height,
      adjustForOverlappingCylinderCuts: p.adjustForOverlappingCylinderCuts,
    });
  },
};
