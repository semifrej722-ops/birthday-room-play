/* Same clues, album and ending, without WebGL. */
(function () {
  const spots={
    letter:['桌上的小纸条','✉',88,59],books:['成长相册','▤',33,44],clock:['挂钟','◷',68,43],drawer:['带锁的抽屉','◇',78,54],
    plant:['窗边花盆','✿',54,42],music:['旧唱片机','♫',35,56],cat:['打盹的小猫','♧',20,54],gift:['中央礼盒','♥',52.4,57.8],
    lamp:['灯','✦',4.2,46],window:['窗帘','◫',62.5,34],postcard:['藏着的明信片','✎',90,46.8]
  };
  window.LiteBirthdayRoom=class {
    constructor(canvas,config,onSelect){
      this.position={x:0,z:3.8};this.yaw=0;this.pitch=-.07;this.moving=false;
      this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.targets={};this.buttons={};this.active=false;
      const panel=document.createElement('div');panel.id='lite-room';panel.className='lite-room';
      panel.setAttribute('aria-label','小屋插画，可点击物件探索');
      this.stage=document.createElement('div');this.stage.className='lite-stage panoramic rendered-room';panel.append(this.stage);
      this.lights=document.createElement('div');this.lights.className='scene-lights';this.lights.setAttribute('aria-hidden','true');for(let i=0;i<5;i++)this.lights.append(document.createElement('i'));this.stage.append(this.lights);
      const curtains=document.createElement('div');curtains.className='lite-closed-curtains';curtains.setAttribute('aria-hidden','true');
      this.stage.prepend(curtains);
      if(window.BirthdayPortrait) {
        [1,2].forEach(index=>window.BirthdayPortrait.load(index).then(img=>{
          if(!img)return;
          img.className='wall-photo-patch '+(index===1?'day-frame':'night-frame');
          img.alt='墙上的生日相框';
          this.stage.prepend(img);
        }));
      }
      const ornaments=document.createElement('div');ornaments.className='panorama-ornaments';ornaments.setAttribute('aria-hidden','true');
      ornaments.innerHTML='<svg class="panorama-clock" viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#d7b47f" stroke="#b68950" stroke-width="3"/><circle cx="50" cy="50" r="43" fill="#dcbb85" stroke="#6e4b2c" stroke-width="1"/><path d="M50 10v7m0 66v7M10 50h7m66 0h7" stroke="#6e4b2c" stroke-width="2"/><path class="ph" d="M50 54V29" stroke="#4f352b" stroke-width="4" stroke-linecap="round"/><path class="pm" d="M50 56V19" stroke="#4f352b" stroke-width="2.5" stroke-linecap="round"/><path class="ps" d="M50 57V14" stroke="#aa4f39" stroke-width="1.3"/><circle cx="50" cy="50" r="3" fill="#6e4b2c"/></svg><svg class="panorama-cake" viewBox="0 0 152 158"><ellipse cx="77" cy="141" rx="66" ry="12" fill="#492916" opacity=".8"/><ellipse cx="75" cy="131" rx="65" ry="13" fill="#f0c383" stroke="#9a6232" stroke-width="3"/><path d="M18 87q58-21 116 0v35q-58 29-116 0z" fill="#c57e58" stroke="#8d522c" stroke-width="2"/><path d="M18 92q58 22 116 0v9q-58 20-116 0z" fill="#edb287"/><ellipse cx="76" cy="87" rx="58" ry="20" fill="#ffe3b6" stroke="#bf8955" stroke-width="3"/><circle cx="43" cy="85" r="4" fill="#a84e3d"/><circle cx="110" cy="85" r="4" fill="#a84e3d"/><path d="M76 84V60" stroke="#a56036" stroke-width="10" stroke-linecap="round"/><path d="M76 82V60" stroke="#e7c084" stroke-width="6" stroke-linecap="round"/><path class="panorama-flame" d="M77 34q-13 17-2 20q13-2 2-20z" fill="#ffe7a2" stroke="#ffa84c" stroke-width="2"/></svg>';
      this.stage.append(ornaments);this.handNodes=['.ph','.pm','.ps'].map(q=>ornaments.querySelector(q));
      for(const [id,[name,icon,x,y]] of Object.entries(spots)){
        this.targets[id]={id,name};
        const b=document.createElement('button');b.className='lite-spot';b.dataset.spot=id;
        b.style.setProperty('--px',x+'%');b.style.setProperty('--py',y+'%');
        b.setAttribute('aria-label',name);b.title=name;
        b.innerHTML='<span aria-hidden="true"></span><strong></strong>';
        b.firstChild.textContent=icon;b.lastChild.textContent=name;
        b.onclick=()=>{if(this.active)onSelect(this.targets[id]);};
        this.buttons[id]=b;this.stage.append(b);
      }
      canvas.after(panel);this.panel=panel;
      const evening=new Image();evening.src='assets/softtabby-room-night.webp';
    }
    free(){return true;} distance(){return 0;} stop(){} cancelPath(){} lookAt(){} nearby(){return null;}
    goTo(id,cb){if(!this.targets[id])return false;cb();return true;}
    setProgress(s){
      this.panel.classList.toggle('night',s.opened);this.panel.classList.toggle('curtains-closed',!!s.effects?.curtain);this.buttons.window.setAttribute('aria-pressed',String(!!s.effects?.curtain));this.panel.classList.toggle('lamp-on',!!s.effects?.lamp);
      this.panel.classList.toggle('wished',s.blown);this.panel.classList.toggle('cake-out',s.opened);
      [...this.lights.children].forEach((light,i)=>light.classList.toggle('lit',i<s.hearts.length));
      for(const [id,b] of Object.entries(this.buttons))b.classList.toggle('found',s.hearts.includes(id));
      this.buttons.gift.classList.toggle('ready',!s.blown);
      this.buttons.gift.lastChild.textContent=s.blown?'生日祝福':s.opened?'许愿吹蜡烛':'中央礼盒';
    }
    update(){}
    render(){
      const stamp=Math.floor(Date.now()/1000);if(stamp===this.lastClock)return;this.lastClock=stamp;
      const t=BirthdayClock.read();[t.hour,t.minute,t.second].forEach((a,i)=>this.handNodes[i].setAttribute('transform','rotate('+a+' 50 50)'));
    }
  };
})();
