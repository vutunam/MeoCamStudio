// THUMBNAIL DIRECTOR — HIỆU ỨNG ĐỒ HỌA, TYPOGRAPHY ENGINE (6 STYLES) & ISOLATED 3D SCENE RENDERER

// Đo & ngắt dòng dựa trên font metrics thực tế (không ước lượng bằng số ký tự)
function biaGoiDong(g,txt,size,maxW,weight=900){
 g.font=`${weight} ${size}px T`;
 const ws=String(txt||'').trim().split(/\s+/).filter(Boolean),R=[];let line='';
 for(const w of ws){
  const q=line?line+' '+w:w;
  if(line&&g.measureText(q).width>maxW){R.push(line);line=w;}else line=q;
 }
 if(line)R.push(line);
 return R;
}

// Tự co cỡ chữ để luôn vừa trong safe area, trả về {size, lines, width, height}
function biaFitText(g,txt,maxSize,minSize,maxW,maxLines=2,weight=900){
 let sz=maxSize,lines=[];
 while(sz>=minSize){
  lines=biaGoiDong(g,txt,sz,maxW,weight);
  g.font=`${weight} ${sz}px T`;
  const wMax=Math.max(0,...lines.map(l=>g.measureText(l).width));
  if(lines.length<=maxLines&&wMax<=maxW)return{size:sz,lines,width:wMax,height:lines.length*sz*1.16};
  sz-=4;
 }
 lines=biaGoiDong(g,txt,minSize,maxW,weight).slice(0,maxLines);
 g.font=`${weight} ${minSize}px T`;
 return{size:minSize,lines,width:Math.max(0,...lines.map(l=>g.measureText(l).width)),height:lines.length*minSize*1.16};
}

// ---------- HIỆU ỨNG ĐỒ HỌA RIÊNG CHO THUMBNAIL ----------
function veHalftone(g,x,y,w,h,mau,alpha=.16,step=26){
 g.save();g.globalAlpha=alpha;g.fillStyle=mau;
 for(let yy=y;yy<y+h;yy+=step){
  const k=(yy-y)/Math.max(1,h),r=2+k*5.5;
  for(let xx=x+((yy/step|0)%2)*(step/2);xx<x+w;xx+=step){g.beginPath();g.arc(xx,yy,r,0,7);g.fill();}
 }
 g.restore();
}

function veComicBurst(g,cx,cy,rOut,rIn,spikes,fill,stroke){
 g.save();g.translate(cx,cy);g.beginPath();
 for(let i=0;i<spikes*2;i++){
  const a=i*Math.PI/spikes,r=i%2?rIn:rOut;
  const px=Math.cos(a)*r,py=Math.sin(a)*r*.75;
  if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
 }
 g.closePath();g.fillStyle=fill;g.fill();
 if(stroke){g.lineWidth=10;g.strokeStyle=stroke;g.stroke();}
 g.restore();
}

function veStickerBia(g,text,x,y,rot,bg,fg){
 if(!text)return;
 g.save();g.translate(x,y);g.rotate(rot);
 g.font='900 42px T';const tw=Math.min(440,g.measureText(text).width+56);
 g.fillStyle='#0e0826';g.beginPath();g.roundRect(-tw/2+8,-34+8,tw,68,20);g.fill();
 g.fillStyle=bg;g.strokeStyle='#ffffff';g.lineWidth=7;
 g.beginPath();g.roundRect(-tw/2,-34,tw,68,20);g.fill();g.stroke();
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
 g.fillText(text,0,2,tw-30);
 g.restore();
}

function veHieuUngBia(g,cand,rng,layer){
 const pal=cand.palette;
 if(layer==='back'){
  // Vignette cực nhẹ để giữ nguyên độ sáng nền, màu sắc và chi tiết quần áo nhân vật
  const G=g.createRadialGradient(W/2,H*.44,240,W/2,H*.44,1040);
  G.addColorStop(0,'rgba(255,255,255,0)');G.addColorStop(.78,'rgba(12,6,28,.06)');G.addColorStop(1,'rgba(8,4,20,.24)');
  g.fillStyle=G;g.fillRect(0,0,W,H);
  if(cand.fx.includes('speed_lines')){
   g.save();g.globalAlpha=.34;g.strokeStyle=pal.c2;
   for(let i=0;i<40;i++){const a=i/40*6.2832,r0=360+(i%3)*55,r1=1150;g.lineWidth=3+(i%4)*3;g.beginPath();g.moveTo(W/2+Math.cos(a)*r0,H*.42+Math.sin(a)*r0*1.1);g.lineTo(W/2+Math.cos(a)*r1,H*.42+Math.sin(a)*r1*1.1);g.stroke();}
   g.restore();
  }
  if(cand.fx.includes('halftone'))veHalftone(g,0,H*.56,W,H*.44,pal.bg2,.18,28);
  if(cand.fx.includes('comic_burst'))veComicBurst(g,W/2,H*.40,560,390,18,'rgba(255,226,52,.16)',null);
  if(cand.fx.includes('glow')){
   g.save();g.globalCompositeOperation='screen';
   const R=g.createRadialGradient(W/2,H*.42,40,W/2,H*.42,560);R.addColorStop(0,'rgba(255,190,80,.34)');R.addColorStop(1,'rgba(255,160,40,0)');
   g.fillStyle=R;g.fillRect(0,0,W,H);g.restore();
  }
  return;
 }
 // layer === 'front' (không che mặt nhân vật ở vùng giữa)
 if(cand.fx.includes('stars')){
  for(let i=0;i<8;i++){
   const sx=i%2?80+rng.range(0,170):W-80-rng.range(0,170),sy=220+rng.range(0,720),sr_=18+rng.range(0,22);
   veSao4(g,sx,sy,sr_,i%2?pal.c2:'#ffffff',.9);
  }
 }
 if(cand.fx.includes('shock_marks')){
  g.save();g.font='900 108px T';g.textAlign='center';g.textBaseline='middle';g.lineWidth=16;g.strokeStyle='#0e0826';
  const sx=cand.layout.id==='confrontation'?W/2:W-155,sy=320;
  g.save();g.translate(sx,sy);g.rotate(.14);g.strokeText('?!',0,0);g.fillStyle=pal.accent;g.fillText('?!',0,0);g.restore();
  g.restore();
 }
 if(cand.fx.includes('motion_streaks')){
  g.save();g.strokeStyle='rgba(255,255,255,.45)';g.lineCap='round';
  for(let i=0;i<7;i++){const yy=200+i*140;g.lineWidth=5+(i%3)*3;g.beginPath();g.moveTo(-20,yy);g.lineTo(130+rng.range(0,90),yy-30);g.moveTo(W+20,yy+40);g.lineTo(W-130-rng.range(0,90),yy+10);g.stroke();}
  g.restore();
 }
 if(cand.fx.includes('arrow')){
  g.save();g.strokeStyle=pal.accent;g.fillStyle=pal.accent;g.lineWidth=14;g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(150,420);g.quadraticCurveTo(210,330,310,360);g.stroke();
  g.beginPath();g.moveTo(328,366);g.lineTo(286,336);g.lineTo(294,386);g.closePath();g.fill();
  g.restore();
 }
 if(cand.badge){
  const bx=cand.layout.titlePos==='top_bottom'?W-220:225,by=108;
  veStickerBia(g,cand.badge,bx,by,-.06,pal.accent,'#ffffff');
 }
}

// ---------- TYPOGRAPHY DESIGN SYSTEM (6 PHONG CÁCH CHUYÊN BIỆT) ----------
function veChuStyle(g,txt,x,y,size,style,pal,isMain){
 g.save();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.font=`900 ${size}px T`;
 const fillMain=isMain?pal.c2:pal.c1;
 if(style==='comic_explosion'){
  // Đổ bóng khối 3D extrusion + viền kép trắng/đen + màu rực
  for(let d=14;d>=2;d-=2){g.lineWidth=size*.24;g.strokeStyle='#090414';g.strokeText(txt,d,d*1.1);g.fillStyle='#090414';g.fillText(txt,d,d*1.1);}
  g.lineWidth=size*.28;g.strokeStyle='#ffffff';g.strokeText(txt,0,0);
  g.lineWidth=size*.16;g.strokeStyle=pal.stroke;g.strokeText(txt,0,0);
  const G=g.createLinearGradient(0,-size*.5,0,size*.5);G.addColorStop(0,'#ffffff');G.addColorStop(.35,fillMain);G.addColorStop(1,isMain?pal.bg2:fillMain);
  g.fillStyle=G;g.fillText(txt,0,0);
 }else if(style==='manga_impact'){
  g.rotate(isMain?-.045:.025);
  for(let d=10;d>=2;d-=2){g.fillStyle='#000000';g.fillText(txt,d*1.2,d);}
  g.lineWidth=size*.24;g.strokeStyle='#000000';g.strokeText(txt,0,0);
  g.fillStyle=isMain?'#ff3b30':'#ffffff';g.fillText(txt,0,0);
 }else if(style==='hand_drawn'){
  const chars=[...txt],ws=chars.map(c=>g.measureText(c).width),tot=ws.reduce((a,b)=>a+b,0);
  let cx=-tot/2;
  chars.forEach((ch,i)=>{
   const w=ws[i],px=cx+w/2;cx+=w;if(ch===' ')return;
   g.save();g.translate(px,Math.sin(i*1.9)*7);g.rotate((i%2?1:-1)*.05);
   g.lineWidth=size*.22;g.strokeStyle='#1e1b4b';g.strokeText(ch,0,4);
   g.fillStyle=isMain?(i%2?pal.c2:'#ff9f1c'):'#ffffff';g.fillText(ch,0,0);
   g.restore();
  });
 }else if(style==='cinematic_3d'){
  for(let d=16;d>=2;d-=2){g.fillStyle=d>8?'rgba(0,0,0,.65)':'#4a2810';g.fillText(txt,0,d*.9);}
  g.lineWidth=size*.18;g.strokeStyle='#140a24';g.strokeText(txt,0,0);
  const G=g.createLinearGradient(0,-size*.55,0,size*.55);
  if(isMain){G.addColorStop(0,'#fff9db');G.addColorStop(.45,'#ffd43b');G.addColorStop(1,'#e67700');}
  else{G.addColorStop(0,'#ffffff');G.addColorStop(.6,'#e2e8f0');G.addColorStop(1,'#94a3b8');}
  g.fillStyle=G;g.fillText(txt,0,0);
 }else if(style==='glitch'){
  g.globalAlpha=.85;g.fillStyle='#00f5ff';g.fillText(txt,-8,-4);
  g.fillStyle='#ff0055';g.fillText(txt,8,4);g.globalAlpha=1;
  g.lineWidth=size*.20;g.strokeStyle='#090414';g.strokeText(txt,0,0);
  g.fillStyle=fillMain;g.fillText(txt,0,0);
 }else{ // retro_pop
  g.lineWidth=size*.26;g.strokeStyle='#0f172a';g.strokeText(txt,8,10);
  g.fillStyle='#0f172a';g.fillText(txt,8,10);
  g.lineWidth=size*.22;g.strokeStyle='#0f172a';g.strokeText(txt,0,0);
  g.fillStyle=isMain?'#ffdd00':'#ff6b6b';g.fillText(txt,0,0);
 }
 g.restore();
}

// Vẽ tiêu đề hoàn chỉnh dùng tương phản cục bộ sau chữ (KHÔNG phủ đen nửa dưới làm tối nhân vật/nền)
function veTieuDeBia(g,cand){
 const pal=cand.palette,style=cand.typoStyle,title=cand.title,maxW=W-120;
 const topBottom=cand.layout.titlePos==='top_bottom'&&title.dong1;
 const f1=title.dong1?biaFitText(g,title.dong1,92,54,maxW,1,900):null;
 const f2=biaFitText(g,title.dong2,126,64,maxW,2,900);
 const localGlow=(cx,cy,rw,rh)=>{
  g.save();g.translate(cx,cy);g.scale(1,rh/Math.max(1,rw));
  const R=g.createRadialGradient(0,0,rw*.15,0,0,rw);
  R.addColorStop(0,'rgba(10,6,24,.46)');R.addColorStop(.65,'rgba(10,6,24,.22)');R.addColorStop(1,'rgba(10,6,24,0)');
  g.fillStyle=R;g.beginPath();g.arc(0,0,rw,0,7);g.fill();g.restore();
 };
 const boxes=[];
 if(f1){
  const y1=topBottom?235:1475-f2.height*.55;
  localGlow(W/2,y1,Math.min(W*.48,f1.width*.62+90),f1.size*.95);
  veChuStyle(g,f1.lines[0],W/2,y1,f1.size,style,pal,false);
  boxes.push({x0:W/2-f1.width/2,x1:W/2+f1.width/2,y0:y1-f1.size*.6,y1:y1+f1.size*.6,size:f1.size});
 }
 const y2Base=topBottom?1620:(f1?1625:1590);
 localGlow(W/2,y2Base,Math.min(W*.50,f2.width*.62+100),f2.height*.78+40);
 f2.lines.forEach((ln,i)=>{
  const yy=y2Base+(i-(f2.lines.length-1)/2)*f2.size*1.12;
  veChuStyle(g,ln,W/2,yy,f2.size,style,pal,true);
  g.font=`900 ${f2.size}px T`;const lw=g.measureText(ln).width;
  boxes.push({x0:W/2-lw/2,x1:W/2+lw/2,y0:yy-f2.size*.6,y1:yy+f2.size*.6,size:f2.size});
 });
 return{boxes,f1,f2};
}

// ---------- ISOLATED 3D THUMBNAIL SCENE RENDERER ----------
// Không bao giờ ghi đè canvas chính C hay trạng thái TL_/KB_
function veCanhBia(cand,rng){
 const out=cvs(W,H),g=out.getContext('2d');
 const env=cand.env,S=layCanh(env.id,env.b),D=KHO[env.id]||{},cam={x:0,y:1.34,z:-1,f:1400,hor:930,...(D.cam||{}),...(cand.cam||{})};
 // Dựng danh sách nhân vật độc lập hoàn toàn với video timeline
 const nguoi=cand.actors.map((a,i)=>{
  const ev=[{t:0,cu:a.cu?[a.cu]:[],cat:1}];
  const p={x:a.x,z:a.z,yaw:a.yaw,vai:a.vai,s:(i*7+11)%19,ev,scMul:a.sc||1,noi:()=>({mo:a.mo||0,gat:0})};
  const d=dien(t_=>tuThe(p,t_),.65);
  return{d,vai:a.vai,do:a.prop&&VAT[a.prop]?a.prop:null,balo:0,mat:()=>matVai(a.vai,a.e||'ngac',{t:.65,m:a.mo||undefined,nx:a.nx||0})};
 });
 // Vẽ môi trường + nhân vật (có hỗ trợ split contrast và tilt nhẹ)
 g.save();
 if(cam.tilt){g.translate(W/2,H/2);g.rotate(cam.tilt);g.scale(1.08,1.08);g.translate(-W/2,-H/2);}
 if(cand.layout.split&&cand.env2&&KHO[cand.env2.id]){
  // Nửa trái: cảnh 1 + nhân vật 1; Nửa phải: cảnh 2 + nhân vật 2
  const S2=layCanh(cand.env2.id,cand.env2.b);
  g.save();g.beginPath();g.rect(0,0,W/2,H);g.clip();veCanh(S,g,cam,nguoi.slice(0,1),.65,{mo:2,vien:6});g.restore();
  g.save();g.beginPath();g.rect(W/2,0,W/2,H);g.clip();veCanh(S2,g,cam,nguoi.slice(1,2),.65,{mo:2,vien:6});g.restore();
  g.strokeStyle='#ffffff';g.lineWidth=14;g.beginPath();g.moveTo(W/2,0);g.lineTo(W/2,H);g.stroke();
 }else{
  veCanh(S,g,cam,nguoi,.65,{mo:cand.layout.id==='hero_closeup'?6:2,vien:6});
 }
 g.restore();
 // Hiệu ứng nền sau chữ
 veHieuUngBia(g,cand,rng,'back');
 // Đạo cụ khổng lồ 3D cho bố cục Giant Prop hoặc Chaos
 if(cand.giantPropId&&VAT[cand.giantPropId]&&KN&&KN.N){
  try{
   const V=KN.V||(KN.V=new VeVat(KN.N)),v=V.luoi(cand.giantPropId);
   let a0=[1e9,1e9],b0=[-1e9,-1e9];for(let i=0;i<v.length;i+=12)for(let j=0;j<2;j++){a0[j]=Math.min(a0[j],v[i+j]);b0[j]=Math.max(b0[j],v[i+j]);}
   const cx=(a0[0]+b0[0])/2,cy=(a0[1]+b0[1])/2,q=1.18/Math.max(.1,b0[0]-a0[0],b0[1]-a0[1]);
   const an=-.42,c1=Math.cos(an),s1=Math.sin(an),R=p=>[p[0]*c1+p[2]*s1,p[1],-p[0]*s1+p[2]*c1];
   const f=p=>R([(p[0]-cx)*q,(p[1]-cy)*q,p[2]*q]);
   const r=V.ve({x:-.42,y:.25,z:-2.8,f:1850,hor:620},v,f,R,{vien:7,B:{MS:[1,1,.97],MB:[.88,.88,1]}});
   if(r)g.drawImage(r,0,0);
  }catch(_){}
 }
 veHieuUngBia(g,cand,rng,'front');
 const textMeta=veTieuDeBia(g,cand);
 return{canvas:out,textMeta,nguoi,cam};
}
