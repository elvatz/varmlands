/* Shared mutable game state. Anything that more than one module writes lives here;
   everything else stays a module-level binding in the system that owns it. */
export const GS={
  // core/renderer
  DPR:undefined,ROOT:undefined,
  // maps/common
  M:null,BARREL_M:undefined,CRATE_M:undefined,
  // main
  fieldCanvas:undefined,fieldTex:undefined,cursor:undefined,tool:1,
  // maps/index
  busy:false,
  // core/input
  zoom:2,
};
