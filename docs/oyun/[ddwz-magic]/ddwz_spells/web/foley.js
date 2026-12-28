// Original physical foley. A noise-driven pressure wave, a short body resonance,
// and scattered grains are printed into one mono buffer per material and gesture.
(() => {
    'use strict';
    const RATE=24000, POLYPHONY=8, CACHE=64;
    // Air bandwidth, body frequency, surface grit, scattering rate, resonance decay.
    const materials={
        flare: [3650, 410,.42,37,.016], fire: [2450, 242,.66,75,.010],
        lance: [5700,1580,.17,13,.027], ice:  [4800,2080,.30,51,.031],
        bolt:  [6100, 630,.91,87,.009], spark:[6900,2390,.72,66,.012],
        beam:  [3700, 930,.11, 7,.016], burst:[2160, 167,.61,50,.013],
        ward:  [1760, 435,.17,14,.041], seal: [2200, 735,.33, 8,.025],
        heal:  [1760, 607,.08,20,.019], light:[4120,1460,.08,16,.029],
        wind:  [1380, 286,.05, 3,.008], vortex:[960, 174,.13,21,.012],
        briar: [2250, 328,.62,36,.007], leaf: [5200, 680,.38,84,.006],
        water: [2890, 532,.23,68,.017], mist: [3250, 822,.04, 4,.006],
        scan:  [4340,1090,.14, 9,.013], shadow:[705, 124,.24,24,.011]
    };
    // Delay and force of the rebound, surface frequency shift and extra grit.
    const collisions={
        miss:       [   0,  0, .72,   0],
        parry:      [.026,.41,1.61, .28],
        reflect:    [.053,.72,1.31, .14],
        shield:     [.038,.27, .61,-.12],
        contact:    [.016,.18,1.00, .03],
        combo:      [.074,.81, .88, .18],
        breakGuard: [.041,.63,1.84, .65]
    };
    // Seconds, nominal RMS, sample peak.
    const gestures={cast:[.236,.025,.096],flight:[.291,.018,.074],
        impact:[.319,.032,.108],fade:[.347,.012,.058]};
    const buffers=new Map(), voices=new Set();
    let context, waking;

    const own=(table,key)=>typeof key==='string' && Object.prototype.hasOwnProperty.call(table,key);
    const coeff=hz=>1-Math.exp(-2*Math.PI*hz/RATE);
    // A resonant surface excited by short bursts of noise, not a pitched oscillator.
    function surface(hz,decay){
        const a=Math.PI*2*Math.min(9000,hz)/RATE;
        const r=Math.exp(-1/(RATE*decay)), k=2*r*Math.cos(a);
        const damping=r*r, gain=Math.sqrt(2*(1-damping))*Math.sin(a);
        let current=0, previous=0;
        return drive=>{
            const next=k*current-damping*previous+drive*gain;
            previous=current;
            current=next;
            return next;
        };
    }
    function printBuffer(kind,phase,verdict,texture){
        const key=[kind,phase,verdict,texture].join('/');
        if(buffers.has(key)){
            const hit=buffers.get(key);
            buffers.delete(key);
            buffers.set(key,hit);
            return hit;
        }
        let seed=31337;
        for(let n=0;n<key.length;n++) seed=Math.imul(seed,31)+key.charCodeAt(n)|0;
        const random=()=>{
            seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
            return (seed>>>0)/4294967296;
        };
        const glass=texture===1, paper=texture===2;
        const [duration,rms,limit]=gestures[phase];
        const [air,tone,grit,grains,ring]=materials[kind];
        const impact=phase==='impact', miss=verdict==='miss';
        const [lag,strength,ratio,rough]=collisions[verdict] || [0,0,1,0];
        const body=glass ? 1160+tone*.32 : paper ? 540 : tone*ratio;
        const decay=glass ? .047 : paper ? .005 : ring;
        const wall=surface(body,decay);
        const edge=surface(body*(glass?2.39:1.727),decay*.56);
        const low=surface(83+tone*.044,.012);
        const buffer=context.createBuffer(1,Math.round(RATE*duration),RATE);
        const data=buffer.getChannelData(0);
        const cast=phase==='cast', flight=phase==='flight', fade=phase==='fade';
        const bottom=coeff(68), narrow=coeff(air*.21), wide=coeff(air);
        const scatter=(paper?115:glass?18:grains)*(verdict==='breakGuard'?2.6:1)/RATE;
        const roughness=Math.max(.025,grit+rough);
        const strike=miss ? .035 : impact ? 1 : cast ? .47 : fade ? .11 : .08;
        let bass=0, mid=0, top=0, soft=0, airy=0, grain=0, drift=0, dc=0, bias=0;
        for(let i=0;i<data.length;i++){
            const t=i/RATE, x=i/(data.length-1);
            const noise=random()*2-1;
            bass+=bottom*(noise-bass);
            mid+=narrow*(noise-mid);
            top+=wide*(noise-top);
            soft+=narrow*(mid-soft);
            airy+=wide*(top-airy);
            drift+=.006*(noise-drift);
            if(random()<scatter) grain=.32+random()*.68;
            grain*=paper ? .981 : .990;
            const push=Math.exp(-t*(impact?94:51));
            const rebound=t>lag?strength*Math.exp((lag-t)*88):0;
            const pulse=push+rebound;
            const arc=Math.sin(Math.PI*x);
            const gust=flight || miss?arc*arc:cast?arc*(1.52-x):fade?(1-x)**2:push+.22*arc;
            const sweep=flight?x:cast?arc:1-x;
            const airBand=(soft-bass)*2.15+(airy-soft)*(.10+sweep*.47);
            const airWash=airBand*gust*(.82+drift*2);
            const flecks=(top-mid)*roughness*(.22*pulse+1.9*grain);
            const excitation=noise*(strike*pulse+grain*.27);
            const shell=wall(excitation)+.59*edge(excitation);
            const weight=low(noise*pulse)*strike*(paper ? .06 : glass ? .29 : 1.28);
            // Two scattered early room reflections. Decay is baked in rather
            // than keeping a live delay network for every nearby caster.
            const room=(i>211 ? data[i-211]*.16 : 0)+(i>647 ? data[i-647]*.13 : 0);
            const sample=airWash+flecks+shell*(glass ? 1.45 : paper ? .19 : .91)+weight+room;
            dc+=.012*(sample-dc);
            // Short raised-cosine ends keep the attack crisp without an edge click.
            const attack=Math.min(1,t/(impact ? .0018 : cast ? .006 : .014));
            const end=Math.min(1,(1-x)*(impact?1.43:1.12));
            const env=(.5-.5*Math.cos(attack*Math.PI))*end*end*(3-2*end);
            const y=Math.tanh((sample-dc)*1.64)*env;
            data[i]=y;
            bias+=y;
        }
        // Remove the tiny residual introduced by saturation, keeping both ends zero.
        const correction=bias*6/data.length;
        let peak=0, sum=0;
        for(let i=0;i<data.length;i++){
            const x=i/(data.length-1);
            const y=data[i]-correction*x*(1-x);
            data[i]=y;
            peak=Math.max(peak,Math.abs(y));
            sum+=y*y;
        }
        const gain=Math.min(limit/peak,rms/Math.sqrt(sum/data.length));
        for(let i=0;i<data.length;i++) data[i]*=gain;
        if(buffers.size>=CACHE) buffers.delete(buffers.keys().next().value);
        buffers.set(key,buffer);
        return buffer;
    }

    function release(voice){
        if(!voices.delete(voice)) return;
        voice.source.onended=null;
        voice.source.disconnect();
        voice.gain.disconnect();
    }
    function stop(){
        waking=null;
        for(const voice of voices){
            voice.source.stop();
            release(voice);
        }
    }
    function play(packet){
        if(!packet || !own(gestures,packet.phase) || !own(materials,packet.kind)
            || !Number.isFinite(packet.volume) || packet.volume<=0
            || !Number.isSafeInteger(packet.id) || !Number.isSafeInteger(packet.serial)) return false;
        const {phase,kind,id,serial}=packet;
        const verdict=phase==='impact' && own(collisions,packet.verdict)?packet.verdict:'';
        const volume=Math.min(1,packet.volume);
        const identity=[serial,id,phase].join('/');
        for(const voice of voices) if(voice.identity===identity) return false;
        if(voices.size>=POLYPHONY) return false;
        const Audio=window.AudioContext || window.webkitAudioContext;
        if(!Audio) return false;
        try {
            if(!context || context.state==='closed'){
                context=new Audio({latencyHint:'interactive'});
                buffers.clear();
            }
            // A blocked, suspended real-time context must never accumulate a
            // queue of old attacks to be released on the next user gesture.
            if(context.state==='suspended' && !context.startRendering){
                if(waking) return false;
                const pending={at:performance.now(),packet:{phase,kind,id,verdict,volume,serial}};
                waking=pending;
                context.resume().then(()=>{
                    if(waking!==pending) return;
                    waking=null;
                    if(context.state==='running' && performance.now()-pending.at<130) play(pending.packet);
                }).catch(()=>{if(waking===pending) waking=null;});
                return true;
            }
            const buffer=printBuffer(kind,phase,verdict,id===-1?1:id===-2?2:0);
            const source=context.createBufferSource(), gain=context.createGain();
            source.buffer=buffer;
            // Subtle variation without an unbounded sample cache per spell or cast.
            const variation=Math.imul(serial+id*131,0x9e3779b1)>>>0;
            source.playbackRate.value=.966+.068*(variation/4294967296);
            gain.gain.value=volume;
            source.connect(gain);
            gain.connect(context.destination);
            const voice={identity,source,gain};
            source.onended=()=>release(voice);
            source.start();
            voices.add(voice);
            return true;
        } catch {
            // Audio can be unavailable in embedded or background browsers.
            return false;
        }
    }

    window.WizardFoley=Object.freeze({play,stop});
})();
