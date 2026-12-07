/* Retire a specific legacy invitation without embedding its address or replacement token. */
(() => {
  const p=window.BirthdayClock.invitation();
  const address=JSON.stringify([(p.get('to')||'').trim(),p.get('mmdd')||'']);
  const token=p.get('portrait')||'';
  const salt='nsYbapmzT3pd2rCIavaOg4xY';
  const bytes=new TextEncoder();
  const fingerprint=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(salt+'\0'+value))),x=>x.toString(16).padStart(2,'0')).join('');
  let brother=false;
  const available=(async()=>{
    if(!p.has('to'))return true;
    if(!globalThis.crypto?.subtle)return null;
    if(await fingerprint(address)!=='a0fb49b17f558c06b7cdee85f2f435ec87911f7fae944f0f43b003c04eb2c4cb')return true;
    brother=/^[A-Za-z0-9_-]{43}$/.test(token)&&await fingerprint(token)==='b4a202d9df69a84c8a054fbd46c7b2d7ca6889b2180087d87054284b824f0682';
    return brother;
  })().catch(()=>null);
  window.BirthdayInvite={
    get brother(){return brother;},
    async open(){
      const allow=await available;
      if(allow)return true;
      const main=document.createElement('main'),title=document.createElement('h1'),text=document.createElement('p');
      document.title=allow===false?'旧链接已停用':'请使用支持此链接的浏览器';
      title.textContent=document.title;
      text.textContent=allow===false?'这份礼物已换用新的链接，请向送礼物的人索取。':'请试试更新的浏览器，再打开这条生日链接。';
      document.body.style.cssText='margin:0;background:#17251f;color:#f7e7ca;display:grid;place-items:center;min-height:100vh;padding:1.5rem;box-sizing:border-box;text-align:center;font-family:system-ui,sans-serif';
      main.style.cssText='max-width:32rem;width:100%;padding:2rem 1rem;border:1px solid #b88e556e;border-radius:1rem;background:#242f25;box-sizing:border-box';
      main.append(title,text);document.body.replaceChildren(main);return false;
    }
  };
  window.addEventListener('hashchange',()=>location.reload());
})();
