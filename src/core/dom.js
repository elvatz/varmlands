/* DOM + tiny helpers shared by every module. */

export const $=id=>document.getElementById(id);
export const setLoad=(t,p)=>{$('ltxt').textContent=t;$('lbar').style.width=(p*100|0)+'%';};
export const tick=()=>new Promise(r=>requestAnimationFrame(()=>r()));
export const clampN=(v,a,b)=>v<a?a:v>b?b:v;
