/* Times are local to the device. The gift clue is a separate calendar date. */
(function(){
  'use strict';
  const fragment=new URLSearchParams(location.hash.slice(1));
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
  window.BirthdayClock={displayLabel,birthdayCode,birthdayLabel,drawerHint,read,matches,bind};
})();
