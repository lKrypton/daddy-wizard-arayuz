// Draws the shared brass plates, seals and textures once and hands them to the stylesheet as variables.
(() => {
  'use strict';
  const html=document.documentElement;
  function scale(){
    const k=Math.max(.55,Math.min(1.35,Math.min(innerWidth/1920,innerHeight/1080)**.78));
    html.style.setProperty('--zoom',k);
    html.style.setProperty('--limit',Math.floor(innerHeight*.64/k)-95+'px');
    html.style.setProperty('--wheel',Math.min(innerWidth/1040,innerHeight/1070,1.38));
  }
  function ornaments(){
    if(typeof ddwzGilding!=='function')return;
    const {plate,line,orbit,spark,glow,gleam,gold,light,tau}=ddwzGilding();
    // Resolve against the kit on the web, file:// and cfx-nui-ddwz_ui.
    const kit=document.querySelector('script[src$="/pen.js"]')?.src;
    if(kit){
      const objects={tome:7,orrery:6,quill:18,scroll:19,wand:5,key:9,jewel:10,elixir:1,healing:0};
      for(const [name,id] of Object.entries(objects)){
        const url=new URL('assets/object-'+id+'.webp',kit);
        html.style.setProperty('--ddwz-'+name,'url("'+url.href+'")');
      }
    }

    // A small hand-engraved device for each of the four default signals.
    const devices={
      success:['#91f4ce','M-9 11C-2 4 4 0 9 -10 M-5 6C-11 -6 1 -9 12 -12C9 1 7 7 -5 6 M-3 3L-2 -3 M2 -1L6 -2'],
      warning:['#ffd278','M0 12C-13 8 -7 -1 -5 -4Q-6 1 -3 1C1 -5 1 -9 -1 -13C10 -7 10 7 0 12 M0 10Q-4 7 1 1Q4 7 0 10'],
      error:['#ff9985','M-11 -6L-4 -11L2 -10L-2 -2L2 0L-4 9Z M-1 11L10 -6L5 -11L1 -4L5 -2Z M-10 -6L-2 -5 M-7 -5L-4 4'],
      info:['#a2dcff','M8 5A10 10 0 1 1 0 -10A9 9 0 0 0 8 5Z']
    };
    for(const [name,[color,path]] of Object.entries(devices)){
      plate('sign-'+name,46,46,c=>{
        c.translate(23,23);
        glow(c,0,0,23,color+'58');glow(c,0,0,15,color+'40');
        c.fillStyle=color+'45';c.fill(new Path2D(path));
        line(c,path,3.5,'#0b101799');line(c,path,1.6,color);
        if(name==='info')spark(c,6,-6,6);
        else spark(c,-8,-8,3.3);
        spark(c,10,8,2.7);
      });
    }
    plate('compass',46,46,c=>{
      c.translate(23,23);
      const g=gleam(c,-11,-16,11,16);
      dab(c,0,0,16,'#101d28');orbit(c,16,1.5,g);orbit(c,13,.8,gold);
      for(let i=0;i<16;i++){c.rotate(tau/16);line(c,i%4?'M0 -11V-13':'M0 -9V-18',1,g)}
      c.rotate(.54);c.fillStyle=g;c.fill(new Path2D('M0 -14L-4 0L0 14L4 0Z'));
      dab(c,0,0,2.2,'#a0322a');spark(c,-1,-1,2);
    });
    plate('ward',46,46,c=>{
      c.translate(23,23);
      const g=gleam(c,-15,-15,15,15);
      const shield='M0 -16Q6 -11 14 -12Q15 8 0 17Q-15 8 -14 -12Q-6 -11 0 -16Z';
      c.fillStyle='#284351';c.fill(new Path2D(shield));line(c,shield,1.8,g);
      c.scale(.78,.78);line(c,shield,.9,gold);
      glow(c,0,0,13,'#a0e9f699');spark(c,0,0,12);
      line(c,'M-9 -6Q0 -1 9 -6M-7 -2Q0 3 7 -2',1.2,light);
    });
    plate('glass',46,46,c=>{
      c.translate(23,23);
      const g=gleam(c,-7,-18,7,18);
      for(const side of [1,-1]){
        c.save();c.scale(side,side);
        line(c,'M-11 -16H11 M-9 -13H9',2.3,g);
        line(c,'M-11 -14Q-14 -12 -11 0 M11 -14Q14 -12 11 0 M-8 -13C-8 -4 -2 -4 0 0Q8 -5 8 -13',1.3,g);
        c.restore();
      }
      c.fillStyle=light;c.fill(new Path2D('M-5 -8Q0 -6 5 -8L0 -1Z M-6 11Q0 4 6 11Z'));
      dab(c,0,3,.95,gold);dab(c,0,6,.8,light);spark(c,10,-15,5);
    });
    // Asymmetric, feathered wash. The lettering area stretches independently of the stamp.
    plate('trail',420,104,(c,r)=>{
      const g=c.createLinearGradient(0,0,420,0);
      ['#07131c00','#0b1a26fa','#071321fa','#0c1a26eb','#12253300'].forEach((v,i)=>g.addColorStop([0,.12,.51,.81,1][i],v));
      c.fillStyle=g;c.fillRect(0,1,420,102);
      for(let i=0;i<360;i++){
        const x=r()*410,y=r()*98;
        dab(c,x,y,.13+r()*.96,'#a2cbe121');
      }
      for(let i=0;i<82;i++)dab(c,5+r()*112,r()*104,.18+r()*.94,'#ffda9783');
      const dust=c.createLinearGradient(0,0,0,104);
      ['transparent','#000','#000','transparent'].forEach((v,i)=>dust.addColorStop([0,.17,.83,1][i],v));
      c.globalCompositeOperation='destination-in';c.fillStyle=dust;c.fillRect(0,0,420,104);
    });
    plate('wake',362,22,(c,r)=>{
      const g=c.createLinearGradient(0,0,362,0);
      g.addColorStop(0,'#cf9a5a00');g.addColorStop(.1,'#f6d694');g.addColorStop(.55,'#d4af6db5');g.addColorStop(1,'#ceac6800');
      line(c,'M0 20C13 22 10 8 49 8H361',1,g);
      line(c,'M5 14C18 9 29 3 59 8Q80 12 117 8 M23 12 Q34 3 43 7',.7,g);
      for(let i=0;i<48;i++)dab(c,24+r()*140,8+(r()-.5)*14,.28+r()*.43,'#f2c68766');
      spark(c,58,8,5);spark(c,67,8,2.1);
    });
    // Celestial calendar behind the native, time-controlled arc.
    plate('dial',178,178,(c,r)=>{
      c.translate(89,89);glow(c,0,0,89,'#020c18f5');
      dab(c,0,0,52,'#0a1722ed');
      glow(c,0,-8,50,'#234357d6');
      const brass=gleam(c,-24,-52,20,53);
      orbit(c,53,1.65,brass);orbit(c,48,.9,gold);
      orbit(c,40,.65,'#ecc2858a');orbit(c,28,.65,'#f0cb8290');
      for(let i=0;i<80;i++){
        c.rotate(tau/80);
        line(c,i%5?'M0 -44V-47':'M0 -41V-47',i%5?.7:1.25,i%5?'#e3b477ad':light);
        dab(c,0,-54-r()*23,.2+r()*.84,'#ffe59085');
      }
      for(let i=0;i<4;i++){
        c.rotate(tau/4);
        orbit(c,59,.9,brass,.21,1.36);
        line(c,'M-26 -46Q-6 -57 0 -71Q6 -57 26 -46 M-15 -51Q-4 -56 0 -66Q4 -56 15 -51',1,brass);
        glow(c,0,-58,12,'#ffb35579');spark(c,0,-58,9);
        dab(c,0,-75,1.4,gold);spark(c,40,-40,4);
      }
    });
    plate('track',428,40,(c,r)=>{
      c.translate(214,20);
      for(const side of [1,-1]){
        c.save();c.scale(side,1);
        const g=gleam(c,30,0,201,4);
        line(c,'M0 -4H154C181 -4 175 -16 187 -10C193 -7 185 -4 181 -8 M0 4H154C181 4 175 16 187 10C193 7 185 4 181 8',1,g);
        line(c,'M101 -7Q164 -9 173 -3Q191 6 206 0Q191 -6 173 3Q164 9 101 7',.65,g);
        for(let i=0;i<22;i++)dab(c,120+r()*80,(r()-.5)*32,.2+r()*.8,'#fce9ab90');
        glow(c,180,0,13,'#ffc77680');spark(c,180,0,9);spark(c,207,0,3);
        c.restore();
      }
    });
    // Observatory plate: the crown and base keep their proportions on tall menus.
    plate('crown',474,96,(c,r)=>{
      c.translate(237,50);
      const g=gleam(c,-221,1,219,1);
      glow(c,0,0,46,'#6895ae73');
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        line(c,'M19 -4C72 -4 75 -1 134 -1S193 -1 208 -1Q211 18 230 19V44',1.2,g);
        line(c,'M23 2C63 -1 158 4 202 4Q209 21 225 24V42 M53 0C34 -10 26 -10 19 -7 M88 -2C48 -2 52 10 25 7',.65,g);
        line(c,'M178 1Q220 -2 215 32Q209 23 220 9Q219 15 203 15Q183 15 192 6',.85,g);
        for(let i=0;i<40;i++)dab(c,20+r()*180,(r()-.5)*25,r()*.84+.15,'#f4d39183');
        spark(c,211,2,6);spark(c,64,0,5);spark(c,77,-1,2.5);
        c.restore();
      }
      dab(c,0,0,22,'#0b1c29');
      orbit(c,23,1.25,g);orbit(c,20,.75,gold);
      for(let i=0;i<48;i++){
        c.rotate(tau/48);line(c,i%4?'M0 -24V-26':'M0 -24V-31',.8,i%4?'#d3a463a0':gold);
      }
      glow(c,0,0,19,'#74c5d780');
      spark(c,0,-34,5);
    });
    plate('vellum',448,280,(c,r)=>{
      c.translate(224,0);
      glow(c,0,32,233,'#3e6979ad');
      orbit(c,172,.68,'#b7c8b81f');orbit(c,165,.72,'#dcc48c27');
      for(let i=0;i<90;i++){
        c.save();c.rotate(Math.PI*i/90);
        line(c,i%5?'M166 0H169':'M166 0H172',.8,'#f4d18c52');
        c.restore();
      }
      for(let i=0;i<950;i++){
        const x=(r()-.5)*449,y=r()*256;
        dab(c,x,y,.23+r()*.75,'rgba(197,219,214,'+r()*.28+')');
        if(i%90===0)spark(c,x,y,r()*4+2,'#ffdc9e77');
      }
    });
  }
  const art=()=>{
    ornaments();
    if(typeof fern!=='function' || typeof wash!=='function')return;
    function texture(key,w,h,draw){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      draw(canvas.getContext('2d'));
      html.style.setProperty('--ddwz-'+key,'url('+canvas.toDataURL()+')');
    }
    texture('sprig',600,650,c=>{fern(c,'#dfc192');c.globalCompositeOperation='destination-in';
      const shade=c.createRadialGradient(0,620,0,0,620,530);
      shade.addColorStop(0,'#ffffffb0');shade.addColorStop(.6,'#ffffff30');shade.addColorStop(1,'transparent');
      c.fillStyle=shade;c.fillRect(0,0,600,650);
    });
    texture('line',500,35,c=>wash(c,'smudge','#f0ce92'));

  };
  scale();
  window.addEventListener('resize',scale);
  (window.requestIdleCallback||setTimeout)(art);
})();
