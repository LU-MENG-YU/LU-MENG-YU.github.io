import {soundManifest} from './sound-manifest.js';
export const profiles={inherit:'裝置預設',low:'低頻提示音',high:'高頻提示音',male:'男性語音',female:'女性語音',silent:'靜音'};
export const cues={auto:'依階段',none:'無',start:'開始',rest:'休息',ready:'準備',stop:'停止',complete:'完成',next:'下一組',beep:'提示音',wait:'等待確認'};
const isVoice=p=>p==='male'||p==='female';
export class AudioEngine{
 constructor(){this.ctx=null;this.nodes=new Map();this.assets=[];this.volume=.8;this.muted=false;this.profile='low';this.buffers=new Map();this.custom=new Map();this.raw=null;this.loading=null;this.status='loading';this.error='';this.voiceUntil=0;this.onError=()=>{};this.onState=()=>{}}
 state(s){this.status=s;this.onState(s)}
 fail(message){this.error=message;this.state('error');this.onError(message);return false}
 preload(){
  if(!this.raw){
   this.raw=Promise.all(Object.entries(soundManifest).map(async ([key,m])=>{
    const r=await fetch(m.path);if(!r.ok)throw Error(key+' 下載失敗');
    const bytes=await r.arrayBuffer();if(bytes.byteLength!==m.bytes)throw Error(key+' 檔案長度錯誤');
    if(!globalThis.crypto?.subtle)throw Error('需要 HTTPS 驗證音檔');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==m.sha256)throw Error(key+' 音檔校驗失敗');return [key,bytes];
   })).catch(e=>{this.raw=null;throw e});
   this.raw.catch(e=>this.fail(e.message));
  }
  return this.raw;
 }
 async decode(bytes){const b=await this.ctx.decodeAudioData(bytes.slice(0));if(!b.length||!Number.isFinite(b.duration)||b.duration<=0)throw Error('空白音檔');return b}
 async unlock(){
  try{
   if(!this.ctx||this.ctx.state==='closed'){
    this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.buffers.clear();this.custom.clear();
    this.ctx.onstatechange=()=>{if(this.ctx.state!=='running'&&this.status==='ready')this.fail('音訊中斷，請點擊繼續或試播');};
   }
   // Call resume synchronously inside the user gesture, before awaiting anything.
   const resume=this.ctx.resume();
   await Promise.race([resume,new Promise((_,reject)=>{let t=setTimeout(()=>reject(Error('音訊未解鎖，請再點一次')),2500);resume.then(()=>clearTimeout(t),()=>clearTimeout(t))})]);
   if(this.ctx.state!=='running')throw Error('音訊未解鎖，請再點一次');
   if(this.buffers.size!==Object.keys(soundManifest).length){
    this.state('loading');
    if(!this.loading)this.loading=(async()=>{
     const entries=await this.preload();
     const decoded=await Promise.all(entries.map(async ([key,bytes])=>[key,await this.decode(bytes)]));
     this.buffers=new Map(decoded);
    })().finally(()=>{this.loading=null});
    await this.loading;
   }
   if(this.ctx.state!=='running')throw Error('音訊中斷');
   this.error='';this.state('ready');return true;
  }catch(e){return this.fail('音訊：'+e.message)}
 }
 async prepare(ids=[]){
  if(!await this.unlock())return false;
  try{await Promise.all([...new Set(ids)].filter(Boolean).map(id=>this.prepareAsset(id)));return true}
  catch(e){return this.fail(e.message)}
 }
 async prepareAsset(id){
  const asset=this.assets.find(a=>a.id===id);if(!asset)throw Error('找不到自訂音檔：'+id);
  const existing=this.custom.get(id);if(existing?.blob===asset.blob)return existing.promise;
  const promise=(async()=>this.decode(await asset.blob.arrayBuffer()))();
  const entry={blob:asset.blob,promise,buffer:null};this.custom.set(id,entry);
  try{entry.buffer=await promise;return entry.buffer}catch(e){if(this.custom.get(id)===entry)this.custom.delete(id);throw Error('無法解碼音檔：'+asset.name)}
 }
 cancel(channel){if(!channel||channel==='protocol'||channel==='protocol:voice')this.voiceUntil=0;for(const [n,c] of this.nodes)if(!channel||c===channel||c.startsWith(channel+':')){try{n.stop();n.disconnect()}catch{}this.nodes.delete(n)}}
 available(){return this.ctx?.state==='running'&&this.status==='ready'}
 track(node,gain,channel,when,stop){node.connect(gain).connect(this.ctx.destination);this.nodes.set(node,channel);node.onended=()=>{this.nodes.delete(node);try{node.disconnect();gain.disconnect()}catch{}};node.start(when);if(stop)node.stop(stop)}
 tone(freq=660,when=0,len=.13,channel='protocol:beat',gain=1){
  if(this.muted)return true;if(!this.available())return this.fail('提示音未就緒');
  const t=Math.max(this.ctx.currentTime,when||0),o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,this.volume*.3*gain),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);this.track(o,g,channel,t,t+len+.01);return true;
 }
 play(cue,profile='inherit',channel='protocol:voice',when=0){
  if(this.muted||cue==='none'||cue==null)return true;profile=profile==='inherit'?this.profile:profile;
  if(profile==='silent')return true;if(!this.available())return this.fail('聲音未就緒：'+cue);
  const asset=this.assets.find(a=>a.id===cue);
  if(asset||isVoice(profile)){
   const buf=asset?this.custom.get(cue)?.buffer:this.buffers.get(profile+'-'+cue);
   if(!buf)return this.fail('缺少音檔：'+cue);
   const node=this.ctx.createBufferSource(),g=this.ctx.createGain();node.buffer=buf;g.gain.value=this.volume;let time=Math.max(this.ctx.currentTime,when||0);if(channel==='protocol:voice'){time=Math.max(time,this.voiceUntil);this.voiceUntil=time+buf.duration}this.track(node,g,channel,time);return true;
  }
  const f=profile==='high'?1040:440,t=Math.max(this.ctx.currentTime,when||0);
  if(cue==='complete'){this.tone(f,t,.16,channel);this.tone(f*1.5,t+.19,.26,channel)}else if(cue==='rest'||cue==='stop')this.tone(f*.65,t,.35,channel);else this.tone(f,t,.13,channel);return true;
 }
}
