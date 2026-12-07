/* Viewport orientation and touch coordinates for the landscape stage. */
(function(){
  'use strict';
  const portrait=matchMedia('(orientation: portrait)');
  const narrow=matchMedia('(max-width: 600px)');
  const touch=matchMedia('(any-pointer: coarse) and (max-width: 820px)');
  const mobile=/Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(navigator.userAgent);
  let turned=false;
  const wantsSideways=()=>portrait.matches&&(narrow.matches||touch.matches||mobile);
  const isSideways=()=>turned&&document.documentElement.classList.contains('playing');
  function refresh(){
    const next=wantsSideways();
    if(next===turned)return;
    turned=next;
    document.documentElement.classList.toggle('sideways',turned);
    window.dispatchEvent(new Event('roomorientationchange'));
  }
  for(const q of [portrait,narrow,touch]){
    if(q.addEventListener)q.addEventListener('change',refresh);
    else q.addListener?.(refresh);
  }
  window.addEventListener('resize',refresh);
  function point(el,x,y){
    const b=el.getBoundingClientRect(),w=el.clientWidth,h=el.clientHeight;
    if(isSideways())return {x:(y-b.top)*w/(b.height||1),y:(b.right-x)*h/(b.width||1)};
    return {x:(x-b.left)*w/(b.width||1),y:(y-b.top)*h/(b.height||1)};
  }
  window.RoomScreen={portrait,wantsSideways,isSideways,point,refresh};
  refresh();
})();
