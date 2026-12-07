(async function () {
  'use strict';
  if(window.BirthdayInvite && !await window.BirthdayInvite.open())return;
  const IDS=['letter','books','drawer','plant','music'];
  const keyFor=name=>'birthday-room.web.v1:'+name;
  const NOTES={'愿你有勇气':'勇气','愿你有闲暇':'闲暇','愿你有好奇心':'好奇心'};
  const options=new URLSearchParams(location.search);
  const host=(()=>{try{return options.get('embed')==='1'&&window.parent!==window?window.parent.GiftPlayback:null;}catch{return null;}})();
  const visit=typeof host?.readProgress==='function'&&typeof host?.writeProgress==='function'?host:null;
  const $=id=>document.getElementById(id);
  const element=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  class HouseGame {
    constructor(config){
      if(IDS.some(id=>!config.memories[id]))throw new Error('小屋的五份心意还没准备好。');
      this.config=config;this.storageKey=keyFor(config.name);if(!visit)this.migrateProgress();this.keys=new Set();this.started=false;this.modalOpen=false;this.busy=false;this.score=host?.score||new RoomScore();this.conflict=false;
      this.raw=this.readRaw();this.state=this.load(this.raw);const light=new URLSearchParams(location.search).get('mode')==='lite';const pick=target=>this.requestInspect(target.id);
      try{this.scene=light?new LiteBirthdayRoom($('room'),config,pick):new BirthdayRoom($('room'),config,pick);}
      catch{this.scene=new LiteBirthdayRoom($('room'),config,pick);}
      const lite=this.lite=this.scene instanceof LiteBirthdayRoom;
      document.documentElement.classList.toggle('lite',lite);
      const switchMode=()=>{this.stop();const url=new URL(location.href);if(lite)url.searchParams.delete('mode');else url.searchParams.set('mode','lite');location.href=url.href;};
      $('mode-button').hidden=false;$('mode-button').textContent=lite?'3D 版':'轻量版';$('mode-button').onclick=switchMode;
      $('mobile-route').hidden=lite;$('mobile-route').onclick=switchMode;
      if(!lite)$('room').addEventListener('webglcontextlost',e=>{e.preventDefault();switchMode();},{once:true});
      this.scene.setProgress(this.state);this.lastFrame=0;this.lastSave=0;this.wasMoving=false;
      $('invitation-title').textContent=config.title;$('invitation-subtitle').textContent=config.subtitle;$('invitation-copy').textContent=config.invitation;$('recipient').textContent=config.name;document.title='为你留了一盏灯 · 生日小屋';
      this.refreshTitle();this.bind();this.updateHud();this.loop(0);
      if(options.get('play')==='1')this.start();
    }
    fresh(){return {version:1,hearts:[],seen:[],opened:false,blown:false,wish:'',effects:{lamp:false,curtain:false,record:false},postcard:'',player:{x:0,z:3.8,yaw:0,pitch:-.07}};}
    migrateProgress(){
      if(this.config.name==='寿星')return;
      try{
        const migrated='birthday-room.web.v1:migrated';
        if(localStorage.getItem(migrated))return;
        const old=localStorage.getItem('birthday-room.web.v1');
        if(old&&!localStorage.getItem(this.storageKey))localStorage.setItem(this.storageKey,old);
        if(old)localStorage.setItem(migrated,'1');
      }catch{}
    }
    readRaw(){if(visit)return visit.readProgress();try{return localStorage.getItem(this.storageKey);}catch{return null;}}
    load(raw){const initial=this.fresh();try{const s=JSON.parse(raw);if(s?.version!==1||!Array.isArray(s.hearts))return initial;initial.hearts=IDS.filter(id=>s.hearts.includes(id));for(const id of Object.keys(initial.effects))initial.effects[id]=s.effects?.[id]===true;initial.postcard=typeof s.postcard==='string'&&Object.prototype.hasOwnProperty.call(NOTES,s.postcard)?s.postcard:'';initial.seen=['clock'].filter(id=>s.seen?.includes(id));initial.opened=s.opened===true;initial.blown=initial.opened&&s.blown===true;initial.wish=typeof s.wish==='string'?s.wish.slice(0,120):'';if(s.player&&['x','z','yaw','pitch'].every(k=>Number.isFinite(s.player[k]))){initial.player={x:Math.max(-5.6,Math.min(5.6,s.player.x)),z:Math.max(-4.1,Math.min(4.1,s.player.z)),yaw:s.player.yaw%(Math.PI*2),pitch:Math.max(-.62,Math.min(.55,s.player.pitch))};}return initial;}catch{return initial;}}
    refreshTitle(){const has=Boolean(this.raw)&&this.raw!=='null';$('continue-button').hidden=!has;$('restart-button').hidden=!has;$('start-button').hidden=has;}
    bind(){
      const enter=()=>{this.score.start();this.start();};
      $('start-button').onclick=enter;$('continue-button').onclick=enter;
      $('restart-button').onclick=()=>this.confirmRestart();
      $('home-button').onclick=async e=>{e.preventDefault();if(this.modalOpen)return;this.stick?.reset();this.keys.clear();this.scene.stop();if(this.started)await this.save();if(host){host.cover();return;}location.href='./index.html'+location.hash;};
      $('help-button').onclick=()=>this.guide();$('find-spot').onclick=()=>this.guide();$('album-button').onclick=()=>this.album();
      $('sound-button').onclick=()=>this.toggleSound();
      const unsubscribe=this.score.subscribe(on=>{$('sound-button').setAttribute('aria-pressed',String(on));$('sound-button').textContent=on?'♫ 关闭音乐':'♫ 打开音乐';});
      window.addEventListener('pagehide',unsubscribe,{once:true});$('interact-button').onclick=()=>{const t=this.scene.nearby();if(t)this.requestInspect(t.id);else if(this.isPhone())this.guide();};
      $('modal-close').onclick=()=>this.closeModal();
      $('first-letter').onclick=()=>this.requestInspect('letter');
      document.addEventListener('keydown',e=>this.onKey(e));
      document.addEventListener('keyup',e=>this.keys.delete(e.code));
      window.addEventListener('blur',()=>this.stop());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();});
      this.stick=window.PhoneJoystick?new PhoneJoystick($('joystick'),$('stick-knob'),()=>this.started&&!this.modalOpen&&!this.revealing&&!this.lite,()=>this.scene.cancelPath()):null;
      if(!visit)window.addEventListener('storage',e=>{if(e.key===this.storageKey&&!this.started&&!this.modalOpen){this.raw=this.readRaw();this.state=this.load(this.raw);this.refreshTitle();this.updateHud();}});
    }
    isPhone(){return matchMedia('(max-width: 750px), (pointer: coarse) and (max-width: 1100px)').matches;}
    start(){
      this.raw=this.readRaw();this.state=this.load(this.raw);this.conflict=false;this.started=true;this.entryHint=true;this.score.setPhase('room');
      const p=this.fresh().player; // Enter from the doorway; keep this visit's moments when changing mode.
      this.scene.position={x:p.x,z:p.z};this.scene.yaw=p.yaw;this.scene.pitch=p.pitch;this.scene.setProgress(this.state);
      $('invitation').hidden=true;$('play-ui').hidden=false;this.scene.active=true;document.documentElement.classList.toggle('playing',true);this.updateHud();$('room').focus({preventScroll:true});
      if(this.lite)this.toast('慢慢走走，今晚为你留了一盏灯。');
      else if(this.isPhone()){
        if(!this.seenTouchTip){this.seenTouchTip=true;$('touch-tip').hidden=false;setTimeout(()=>$('touch-tip').hidden=true,4500);}
        if(!this.raw)this.toast('慢慢走走，今晚为你留了一盏灯。');
      }else this.toast('拖动看四周，点击家具就能走近。');
    }
    async home(){if(this.modalOpen)return;this.stop();if(this.started)await this.save();this.started=false;document.documentElement.classList.toggle('playing',false);this.scene.active=false;$('invitation').hidden=false;$('play-ui').hidden=true;this.refreshTitle();}
    stop(){this.stick?.reset();this.keys.clear();this.scene.stop();if(this.started&&!this.conflict)this.save();}
    save({restart=false}={}){
      const key=this.storageKey;
      this.state.player={...this.scene.position,yaw:this.scene.yaw,pitch:this.scene.pitch};
      if(visit){
        this.raw=JSON.stringify(this.state);visit.writeProgress(this.raw);
        return Promise.resolve(true);
      }
      try{
        const latest=localStorage.getItem(key);
        if(!restart&&latest&&latest!==this.raw){
          const other=this.load(latest), here=this.state;
          here.hearts=IDS.filter(id=>here.hearts.includes(id)||other.hearts.includes(id));
          here.seen=[...new Set([...here.seen,...other.seen])];
          here.opened=here.opened||other.opened;
          if(!here.blown&&other.blown){here.blown=true;here.wish=other.wish;}
          if(!here.postcard)here.postcard=other.postcard;
          this.scene.setProgress(here);this.updateHud();
        }
        const raw=JSON.stringify(this.state);
        if(raw!==latest)localStorage.setItem(key,raw);
        this.raw=raw;
      }catch{
        if(!this.storageWarning){this.storageWarning=true;this.toast('这次可以继续玩，但浏览器暂时存不了进度。');}
      }
      return Promise.resolve(true);
    }
    async confirmRestart(){this.modal('重新开始这次旅程？','这会清空探索进度、明信片和愿望。','↻');this.action('重新开始',async()=>{this.state=this.fresh();this.scene.position={x:0,z:3.8};this.scene.yaw=0;this.scene.pitch=-.07;if(await this.save({restart:true})){this.closeModal();this.start();}});this.action('继续当前旅程',()=>this.closeModal(),false);}
    onKey(e){
      if(this.revealing)return;
      if(this.modalOpen){if(e.code==='Escape'&&!this.conflict){e.preventDefault();this.closeModal();}if(e.code==='Tab'){const controls=[...$('modal').querySelectorAll('button:not(:disabled),input,textarea')].filter(b=>!b.hidden);const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}return;}
      if(!this.started)return;if(e.target.closest('button,input,textarea,a'))return;
      if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();this.scene.cancelPath();this.keys.add(e.code);}
      if(e.code==='KeyE'&&!e.repeat){e.preventDefault();const t=this.scene.nearby();if(t)this.requestInspect(t.id);else this.toast('靠近一件家具，再看看它的小秘密。');}
    }
    modal(title,body,icon='✦',eyebrow='小屋里的一个秘密'){
      this.score.setPhase('read');this.clockStop?.();this.clockStop=null;this.entryHint=false;$('first-letter').hidden=true;this.stick?.reset();this.keys.clear();this.scene.stop();this.scene.active=false;this.modalOpen=true;$('touch-tip').hidden=true;
      $('modal').classList.remove('birthday-letter','reading-note','pet-dialog','candle-dialog','growth-dialog');$('modal-title').textContent=title;$('modal-icon').textContent=icon;$('modal-eyebrow').textContent=eyebrow;
      $('modal-body').replaceChildren();$('modal-actions').replaceChildren();$('modal-feedback').textContent='';$('modal-close').hidden=false;
      if(body)$('modal-body').append(element('p',body));
      $('modal-backdrop').hidden=false;$('ui').inert=true;$('topbar').inert=true;$('world').inert=true;
      $('modal').scrollTop=0;$('modal').focus({preventScroll:true});
    }
    action(label,fn,primary=true){const b=element('button',label,primary?'primary':'');b.type='button';b.onclick=fn;$('modal-actions').append(b);return b;}
    closeModal(){if(this.conflict||this.revealing)return;this.score.setPhase('room');this.clockStop?.();this.clockStop=null;this.modalOpen=false;$('modal-backdrop').hidden=true;$('ui').inert=false;$('topbar').inert=false;$('world').inert=false;this.scene.active=this.started;if(this.started)$('room').focus({preventScroll:true});}
    swipe(button,fn,threshold){
      let start=null;
      button.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;start=[e.pointerId,e.clientX,e.clientY];button.setPointerCapture?.(e.pointerId);};
      button.onpointercancel=()=>{start=null;};
      button.onpointerup=e=>{const a=start;start=null;if(a?.[0]===e.pointerId&&Math.hypot(e.clientX-a[1],e.clientY-a[2])>=threshold)fn();};
    }
    toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>$('toast').hidden=true,3600);}
    requestInspect(id){
      if(!this.started||this.modalOpen||this.busy)return;const t=this.scene.targets[id];if(!t)return;
      if(this.scene.distance(t)>3.15){if(this.scene.goTo(id,()=>this.inspect(id)))this.toast(`正在走近${t.name}……你也可以随时停下来。`);else this.toast('这条路被家具挡住了，换个方向靠近看看。');return;}
      this.scene.lookAt(t);this.inspect(id);
    }
    inspect(id){
      if(this.modalOpen||this.busy||!this.started)return;
      if(id==='lamp'){this.effect('lamp',true);return;}
      if(id==='window'){this.effect('curtain',true);return;}
      if(id==='postcard'){this.postcard();return;}
      if(id==='music'){this.record();return;}
      if(id==='letter'){
        this.modal('桌上的小纸条','', '✉','进屋随便坐坐');
        $('modal').classList.add('reading-note');
        for(const line of this.config.letter)$('modal-body').append(element('p',this.personalize(line)));
        this.action('收好，继续逛',()=>{
          this.closeModal();
          if(!this.state.hearts.includes('letter')){
            this.state.hearts.push('letter');this.scene.setProgress(this.state);this.updateHud();
            void this.save();this.score.bell(this.state.hearts.length);
          }
        });
        return;
      }
      if(id==='books'){this.books();return;}
      if(this.state.hearts.includes(id)){this.memory(id);return;}
      if(id==='clock'){
        if(!this.state.seen.includes('clock')){this.state.seen.push('clock');this.save();}
        this.modal('挂钟在走','和你手机上是同一个时间。钟底下压着一张只写了生日的便签。','◷','墙上的挂钟');
        const digits=element('p',undefined,'live-clock');digits.setAttribute('aria-label','当前本地时间');$('modal-body').prepend(digits);this.clockStop=BirthdayClock.bind(digits);
        $('modal-body').append(element('p','小便签 · '+BirthdayClock.birthdayLabel,'subtle'));
        this.action('收好生日便签',()=>this.closeModal());
      }else if(id==='drawer')this.drawer();
      else if(id==='plant'){
        const water=this.state.hearts.includes('drawer');
        this.modal('窗边那朵还没开的花',water?'你找到了小水壶。给它一点水吧。':'手边没有水壶，但窗台有半杯水。也可以用它浇花。','♧');
        this.action(water?'用水壶浇花':'用窗台的水浇花',()=>this.award('plant'));
      }else if(id==='cat'){
        this.modal('沙发上的橘猫','', '⌁','嘘，它在打盹');
        $('modal').classList.add('pet-dialog');
        const pet=element('button',undefined,'pet-photo');pet.type='button';pet.setAttribute('aria-label','抚摸照片上的小猫');
        const eyes=element('span',undefined,'cat-reaction');eyes.setAttribute('aria-hidden','true');pet.append(eyes);$('modal-body').append(pet);
        const line=element('p','轻点或摸一下小猫。','pet-feedback');line.setAttribute('aria-live','polite');$('modal-body').append(line);
        let settle,reacting=false;
        const touch=()=>{if(reacting)return;reacting=true;pet.classList.add('petted');this.scene.petCat?.();this.score.textureSound?.('purr');
          line.textContent='它动了动耳朵，眯着眼看了你一下。';clearTimeout(settle);
          settle=setTimeout(()=>{reacting=false;pet.classList.remove('petted');if(pet.isConnected)line.textContent='又把头枕回前爪上了。';},1650);};
        const stroke=()=>{if(pet.classList.contains('model-view')){pet.classList.remove('model-view');detail.textContent='看沙发近景';}touch();};
        pet.onclick=stroke;this.swipe(pet,stroke,20);
        this.action('轻轻摸摸它',()=>{pet.classList.remove('model-view');detail.textContent='看沙发近景';touch();});
        const detail=this.action('看沙发近景',()=>{
          const on=pet.classList.toggle('model-view');detail.textContent=on?'返回摸猫':'看沙发近景';
          line.textContent=on?'这是沙发上这只橘猫的屋内近景。':'轻点或摸一下小猫。';
        },false);
        this.action('回小屋',()=>this.closeModal(),false);
      }else if(id==='gift')this.gift();
    }
    effect(id,tell=false){
      this.state.effects[id]=!this.state.effects[id];
      this.scene.setProgress(this.state);this.save();
      if(tell){
        const words={lamp:['屋里暗了一点。','落地灯亮了，沙发那边暖起来了。'],curtain:['窗帘拉开了。','窗帘合上了，屋里还亮着暖灯。']};
        this.toast(words[id][this.state.effects[id]?1:0]);this.score.phrase([67],[0],.035,.69);
      }
    }
    record(){
      const has=this.state.hearts.includes('music'),playing=this.state.effects.record;
      this.modal('留给你的一首慢歌',playing?'唱片正转着。关掉弹窗，它也会继续转。':'转盘上留着一张唱片。放上唱针，就能让它转起来。','♫');
      this.action(playing?'抬起唱针':'放下唱针',()=>{
        this.effect('record');this.closeModal();this.toast(playing?'唱片慢慢停下来了。':'唱片转起来了。');if(!playing)this.score.phrase([64,67,72],[0,.27,.62],.076,1.6);
      });
      this.action(has?'重看这份心意':'看看唱片套上的字',()=>has?this.memory('music'):this.award('music'),false);
    }
    postcard(){
      const current=this.state.postcard;
      this.modal('给未来的你寄一张明信片',current?'已经写在卡片上：'+current+'。你也可以换一句。':'在三句话里，挑一句留给未来的自己。它会跟着最后的生日信一起出现。','✎','挂在墙上 · 不计入通关');
      for(const line of Object.keys(NOTES)){
        this.action(line,async()=>{
          this.state.postcard=line;const ok=await this.save();if(!ok)return;
          this.closeModal();this.toast('这句话已经写进明信片。');this.chime();
        },line===current);
      }
    }
    books(){
      const collected=this.state.hearts.includes('books');
      this.modal(this.config.name==='寿星'?'从 0 到 20 岁':this.config.name+'的 0 到 20 岁','', '❧','书架上的成长相册');
      $('modal').classList.add('growth-dialog');
      this.growthAlbum ||= new BirthdayGrowthAlbum(this.config.name);
      $('modal-body').append(this.growthAlbum.show());
      this.action(collected?'重看书里夹着的话':'读书里夹着的便签',()=>collected?this.memory('books'):this.award('books'));
      this.action('回小屋',()=>this.closeModal(),false);
    }
    drawer(){
      this.modal('只认生日的木抽屉',BirthdayClock.drawerHint,'◇');
      const form=element('form');form.id='drawer-form';const input=element('input',undefined,'code-input');input.id='drawer-code';input.inputMode='numeric';input.maxLength=4;input.autocomplete='off';input.placeholder='· · · ·';input.setAttribute('aria-label','四位抽屉密码');form.append(input);$('modal-body').append(form);
      if(this.state.seen.includes('clock'))$('modal-body').append(element('p','你收好的生日便签：'+BirthdayClock.birthdayLabel,'subtle'));
      else this.action('去看看挂钟',()=>{this.closeModal();if(!this.scene.goTo('clock',()=>this.inspect('clock')))this.toast('可以在小屋地图里找挂钟。');},false);
      const unlock=()=>{if(!BirthdayClock.matches(input.value)){$('modal-feedback').textContent='还没有打开。'+BirthdayClock.drawerHint;input.setAttribute('aria-invalid','true');return;}this.award('drawer');};form.onsubmit=e=>{e.preventDefault();unlock();};this.action('试着打开',unlock);
    }
    async award(id){
      if(this.busy||this.state.hearts.includes(id))return;this.busy=true;this.state.hearts.push(id);
      const saved=await this.save();this.busy=false;if(!saved)return;
      this.scene.setProgress(this.state);this.updateHud();this.score.bell(this.state.hearts.length);
      if((id==='plant'||id==='drawer')&&!this.lite){this.closeModal();this.busy=true;this.toast(id==='plant'?'窗边的小花开了。':'木抽屉被拉开了。');await new Promise(r=>setTimeout(r,this.scene.reducedMotion?80:930));this.busy=false;if(this.started&&!this.modalOpen)this.memory(id);}
      else this.memory(id);
    }
    memory(id){
      const m=this.config.memories[id];this.modal(m.title,'',m.icon,'一份被你找到的心意');
      if(m.photo){const img=element('img',undefined,'memory-photo');img.src=m.photo;img.alt=m.caption;$('modal-body').append(img);}
      $('modal-body').append(element('p',m.text));if(m.caption)$('modal-body').append(element('p',m.caption,'photo-caption'));
      const found={books:'相册一直在书架上，想翻哪一页都可以。',drawer:'抽屉里的小水壶可以拿去窗边。',plant:'回来时，它还会开着。',music:'唱片留在转盘上了。'}[id];
      if(found)$('modal-body').append(element('p',found,'subtle'));
      this.action('收好这份心意 ✓',()=>this.closeModal());
    }
    gift(){
      if(this.state.blown){this.modal('礼物还在这里','可以重读生日信，也可以再吹一次蜡烛。已经发现的彩蛋不会清空。','✧');this.action('读生日信',()=>this.finishLetter());this.action('再吹一次蜡烛',()=>this.wish(true),false);return;}
      if(!this.state.opened){this.modal('这是给你的礼物','不用找齐彩蛋。想拆就现在拆，读完生日信也可以回来逛。','♥');this.action('打开生日礼盒',()=>this.openGift());this.action('再逛一会儿',()=>this.closeModal(),false);}else this.wish();
    }
    async openGift(){
      if(this.busy)return;this.busy=true;this.state.opened=true;
      if(!await this.save()){this.busy=false;return;}
      this.closeModal();this.revealing=true;this.scene.active=false;this.scene.setProgress(this.state);this.updateHud();this.chime();
      $('ui').inert=true;$('topbar').inert=true;$('world').inert=true;
      this.toast('最后一份惊喜，正在为你打开……');
      await new Promise(resolve=>setTimeout(resolve,this.scene.reducedMotion?50:1500));
      if(this.conflict)return;
      this.revealing=false;this.busy=false;this.wish();
    }
    wish(replay=false){
      this.modal('闭上眼睛，许一个愿望','', '✧','属于你的生日时刻');this.score.setPhase('candle');
      $('modal').classList.add('candle-dialog');
      const stage=element('button',undefined,'wish-candle-stage');stage.type='button';stage.setAttribute('aria-label','轻扫或轻点蜡烛');
      for(const cl of ['wish-candle-flame','wish-candle-smoke']){const d=element('span',undefined,cl);d.setAttribute('aria-hidden','true');stage.append(d);}
      const cue=element('p','许好愿，在火苗上轻扫一下，也可以点下面的按钮。','candle-feedback');cue.setAttribute('aria-live','polite');
      $('modal-body').append(stage,cue);
      const input=element('textarea',undefined,'wish-input');input.id='birthday-wish';input.maxLength=120;input.placeholder='写个小愿望（可留空）';input.value=this.state.wish;input.setAttribute('aria-label','生日愿望');$('modal-body').append(input);
      const blow=async()=>{
        if(this.busy||(this.state.blown&&!replay))return;this.busy=true;this.revealing=true;
        stage.classList.add('blowing');stage.disabled=true;button.disabled=true;$('modal-close').disabled=true;input.readOnly=true;
        this.score.setPhase('hush');this.score.textureSound?.('air');cue.textContent='火苗灭了，愿望收好了。';
        this.state.wish=input.value.trim().slice(0,120);this.state.blown=true;
        const saved=await this.save();this.scene.setProgress(this.state);
        await new Promise(r=>setTimeout(r,this.scene.reducedMotion?180:1050));
        $('modal-close').disabled=false;this.revealing=false;this.closeModal();this.busy=false;
        if(saved)this.finishLetter();
      };
      const button=this.action('许好愿了，吹灭蜡烛',blow);stage.onclick=blow;this.swipe(stage,blow,23);
    }
    finishLetter(){
      const handoff=this.storageKey+':ending',data=JSON.stringify(this.state);
      if(visit){visit.writeProgress(data);if(host.ending())return;}
      let available=false;
      try{sessionStorage.setItem(handoff,data);available=sessionStorage.getItem(handoff)===data;}catch{}
      if(!available){try{const progress=JSON.parse(this.readRaw()||'null');available=progress?.blown===true;}catch{}}
      if(available){this.scene.active=false;if(host?.ending())return;location.href='./index.html?ending=room&v=music'+location.hash;return;}
      this.finale();
    }
    finale(){
      this.modal(this.personalize(this.config.finale.title),'','♥','送给二十岁的你');
      $('modal').classList.toggle('birthday-letter',true);
      for(const line of this.config.finale.lines)$('modal-body').append(element('p',this.personalize(line)));
      $('modal-body').append(element('p',this.config.signature,'photo-caption'));
      const grid=element('div',undefined,'finale-grid');for(const id of IDS){const m=this.config.memories[id];if(m.photo){const img=element('img');img.src=m.photo;img.alt=m.caption;grid.append(img);}}$('modal-body').append(grid);
      $('modal-body').append(element('p',this.config.finale.gift,'subtle'));
      if(this.state.postcard)$('modal-body').append(element('p','你留给未来的一句：'+this.state.postcard,'keepsake'));
      if(this.state.wish)$('modal-body').append(element('p','你的愿望：'+this.state.wish));
      this.action('再在小屋里待一会儿',()=>this.closeModal());this.updateHud();
    }
    personalize(text){return text.split('{name}').join(this.config.name);}
    album(){this.modal('把心意，收藏成一本书','每一页，都有一段属于你的时光。','▤','你的心意手帐');const grid=element('div',undefined,'album-grid');for(const id of IDS){const m=this.config.memories[id],found=this.state.hearts.includes(id),b=element('button',undefined,'album-entry');b.disabled=!found;b.append(element('span',found?m.icon:'·'));b.append(element('div',found?m.title:'还在小屋里等你'));b.onclick=()=>this.memory(id);grid.append(b);}$('modal-body').append(grid);this.action('合上手帐',()=>this.closeModal());}
    guide(){
      this.modal('小屋线索地图',this.isPhone()?'左手移动，右手滑动看四周。点击下面的地点，就能直接走过去。':'WASD 行走，拖动看四周，也可以点选地点自动走近。','⌂','地图可选，发现的顺序由你决定');
      const grid=element('div',undefined,'guide-grid');for(const [id,t]of Object.entries(this.scene.targets)){const b=element('button',t.name);b.dataset.go=id;if(this.state.hearts.includes(id))b.textContent='✓ '+t.name;b.disabled=!this.started;b.onclick=()=>{this.closeModal();if(this.scene.goTo(id,()=>this.inspect(id)))this.toast('正在走近'+t.name+'……');else this.toast('先移开一点，再试着走近。');};grid.append(b);}$('modal-body').append(grid);this.action('继续自己走',()=>this.closeModal());if(visit)this.action('从信封重新开始',()=>{this.modal('从信封重新开始？','这次找到的彩蛋、许下的愿望和房间状态会重置。成长相册里的照片和备注不会变。','↻');this.action('重新开始',()=>{this.closeModal();host.restart();});this.action('接着逛',()=>this.closeModal(),false);},false);if(!this.lite)this.action('切换轻量模式',async()=>{if(this.started)await this.save();const url=new URL(location.href);url.searchParams.set('mode','lite');location.href=url.href;},false);
    }
    updateHud(){
      $('first-letter').hidden=!this.started||!this.entryHint||!!this.state.hearts.length;
      document.querySelector('.weather').textContent=this.state.opened?'☾ 今夜 · 有一盏灯为你亮着':'☀ 午后 · 一切都刚刚好';
      $('hearts').replaceChildren(...IDS.map(id=>element('span','♥',this.state.hearts.includes(id)?'found':'')));
      $('progress-text').textContent=this.state.blown?'愿望已许下，故事还在继续':`找到 ${this.state.hearts.length} / 5 份心意`;$('album-count').textContent=this.state.hearts.length;
      const inventory=[];if(this.state.hearts.includes('books'))inventory.push('♫ 旧唱片');if(this.state.hearts.includes('drawer'))inventory.push('♧ 小水壶');if(this.state.postcard)inventory.push('✎ 自选明信片');$('inventory').replaceChildren(...inventory.map(s=>element('span',s)));
      $('ambient-line').textContent=this.state.blown?'愿望已经收好，小屋的灯会陪着你。':this.state.opened?'今夜的烛光，只为你亮起。':'随便逛逛吧，礼盒在桌上等你。';
    }
    async toggleSound(){const on=await this.score.toggle();if(!on&&this.score.ctx?.state!=='running')this.toast('可再点一次音乐按钮。不开声音也能继续。');}
    chime(){this.score.phrase([69,76,74],[0,.17,.38],.069,1.25);}
    loop(time){
      const dt=Math.min(.08,Math.max(0,(time-this.lastFrame)/1000));if(time-this.lastFrame>=30||!this.lastFrame){this.lastFrame=time;if(!document.hidden){this.scene.update(dt,this.keys,this.stick);this.scene.render(time);if(this.started&&!this.modalOpen){if(!this.nearAt||time-this.nearAt>=115){this.nearNow=this.scene.nearby();this.nearAt=time;}const near=this.nearNow;$('interact-button').hidden=this.lite||(!near&&!this.isPhone());$('interact-button').textContent=near?'查看'+near.name:'看一看';const moving=this.scene.moving;if(moving&&this.entryHint){this.entryHint=false;$('first-letter').hidden=true;}if((moving&&time-this.lastSave>750)||(!moving&&this.wasMoving)){this.lastSave=time;this.save();}this.wasMoving=moving;}}}requestAnimationFrame(t=>this.loop(t));
    }
  }
  try{window.houseGame=new HouseGame(window.BirthdayInvite?.brother&&window.BrotherCopy?window.BrotherCopy.forRoom(window.HOUSE_CONTENT):window.HOUSE_CONTENT);host?.ready();}catch(error){host?.ready();$('fatal').hidden=false;if($('illustrated-retry'))$('illustrated-retry').onclick=()=>{if(host){host.alternate();return;}location.href='./index.html?view=illustrated'+location.hash;};$('fatal-message').textContent=error.message.includes('WebGL')?'加载未完成，请刷新网页再试一次。':error.message;console.error(error);}
})();
