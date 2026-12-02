/* Debug start spots (URL hash). Import this only from main.js: it reads INTS at load time. */
import {INTS} from './interiors.js';

export const SPOT={harbor:['harbor',[1.6,-6]],pier:['harbor',[3.6,12]],ranch:['village',[21,-15]],bridge:['village',[0,9]],square:['village',[0,-4]],chief:['village',[0,-28]],bakery:['village',[-14.4,-3]],inn:['village',[-9,-14.6]],grave:['village',[17,-27.6]],shop:['village',[12.6,-1.8]],smith:['village',[8.9,-13.2]],west:['village',[-30,12.2]],
  home:['farm',[-25,-12.5]],field:['farm',[3,-4.5]],barn:['farm',[-31,6]],mill:['farm',[18,-12]],forest:['forest',[30,.4]],carpenter:['village',[-25.3,-27.8]],pass:['village',[-12,-36.5]],mountain:['mountain',[0,12]],lake:['mountain',[10.6,-7.2]],thornback:['forest',[-31,-1.4]],hollow:['hollow',[18,0]],cliff:['cliff',[-9,2.4]],bridge2:['cliff',[-6.4,1.2]],ruins:['ruins',[1.2,2.6]],galleon:['galleon',[-1.5,11.2]],hold:['hold',[-10.6,-3.4]],kraken:['hold',[5.5,-.4]],stone:['forest',[-30,-.6]]};
for(const k of ['vhome1','shop','bakery','smith','vhome2','hut','chief','home','barn','coop','mill','carp'])SPOT['in-'+k]=['in:'+k,[0,INTS[k].d/2-1.3]];
for(const [a2,b2] of [['jembatan','bridge'],['alun','square'],['ketua','chief'],['roti','bakery'],['toko','shop'],['pandai','smith'],['barat','west'],['rumah','home'],['ladang','field'],['kandang','barn'],['kincir','mill'],['hutan','forest'],['batu','stone']])SPOT[a2]=SPOT[b2];
for(let n=1;n<=12;n++)SPOT['mine'+n]=['mine:'+n,M=>M.entry];
