(async function(){
  'use strict';
  if(window.BirthdayInvite && !await window.BirthdayInvite.open())return;
  const brother=window.BirthdayInvite?.brother?window.BrotherCopy:null;
  const by=id=>document.getElementById(id);
  const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==null&&txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
  const seenName=(window.BirthdayClock.invitation().get('to')||'').trim();
  const name=/^[\p{L}\p{M}· ]{1,24}$/u.test(seenName)?seenName:'寿星';
  const params=new URLSearchParams(location.search),roomKey='birthday-room.web.v1:'+name;
  const score=new RoomScore();
  const shell=by('gift-app'),stage=by('gift-room-frame');let roomTimer=0;
  let visitProgress=null, acceptingProgress=false;
  function savedRoomEnding(fromRoom=false){
    if(!fromRoom&&params.get('ending')!=='room')return null;
    try{
      // The embedded room can only read the current visit. The separate room
      // may still hand off its final letter via its existing standalone route.
      let raw=fromRoom?visitProgress:null;
      if(!fromRoom){
        try{raw=sessionStorage.getItem(roomKey+':ending');}catch{}
        if(!raw)try{raw=localStorage.getItem(roomKey);}catch{}
      }
      const state=JSON.parse(raw||'null');
      if(!state?.blown||!state.opened||!Array.isArray(state.hearts))return null;
      return {postcard:typeof state.postcard==='string'&&['愿你有勇气','愿你有闲暇','愿你有好奇心'].includes(state.postcard)?state.postcard:'',wish:typeof state.wish==='string'?state.wish.slice(0,120):''};
    }catch{return null;}
  }
  let roomEnding=savedRoomEnding(),letterRead=false;
  const notes={
    letter:['信封','被惦记','今天你不用表现得特别好，也值得有人为你留一盏灯。'],
    books:['四季书','慢一点','希望二十岁的你，忙的时候也能留意窗外，看看一棵树是怎样悄悄换了颜色。'],
    drawer:['抽屉','你的时刻','别人的钟不必是你的钟。慢一点、早一点，都不妨碍你走到自己的地方。'],
    plant:['窗边的花','按自己的季节','窗边那盆花开得很慢。慢到能看清每一片花瓣，不耽误它好看。'],
    music:['旧唱片','把今天留住','喜欢的歌听完了，可以再放一遍。喜欢的事，也不必急着给它一个理由。']
  };
  if(brother){
    for(const [id,[title,text]] of Object.entries(brother.memories))notes[id]=[notes[id][0],title,text];
    by('cover-title').textContent=brother.coverTitle;
    by('cover-caption').textContent=brother.coverCaption;
    document.querySelectorAll('#ending-letter > p:not([id]):not(.sign)').forEach((p,i)=>{p.textContent=brother.letter[i];});
    const sign=document.querySelector('#ending-letter .sign');
    sign.replaceChildren(node('small',brother.signature));
  }
  const ids=Object.keys(notes);
  const spots=[
    ['letter','桌上的小纸条',13,75,'✉'],['books','四季书架',17,32,'Ⅱ'],['clock','墙上的钟',85,21,'◷'],
    ['drawer','带锁的抽屉',88,67,'◇'],['plant','窗边的花',66,42,'✿'],['music','旧唱片机',83,46,'♪'],
    ['cat','熟睡的橘猫',22,58,'⌁'],['gift','中央礼盒',53,77,'✧']
  ];
  let state={collected:[],finished:false},lastFocus=null,opening=false,sound=false,audio=null,clockStop=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,motion?0:ms));
  const buttons=new Map();
  by('dedication').textContent=name==='寿星'?'致今天的寿星':'致 '+name;
  by('old-room').href='room-3d.html?v=brother'+location.hash;
  function page(id){for(const x of ['cover','room-screen','ending'])by(x).hidden=x!==id;window.scrollTo(0,0);}
  function detachRoom(){
    acceptingProgress=false;clearTimeout(roomTimer);by('room-loading').hidden=true;stage.hidden=true;stage.removeAttribute('src');shell.hidden=false;document.body.classList.remove('in-gift-room');
  }
  function walkIn(){
    acceptingProgress=true;stage.src='./room-3d.html?play=1&embed=1&v=brother'+location.hash;
    by('room-loading').hidden=false;by('room-direct').hidden=true;
    by('room-direct').href='./room-3d.html?v=brother'+location.hash;
    clearTimeout(roomTimer);roomTimer=setTimeout(()=>{by('room-direct').hidden=false;},6500);
    shell.hidden=true;stage.hidden=false;document.body.classList.add('in-gift-room');score.setPhase('room');opening=false;
  }
  window.GiftPlayback={
    score,
    readProgress(){return visitProgress;},
    writeProgress(raw){if(acceptingProgress)visitProgress=raw;},
    restart(){
      // Detach first: any last save from the old frame belongs to that visit.
      window.GiftPlayback.cover();
      visitProgress=null;roomEnding=null;letterRead=false;
      state={collected:[],finished:false};by('blow').disabled=false;refresh();
    },
    ready(){clearTimeout(roomTimer);by('room-loading').hidden=true;},
    cover(){detachRoom();page('cover');opening=false;score.stop();score.rewind();score.setPhase('opening');by('open-gift-page').focus({preventScroll:true});},
    ending(){const prepared=savedRoomEnding(true);if(!prepared)return false;roomEnding=prepared;detachRoom();end(true);return true;},
    alternate(){detachRoom();page('room-screen');refresh();}
  };
  score.subscribe(on=>{for(const id of ['letter-audio','rotate-audio']){const b=by(id);b.textContent=on?'♫ 关闭音乐':'♫ 打开音乐';b.setAttribute('aria-pressed',String(on));}});
  by('rotate-audio').onclick=()=>score.toggle();
  by('letter-audio').onclick=()=>score.toggle();
  function announce(text){by('announce').textContent=text;}
  function shut(){
    clockStop?.();clockStop=null;
    by('shade').hidden=true;by('gift-app').inert=false;document.body.style.overflow='';
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
  }
  function modal(title,copy,label='小屋里的心意'){
    clockStop?.();clockStop=null;
    if(by('shade').hidden)lastFocus=document.activeElement;
    by('shade').hidden=false;by('gift-app').inert=true;document.body.style.overflow='hidden';
    by('sheet-title').textContent=title;by('sheet-kicker').textContent=label;by('sheet-body').replaceChildren();
    by('sheet-feedback').textContent='';by('sheet-actions').replaceChildren();
    if(copy)by('sheet-body').append(node('p',copy));by('sheet').scrollTop=0;by('sheet').focus({preventScroll:true});
  }
  function action(text,fn){
    const b=node('button',text,'gold-button');b.type='button';b.onclick=fn;by('sheet-actions').append(b);return b;
  }
  function tone(seq){
    if(!sound||!audio)return;
    try{const t=audio.currentTime;
      seq.forEach((freq,i)=>{const o=audio.createOscillator(),g=audio.createGain(),at=t+i*.13;
        o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.025,at+.035);g.gain.exponentialRampToValueAtTime(.001,at+.5);o.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+.52);});
    }catch{}
  }
  function refresh(){
    const n=state.collected.length;by('room-count').textContent='已找到 '+n+' / 5';
    by('progress-dots').replaceChildren(...ids.map((_,i)=>node('i',null,i<n?'filled':'')));
    for(const [id,b] of buttons){const has=state.collected.includes(id);b.classList.toggle('done',has);b.classList.toggle('ready',id==='gift'&&n===5);if(has)b.firstChild.textContent='✓';}
    by('first-hint').textContent='礼盒随时可以拆，也可以先四处看看';
    by('find-clue').textContent=n===5?'去打开礼盒':'找下一条线索';
  }
  function card(id,earned=false){
    const [prop,title,text]=notes[id];modal(title,text,earned?'找到了一份心意':'心意册 · '+prop);
    action(earned?'把它留在心意册里':'合上这页',shut);
  }
  function earn(id){
    if(!state.collected.includes(id))state.collected.push(id);
    refresh();tone([523,659,784]);announce('已找到 '+state.collected.length+' 份心意');card(id,true);
  }
  function openSpot(id){
    tone([392]);
    if(state.collected.includes(id)){card(id);return;}
    if(id==='letter'){
      modal(brother?'兄弟，生日快乐！':'亲爱的 '+name,brother?brother.entrance[1]:'欢迎来到你的二十岁。房间里有五样东西，想分别对你说一句话。第一句，先藏在这封信里。','第一封信');
      action('把这封信收好',()=>earn(id));
    }else if(id==='books'){
      modal('把四季放回书架','书签上写着：从春天开始，顺着四季读完。','书架上的小谜题');
      const choices=node('div',null,'choices'),correct=['春','夏','秋','冬'];let i=0;
      const all=['秋','春','冬','夏'].map(x=>{
        const b=node('button',x);b.type='button';b.onclick=()=>{
          if(x!==correct[i]){i=0;for(const item of all)item.disabled=false;by('sheet-feedback').textContent='从春天重新排一次。';return;}
          b.disabled=true;i++;tone([440+i*35]);by('sheet-feedback').textContent='已放好：'+correct.slice(0,i).join('、');if(i===4)earn(id);
        };return b;
      });choices.append(...all);by('sheet-body').append(choices);
    }else if(id==='clock'){
      modal('挂钟在走','和你手机上是同一个时间。钟下的小便签写着：'+BirthdayClock.birthdayLabel+'。','墙上的挂钟');
      const digits=node('div',null,'clock');by('sheet-body').prepend(digits);clockStop=BirthdayClock.bind(digits);action('去打开抽屉',()=>openSpot('drawer'));
    }else if(id==='drawer'){
      modal('只认生日的木抽屉',BirthdayClock.drawerHint,'带锁的抽屉');
      const form=node('form'),input=node('input',null,'code-input');input.type='text';input.inputMode='numeric';input.maxLength=4;input.autocomplete='off';input.placeholder='四位数字';input.setAttribute('aria-label','四位密码');form.append(input);by('sheet-body').append(form);
      const unlock=()=>{if(!BirthdayClock.matches(input.value)){by('sheet-feedback').textContent='还差一点。想想寿星的生日，不用输入年份。';return;}earn(id);};
      form.onsubmit=e=>{e.preventDefault();unlock();};action('试着打开',unlock);action('看看钟下的生日便签',()=>openSpot('clock'));
    }else if(id==='plant'){
      modal('给小花一点水','窗边留了一小壶水。浇一点就好，看看会有什么变化。','窗边的秘密');
      const b=node('button','给小花浇水','bloom');b.type='button';b.onclick=async()=>{b.disabled=true;b.textContent='花苞正在打开…';await wait(400);if(!by('shade').hidden&&b.isConnected)earn(id);};by('sheet-body').append(b);
    }else if(id==='music'){
      modal('有一首歌留给今晚','唱片上没有歌名。你可以打开声音，或安静地让它转一圈。','旧唱片机');
      action('放上唱片',()=>earn(id));
    }else if(id==='cat'){
      modal('别叫醒它','这只橘猫把你要走的路瞧了一眼，又把眼睛闭上了。它不是谜题，只是想陪你一会儿。','小屋里的彩蛋');action('轻轻摸一下',()=>{tone([262,294]);shut();});
    }else if(id==='gift'){
      if(state.finished){end(true);return;}
      modal('现在，可以送给你了','想拆就现在拆。你也可以再去小屋里逛逛。','最后一份礼物');action('解开礼盒的丝带',()=>end(false));
    }
  }
  function next(){
    const id=ids.find(x=>!state.collected.includes(x))||'gift';
    if(id==='drawer')openSpot('clock');else openSpot(id);
  }
  function ledger(){
    modal('把心意收在这儿','找到了 '+state.collected.length+' 份，还没找到的先留个空位。','心意册');
    for(const id of ids){const done=state.collected.includes(id),btn=node('button',done?'✓  '+notes[id][1]:'·  还藏在'+notes[id][0],'note-row');btn.type='button';btn.disabled=!done;btn.onclick=()=>card(id);by('sheet-body').append(btn);}
    action('回小屋',shut);
  }
  function end(done){
    shut();page('ending');
    by('ending').classList.toggle('out',done);by('ending').classList.remove('lamp-lit');by('ending-letter').hidden=true;by('light-the-letter').hidden=!done||letterRead;by('blow').hidden=done;
    by('ending-title').textContent=done?(name==='寿星'?'二十岁生日快乐！':name+'，生日快乐！'):'先许个愿吧';
    by('ending-subtitle').textContent=done?'可现在读生日信，也可以先回小屋逛。':'不用说出来，给未来的自己就好。';
    if(done){
      score.setPhase(letterRead?'ending':'ending-wait');
      by('birthday-salutation').textContent=brother?'给我兄弟 '+name+'：':name==='寿星'?'给今天的你：':name+'，见字如面。';
      const personal=by('letter-personal-line');
      const lastLine={'愿你有勇气':'你留了一点勇气给未来。不用什么都不怕，想做的事，先试一小步就好。','愿你有闲暇':'你留了一点闲暇给未来。愿你还有不看时间的午后，也有不必交代去处的散步。','愿你有好奇心':'你留了一点好奇心给未来。愿你还会为了看看巷子尽头是什么，拐进一条陌生的小路。'}[roomEnding?.postcard];
      personal.hidden=!lastLine;personal.textContent=lastLine||'';
      const keepsakes=by('saved-keepsakes');keepsakes.replaceChildren();
      if(roomEnding?.postcard){keepsakes.append(node('p','留给未来的一句','keepsake-label'),node('p',roomEnding.postcard));}
      if(roomEnding?.wish){keepsakes.append(node('p','刚才偷偷许下的愿望','keepsake-label'),node('p',roomEnding.wish));}
      keepsakes.hidden=!(roomEnding?.postcard||roomEnding?.wish);
      if(letterRead)revealLetter(false);announce('二十岁生日快乐');
    }
    by('ending-title').tabIndex=-1;by('ending-title').focus({preventScroll:true});tone(done?[523,659,784,1047]:[392,523]);
  }
  function revealLetter(focus=true){
    letterRead=true;score.setPhase('ending');by('ending').classList.add('lamp-lit');
    by('light-the-letter').hidden=true;const letter=by('ending-letter');letter.hidden=false;letter.classList.add('fade-in');letter.tabIndex=-1;
    if(focus)letter.focus({preventScroll:true});if(focus)letter.scrollIntoView({block:'nearest',behavior:motion?'auto':'smooth'});
  }
  by('light-the-letter').onclick=()=>revealLetter();
  for(const [id,label,x,y,icon] of spots){
    const b=node('button',null,'spot '+id);b.type='button';b.setAttribute('aria-label',label);b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%');b.append(node('span',icon));b.onclick=()=>openSpot(id);buttons.set(id,b);by('spots').append(b);
  }
  const turnPhone=by('turn-phone');
  const portrait=window.RoomScreen.portrait;
  let waitingToTurn=false,entryTrigger=null,turnTimer=null;
  function enterRoom(){
    waitingToTurn=false;clearTimeout(turnTimer);
    if(turnPhone.open&&typeof turnPhone.close==='function')turnPhone.close();
    turnPhone.removeAttribute('open');
    if(params.get('view')!=='illustrated'){walkIn();return;}score.setPhase('room');
    opening=false;page('room-screen');refresh();by('room-title').tabIndex=-1;by('room-title').focus({preventScroll:true});
  }
  function checkTurn(){if(waitingToTurn&&!portrait.matches)enterRoom();}
  if(portrait.addEventListener)portrait.addEventListener('change',checkTurn);
  else if(portrait.addListener)portrait.addListener(checkTurn);
  window.addEventListener('resize',checkTurn);
  window.addEventListener('pageshow',e=>{
    if(e.persisted&&params.get('ending')!=='room')location.reload();
    else if(e.persisted&&!waitingToTurn){opening=false;by('cover').classList.remove('opening');}
  });
  turnPhone.addEventListener('cancel',e=>{
    e.preventDefault();waitingToTurn=false;opening=false;clearTimeout(turnTimer);turnPhone.close();score.stop();score.rewind();entryTrigger?.focus({preventScroll:true});
  });
  by('turn-phone-skip').onclick=()=>{if(waitingToTurn)enterRoom();};
  async function openLetter(event){
    if(opening)return;
    opening=true;entryTrigger=event.currentTarget;score.setPhase('opening');if(!score.enabled)score.start();by('cover').classList.add('opening');
    await wait(360);by('cover').classList.remove('opening');
    if(!window.RoomScreen.wantsSideways()){enterRoom();return;}
    waitingToTurn=true;
    if(typeof turnPhone.showModal==='function')turnPhone.showModal();
    else{turnPhone.setAttribute('open','');by('turn-phone-skip').focus();}
    turnTimer=setTimeout(()=>{if(waitingToTurn)enterRoom();},1600);
    checkTurn();
  }
  by('open-letter').onclick=openLetter;by('open-gift-page').onclick=openLetter;
  by('find-clue').onclick=next;by('open-notes').onclick=ledger;by('close-sheet').onclick=shut;
  by('shade').onclick=e=>{if(e.target===by('shade'))shut();};
  by('back-cover').onclick=()=>window.GiftPlayback.cover();const backToRoom=()=>{if(roomEnding)walkIn();else{score.setPhase('room');page('room-screen');}};by('back-room').onclick=backToRoom;by('back-room-top').onclick=backToRoom;
  by('blow').onclick=async()=>{if(state.finished)return;state.finished=true;by('blow').disabled=true;by('ending').classList.add('out');await wait(450);end(true);};
  by('sound-toggle').onclick=()=>score.toggle();
  score.subscribe(on=>{by('sound-toggle').textContent=on?'♫ 关闭音乐':'♫ 打开音乐';by('sound-toggle').setAttribute('aria-pressed',String(on));});
  document.addEventListener('keydown',e=>{
    if(by('shade').hidden)return;
    if(e.key==='Escape'){e.preventDefault();shut();}
    else if(e.key==='Tab'){const all=[...by('sheet').querySelectorAll('button:not(:disabled),input')];if(!all.length)return;if(e.shiftKey&&(document.activeElement===all[0]||document.activeElement===by('sheet'))){e.preventDefault();all[all.length-1].focus();}else if(!e.shiftKey&&document.activeElement===all[all.length-1]){e.preventDefault();all[0].focus();}}
  });
  refresh();
  if(roomEnding){letterRead=true;end(true);}
})();
