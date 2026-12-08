import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {AudioEngine} from '../dist/src/audio.js';
import {soundManifest} from '../dist/src/sound-manifest.js';
const root=new URL('../dist/',import.meta.url);
class Context{
 state='suspended';currentTime=10;destination={};nodes=[];
 async resume(){this.state='running'}
 async decodeAudioData(bytes){assert.ok(bytes.byteLength);return {length:10,duration:.5}}
 createGain(){return {gain:{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return this},disconnect(){}}}
 createBufferSource(){return this.node()}
 createOscillator(){return this.node()}
 node(){const n={frequency:{},connect(){return this},disconnect(){},start(t){this.time=t},stop(){this.stopped=true}};this.nodes.push(n);return n}
}
globalThis.window={AudioContext:Context};
globalThis.fetch=async path=>{let b=await readFile(new URL(path,root));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}};
test('all 36 packaged MP3 assets match manifest and are offline-cached',async()=>{
 assert.equal(Object.keys(soundManifest).length,36);
 const sw=await readFile(new URL('sw.js',root),'utf8');
 for(const m of Object.values(soundManifest)){let b=await readFile(new URL(m.path,root));assert.equal(b.length,m.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);assert.ok(sw.includes(JSON.stringify(m.path)))}
});
test('unlock waits for all decodes and playback only uses Web Audio',async()=>{
 const a=new AudioEngine();let release;const gate=new Promise(r=>release=r);const preload=a.preload.bind(a);a.preload=async()=>{await gate;return preload()};
 let done=false;const p=a.unlock().then(v=>{done=true;return v});await new Promise(r=>setTimeout(r,20));assert.equal(done,false);release();assert.equal(await p,true);assert.equal(a.buffers.size,36);assert.equal(a.play('start','male'),true);assert.equal(a.ctx.nodes.at(-1).time,10);
});
test('voice sequence and channel-specific cancel',async()=>{
 const a=new AudioEngine();await a.unlock();a.play('stop','male');a.play('start','male');a.tone(480,10,.06,'protocol:beat');a.play('complete','female','quick-1');const [first,next,beat,quick]=a.ctx.nodes;
 assert.equal(next.time,10.5);a.cancel('protocol:beat');assert.equal(beat.stopped,true);assert.equal(first.stopped,undefined);a.cancel('protocol');assert.equal(next.stopped,true);assert.equal(quick.stopped,undefined)
});
test('custom decode and explicit interruption',async()=>{
 const a=new AudioEngine();a.assets=[{id:'custom',name:'custom',blob:new Blob(['test'])}];assert.equal(await a.prepare(['custom']),true);assert.equal(a.play('custom','low'),true);a.ctx.state='suspended';a.ctx.onstatechange();assert.equal(a.status,'error');assert.equal(await a.unlock(),true);assert.equal(await a.prepare(['missing']),false)
});
test('corrupt packaged file prevents start, retry succeeds',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});const a=new AudioEngine();try{assert.equal(await a.unlock(),false);assert.match(a.error,/長度錯誤/)}finally{globalThis.fetch=old}assert.equal(await a.unlock(),true);
});
