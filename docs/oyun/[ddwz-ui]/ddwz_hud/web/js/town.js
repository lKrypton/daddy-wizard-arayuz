// A painted town that stands in for the game's map: in the preview page and while the frame is being moved.
export function town(canvas){
  canvas.width=canvas.height=420;
  const c=canvas.getContext('2d'),r=rng(131);
  c.scale(2,2);c.lineCap='round';
  c.fillStyle='#b5c3a3';c.fillRect(0,0,210,210);
  for(let i=0;i<500;i++)dab(c,210*r(),210*r(),1+5*r(),r()>.4?'#65867733':'#dde2ac44');
  const river='M-18 180Q42 155 74 165T143 130Q157 114 148 78Q137 20 220 22';
  const streets=['M-20 79Q28 71 70 93T124 95L207 56','M65 -18Q47 20 81 61L106 105L115 225','M-12 138L31 121L106 105L226 158',
    'M39 223L62 116L73 87L110 49L153 -15','M0 25L28 51L81 61L148 78L227 100','M183 217Q153 172 172 137L186 65','M21 212L25 151L31 121L28 51L41 -10'];
  const line=(d,tint,width)=>{c.strokeStyle=tint;c.lineWidth=width;c.stroke(new Path2D(d))};
  for(let y=-1;y<220;y+=16)for(let x=-1;x<220;x+=20){
    if(r()<.16||Math.hypot(x-18,y-144)<27)continue;
    const w=7+9*r(),h=6+7*r();
    c.save();c.translate(x+7,y+5);c.rotate(x>80?.32:-.26);
    c.fillStyle='#706f60';c.fillRect(-1,0,w+2,h+2);
    c.fillStyle=r()<.65?'#a98c75':'#b49f83';c.fillRect(0,0,w,h);
    c.fillStyle='#ffffff31';c.fillRect(0,0,w,h*.44);c.restore();
  }
  for(const [tint,width] of [['#776f5d',34],['#e6d3ae',31],['#669594',25],['#80afae',22]])line(river,tint,width);
  for(const [tint,width] of [['#736957',8],['#f4e5c7',6],['#e1cda3',3]])for(const d of streets)line(d,tint,width);
  c.translate(105,105);c.rotate(.39);
  const arrow='M0 -14L9 9L0 5L-9 9Z';
  c.lineJoin='round';line(arrow,'#223337',3);c.fillStyle='#fff9e9';c.fill(new Path2D(arrow));
}
