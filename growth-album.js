(function(){
  'use strict';
  const el=(tag,cls,value)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(value!==undefined)node.textContent=value;
    return node;
  };
  const btn=(cls,label,fn)=>{
    const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
  };
  // Real photos stay in this browser. Neither the IndexedDB records nor their
  // captions are written into game progress, shared URLs, or network requests.
  class PhotoStore {
    constructor(album){this.album=album;this.opened=null;}
    open(){
      return this.opened ||= new Promise((resolve,reject)=>{
        const r=indexedDB.open('birthday-house-photo-albums',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('pages',{keyPath:['album','age']}).createIndex('album','album');
        r.onsuccess=()=>resolve(r.result);
        r.onerror=r.onblocked=()=>reject(new Error('相册存储不可用'));
      });
    }
    async read(){
      const db=await this.open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('pages','readonly');
        const req=tx.objectStore('pages').index('album').getAll(this.album);
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
      });
    }
    async write(age,page){
      const db=await this.open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('pages','readwrite');
        const store=tx.objectStore('pages');
        if(page.caption||page.photo)store.put({album:this.album,age,caption:page.caption,photo:page.photo});
        else store.delete([this.album,age]);
        tx.oncomplete=()=>resolve();
        tx.onerror=tx.onabort=()=>reject(tx.error||new Error('相册没有保存'));
      });
    }
  }
  function resizePhoto(file){
    return new Promise((resolve,reject)=>{
      if(!file||!file.type.startsWith('image/')||file.type==='image/svg+xml'||file.size>24*1024*1024){
        reject(new Error('请选一张不超过 24 MB 的普通图片。'));return;
      }
      const source=URL.createObjectURL(file);
      const image=new Image();
      image.onerror=()=>{URL.revokeObjectURL(source);reject(new Error('这张照片打不开，试试 JPG、PNG 或 WebP。'));};
      image.onload=()=>{
        URL.revokeObjectURL(source);
        try{
          const scale=Math.min(1,1440/Math.max(image.naturalWidth,image.naturalHeight));
          const canvas=el('canvas');canvas.width=Math.max(1,Math.round(scale*image.naturalWidth));canvas.height=Math.max(1,Math.round(scale*image.naturalHeight));
          const ctx=canvas.getContext('2d');ctx.fillStyle='#fff8ec';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
          canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('这张照片没能保存，请换一张。')),'image/jpeg',.87);
        }catch{reject(new Error('这张照片没能处理，请换一张。'));}
      };
      image.src=source;
    });
  }
  window.BirthdayGrowthAlbum=class {
    constructor(name){
      this.volumes=window.BIRTHDAY_BOOKS.volumes;
      this.root=el('div','growth-album');this.name=name;
      this.store=new PhotoStore(name);this.records=new Map();this.drafts=new Map();this.urls=new Map();
      this.ready=this.store.read().then(pages=>{for(const p of pages)this.records.set(p.age,p);this.storeOkay=true;},()=>{this.storeOkay=false;});
    }
    show(){
      this.index=null;this.editing=false;this.render();
      this.ready.then(()=>{if(this.root.isConnected&&!this.editing)this.render();});
      return this.root;
    }
    draft(age){
      if(!this.drafts.has(age)){
        const p=this.records.get(age);
        this.drafts.set(age,{caption:p?.caption||'',photo:p?.photo||null,dirty:false});
      }
      return this.drafts.get(age);
    }
    localURL(age,photo){
      const cached=this.urls.get(age);
      if(cached&&cached.photo===photo)return cached.url;
      if(cached){URL.revokeObjectURL(cached.url);this.urls.delete(age);}
      if(!photo)return '';
      const url=URL.createObjectURL(photo);this.urls.set(age,{photo,url});return url;
    }
    async setEditing(editing){
      await this.ready;this.editing=editing;
      this.render();
      if(this.editing&&this.index!==null)this.root.querySelector('.growth-editor')?.scrollIntoView({block:'nearest'});
      else (this.root.querySelector('.growth-age-title')||this.root.querySelector('.growth-volume'))?.focus({preventScroll:true});
    }
    volumeAt(age){return this.volumes.findIndex(volume=>age>=volume.first&&age<=volume.last);}
    page(age){
      this.index=this.volumeAt(age);if(this.index<0)return;
      this.age=age;this.render();this.root.querySelector('.growth-age-title')?.focus({preventScroll:true});
    }
    render(){
      this.root.replaceChildren();
      if(this.index===null){
        const intro=el('p','growth-intro','从故事的第一页，到今天的二十岁。哪一页想先翻，都可以。');
        const list=el('div','growth-volumes');
        this.volumes.forEach(({first,last,title},i)=>{
          const card=btn('growth-volume','',()=>this.page(i===3?20:first));card.dataset.volume=i;
          card.append(el('span','growth-range',first+'–'+last+' 岁'),el('span','growth-volume-title',title),el('span','growth-arrow','›'));
          list.append(card);
        });
        this.root.append(intro,list);
        const foot=el('div','growth-album-editbar');
        foot.append(btn('growth-turn',this.editing?'完成编辑':'编辑相册',()=>void this.setEditing(!this.editing)));
        if(this.editing)foot.append(el('span','growth-editor-status','先选一册，再选年龄，就能加照片。'));
        this.root.append(foot);
        return;
      }
      const {first,last,title}=this.volumes[this.index],age=this.age;
      const nav=el('div','growth-navigation');
      const back=btn('growth-back','‹ 目录',()=>{this.index=null;this.render();this.root.querySelector('.growth-volume')?.focus({preventScroll:true});});
      nav.append(back,el('span','growth-chapter',title),el('span','growth-page-no',String(age+1).padStart(2,'0')+' / 21'));
      const strip=el('div','growth-age-strip');strip.setAttribute('role','group');strip.setAttribute('aria-label','选择这一册的年龄');
      for(let n=first;n<=last;n++){
        const b=btn('growth-age',n+' 岁',()=>this.page(n));b.setAttribute('aria-current',n===age?'page':'false');strip.append(b);
      }
      const local=this.editing?this.draft(age):this.records.get(age),shared=window.BIRTHDAY_GROWTH_PHOTOS?.[age];
      const entry={src:this.localURL(age,local?.photo)||shared?.src,caption:local?.caption||shared?.caption};
      const spread=el('div','growth-spread');
      const titleCol=el('div','growth-copy');
      const headline=el('h3','growth-age-title',age+' 岁');headline.tabIndex=-1;
      titleCol.append(el('span','growth-kicker',age===0?'故事的第一页':age===20?'生日快乐':'成长相册'),headline);
      if(age===20){titleCol.append(el('p','growth-note',(this.name==='寿星'?'':this.name+'，')+'生日快乐。今天不用急着想好下一个十年，先把这个晚上过得开心。'));}
      if(entry?.caption)titleCol.append(el('p','growth-caption',entry.caption));
      const frame=el('figure','growth-photo');
      if(entry?.src){
        const photo=el('img','growth-photo-image');
        photo.alt=age+' 岁的照片';photo.decoding='async';photo.onload=()=>frame.classList.add('has-photo');
        photo.onerror=()=>{frame.replaceChildren(el('span','growth-placeholder','这张照片暂时没能打开。'));};
        photo.src=entry.src;frame.append(photo);
      }else{
        frame.append(el('span','growth-photo-mark','◇'),el('figcaption','growth-placeholder',age===20?'给今天留一张照片':'给这一年的照片留个位置'));
      }
      spread.append(titleCol,frame);
      const footer=el('div','growth-pagination');
      const previous=btn('growth-turn','‹ 上一岁',()=>this.page(age-1));previous.disabled=age===0;
      const next=btn('growth-turn','下一岁 ›',()=>this.page(age+1));next.disabled=age===20;
      footer.append(previous,next);
      this.root.append(nav,strip,spread,footer);
      const tools=el('div','growth-album-editbar');
      tools.append(btn('growth-turn',this.editing?'完成编辑':'编辑这页',()=>void this.setEditing(!this.editing)));
      this.root.append(tools);
      if(this.editing)this.renderEditor(age,local,tools);
    }
    renderEditor(age,draft,tools){
      const editor=el('section','growth-editor');
      editor.setAttribute('aria-label','编辑 '+age+' 岁这一页');
      const picker=el('input','');picker.type='file';picker.accept='image/*';picker.hidden=true;
      const label=el('label','growth-caption-label','给照片写一句话（可不填）');
      const caption=el('textarea','growth-caption-input');caption.value=draft.caption;caption.maxLength=120;caption.rows=2;
      caption.placeholder='比如：这是我第一次……';label.append(caption);
      const status=el('p','growth-editor-status',this.storeOkay?'照片和文字只保存在这个浏览器。换设备不会同步。':'这里暂时无法保存。可换浏览器打开再试。');
      status.setAttribute('role','status');
      const controls=el('div','growth-editor-controls');
      const choose=btn('growth-turn',draft.photo?'更换照片':'选一张照片',()=>picker.click());
      const remove=btn('growth-turn','移除照片',()=>{
        draft.photo=null;draft.dirty=true;this.render();
        this.root.querySelector('.growth-editor-status').textContent='已移除预览，点「保存这一页」才会生效。';
      });
      remove.hidden=!draft.photo;
      const save=btn('growth-turn growth-save','保存这一页',async()=>{
        if(!draft.dirty||save.disabled)return;
        save.disabled=true;choose.disabled=true;remove.disabled=true;caption.disabled=true;status.textContent='正在保存……';
        try{
          const page={photo:draft.photo,caption:draft.caption.trim()};
          await this.store.write(age,page);
          this.records.set(age,page);draft.caption=page.caption;draft.dirty=false;this.storeOkay=true;
          if(this.editing&&this.age===age&&this.index!==null){
            this.render();const feedback=this.root.querySelector('.growth-editor-status');feedback.textContent='已保存在这个浏览器。';feedback.scrollIntoView({block:'nearest'});
          }
        }catch{
          status.textContent='没能保存。可检查浏览器存储空间，或换浏览器再试。';
          save.disabled=false;choose.disabled=false;remove.disabled=false;caption.disabled=false;
        }
      });
      save.disabled=!draft.dirty;
      caption.oninput=()=>{draft.caption=caption.value;draft.dirty=true;save.disabled=false;status.textContent='有未保存的修改。';};
      picker.onchange=async()=>{
        const file=picker.files?.[0];if(!file)return;
        choose.disabled=true;save.disabled=true;status.textContent='正在准备照片……';
        try{
          draft.photo=await resizePhoto(file);draft.dirty=true;
          if(this.editing&&this.age===age&&this.index!==null){
            this.render();const feedback=this.root.querySelector('.growth-editor-status');feedback.textContent='照片已放到这一页，还没保存。';feedback.scrollIntoView({block:'nearest'});
          }
        }catch(err){status.textContent=err.message;choose.disabled=false;save.disabled=!draft.dirty;}
      };
      controls.append(choose,remove,save);
      editor.append(picker,label,controls,status);
      // Keep the form above the footer so saving is next to the photo on phones.
      this.root.insertBefore(editor,tools);
      if(draft.dirty)status.textContent='有未保存的修改。';
    }
  };
})();
