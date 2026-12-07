/* Original room geometry, textures and navigation. Three.js is bundled locally. */
(function () {
  'use strict';
  const T = THREE;
  class BirthdayRoom {
    constructor(canvas, config, onSelect) {
      this.canvas=canvas; this.config=config; this.onSelect=onSelect;
      this.scene=new T.Scene(); this.scene.background=new T.Color('#e9e3ce');
      this.camera=new T.PerspectiveCamera(67,1,.08,55); this.camera.rotation.order='YXZ';
      this.position={x:0,z:3.8}; this.yaw=0; this.pitch=-.07;
      this.mobile=matchMedia('(pointer: coarse)').matches;
      this.renderer=new T.WebGLRenderer({canvas,antialias:!this.mobile,alpha:false,powerPreference:'low-power'});
      this.renderer.outputEncoding=T.sRGBEncoding;
      this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
      this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=T.PCFShadowMap;
      // Furniture is static: refresh the shadow atlas only when a prop changes.
      this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
      this.renderer.setClearColor('#e9e3ce');
      this.ray=new T.Raycaster(); this.obstacles=[]; this.targets={}; this.markers=[];
      this.path=[]; this.arrival=null; this.active=false; this.moving=false; this.night=false;
      this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.materials=new Map();this.roundedGeometries=new Map();this.makeSurfaceTextures();
      this.ambient=new T.HemisphereLight('#fff5e3','#b4bca7',.66); this.scene.add(this.ambient);
      this.nightSky=new T.Color('#b6c6e0');this.nightGround=new T.Color('#777784');this.nightSun=new T.Color('#b4cbef');this.nightWindow=new T.Color('#8babdc');
      this.softWarmSky=new T.Color('#f5e4d5');this.softWarmGround=new T.Color('#ab8d78');
      this.sun=new T.DirectionalLight('#ffe1af',2.5); this.sun.position.set(-3,7,-10);
      this.sun.target.position.set(1,0,2);this.scene.add(this.sun.target);
      this.sun.castShadow=true; const shadowSize=this.mobile?1024:2048;this.sun.shadow.mapSize.set(shadowSize,shadowSize);
      Object.assign(this.sun.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.5,far:32});
      this.sun.shadow.bias=-.00025;this.sun.shadow.normalBias=.025;this.sun.shadow.radius=2.5;this.scene.add(this.sun);
      this.fill=new T.DirectionalLight('#e1edee',.34);this.fill.position.set(4,4,5);this.scene.add(this.fill);
      this.windowLight=new T.PointLight('#ffead1',.55,11,1.5);this.windowLight.position.set(0,2.8,-3.8);this.scene.add(this.windowLight);
      this.lampLight=new T.PointLight('#ffcb86',.55,9,1.5);this.lampLight.position.set(-5.15,2.24,2.85);this.scene.add(this.lampLight);
      this.candleLight=new T.PointLight('#ffc276',0,4.3,1.65);this.candleLight.position.set(0,1.49,-.65);this.scene.add(this.candleLight);
      this.pendantLight=new T.PointLight('#ffca8e',1.1,7,1.8);this.pendantLight.position.set(.3,3.35,-.6);this.scene.add(this.pendantLight);
      this.sofaBounce=new T.PointLight('#ffe3bf',1.05,6,1.6);this.sofaBounce.position.set(-3.65,2.28,1.24);this.scene.add(this.sofaBounce);
      this.tableBounce=new T.PointLight('#fff1d8',.96,7,1.7);this.tableBounce.position.set(1.45,2.42,.82);this.scene.add(this.tableBounce);
      this.build(); this.resize(); this.bindPointer();
      window.addEventListener('resize',()=>this.resize());
      if(typeof ResizeObserver==='function'){this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);}
      this.render(0);
    }
    makeSurfaceTextures(){
      // Deterministic, local textures: soft grain rather than large repeating stripes.
      const noise=(i)=>(Math.sin(i*91.37+2.17)*43758.5453)%1+.5;
      this.woodTexture=this.texture((c,w,h)=>{
        c.fillStyle='#ded0b7';c.fillRect(0,0,w,h);
        for(let i=0;i<h*2;i++){
          const y=i*.5, n=noise(i);
          c.strokeStyle=i%7?'rgba(80,45,23,'+(Math.abs(n)*.155)+')':'rgba(255,248,227,.23)';
          c.lineWidth=.35+Math.abs(noise(i+657))*.8;c.beginPath();
          for(let x=0;x<=w;x+=4){
            const d=x-265, knot=Math.exp(-d*d/4800)*Math.exp(-Math.pow((y-144)/62,2))*18*Math.sin(y*.10);
            c.lineTo(x,y+Math.sin(x*.016+i*.025)*2.8+Math.sin(x*.05+i*.16)*.7+knot);
          }c.stroke();
        }
      },512,256);
      this.fabricTexture=this.texture((c,w,h)=>{
        c.fillStyle='#e4d8be';c.fillRect(0,0,w,h);
        for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
          const n=Math.abs(noise(x+y*w));
          c.fillStyle='rgba(78,62,42,'+(.08+n*.18)+')';c.fillRect(x,y,4,2);
          c.fillStyle='rgba(255,251,222,'+(.18+n*.22)+')';c.fillRect(x+(y%8?2:0),y,1,4);
        }
      },192,192);
      for(const tx of [this.woodTexture,this.fabricTexture]){tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());}
      this.fabricTexture.repeat.set(5,5);
      this.woodColors=new Set(['#b29267','#958668','#c5a476','#bd9e79','#cfb18b','#d2b58e','#a08b65','#c4a57f','#a68e6b','#bb9c74','#a18c66','#b78e6c','#c7a37d','#6d4834','#c7a77d','#a39170','#aa9776','#c3aa80']);
      this.tints={
        '#e6e5cb':'#d0c4a8','#efe5cb':'#dcc8b1','#e4dfc7':'#cdbea3','#efe4c8':'#d8bea4',
        '#eeead5':'#ad9376','#a6a486':'#8c6749','#c9c5a6':'#a78765',
        '#b29267':'#98664b','#958668':'#76503f','#c5a476':'#b08861','#bd9e79':'#a97856',
        '#cfb18b':'#bb936c','#d2b58e':'#bc936a','#c4a57f':'#a77b53','#a68e6b':'#755137',
        '#9cae8c':'#817368','#a5b796':'#a18569','#bac6a2':'#aa8b6d','#e5d3a3':'#dab977','#c99c91':'#b47a65',
        '#b6c39d':'#40644f','#c4d0ac':'#48745c','#e2c89b':'#e4b66c','#e3cea4':'#edc27b','#d5bc8e':'#e8b972',
        '#f1e6bb':'#f8d4a0'
      };
      ['#654331','#755038','#956746','#aa7a50','#553d30','#563d2a','#754b2f','#ac7750'].forEach(x=>this.woodColors.add(x));
      this.fabricColors=new Set(['#777349','#848056','#716b46','#a09667','#ceb993','#9c624d','#c3a97f','#655c3b','#8b8160','#9cae8c','#a5b796','#bac6a2','#e5d3a3','#c99c91','#f3edda','#f1e6bb']);
    }
    material(color){
      if(this.materials.has(color))return this.materials.get(color);
      const wood=this.woodColors.has(color),fabric=this.fabricColors.has(color),map=wood?this.woodTexture:fabric?this.fabricTexture:null;
      const tinted=this.tints[color]||color;
      const ribbon=['#e2c89b','#e3cea4','#d5bc8e'].includes(color);
      const m=new T.MeshStandardMaterial({color:new T.Color(tinted).convertSRGBToLinear(),roughness:ribbon?.39:wood?.53:fabric?.94:.88,metalness:ribbon?.12:0,map,bumpMap:map,bumpScale:wood?.011:fabric?.007:0});
      this.materials.set(color,m);return m;
    }
    mesh(geometry,color,parent=this.scene,edge=true){
      const mesh=new T.Mesh(geometry,this.material(color)); mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
      return mesh;
    }
    box(x,y,z,w,h,d,color,parent=this.scene,edge=true){const m=this.mesh(new T.BoxGeometry(w,h,d),color,parent,edge);m.position.set(x,y,z);return m;}
    softBox(x,y,z,w,h,d,color,parent=this.scene,r=.045){
      r=Math.min(r,w/3,h/3,d/3);const key=[w,h,d,r].join(',');let geometry=this.roundedGeometries.get(key);
      if(!geometry){
        geometry=new T.BoxGeometry(w,h,d,6,6,6);const p=geometry.attributes.position,n=geometry.attributes.normal,v=new T.Vector3(),core=new T.Vector3(),normal=new T.Vector3();
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);core.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));normal.copy(v).sub(core).normalize();v.copy(core).addScaledVector(normal,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,normal.x,normal.y,normal.z);}
        this.roundedGeometries.set(key,geometry);
      }
      const m=this.mesh(geometry,color,parent,false);m.position.set(x,y,z);return m;
    }
    cylinder(x,y,z,top,bottom,h,color,parent=this.scene){const m=this.mesh(new T.CylinderGeometry(top,bottom,h,32),color,parent,false);m.position.set(x,y,z);return m;}
    lathe(x,y,z,profile,color,parent=this.scene){const m=this.mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),36),color,parent,false);m.position.set(x,y,z);return m;}
    piping(points,color,parent,r=.012){
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true,'centripetal');
      return this.mesh(new T.TubeGeometry(curve,Math.min(48,points.length*5),r,6,true),color,parent,false);
    }
    cushion(x,y,z,w,h,d,color,parent,vertical=false,angle=0){
      const unit=new T.Group();unit.position.set(x,y,z);unit.rotation.z=angle;parent.add(unit);
      const geometry=new T.BoxGeometry(w,h,d,14,10,14),p=geometry.attributes.position;
      const r=Math.min(h,w,d)*.46;const v=new T.Vector3(),core=new T.Vector3(),n=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        core.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));
        n.copy(v).sub(core).normalize();v.copy(core).addScaledVector(n,r);
        if(vertical)v.x+=Math.sign(v.x)*.035*Math.exp(-Math.pow(v.y/(h*.33),2)-Math.pow(v.z/(d*.34),2));
        else v.y+=Math.sign(v.y)*.022*Math.exp(-Math.pow(v.x/(w*.33),2)-Math.pow(v.z/(d*.34),2));
        p.setXYZ(i,v.x,v.y,v.z);
      }
      geometry.computeVertexNormals();this.mesh(geometry,color,unit,false);
      const points=[];
      for(let i=0;i<24;i++){const a=i*2*Math.PI/24,co=Math.cos(a),sn=Math.sin(a),sx=Math.sign(co)*Math.pow(Math.abs(co),.29),sz=Math.sign(sn)*Math.pow(Math.abs(sn),.29);
        points.push(vertical?[.018,sx*h*.486,sz*d*.487]:[sx*w*.487,.025,sz*d*.488]);
      }
      const seam=this.piping(points,'#655c3b',unit,.008);seam.castShadow=false;
      return unit;
    }
    sphere(x,y,z,r,color,parent=this.scene){const m=this.mesh(new T.SphereGeometry(r,18,12),color,parent,false);m.position.set(x,y,z);return m;}
    texture(draw,w=512,h=512){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;return tx;}
    plane(x,y,z,w,h,texture,parent=this.scene){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:1}));m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}
    contactShadow(x,z,w,d,y=.007,opacity=.24){
      if(!this.shadowTexture)this.shadowTexture=this.texture((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'rgba(52,40,27,.78)');g.addColorStop(.45,'rgba(52,40,27,.46)');g.addColorStop(1,'rgba(52,40,27,0)');c.fillStyle=g;c.fillRect(0,0,w,h);},128,128);
      const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:this.shadowTexture,transparent:true,opacity,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.raycast=()=>{};this.scene.add(m);return m;
    }
    glow(parent,x,y,z,size,opacity){
      if(!this.glowTexture)this.glowTexture=this.texture((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,225,153,.65)');g.addColorStop(.2,'rgba(255,201,115,.22)');g.addColorStop(1,'rgba(255,186,102,0)');c.fillStyle=g;c.fillRect(0,0,w,h);},128,128);
      const s=new T.Sprite(new T.SpriteMaterial({map:this.glowTexture,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));s.position.set(x,y,z);s.scale.setScalar(size);s.raycast=()=>{};parent.add(s);return s;
    }
    target(id,name,x,z,approach,build){
      const group=new T.Group(); group.position.set(x,0,z);group.userData.target=id;this.scene.add(group);build(group);
      this.targets[id]={id,name,x,z,approach,group};
      const texture=this.texture(c=>{c.fillStyle='#fffae8';c.beginPath();c.arc(64,64,35,0,Math.PI*2);c.fill();c.strokeStyle='#b3bd94';c.lineWidth=3;c.stroke();c.fillStyle='#a8b887';c.font='42px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('✦',64,65);},128,128);
      const base={clock:3.25,books:2.95,drawer:1.9,cat:1.88,plant:2.35,gift:1.8,music:1.8,letter:1.95}[id]||2.05;
      const marker=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:true}));marker.position.set(0,base,0);marker.scale.set(.24,.24,.24);group.add(marker);this.markers.push({id,marker,base});
      return group;
    }
    obstacle(x,z,w,d){this.obstacles.push({left:x-w/2,right:x+w/2,back:z-d/2,front:z+d/2});}
    buildCat(parent){
      // Photo-driven textured relief. A curved closed mesh replaces the old flat-colored sculpture.
      const model=window.CAT_RELIEF;
      const rig=new T.Group();rig.position.set(-.185,.982,.028);rig.rotation.y=.82;parent.add(rig);this.catRig=rig;
      if(!model)return;
      const geo=new T.BufferGeometry();geo.setIndex(model.i);
      geo.setAttribute('position',new T.Float32BufferAttribute(model.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(model.uv,2));geo.computeVertexNormals();
      const tex=window.ROOM_CAT_CANVAS?new T.CanvasTexture(window.ROOM_CAT_CANVAS):new T.TextureLoader().load('assets/orange-fur.webp');
      tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());
      const fabric=new T.MeshStandardMaterial({color:0xbfae98,roughness:.985,metalness:0,map:tex,transparent:true,alphaTest:.16,side:T.DoubleSide,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.24,depthWrite:true});
      const cat=new T.Mesh(geo,fabric);cat.castShadow=false;cat.receiveShadow=false;rig.add(cat);this.catBody=cat;
      this.contactShadow(-5.085,.385,1.04,.64,1.012,.38);
    }
    buildCake(parent){
      const g=new T.Group();parent.add(g);this.cake=g;
      this.lathe(0,0,0,[[0,.699],[.31,.699],[.36,.703],[.394,.723],[.395,.736],[.363,.746],[0,.746]],'#eddbc0',g);
      const oven=(c,w,h)=>{
        c.fillStyle='#ebc59e';c.fillRect(0,0,w,h);let z=88;
        for(let i=0;i<4800;i++){z=Math.imul(z,1664525)+1013904223>>>0;const x=z%w,y=(z>>>9)%h; c.fillStyle=i%3?'#ba815d45':'#fff3d397';c.beginPath();c.arc(x,y,.24+(i%9)*.16,0,Math.PI*2);c.fill();}
      };
      const crumb=this.texture(oven,512,256);crumb.wrapS=T.RepeatWrapping;crumb.repeat.x=3;
      const base=this.lathe(0,0,0,[[0,.746],[.325,.746],[.349,.765],[.354,.813],[.352,.852],[.353,.900],[.347,.952],[.323,.964],[0,.964]],'#fff1d8',g);
      base.material=new T.MeshStandardMaterial({map:crumb,bumpMap:crumb,bumpScale:.009,color:new T.Color('#f3b986'),roughness:.85});
      const icing=this.lathe(0,0,0,[[.334,.958],[.351,.960],[.356,.979],[.346,.998],[.318,1.007],[.22,1.013],[0,1.011]],'#fff1d8',g);
      const cream=new T.MeshStandardMaterial({color:'#ffe7be',roughness:.58});
      icing.material=cream;
      const icingGeo=new T.BufferGeometry(),ip=[],ii=[],m=80;
      for(let j=0;j<=3;j++)for(let i=0;i<=m;i++){
        const a=i/m*Math.PI*2,scallop=.029*Math.pow(.5+.5*Math.sin(a*13+.8*Math.sin(a*3)),2)+.014*Math.sin(a*5+.5);
        const y=.987-j/3*(.019+scallop),r=.350+.007*Math.sin(j*.75)+.0026*Math.sin(a*7);
        ip.push(r*Math.cos(a),y,r*Math.sin(a));if(j<3&&i<m){const k=j*(m+1)+i;ii.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1);}
      }
      icingGeo.setAttribute('position',new T.Float32BufferAttribute(ip,3));icingGeo.setIndex(ii);icingGeo.computeVertexNormals();
      const frosting=new T.Mesh(icingGeo,cream.clone());frosting.material.side=T.DoubleSide;frosting.castShadow=true;frosting.receiveShadow=true;g.add(frosting);
      const piped=[];
      for(let i=0;i<64;i++){const a=2*Math.PI*i/64,r=.335+.008*Math.sin(a*19);piped.push([r*Math.cos(a),.779+.008*Math.sin(a*19),r*Math.sin(a)]);}
      const ring=this.piping(piped,'#fff1d8',g,.013);ring.material=cream;
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7+.42,x=Math.cos(a)*(.230+(i%2)*.014),z=Math.sin(a)*.230;
        const berry=this.lathe(x,1.010,z,[[0,0],[.044,0],[.054,.026],[.05,.047],[.034,.073],[.015,.088],[0,.081]],i%2?'#a64237':'#bb5448',g);
        berry.rotation.set(.14*Math.cos(a),a,.13*Math.sin(a));
        berry.material=berry.material.clone();berry.material.roughness=.37;
        for(let k=0;k<5;k++){
          const v=a+k*2*Math.PI/5;const seed=this.sphere(x+.044*Math.cos(v),1.046+(k%2)*.015,z+.044*Math.sin(v),.0028,'#dd9c67',g);seed.castShadow=false;
        }
      }
      const wax=this.lathe(0,1.009,0,[[0,0],[.022,0],[.024,.018],[.022,.202],[.018,.221],[.014,.217],[0,.213]],'#c2a381',g);
      wax.material=wax.material.clone();wax.material.roughness=.40;
      const swirl=[];
      for(let i=0;i<40;i++){const t=i/39,a=t*Math.PI*6;swirl.push(new T.Vector3(Math.cos(a)*.022,1.020+t*.192,Math.sin(a)*.022));}
      this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(swirl),45,.0032,6,false),'#edd5ac',g,false);
      this.cylinder(0,1.238,0,.003,.004,.023,'#423020',g);
      this.flame=this.lathe(0,1.249,0,[[0,0],[.011,.011],[.018,.032],[.014,.056],[.007,.076],[.001,.091]],'#ffcd76',g);
      this.flame.material=this.flame.material.clone();this.flame.material.emissive.set('#ffc174');this.flame.material.emissiveIntensity=2;this.flame.castShadow=false;
      this.flameGlow=this.glow(g,0,1.291,0,.58,.74);g.visible=false;
    }
    buildYard(){
      // Real meshes sit beyond the glazing; the sky is a distant hemisphere, never a flat picture.
      const outside=new T.Group();this.scene.add(outside);
      const skyGeo=new T.SphereGeometry(38,40,24),kp=skyGeo.attributes.position,colors=[],day=[],night=[];
      const a=new T.Color('#b6c9c3'),b=new T.Color('#779eaf'),l=new T.Color('#657687'),h=new T.Color('#23334e'),v=new T.Color();
      for(let i=0;i<kp.count;i++){
        const t=Math.min(1,Math.max(0,(kp.getY(i)+3)/23));v.copy(a).lerp(b,t);day.push(...v.toArray());v.copy(l).lerp(h,t);night.push(...v.toArray());colors.push(...a.toArray());
      }
      const skyAttr=new T.Float32BufferAttribute(colors,3);skyGeo.setAttribute('color',skyAttr);
      this.yardSky={skyAttr,day,night};const dome=new T.Mesh(skyGeo,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,toneMapped:false}));dome.position.set(0,0,-5);outside.add(dome);
      const land=new T.PlaneGeometry(58,31,50,28),p=land.attributes.position,col=[];
      land.rotateX(-Math.PI/2);land.translate(0,-.24,-19.6);
      const tintA=new T.Color('#777c50').convertSRGBToLinear(),tintB=new T.Color('#9c9465').convertSRGBToLinear();
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i),dist=Math.max(0,-z-11);
        p.setY(i,-.24+Math.sin(x*.26+z*.31)*.15+Math.sin(x*.7+z*.52)*.062+dist*.051+Math.sin(x*.13+z*.39)*dist*.036);
        v.copy(tintA).lerp(tintB,.42+.31*Math.sin(x*.47+z*.9));col.push(...v.toArray());
      }
      land.computeVertexNormals();land.setAttribute('color',new T.Float32BufferAttribute(col,3));
      const grass=new T.Mesh(land,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));grass.receiveShadow=true;outside.add(grass);
      let seed=701;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const foliage=['#807943','#8c864d','#a18e55','#667044','#a29662','#75673e'].map(hex=>new T.MeshStandardMaterial({color:new T.Color(hex).convertSRGBToLinear(),roughness:1}));
      const bark=new T.MeshStandardMaterial({color:new T.Color('#544234').convertSRGBToLinear(),roughness:1,map:this.woodTexture});
      const up=new T.Vector3(0,1,0);
      function branch(a,b,r,owner){
        const dir=new T.Vector3().subVectors(b,a);
        const m=new T.Mesh(new T.CylinderGeometry(r*.48,r,dir.length(),8,1),bark);
        m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,dir.normalize());m.receiveShadow=true;owner.add(m);
      }
      const crownGeo=new T.IcosahedronGeometry(1,2),cp=crownGeo.attributes.position;
      for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),s=1+.14*Math.sin(x*9+y*12)*Math.cos(z*11);cp.setXYZ(i,x*s,y*s,z*s);}crownGeo.computeVertexNormals();
      for(const [x,z,ht] of [[-4.15,-8.25,4.2],[3.62,-9.7,4.1],[-1.92,-13.9,3.6],[4.1,-17.4,5.2],[-7.3,-15.7,4.7],[8.7,-19,5.5],[.86,-22.3,4.1]]){
        const tree=new T.Group();tree.position.set(x,-.32,z);outside.add(tree);
        const t0=new T.Vector3(0,0,0),t1=new T.Vector3(.10,ht*.44,.03),t2=new T.Vector3(-.14,ht*.79,.065);
        branch(t0,t1,.13,tree);branch(t1,t2,.085,tree);branch(t2,new T.Vector3(.11,ht*.98,.07),.045,tree);
        for(let i=0;i<7;i++){
          const a=(i/7)*Math.PI*2+.35,reach=(.72+random()*.56)*ht*.31,y=ht*(.64+random()*.29);
          const end=new T.Vector3(Math.cos(a)*reach,y,Math.sin(a)*reach);
          branch(i%2?t1:t2,end,.041,tree);
          for(let j=0;j<4;j++){
            const m=new T.Mesh(crownGeo,foliage[Math.floor(random()*foliage.length)]);
            m.position.copy(end).add(new T.Vector3((random()-.5)*1.07,(random()-.38)*.87,(random()-.5)*1.13));
            m.scale.set(.45+random()*.44,.38+random()*.49,.42+random()*.52).multiplyScalar(ht*.28);
            m.rotation.set(random(),random()*6,random());m.receiveShadow=true;tree.add(m);
          }
        }
      }
      this.yardFoliage=foliage;
      this.yardColors=foliage.map(m=>m.color.clone());
      const moon=new T.Mesh(new T.SphereGeometry(.56,28,16),new T.MeshBasicMaterial({color:'#ffe6c1',toneMapped:false}));
      moon.position.set(3.82,5.8,-25.6);moon.visible=false;outside.add(moon);this.yardMoon=moon;
    }
    build(){
      const floor=this.texture((c,w,h)=>{
        const rand=(i)=>{const x=Math.sin(i*123.613+4.6)*43758.5453;return x-Math.floor(x);};
        c.fillStyle='#4f3122';c.fillRect(0,0,w,h);
        const rh=h/27;
        for(let row=0;row<27;row++){
          for(let col=-1;col<6;col++){
            const x=col*214+(row*79)%214,y=row*rh;
            const q=rand(row*7+col);const grad=c.createLinearGradient(x,y,x,y+rh);
            grad.addColorStop(0,'hsl(27,36%,'+(36+q*12)+'%)');
            grad.addColorStop(.18,'hsl(30,39%,'+(44+q*14)+'%)');
            grad.addColorStop(.86,'hsl(28,40%,'+(40+q*14)+'%)');
            grad.addColorStop(1,'hsl(24,38%,'+(30+q*11)+'%)');c.fillStyle=grad;c.fillRect(x+1,y+1,212,rh-1);
            for(let k=0;k<31;k++){
              const a=rand(row*111+col*64+k),yy=y+2+(rh-4)*k/31;
              c.beginPath();c.strokeStyle=k%7?'rgba(54,26,15,'+(.03+a*.19)+')':'rgba(255,221,178,.19)';c.lineWidth=.45+a*.65;
              for(let j=0;j<210;j+=5)c.lineTo(x+2+j,yy+Math.sin(j*.037+k*.42)*a*1.28+Math.sin(j*.093+k)*.37);
              c.stroke();
            }
          }
        }
      },1024,1024);
      floor.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
      const floorMesh=new T.Mesh(new T.PlaneGeometry(12.6,9.6),new T.MeshStandardMaterial({map:floor,bumpMap:floor,bumpScale:.012,roughness:.61}));floorMesh.rotation.x=-Math.PI/2;floorMesh.receiveShadow=true;this.scene.add(floorMesh);this.floor=floorMesh;
      this.box(0,-.12,0,12.8,.2,9.8,'#c1ab82');
      this.box(-6.3,2.15,0,.18,4.3,9.7,'#e6e5cb');this.box(6.3,2.15,0,.18,4.3,9.7,'#efe5cb');
      this.box(0,2.15,4.8,12.7,4.3,.18,'#e4dfc7');
      this.box(-4.15,2.15,-4.8,4.3,4.3,.18,'#efe4c8');this.box(4.15,2.15,-4.8,4.3,4.3,.18,'#efe4c8');
      this.box(0,.7,-4.8,4,1.4,.18,'#efe4c8');this.box(0,3.95,-4.8,4,.7,.18,'#efe4c8');
      this.box(0,4.35,0,12.8,.15,9.8,'#eeead5',this.scene,false);
      for(const z of [-3.2,-.75,1.72,4.2])this.box(0,4.18,z,12.37,.22,.19,'#a39170',this.scene,false);
      for(const z of [-4.53,4.59])this.box(0,.91,z,12.24,.074,.09,'#a08b65',this.scene,false);
      for(const x of [-6.14,6.14]){
        this.box(x,.91,0,.09,.074,9.18,'#a08b65',this.scene,false);
        for(const z of [-4.2,-3.27,-2.34,-1.41,-.48,.45,1.38,2.31,3.24,4.17])this.box(x,.49,z,.055,.63,.047,'#a08b65',this.scene,false);
      }
      this.cylinder(.3,4.03,-.65,.024,.024,.52,'#987753');
      const pendant=this.cylinder(.3,3.6,-.65,.20,.42,.35,'#f1e6bb');
      pendant.material=pendant.material.clone();pendant.material.emissive.set('#ffc66f');pendant.material.emissiveIntensity=.67;pendant.castShadow=false;
      this.pendantGlow=this.glow(this.scene,.3,3.36,-.65,.9,.26);
      for(const z of [-4.68,4.68])this.box(0,.14,z,12.6,.27,.14,'#a6a486');
      for(const x of [-6.18,6.18])this.box(x,.14,0,.14,.27,9.6,'#a6a486');
      this.box(0,4.11,-4.61,12.6,.15,.18,'#c9c5a6');
      this.buildYard();
      for(const x of [-2,-1.85,-.98,0,.98,1.85,2])this.softBox(x,2.5,-4.68,Math.abs(x)>1.7?.13:.065,2.48,.23,'#654331',this.scene,.027);
      for(const y of [1.29,1.43,2.16,2.87,3.58,3.72])this.softBox(0,y,-4.67,4.12,(y===2.16||y===2.87)?.065:.112,.23,'#755038',this.scene,.024);
      this.softBox(0,1.23,-4.48,4.42,.16,.58,'#956746',this.scene,.036);
      for(const x of [-1.42,-.49,.49,1.42])for(const y of [1.79,2.51,3.23]){
        const glass=new T.Mesh(new T.PlaneGeometry(.84,.64),new T.MeshStandardMaterial({color:'#b8d8e0',metalness:.42,roughness:.19,transparent:true,opacity:.105,depthWrite:false}));
        glass.position.set(x,y,-4.759);this.scene.add(glass);
      }
      this.lathe(.10,2.13,-4.50,[[0,0],[.047,0],[.05,.09],[.024,.10],[.024,.18]],'#dcbd84');
      // A slanted, restrained pool of window light emphasizes the crossbars on low-power devices.
      const windowPrint=this.texture((c,w,h)=>{
        c.clearRect(0,0,w,h);
        const gradient=c.createLinearGradient(0,0,0,h);
        for(const [pos,col] of [[0,'rgba(244,180,103,.12)'],[.22,'rgba(255,204,135,.62)'],[.7,'rgba(250,187,117,.30)'],[1,'rgba(242,166,105,0)']])gradient.addColorStop(pos,col);
        c.fillStyle=gradient;
        for(let row=0;row<2;row++)for(let column=0;column<3;column++){
          const x=45+column*65+row*28,y=16+row*110;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+57,y+2);c.lineTo(x+82,y+104);c.lineTo(x+21,y+98);c.closePath();c.fill();
        }
      },320,248);
      this.windowPrint=new T.Mesh(new T.PlaneGeometry(4.45,4.9),new T.MeshBasicMaterial({map:windowPrint,transparent:true,opacity:.41,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending}));
      this.windowPrint.rotation.x=-Math.PI/2;this.windowPrint.rotation.z=-.22;this.windowPrint.position.set(.42,.011,-2.36);
      this.windowPrint.raycast=()=>{};this.scene.add(this.windowPrint);

      this.curtains=[];this.curtainProgress=0;
      this.target('window','可以拉动的窗帘',1.92,-4.48,{x:1.69,z:-3.33},()=>{
        const fabric=new T.MeshStandardMaterial({color:new T.Color('#ae9774').convertSRGBToLinear(),side:T.DoubleSide,roughness:.98,map:this.fabricTexture,bumpMap:this.fabricTexture,bumpScale:.008});
        for(const side of [-1,1]){
          const panel=new T.Group();panel.position.set(side*2.46,2.56,-4.41);this.scene.add(panel);
          const geo=new T.PlaneGeometry(1,2.7,60,18),pos=geo.attributes.position;
          const base=pos.array.slice();pos.setUsage(T.DynamicDrawUsage);
          // Both outer hems stay put. Cloth gathers along the rod without stretching its pleat depth or hardware.
          const cloth=new T.Mesh(geo,fabric);cloth.frustumCulled=false;cloth.castShadow=true;cloth.receiveShadow=true;cloth.userData.target='window';panel.add(cloth);
          const rings=[];for(let i=0;i<8;i++){
            const ring=this.mesh(new T.TorusGeometry(.057,.009,6,14),'#ac7750',panel,false);
            ring.rotation.y=Math.PI/2;ring.castShadow=false;rings.push(ring);
          }
          this.curtains.push({side,geo,base,rings});
        }
        this.shapeCurtains(0);
      });
      this.softBox(0,3.97,-4.41,5.12,.059,.059,'#9c7451',this.scene,.02);
      for(const x of [-2.63,2.63])this.sphere(x,3.97,-4.41,.070,'#9c7451');
      // Braided circular rug in the centre of the room.
      const rug=this.cylinder(0,.024,-.6,2.3,2.3,.04,'#d9cfb2',this.scene);rug.castShadow=false;
      const weave=this.texture((c,w,h)=>{
        c.fillStyle='#806747';c.fillRect(0,0,w,h);c.translate(w/2,h/2);
        for(let r=2;r<256;r+=2){c.strokeStyle=r%4?'#927852':'#735d41';c.lineWidth=.6;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
        for(const r of [198,205,227,239]){c.strokeStyle=r%2?'#c69b65':'#545438';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
        for(let i=0;i<240;i++){const a=i*Math.PI/120;c.strokeStyle='#fff2d52b';c.lineWidth=1;c.beginPath();c.moveTo(Math.cos(a)*16,Math.sin(a)*16);c.lineTo(Math.cos(a)*256,Math.sin(a)*256);c.stroke();}
      });weave.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());
      const rugTop=new T.Mesh(new T.CircleGeometry(2.29,80),new T.MeshStandardMaterial({map:weave,bumpMap:weave,bumpScale:.012,roughness:1}));rugTop.rotation.x=-Math.PI/2;rugTop.position.set(0,.045,-.6);rugTop.receiveShadow=true;this.scene.add(rugTop);
      this.contactShadow(0,-.6,5.15,5.15,.005,.2);this.contactShadow(0,-.65,2.1,1.8,.048,.34);
      for(const [x,z,w,d]of [[-4.65,-4.05,3,1.7],[4.65,-4.03,2.9,1.9],[-5.3,0,2.4,4.3],[-2.5,.3,2,1.7],[4.85,.65,2.8,2],[3.98,2.05,1.3,1.3],[-5.15,2.85,1.1,1.1]])this.contactShadow(x,z,w,d);
      const cord=[];this.fairyBulbs=[];
      for(let i=0;i<=48;i++){const x=-5.4+i*10.8/48,y=4.02-Math.sin(i/48*Math.PI)*.33;cord.push(new T.Vector3(x,y,-4.48));if(i%4===0){const bulb=this.sphere(x,y-.06,-4.46,.027,'#ffedbd');bulb.material=bulb.material.clone();bulb.material.emissive.set('#ffc979');bulb.material.emissiveIntensity=.4;bulb.castShadow=false;this.fairyBulbs.push(bulb);}}
      const fairyWire=new T.Line(new T.BufferGeometry().setFromPoints(cord),new T.LineBasicMaterial({color:'#a89976'}));fairyWire.raycast=()=>{};this.scene.add(fairyWire);
      // Bookshelf, with books grouped in four colour families.
      this.target('books','成长相册',-4.65,-4.05,{x:-3.3,z:-2.6},g=>{
        this.softBox(0,1.35,-.22,2.1,2.7,.13,'#553d30',g,.04);this.box(0,1.38,-.12,1.85,2.4,.04,'#654331',g,false);
        for(const y of [.18,1.05,1.94,2.65])this.box(0,y,.1,2.2,.11,.84,'#c5a476',g);
        for(const x of [-1.04,1.04])this.box(x,1.4,.08,.12,2.7,.82,'#c5a476',g);
        const source=window.ROOM_BOOK_CANVAS;
        const atlas=source?new T.CanvasTexture(source):new T.TextureLoader().load('assets/growth-spines.png');
        atlas.encoding=T.sRGBEncoding;atlas.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());
        const ink=new T.MeshStandardMaterial({map:atlas,color:0xffffff,transparent:true,alphaTest:.12,roughness:1,depthWrite:false});
        const spineColors=['#63836e','#9b5d3d','#785044','#52687a','#96795b','#81715c'];
        for(let row=0;row<3;row++)for(let i=0;i<6;i++){
          const h=.43+(i%3)*.065,base=[.24,1.11,2.00][row],book=this.softBox(-.8+i*.29,base+h/2,.30,.22,h,.36,spineColors[(i+(row===2?0:2-row))%6],g,.018);
          book.rotation.z=i===3&&row!==2?.065:0;
          const titleIndex=(2-row)*6+i;
          const geo=new T.PlaneGeometry(.083,h*.83),uv=geo.attributes.uv;
          for(let j=0;j<uv.count;j++)uv.setXY(j,(i*64+uv.getX(j)*64)/512,1-(256*(2-row+1)-256*uv.getY(j))/1024);
          const lettering=new T.Mesh(geo,ink);lettering.position.z=.181;
          lettering.userData.bookTitle=window.BIRTHDAY_BOOKS.titles[titleIndex];
          lettering.raycast=()=>{};book.add(lettering);
        }
      });this.obstacle(-4.65,-4.05,2.25,.9);
      // Window plant: a dormant sprout turns into a flower after watering.
      this.target('plant','窗边的小花',0,-4.25,{x:0,z:-2.7},g=>{
        this.cylinder(0,1.43,0,.23,.16,.37,'#c99c7c',g);this.cylinder(0,1.63,0,.24,.24,.05,'#b28e6b',g);
        this.box(0,1.85,0,.035,.45,.035,'#799268',g,false);
        for(const side of [-1,1]){const leaf=this.sphere(side*.11,1.85,.01,.13,'#9aae7d',g);leaf.scale.set(1,.42,.5);leaf.rotation.z=side*.6;}
        this.bloom=new T.Group();this.bloom.position.set(0,2.12,0);g.add(this.bloom);this.bloom.visible=false;
        for(let i=0;i<6;i++){const a=i*Math.PI/3;this.sphere(Math.cos(a)*.11,Math.sin(a)*.11,0,.09,'#dca9a2',this.bloom);}this.sphere(0,0,.06,.065,'#e6c77c',this.bloom);
      });
      // Device-local time: a brass-rimmed dial with independent live hands.
      const clockTexture=this.texture((c,w,h)=>{
        c.translate(w/2,h/2);
        const face=c.createRadialGradient(-38,-45,5,0,0,123);
        face.addColorStop(0,'#fff5df');face.addColorStop(1,'#dfbc88');
        c.fillStyle=face;c.beginPath();c.arc(0,0,124,0,Math.PI*2);c.fill();
        c.strokeStyle='#a1784c';c.lineWidth=1.2;c.beginPath();c.arc(0,0,114,0,Math.PI*2);c.stroke();
        for(let i=0;i<60;i++){c.save();c.rotate(i*Math.PI/30);c.fillStyle=i%5?'#bda176':'#694930';c.fillRect(i%5?-.6:-1.6,-108,i%5?1.2:3.2,i%5?5:10);c.restore();}
        c.fillStyle='#553b2a';c.font='19px Georgia';c.textAlign='center';c.textBaseline='middle';
        for(let i=1;i<=12;i++){const angle=i*Math.PI/6;c.fillText(String(i),88*Math.sin(angle),-88*Math.cos(angle));}
      },256,256);
      this.target('clock','走动的挂钟',2.9,-4.61,{x:2.6,z:-2.9},g=>{
        const frame=this.cylinder(0,2.65,0,.48,.48,.1,'#9b7147',g);frame.rotation.x=Math.PI/2;
        const rim=new T.Mesh(new T.TorusGeometry(.439,.027,8,36),this.material('#d5bc8e'));rim.position.set(0,2.65,.055);g.add(rim);
        const face=this.plane(0,2.65,.061,.84,.84,clockTexture,g);face.material.transparent=true;
        this.clockHands=[[.20,.026,'#563d30'],[.29,.016,'#563d30'],[.32,.007,'#b45a42']].map(([length,width,col],i)=>{
          const pivot=new T.Group();pivot.position.set(0,2.65,.071+i*.007);g.add(pivot);
          const hand=this.box(0,length/2-.035,0,width,length,.007,col,pivot,false);hand.castShadow=false;return pivot;
        });
        this.sphere(0,2.65,.095,.024,'#dbbd85',g);
      });
      this.target('drawer','带锁的抽屉',4.65,-4.03,{x:4.15,z:-2.5},g=>{
        this.softBox(0,.73,0,1.9,1.25,.9,'#654331',g,.05);this.softBox(0,1.4,0,2.1,.16,1.06,'#956746',g,.055);
        for(const y of [.43,.86]){this.softBox(0,y,.47,1.69,.29,.11,'#aa7a50',g,.031);this.softBox(0,y,.533,1.49,.16,.027,'#956746',g,.012);const pull=this.mesh(new T.TorusGeometry(.061,.015,8,20),'#d5bc8e',g,false);pull.position.set(0,y,.583);}
        this.upperDrawer=new T.Group();this.upperDrawer.position.set(0,1.19,.47);g.add(this.upperDrawer);
        this.softBox(0,0,0,1.69,.29,.11,'#aa7a50',this.upperDrawer,.032);this.softBox(0,0,.059,1.49,.16,.028,'#956746',this.upperDrawer,.012);
        this.sphere(0,0,.08,.055,'#947953',this.upperDrawer);
        this.box(0,-.09,-.33,1.55,.08,.67,'#b99570',this.upperDrawer);
        for(const x of [-.8,.8])this.box(x,.02,-.32,.07,.18,.67,'#bc9f77',this.upperDrawer);
        this.box(.16,-.011,-.26,.34,.06,.33,'#d8be83',this.upperDrawer);
        for(const x of [-.76,.76])for(const z of [-.32,.32])this.box(x,.15,z,.14,.3,.14,'#a08b65',g);
        this.box(.38,1.67,0,.4,.4,.13,'#a6b78e',g);this.box(.38,1.67,.08,.28,.28,.02,'#eee2bb',g);
      });this.obstacle(4.65,-4.03,2.1,1.06);
      // Linen upholstery is curved under load, with seams, separate cushions and a woven throw.
      const sofa=new T.Group();sofa.position.set(-5.3,0,0);this.scene.add(sofa);
      this.softBox(0,.48,0,1.48,.54,3.20,'#716b46',sofa,.15);
      this.softBox(-.53,.94,0,.45,1.05,3.20,'#777349',sofa,.17);
      for(const z of [-1.48,1.48]){
        this.softBox(.022,.80,z,1.51,.65,.35,'#777349',sofa,.14);
        const arm=this.cushion(.021,1.078,z,1.49,.28,.36,'#848056',sofa);arm.rotation.y=-Math.sign(z)*.044;
      }
      for(const z of [-.9,0,.9]){
        this.cushion(.16,.875,z,1.03,.23,.86,'#a09667',sofa,false,.003*(-z));
        this.cushion(-.37,1.26,z,.33,.70,.87,'#848056',sofa,true,.20);
      }
      this.cushion(-.03,1.13,-1.00,.30,.55,.54,'#ceb993',sofa,true,.34).rotation.x=.25;
      this.cushion(-.04,1.13,1.00,.26,.52,.49,'#9c624d',sofa,true,.27).rotation.x=-.23;
      for(const x of [-.51,.52])for(const z of [-1.23,1.23])this.lathe(x,0,z,[[0,0],[.074,0],[.082,.05],[.106,.165],[.10,.24],[0,.24]],'#654331',sofa);
      const throwShape=new T.PlaneGeometry(.92,.60,24,22),tp=throwShape.attributes.position;
      for(let i=0;i<tp.count;i++){
        const x=tp.getX(i),q=tp.getY(i)+.30,t=q/.60;
        tp.setXYZ(i,.25+t*.63,1.00-Math.pow(Math.max(0,t-.55),1.08)*1.38+.022*Math.sin(x*36+t*4),-1.00+x+.04*Math.sin(t*7+x*16));
      }
      throwShape.computeVertexNormals();const blanket=this.mesh(throwShape,'#c3a97f',sofa,false);
      blanket.material=blanket.material.clone();blanket.material.side=T.DoubleSide;
      this.obstacle(-5.3,0,1.65,3.5);
      // Small sleeping cat; a quiet extra interaction.
      this.target('cat','打盹的小猫',-4.9,.35,{x:-3.7,z:.6},g=>this.buildCat(g));
      // Side lamp.
      this.target('lamp','沙发边的落地灯',-5.15,2.85,{x:-3.77,z:2.85},g=>{
        this.cylinder(0,.08,0,.33,.38,.12,'#a7a08a',g);this.lathe(0,0,0,[[0,.10],[.105,.10],[.11,.24],[.049,.34],[.035,1.92],[.056,2.1],[.09,2.18],[0,2.25]],'#d5bc8e',g);
        const shadeGeo=new T.CylinderGeometry(.29,.56,.49,72,12,true),sp=shadeGeo.attributes.position;
        for(let i=0;i<sp.count;i++){const x=sp.getX(i),z=sp.getZ(i),a=Math.atan2(z,x);const f=1+.036*Math.cos(a*24);sp.setX(i,x*f);sp.setZ(i,z*f);}shadeGeo.computeVertexNormals();
        this.lampShade=this.mesh(shadeGeo,'#c3a97f',g,false);this.lampShade.position.y=2.40;this.lampShade.material=this.lampShade.material.clone();
        this.lampShade.material.side=T.DoubleSide;this.lampShade.material.emissive.set('#ffc36e');this.lampShade.material.emissiveIntensity=.12;this.lampShade.castShadow=false;
      });
      this.lampGlow=this.glow(this.scene,-5.15,2.24,2.85,1.35,.24);
      this.obstacle(-5.15,2.85,.8,.8);
      // Writing desk and the envelope.
      this.target('letter','写给你的信',4.85,.65,{x:3.15,z:.65},g=>{
        this.softBox(0,1.14,0,2.05,.14,1.25,'#c4a57f',g);for(const x of [-.83,.83])for(const z of [-.45,.45])this.box(x,.56,z,.11,1.05,.11,'#a68e6b',g);
        const paper=this.texture((c,w,h)=>{c.fillStyle='#fffae6';c.fillRect(0,0,w,h);c.strokeStyle='#c5b994';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h*.55);c.lineTo(w,0);c.stroke();c.fillStyle='#c38f80';c.beginPath();c.arc(w/2,h*.52,25,0,Math.PI*2);c.fill();c.fillStyle='#fff7dd';c.textAlign='center';c.font='25px serif';c.fillText('♥',w/2,h*.54+7);},512,320);
        const env=this.plane(-.27,1.22,.12,.7,.44,paper,g);env.rotation.x=-Math.PI/2;env.rotation.z=.12;
        for(let i=0;i<3;i++)this.box(.55,1.23+i*.08,-.13,.43,.07,.55,['#a5b19a','#ddc698','#b8a595'][i],g);
        this.cylinder(-.7,1.4,-.3,.11,.1,.33,'#b1bd9b',g);for(let i=0;i<3;i++){const p=this.box(-.75+i*.05,1.7,-.3,.018,.35,.018,'#b69b73',g);p.rotation.z=(i-1)*.15;}
      });this.obstacle(4.85,.65,2.05,1.25);
      // Desk chair.
      this.box(3.98,.62,2.05,.75,.12,.75,'#bac1a2');this.box(3.98,1.12,2.38,.75,.9,.1,'#a7b292');for(const x of [3.7,4.26])for(const z of [1.78,2.32])this.box(x,.3,z,.08,.6,.08,'#a39475');this.obstacle(3.98,2.05,.8,.9);
      // Record player on a low table.
      this.target('music','旧唱片机',-2.5,.3,{x:-1.2,z:1.4},g=>{
        this.box(0,.72,0,1.3,.12,1.04,'#bb9c74',g);for(const x of [-.5,.5])for(const z of [-.36,.36])this.box(x,.36,z,.08,.72,.08,'#a18c66',g);
        this.softBox(0,.91,0,1.08,.20,.79,'#754b2f',g,.045);const cover=this.softBox(0,1.30,-.43,1.08,.67,.068,'#ac7750',g,.028);cover.rotation.x=-.28;
        this.disc=new T.Group();this.disc.position.set(-.12,1.05,.03);g.add(this.disc);
        const vinyl=this.cylinder(0,0,0,.325,.325,.018,'#222926',this.disc);
        vinyl.material=vinyl.material.clone();vinyl.material.roughness=.29;
        for(let i=0;i<11;i++){const groove=this.mesh(new T.TorusGeometry(.107+i*.019,.0006,4,42),'#696354',this.disc,false);groove.rotation.x=Math.PI/2;groove.position.y=.010;groove.castShadow=false;}
        this.cylinder(0,.011,0,.088,.088,.006,'#b48b50',this.disc);
        this.sphere(.21,.018,.02,.021,'#e4ba76',this.disc);
        const arm=this.box(.31,1.09,.1,.025,.035,.4,'#d6c5a0',g);arm.rotation.y=-.5;
      });this.obstacle(-2.5,.3,1.4,1.15);
      // Central birthday gift: the lid opens to reveal the cake.
      this.target('gift','最后的礼盒',0,-.65,{x:0,z:1.25},g=>{
        this.giftLights=[];
        for(let i=0;i<5;i++){
          const x=(i-2)*.17,z=.66,y=.755;
          this.cylinder(x,y-.058,z,.06,.068,.04,'#ad8050',g);
          const bulb=this.sphere(x,y,z,.046,'#af8b61',g);
          bulb.material=bulb.material.clone();bulb.castShadow=false;
          this.giftLights.push(bulb);
        }
        this.lathe(0,0,0,[[0,.55],[.91,.55],[.99,.57],[1.022,.61],[1.03,.65],[1.012,.681],[.99,.694],[0,.694]],'#956746',g);
        this.cylinder(0,.687,0,1.013,1.013,.02,'#a57b53',g);
        this.cylinder(0,.703,0,.86,.86,.018,'#f3edda',g);
        const stitch=new T.Mesh(new T.TorusGeometry(.806,.008,5,64),this.material('#d5bc8e'));
        stitch.rotation.x=-Math.PI/2;stitch.position.y=.714;g.add(stitch);
        this.giftBoxShell=new T.Group();g.add(this.giftBoxShell);
        const tag=this.softBox(.34,.91,.514,.18,.22,.022,'#ebcea0',this.giftBoxShell,.014);tag.rotation.z=-.13;
        const stamp=this.sphere(.34,.925,.532,.035,'#ad5a43',this.giftBoxShell);stamp.scale.z=.22;
        this.lathe(0,0,0,[[0,.043],[.13,.043],[.16,.08],[.12,.16],[.105,.32],[.145,.46],[.19,.53],[.18,.56],[0,.56]],'#755038',g);
        for(let foot=0;foot<3;foot++){
          const leg=new T.Group();leg.rotation.y=foot*Math.PI*2/3;g.add(leg);
          const profile=new T.Shape();profile.moveTo(.08,.24);profile.bezierCurveTo(.27,.23,.35,.08,.59,.075);profile.lineTo(.62,.037);profile.lineTo(.52,.019);profile.bezierCurveTo(.35,.02,.25,.095,.08,.105);profile.closePath();
          const shoe=this.mesh(new T.ExtrudeGeometry(profile,{depth:.08,bevelEnabled:true,bevelSegments:3,bevelThickness:.023,bevelSize:.021,curveSegments:10}), '#755038',leg,false);shoe.position.z=-.04;
        }
        for(const x of [-.47,.47])this.box(x,.93,0,.07,.5,.96,'#b6c39d',this.giftBoxShell);for(const z of [-.47,.47])this.box(0,.93,z,.88,.5,.07,'#b6c39d',this.giftBoxShell);
        this.box(0,.93,.51,.15,.5,.013,'#e2c89b',this.giftBoxShell);
        this.giftLid=new T.Group();this.giftLid.position.y=1.21;g.add(this.giftLid);this.softBox(0,0,0,1.06,.12,1.06,'#c4d0ac',this.giftLid,.028);this.box(0,.07,0,.15,.015,1.08,'#e3cea4',this.giftLid);this.box(0,.08,0,1.08,.015,.15,'#e3cea4',this.giftLid);
        for(const side of [-1,1]){
          const ribbonGeo=new T.PlaneGeometry(1,1,34,4),rp=ribbonGeo.attributes.position;
          for(let i=0;i<rp.count;i++){
            const t=rp.getX(i)+.5,v=rp.getY(i),a=t*Math.PI*2,w=Math.sin(Math.PI*t);
            rp.setXYZ(i,side*(.045+.32*w),.087+.12*w+.078*Math.sin(a)*w,v*.077*(.42+.58*w)+.036*Math.sin(a));
          }
          ribbonGeo.computeVertexNormals();
          const bow=this.mesh(ribbonGeo,'#d5bc8e',this.giftLid,false);bow.material=bow.material.clone();bow.material.side=T.DoubleSide;
        }
        this.softBox(0,.148,0,.11,.075,.14,'#d5bc8e',this.giftLid,.029);
        this.buildCake(g);
      });this.obstacle(0,-.65,2.1,2.1);
      // Wall art, entry door and a scattering of birthday balloons.
      // One original oil landscape in a walnut frame, and a separate pressed-herb print.
      const picture=this.texture((c,w,h)=>{c.fillStyle='#b2a17a';c.fillRect(0,0,w,h);},720,480);
      const renderPainting=image=>{
        const c=picture.image.getContext('2d');c.drawImage(image,0,0,720,480);picture.needsUpdate=true;
      };
      if(window.ROOM_ART_CANVAS)renderPainting(window.ROOM_ART_CANVAS);
      else if(typeof Image==='function'){const canvasImage=new Image();canvasImage.onload=()=>renderPainting(canvasImage);canvasImage.src='assets/wall-landscape.webp';}
      const botanical=this.texture((c,w,h)=>{
        c.fillStyle='#dfcca6';c.fillRect(0,0,w,h);
        const ink=['#647347','#7e8960','#555e3c','#a2a174'];
        for(let i=0;i<4;i++){
          const x=155+i*20,y=73+i*8,k=.95-i*.12;
          c.beginPath();c.moveTo(200,382);c.bezierCurveTo(x+38,278,x-19,191,x,y);c.strokeStyle='#626b47';c.lineWidth=3.3-i*.24;c.stroke();
          for(let j=0;j<7;j++){
            const z=j/7,t=j%2?1:-1,py=300-j*31+i*8,px=x+19+z*20-4*i;
            c.save();c.translate(px,py);c.scale(k,k);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(t*38,-22,t*54,-9,t*48,-37);c.bezierCurveTo(t*17,-45,t*1,-15,0,0);c.fillStyle=ink[(i+j)%4];c.fill();
            c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(t*28,-15,t*42,-32);c.strokeStyle='#b4ae79';c.lineWidth=.9;c.stroke();c.restore();
          }
        }
      },360,440);
      const hang=(x,y,z,w,h,a,texture)=>{
        const f=new T.Group();f.position.set(x,y,z);f.rotation.y=a;this.scene.add(f);
        this.softBox(0,0,0,w+.088,h+.088,.084,'#553d30',f,.022);
        this.softBox(0,0,.048,w+.005,h+.005,.029,'#a0784f',f,.012);
        this.softBox(0,0,.065,w-.074,h-.074,.019,'#d0b78e',f,.006);
        const canvas=this.plane(0,0,.078,w-.19,h-.19,texture,f);canvas.material.bumpMap=texture;canvas.material.bumpScale=.004;canvas.material.roughness=.95;
        return f;
      };
      const leftArt=hang(-6.18,2.64,.0,2.0,1.39,Math.PI/2,picture);
      window.BirthdayPortrait?.load(0).then(photo=>{
        if(!photo)return;
        const portrait=this.texture((c,w,h)=>{
          c.fillStyle='#e9dfc6';c.fillRect(0,0,w,h);
          const k=Math.min((w-85)/photo.width,(h-108)/photo.height);
          const pw=photo.width*k,ph=photo.height*k;
          c.drawImage(photo,(w-pw)/2,(h-ph)/2,pw,ph);
        },568,800);
        this.scene.remove(leftArt);
        hang(-6.18,2.64,.0,1.23,1.69,Math.PI/2,portrait);
        this.renderer.shadowMap.needsUpdate=true;
      });
      hang(6.15,2.28,-1.42,1.64,1.16,-Math.PI/2,picture);
      hang(6.15,2.12,.30,.82,.97,-Math.PI/2,botanical);
      this.box(6.05,1.35,-.61,.32,.069,2.64,'#bd9e79',this.scene,false);
      this.cylinder(5.97,1.52,.19,.092,.083,.23,'#a6b78e');
      this.cylinder(5.98,1.51,-1.53,.086,.073,.20,'#c99c7c');

      this.box(-3.7,1.65,4.65,1.75,3.3,.1,'#a6b295');this.box(-3.7,1.73,4.58,1.45,2.9,.03,'#afbb9d');this.sphere(-3.1,1.55,4.51,.07,'#b7a174');
      this.target('postcard','墙上的明信片',6.0,-1.62,{x:5.1,z:-1.60},g=>{
        g.rotation.y=Math.PI/2;
        this.box(0,1.67,0,.81,.61,.12,'#674936',g);this.box(0,1.67,-.075,.68,.49,.03,'#f0d2a0',g);
        this.box(0,1.56,-.099,.35,.022,.012,'#a68054',g,false);this.box(0,1.63,-.1,.44,.023,.012,'#a68054',g,false);
        this.sphere(.21,1.77,-.105,.066,'#ab6656',g);
      });
      for(let i=0;i<3;i++){const x=5.3+(i-1)*.35,z=-2.6+(i%2)*.25;const balloon=this.sphere(x,2.5+(i%2)*.4,z,.25,['#d3a69a','#b9c69e','#dec68e'][i]);balloon.scale.y=1.25;const pts=[new T.Vector3(x,.4,z),new T.Vector3(x-.05,1.3,z),new T.Vector3(x,2.2+(i%2)*.4,z)];this.scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:'#b5ac8c'})));}
      const particles=[];for(let i=0;i<32;i++)particles.push(Math.sin(i*7.9)*5, .3+(i%12)*.27,Math.cos(i*3.2)*4);
      this.dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(particles,3)),new T.PointsMaterial({color:'#fff7d9',size:.025,transparent:true,opacity:.65}));this.scene.add(this.dust);
    }
    resize(){
      const w=Math.max(1,this.canvas.clientWidth||innerWidth),h=Math.max(1,this.canvas.clientHeight||innerHeight);
      // Bound fill-rate on high-DPI displays while keeping fine edges on phones.
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(3200000/(w*h))));
      this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.fov=w<h?76:67;this.camera.updateProjectionMatrix();
      const size=this.mobile||w<720?1024:2048;
      if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(size,size);}
      this.renderer.shadowMap.needsUpdate=true;
    }
    pointerPoint(e){
      return window.RoomScreen.point(this.canvas,e.clientX,e.clientY);
    }
    bindPointer(){
      let drag=null;
      this.canvas.addEventListener('pointerdown',e=>{
        if(drag||!this.active||e.button!==0)return;
        this.canvas.focus({preventScroll:true});
        drag={id:e.pointerId,last:this.pointerPoint(e),distance:0};
        try{this.canvas.setPointerCapture?.(e.pointerId);}catch{}
      });
      this.canvas.addEventListener('pointermove',e=>{
        if(!drag||drag.id!==e.pointerId||!this.active)return;
        const p=this.pointerPoint(e),dx=p.x-drag.last.x,dy=p.y-drag.last.y;
        drag.distance+=Math.abs(dx)+Math.abs(dy);
        if(drag.distance>5){this.cancelPath();const touch=e.pointerType==='touch';this.yaw-=dx*(touch?.0065:.004);this.pitch=Math.max(-.62,Math.min(.55,this.pitch-dy*(touch?.0042:.003)));}
        drag.last=p;
      });
      this.canvas.addEventListener('pointerup',e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const click=drag.distance<7;drag=null;
        if(click&&this.active){const p=this.pointerPoint(e),target=this.pick(p.x,p.y);if(target)this.onSelect(target);}
      });
      for(const name of ['pointercancel','lostpointercapture'])this.canvas.addEventListener(name,e=>{if(e.pointerId===drag?.id)drag=null;});
      window.addEventListener('roomorientationchange',()=>{drag=null;});
    }
    pick(x,y){
      const w=this.canvas.clientWidth||1,h=this.canvas.clientHeight||1;
      this.ray.setFromCamera(new T.Vector2((x??w/2)/w*2-1,1-(y??h/2)/h*2),this.camera);
      const hits=this.ray.intersectObjects(this.scene.children,true).filter(h=>{
        if(!h.object.isMesh&&!h.object.isSprite)return false;
        for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
        return true;
      });
      if(!hits.length)return null;let o=hits[0].object;
      while(o){if(o.userData.target)return this.targets[o.userData.target];o=o.parent;}return null;
    }
    nearby(){const faced=this.pick();if(faced&&this.distance(faced)<3.15)return faced;let best=null,d=2.25;for(const target of Object.values(this.targets)){const dist=this.distance(target);const dx=target.x-this.position.x,dz=target.z-this.position.z;const facing=(-Math.sin(this.yaw)*dx-Math.cos(this.yaw)*dz)/Math.max(dist,.01);if(dist<d&&facing>.25){best=target;d=dist;}}return best;}
    distance(t){return Math.hypot(t.x-this.position.x,t.z-this.position.z);}
    free(x,z){const r=.23;return x>-6+r&&x<6-r&&z>-4.5+r&&z<4.5-r&&!this.obstacles.some(o=>x>o.left-r&&x<o.right+r&&z>o.back-r&&z<o.front+r);}
    move(dx,dz){const oldX=this.position.x,oldZ=this.position.z;if(this.free(oldX+dx,oldZ))this.position.x+=dx;if(this.free(this.position.x,oldZ+dz))this.position.z+=dz;return this.position.x!==oldX||this.position.z!==oldZ;}
    route(target){
      // Breadth-first grid navigation keeps click-to-approach routes outside furniture.
      const step=.3, key=(x,z)=>x+','+z, cell=p=>({x:Math.round(p.x/step),z:Math.round(p.z/step)});
      const start=cell(this.position),goal=cell(target.approach),queue=[start],seen=new Map([[key(start.x,start.z),null]]);
      let end=null;
      for(let i=0;i<queue.length&&i<5000;i++){const p=queue[i];if(p.x===goal.x&&p.z===goal.z){end=p;break;}for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,z:p.z+dz},k=key(n.x,n.z);if(!seen.has(k)&&this.free(n.x*step,n.z*step)){seen.set(k,p);queue.push(n);}}}
      if(!end)return false;const route=[];while(end){route.unshift({x:end.x*step,z:end.z*step});end=seen.get(key(end.x,end.z));}route.shift();route.push(target.approach);this.path=route;return true;
    }
    goTo(id,callback){const t=this.targets[id];if(!t||!this.route(t))return false;this.arrival=()=>{this.lookAt(t);callback?.();};return true;}
    lookAt(t){this.yaw=Math.atan2(-(t.x-this.position.x),-(t.z-this.position.z));this.pitch=t.id==='clock'?.13:t.id==='cat'?-.27:-.12;}
    cancelPath(){this.path=[];this.arrival=null;}
    stop(){this.cancelPath();this.moving=false;}
    update(dt,keys,stick){this.moving=false;if(!this.active)return;let forward=stick?-stick.y:0,side=stick?stick.x:0;if(keys.has('KeyW')||keys.has('ArrowUp'))forward++;if(keys.has('KeyS')||keys.has('ArrowDown'))forward--;if(keys.has('KeyD'))side++;if(keys.has('KeyA'))side--;if(keys.has('ArrowLeft'))this.yaw+=dt*1.6;if(keys.has('ArrowRight'))this.yaw-=dt*1.6;if(forward||side){this.cancelPath();const len=Math.max(1,Math.hypot(forward,side)),speed=2.65*dt;this.moving=this.move((-Math.sin(this.yaw)*forward+Math.cos(this.yaw)*side)/len*speed,(-Math.cos(this.yaw)*forward-Math.sin(this.yaw)*side)/len*speed);}else if(this.path.length){const p=this.path[0],dx=p.x-this.position.x,dz=p.z-this.position.z,d=Math.hypot(dx,dz),step=Math.min(d,2.7*dt);this.moving=this.move(dx/(d||1)*step,dz/(d||1)*step);if(d<.06)this.path.shift();if(!this.path.length){const done=this.arrival;this.arrival=null;done?.();}}}
    setProgress(state){
      if(state.opened&&!this.opened)this.openStarted=performance.now();
      this.giftLights.forEach((bulb,i)=>{
        const lit=i<state.hearts.length;bulb.material.color.set(lit?'#ffe2a0':'#a88a61');bulb.material.emissive.set(lit?'#ffc35b':'#35221b');bulb.material.emissiveIntensity=lit?1.65:.06;
      });
      this.opened=state.opened;this.bloom.visible=state.hearts.includes('plant');this.cake.visible=state.opened;
      this.giftBoxShell.visible=!state.opened;this.giftLid.visible=!state.blown;this.flame.visible=state.opened&&!state.blown;this.flameGlow.visible=this.flame.visible;
      this.night=state.opened;
      if(this.night!==this.yardNight){this.yardNight=this.night;
        const s=this.yardSky;s.skyAttr.array.set(this.night?s.night:s.day);s.skyAttr.needsUpdate=true;
        this.yardMoon.visible=this.night;
        this.yardFoliage.forEach((m,i)=>m.color.copy(this.yardColors[i]).multiplyScalar(this.night?.54:1));
      }
      this.shut=!!state.effects?.curtain;this.onLight=!!state.effects?.lamp;this.onMusic=!!state.effects?.record;
      this.drawerOpen=state.hearts.includes('drawer');
      const shadowState=[this.bloom.visible,this.opened,state.blown,this.shut,this.drawerOpen].join(':');
      if(this.shadowState!==shadowState){this.renderer.shadowMap.needsUpdate=true;this.shadowState=shadowState;}
      this.remaining=new Set(['letter','books','clock','drawer','plant','gift','music'].filter(id=>!state.hearts.includes(id)&&!(id==='gift'&&state.blown)));
    }
    shapeCurtains(close){
      const width=.61+1.83*close;
      for(const {side,geo,base,rings} of this.curtains){
        const pos=geo.attributes.position;
        for(let i=0;i<pos.count;i++){
          const u=base[3*i]+.5,y=base[3*i+1],t=(1.35-y)/2.7;
          const phase=2*Math.PI*(7*u+.050*Math.sin(5*u+1.8*t)+.055*t*side);
          const ripple=Math.cos(phase)+.17*Math.cos(phase*2+.6);
          const fall=.064*Math.sin(t*Math.PI)*Math.sin(u*Math.PI)*(1-.78*close);
          const x=-side*(width*u+fall);
          const hem=t**6*(.026*Math.cos(phase)+.019*Math.sin(5.8*u+side));
          const depth=.014*t*Math.sin(8*u+side)+(.062-.014*close)*ripple*(.82+.18*t);
          pos.setXYZ(i,x,y+.18*t+hem,depth);
        }
        pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
        rings.forEach((ring,i)=>{
          const u=.035+i*.93/7;
          ring.position.set(-side*width*u,1.41,0);
        });
      }
    }
    petCat(){this.catPetAt=performance.now();}
    render(time){
      const seconds=Math.floor(Date.now()/1000);
      if(seconds!==this.clockTick&&this.clockHands){
        this.clockTick=seconds;const time=BirthdayClock.read();
        [time.hour,time.minute,time.second].forEach((angle,i)=>{this.clockHands[i].rotation.z=-angle*Math.PI/180;});
      }
      if(this.catBody){
        const breath=this.reducedMotion?0:Math.sin(time*.00172);
        this.catBody.scale.y=1+breath*.009;this.catBody.scale.z=1+breath*.006;
      }
      this.camera.position.set(this.position.x,1.65+(!this.reducedMotion&&this.moving?Math.sin(time/110)*.014:0),this.position.z);this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
      for(const m of this.markers){m.marker.visible=this.remaining?.has(m.id)&&this.distance(this.targets[m.id])<2.45;m.marker.position.y=m.base+(this.reducedMotion?0:Math.sin(time/800)*.035);}
      if(!this.reducedMotion)this.dust.rotation.y=time/130000;
      const p=this.night?(this.reducedMotion?1:Math.min(1,Math.max(0,(time-this.openStarted)/1300))):0,ease=1-Math.pow(1-p,3);
      const arc=Math.sin(p*Math.PI);
      this.giftLid.position.set(-.76*ease,1.21+.58*ease+.37*arc,.13*ease);
      this.giftLid.rotation.z=-.69*ease;this.giftLid.rotation.y=-.24*ease;
      if(this.cake?.visible)this.cake.scale.setScalar(.86+.14*ease);
      if(this.night&&p<1){this.renderer.shadowMap.needsUpdate=true;this.shadowWasAnimating=true;}
      else if(this.shadowWasAnimating){this.renderer.shadowMap.needsUpdate=true;this.shadowWasAnimating=false;}
      const mix=this.night?ease:0;
      // Separate cool window fill from warm practical light; keep enough shadow detail for touch play.
      this.ambient.intensity=.62-.12*mix;this.fill.intensity=.24-.045*mix;
      this.ambient.color.set('#fff4e2').lerp(this.softWarmSky,mix);this.ambient.groundColor.set('#ba9e86').lerp(this.softWarmGround,mix);
      this.sun.intensity=1.93-1.58*mix;this.sun.color.set('#f3d5a2').lerp(this.nightSun,mix);
      this.windowLight.intensity=.82-.16*mix;this.windowLight.color.set('#b8d2ff').lerp(this.nightWindow,mix);
      this.lampLight.intensity=this.onLight?2.65+mix*.58:.86+mix*.80;
      this.sofaBounce.intensity=1.12+mix*.38;this.tableBounce.intensity=.94+mix*.29;
      this.lampShade.material.emissiveIntensity=this.onLight?.95:.20+.34*mix;
      this.lampGlow.material.opacity=this.onLight?.68:.10+mix*.25;
      const previous=this.curtainProgress,goal=this.shut?1:0;
      const elapsed=this.curtainFrame===undefined?16:Math.max(0,Math.min(60,time-this.curtainFrame));
      this.curtainFrame=time;
      this.curtainProgress=this.reducedMotion||Math.abs(goal-previous)<.003 ? goal : previous+(goal-previous)*(1-Math.exp(-elapsed/102));
      if(this.curtainProgress!==previous){
        this.shapeCurtains(this.curtainProgress);this.renderer.shadowMap.needsUpdate=true;
      }
      const drape=this.curtainProgress;
      this.sun.intensity*=1-.69*drape;this.windowLight.intensity*=1-.66*drape;
      this.windowPrint.material.opacity=(.49-.37*mix)*(1-.96*drape);
      this.ambient.intensity+=.062*drape;this.sofaBounce.intensity+=.18*drape;this.tableBounce.intensity+=.15*drape;
      const front=this.drawerOpen?.88:.47;
      if(Math.abs(front-this.upperDrawer.position.z)>.005){this.upperDrawer.position.z=this.reducedMotion?front:this.upperDrawer.position.z+(front-this.upperDrawer.position.z)*.22;this.renderer.shadowMap.needsUpdate=true;}
      if(this.onMusic&&!this.reducedMotion)this.disc.rotation.y=time*.004;
      const flicker=this.reducedMotion?1:1+Math.sin(time*.008)*.035+Math.sin(time*.017)*.02;
      this.candleLight.intensity=this.flame.visible?3.95*flicker:0;this.flameGlow.material.opacity=.92*flicker;
      this.pendantLight.intensity=1.27+mix*.26;this.pendantGlow.material.opacity=.27+mix*.06;
      this.flame.scale.y=flicker;for(const bulb of this.fairyBulbs)bulb.material.emissiveIntensity=.4+1.4*mix;
      this.renderer.render(this.scene,this.camera);
    }
  }
  window.BirthdayRoom=BirthdayRoom;
})();
