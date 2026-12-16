// The shoulder rig's axes and order, kept apart from the DOM so tests can check them (plan step 3).
// Rajagopal 2016 acromial_r: humerus-fixed rotations Z, then X, then Y in OpenSim's frame (+X anterior, +Y up,
// +Z right). In the family frame (+X the body's left, +Y up, +Z anterior) those axes are -X, +Z and +Y.
// Signs (confirmed by cl-1.health.simulation in OpenSim 4.6): flexion, adduction and internal rotation positive.
export const ARM = Object.freeze([
  { id: 'arm_flex_r', input: 'arm-flex', axis: [-1, 0, 0], min: -90, max: 90 },
  { id: 'arm_add_r', input: 'arm-add', axis: [0, 0, 1], min: -120, max: 90 },
  { id: 'arm_rot_r', input: 'arm-rot', axis: [0, 1, 0], min: -90, max: 90 },
]);
export const clamp = (c, deg) => Math.max(c.min, Math.min(c.max, deg));
