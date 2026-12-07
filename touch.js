/* Independent stick and camera pointers permit simultaneous move and look. */
window.PhoneJoystick=class {
  constructor(base,knob,canMove,onStart) {
    this.base=base;this.knob=knob;this.canMove=canMove;this.x=0;this.y=0;this.pointer=null;
    base.addEventListener('pointerdown',e=>{
      if(this.pointer!==null||e.button!==0||!canMove())return;
      e.preventDefault();this.pointer=e.pointerId;
      if(base.setPointerCapture){try{base.setPointerCapture(e.pointerId);}catch{}}
      onStart();this.shift(e);
    });
    base.addEventListener('pointermove',e=>{if(e.pointerId===this.pointer){e.preventDefault();if(canMove())this.shift(e);else this.reset();}});
    for(const t of ['pointerup','pointercancel','lostpointercapture'])base.addEventListener(t,e=>{if(e.pointerId===this.pointer)this.reset();});
    window.addEventListener('pointerup',e=>{if(e.pointerId===this.pointer)this.reset();});
    window.addEventListener('roomorientationchange',()=>this.reset());
  }
  shift(e){
    const p=window.RoomScreen.point(this.base,e.clientX,e.clientY),w=this.base.clientWidth,h=this.base.clientHeight,reach=w*.33||1;
    const dx=(p.x-w/2)/reach,dy=(p.y-h/2)/reach;
    const d=Math.hypot(dx,dy),strength=Math.min(1,Math.max(0,(d-.14)/.86));
    this.x=d?dx/d*strength:0;this.y=d?dy/d*strength:0;
    this.knob.style.setProperty('--stick-x',this.x*reach+'px');
    this.knob.style.setProperty('--stick-y',this.y*reach+'px');
    this.base.classList.toggle('held',true);
  }
  reset(){
    this.pointer=null;this.x=0;this.y=0;
    this.knob.style.setProperty('--stick-x','0px');this.knob.style.setProperty('--stick-y','0px');
    this.base.classList.toggle('held',false);
  }
};
