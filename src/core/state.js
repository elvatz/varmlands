/* Shared mutable game state. Anything that more than one module writes lives here;
   everything else stays a module-level binding in the system that owns it. */
export const GS={
  // core/renderer
  DPR:undefined,ROOT:undefined,
  // main
  tool:1,
  // core/input
  zoom:2,
};
