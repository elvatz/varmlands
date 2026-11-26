/* Tool tiers for the axe and the hoe: 1 Stone → 2 Copper → 3 Iron.
   (Silver / Gold / Diamond arrive with the mine in W5.) The tier numbers live in INV.tools. */
import {INV} from './player.js';

export const TIER_NAMES=['','Stone','Copper','Iron','Silver','Gold'];
export const toolName=(k,tier)=>TIER_NAMES[tier??INV.tools[k]]+' '+(k==='axe'?'Axe':k==='hoe'?'Hoe':'Pickaxe');
// hoe: tiles forward × tiles across, hunger per swing
export const HOE={1:{len:1,wide:1,hunger:1.5,desc:'Tills 1 tile'},2:{len:3,wide:1,hunger:1.1,desc:'Tills 3 tiles in a row · less hunger'},3:{len:3,wide:3,hunger:.8,desc:'Tills a 3×3 patch · least hunger'}};
// axe: hunger per swing; a higher tier also needs fewer swings (see trees.js)
export const AXE={1:{hunger:1.2,desc:'Chops Birch'},2:{hunger:1,desc:'Chops Birch and Oak'},3:{hunger:.8,desc:'Chops Birch, Oak and Ironwood'}};
// W5 pickaxe: tier n breaks rocks that need tier <= n (Stone/Copper 1, Iron 2, Silver 3, Gold 4, Diamond 5); 0 = no pickaxe yet
export const PICK={1:{hunger:1.2,desc:'Breaks Stone and Copper Ore'},2:{hunger:1.1,desc:'Also breaks Iron Ore'},3:{hunger:1,desc:'Also breaks Silver Ore'},4:{hunger:.9,desc:'Also breaks Gold Ore'},5:{hunger:.8,desc:'Breaks everything, even Diamond'}};
export const TOOLTAB={hoe:HOE,axe:AXE,pick:PICK};
