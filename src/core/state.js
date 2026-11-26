/* Shared mutable game state. Anything that more than one module writes lives here;
   everything else stays a module-level binding in the system that owns it. */
export const GS={
  // core/renderer
  DPR:undefined,ROOT:undefined,
  // maps/common
  M:null,BARREL_M:undefined,CRATE_M:undefined,
  // systems/farming
  fieldCanvas:undefined,fieldTex:undefined,cursor:undefined,tool:1,
  // maps/index
  busy:false,
  // systems/time
  tmin:360,hemi:null,day:1,sun:undefined,
  // systems/hunger
  hunger:70,wasHungry:false,
  // ui/hud
  toastT:0,
  // ui/dialog
  talking:null,
  // main
  last:undefined,
  // core/input
  zoom:2,
};
