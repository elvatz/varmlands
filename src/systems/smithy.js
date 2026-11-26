/* Blacksmith "Forge" tab: craft and upgrade tools and wooden gear from bag contents + gold.
   Only the next tier of each tool is listed; gear you already own is hidden. */
import {INV} from './player.js';
import {toolName,TOOLTAB} from './tools.js';

export const RECIPES=[
  {tool:'axe',tier:2,need:{Wood:10},gold:250},
  {tool:'axe',tier:3,need:{Wood:24},gold:600},
  {tool:'hoe',tier:2,need:{Wood:8},gold:200},
  {tool:'hoe',tier:3,need:{Wood:20},gold:500},
  {tool:'pick',tier:2,need:{'Copper Ore':8,Stone:10},gold:300},
  {tool:'pick',tier:3,need:{'Iron Ore':10,Stone:10},gold:700},
  {tool:'pick',tier:4,need:{'Silver Ore':10},gold:1500},
  {tool:'pick',tier:5,need:{'Gold Ore':12},gold:3000},
  // W6: gear from boss materials (listed once you own the material)
  {item:'Tusk Spear',desc:'ATK +16. Made from Thornback’s tusk.',need:{'Thornback Tusk':1,'Iron Ore':6},gold:500,show:'Thornback Tusk'},
  {item:'Golem Plate',desc:'DEF +12. Armour forged around Rockjaw’s core.',need:{'Golem Core':1,'Iron Ore':12},gold:900,show:'Golem Core'},
  {item:'Wyrmscale Blade',desc:'ATK +26. A blade of living crystal.',need:{'Wyrm Scale':1,Diamond:3},gold:2500,show:'Wyrm Scale'},
  {item:'Wooden Shield',desc:'DEF +6',need:{Wood:6},gold:40},
  {item:'Hunter’s Bow',desc:'ATK +9, ranged',need:{Wood:10},gold:120},
];
export const recipeName=r=>r.tool?toolName(r.tool,r.tier):r.item;
export const recipeDesc=r=>r.tool?'Upgrade from '+toolName(r.tool,r.tier-1)+'. '+TOOLTAB[r.tool][r.tier].desc+'.':r.desc;
export const canForge=r=>INV.gold>=r.gold&&Object.entries(r.need).every(([n,q])=>(INV.items[n]||0)>=q);
/* what the forge offers right now, craftable first */
export function forgeList(){return RECIPES.filter(r=>r.tool?INV.tools[r.tool]===r.tier-1:!INV.items[r.item]&&(!r.show||INV.items[r.show]>0)).sort((a,b)=>canForge(b)-canForge(a));}
export function forge(r){if(!canForge(r))return false;INV.gold-=r.gold;for(const [n,q] of Object.entries(r.need))INV.items[n]-=q;
  if(r.tool)INV.tools[r.tool]=r.tier;else INV.items[r.item]=(INV.items[r.item]||0)+1;return true;}
