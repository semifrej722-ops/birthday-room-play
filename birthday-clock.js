/* Times are local to the device. The gift clue is a separate calendar date. */
(function(){
  'use strict';
  function invitation(){
    const raw=location.hash.slice(1);
    if(!raw.startsWith('g1.'))return new URLSearchParams(raw);
    const p=new URLSearchParams(), packed=raw.slice(3);
    if(!/^[A-Za-z0-9_-]{6,175}$/.test(packed))return p;
    try {
      const binary=atob(packed.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(packed.length/4)*4,'='));
      const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
      const size=bytes[0]&127,portrait=(bytes[0]&128)!==0, end=3+size;
      if(!size||size>96||bytes.length!==end+(portrait?32:0))return p;
      const name=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(3,end));
      const date=String(bytes[1]*256+bytes[2]).padStart(4,'0');
      if(!/^[\p{L}\p{M}· ]{1,24}$/u.test(name)||!/^(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])$/.test(date))return p;
      p.set('to',name);p.set('mmdd',date);
      if(portrait)p.set('portrait',btoa(binary.slice(end)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''));
    }catch{}
    return p;
  }
  const fragment=invitation();
  const label=(fragment.get('to')||'').trim();
  const displayLabel=/^[\p{L}\p{M}· ]{1,24}$/u.test(label)?label:'寿星';
  const code=fragment.get('mmdd')||'';
  const isDate=/^(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])$/.test(code);
  const birthdayCode=isDate?code:'0020';
  const birthdayLabel=isDate?Number(code.slice(0,2))+' 月 '+Number(code.slice(2))+' 日':'抽屉密码：0020';
  const drawerHint=isDate?'用寿星的生日开锁，月份在前，日期在后，各写两位。':'用挂钟底下便签上的四位数字开锁。';
  const pad=n=>String(n).padStart(2,'0');
  const read=(now=new Date())=>{
    const h=now.getHours(),m=now.getMinutes(),s=now.getSeconds();
    return {label:pad(h)+':'+pad(m)+':'+pad(s),hour:(h%12+m/60+s/3600)*30,minute:(m+s/60)*6,second:s*6};
  };
  const matches=value=>String(value).normalize('NFKC').trim()===birthdayCode;
  const bind=element=>{
    const paint=()=>{const time=read();element.textContent=time.label;};
    paint();const id=setInterval(paint,250);return ()=>clearInterval(id);
  };
  window.BirthdayClock={invitation,displayLabel,birthdayCode,birthdayLabel,drawerHint,read,matches,bind};
})();
