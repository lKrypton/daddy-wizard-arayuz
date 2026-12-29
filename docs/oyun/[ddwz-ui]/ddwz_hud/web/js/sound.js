// Short soft tones, made on the spot. The volume is the player's.
import {get} from './view.js';
import {post} from './app.js';

let desk;
const tunes={
  warn:[[392,0],[330,.13]],danger:[[294,0],[247,.16],[294,.32]],ready:[[784,0],[988,.07]],
  turn:[[880,0]],open:[[523,0],[784,.06]],shut:[[784,0],[523,.06]]
};
const quietAt={};
export function chime(name,own=name){
  const loud=get('sound')/100,menu=['turn','open','shut'].includes(name),now=performance.now();
  if(!loud||menu&&!get('clicks')||now-(quietAt[own]||-1e4)<(menu?45:4000))return;
  quietAt[own]=now;
  post('sfx',{name:own,loud}).then(done=>{if(!done)tone(name,loud,menu)});
}
function tone(name,loud,menu){
  desk??=new AudioContext();
  desk.resume().catch(()=>{});
  for(const [tone,at] of tunes[name]){
    const start=desk.currentTime+at,wave=desk.createOscillator(),gain=desk.createGain();
    wave.type='sine';wave.frequency.value=tone;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(loud*(menu?.05:.16),start+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,start+(menu?.07:.42));
    wave.connect(gain).connect(desk.destination);
    wave.start(start);wave.stop(start+.5);
  }
}
