const path=require('path');const fs=require('fs');const {spawn}=require('child_process');
const {createCanvas,GlobalFonts,loadImage}=require('/home/user/tools/node_modules/@napi-rs/canvas');
const FD='/home/user/tools/node_modules/@fontsource/';
for(const [d,p,a] of [['dela-gothic-one','400-normal.woff2','Dela'],['m-plus-rounded-1c','800-normal.woff2','Maru']])
 for(const f of fs.readdirSync(FD+d+'/files')) if(f.endsWith(p)) GlobalFonts.registerFromPath(FD+d+'/files/'+f,a);
const {draw,W,H,C}=require('./scene.js');
const IMG='/mnt/project-files/energy-strategy/img/';
(async()=>{
 const A={}; for(const k of ['pv','wind','nuc','coal','hydro','geo','lng','oil','sunny','typhoon','strait','windy','led','quake']) A[k]=await loadImage(IMG+k+'.jpg');
 const cv=createCanvas(W,H), ctx=cv.getContext('2d');
 A.small=createCanvas(480,270); A.grain=[];
 for(let k=0;k<4;k++){const g=createCanvas(640,360),gx=g.getContext('2d'),id=gx.createImageData(640,360);for(let i=0;i<id.data.length;i+=4){const v=128+(Math.random()-.5)*160;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255;}gx.putImageData(id,0,0);A.grain.push(g);}
 const args=process.argv.slice(2);
 if(args[0]==='--stills'){ fs.mkdirSync('out/stills',{recursive:true});
   for(const s of args[1].split(',')){ const t=+s; draw(ctx,t,A); fs.writeFileSync(`out/stills/${s}.jpg`,cv.toBuffer('image/jpeg',80)); } return; }
 const fps=30, N=Math.round(C.total*fps);
 fs.mkdirSync('out',{recursive:true});
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',''+fps,'-i','-','-c:v','libx264','-preset','medium','-crf','21','-maxrate','4M','-bufsize','8M','-pix_fmt','yuv420p','out/video_noaudio.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<N;i++){ draw(ctx,(i+.5)/fps,A); const buf=ctx.getImageData(0,0,W,H).data;
   if(!ff.stdin.write(Buffer.from(buf.buffer,buf.byteOffset,buf.byteLength))) await new Promise(r=>ff.stdin.once('drain',r));
   if(i%150===0) console.log('frame',i,'/',N); }
 ff.stdin.end(); await new Promise(r=>ff.on('close',r)); console.log('done');
})();
