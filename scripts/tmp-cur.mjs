import { spawn } from 'node:child_process';
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9335','--window-size=412,900','--user-data-dir='+process.env.TEMP+'/cdp-p3','about:blank'], { stdio:'ignore' });
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
let t=null; for(let i=0;i<30;i++){await sleep(500);try{t=await(await fetch('http://127.0.0.1:9335/json')).json();if(t.length)break;}catch{}}
const p=t.find(x=>x.type==='page');
const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r));
let id=0; const pend=new Map();
ws.addEventListener('message',e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}});
const send=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true});return r.result?.result?.value;};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:412,height:823,deviceScaleFactor:1.75,mobile:true});
await send('Page.navigate',{url:'http://localhost:4173/shop'});
await sleep(8000);
console.log(await ev(`(() => {
  const imgs = [...document.querySelectorAll('img')].filter(i=>i.srcset);
  return JSON.stringify(imgs.slice(0,4).map(i=>({src:i.getAttribute('src'), current:i.currentSrc.split('/').pop(), w:i.clientWidth, sizes:i.getAttribute('sizes'), dpr:window.devicePixelRatio})), null, 1);
})()`));
ws.close(); chrome.kill();
