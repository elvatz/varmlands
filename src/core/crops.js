/* W8 – Field crops and the seasons they grow in (keys stay short: they are saved in INV.seed / INV.crop / FIELD.crop). */
export const CROP={
  lobak:{name:'Turnip',seed:20,sell:45,col:'#f4f0ea',seasons:[0,3]},
  tomat:{name:'Tomato',seed:35,sell:70,col:'#d83a2a',seasons:[1]},
  labu:{name:'Pumpkin',seed:45,sell:95,col:'#e8862a',seasons:[2]},
  straw:{name:'Strawberry',seed:30,sell:60,col:'#e83a4a',seasons:[0]},
  kubis:{name:'Cabbage',seed:25,sell:55,col:'#9ad070',seasons:[0,3]},
  jagung:{name:'Corn',seed:30,sell:60,col:'#f0c830',seasons:[1]},
  melon:{name:'Melon',seed:60,sell:130,col:'#8ad060',seasons:[1]},
  terong:{name:'Eggplant',seed:30,sell:65,col:'#6a3a8a',seasons:[2]},
  ubi:{name:'Sweet Potato',seed:35,sell:75,col:'#c85a6a',seasons:[2]},
  bayam:{name:'Spinach',seed:20,sell:40,col:'#3a8a3a',seasons:[3]},
  rumput:{name:'Grass',seed:15,sell:0,col:'#6ab04a',seasons:[0,1,2],regrow:1},   // W9: cut with the sickle → Fodder, regrows
};
export const ALL_CROPS=Object.keys(CROP);
/* the three seed slots of the hotbar (4–6) follow the season */
export const SEASON_CROPS=[['lobak','straw','kubis','rumput'],['tomat','jagung','melon','rumput'],['labu','terong','ubi','rumput'],['lobak','kubis','bayam','rumput']];
