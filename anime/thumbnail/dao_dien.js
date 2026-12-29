// THUMBNAIL DIRECTOR — SINH ỨNG VIÊN, CHẤM ĐIỂM TỰ ĐỘNG, CHỌN ỨNG VIÊN TỐT NHẤT & FALLBACK AN TOÀN

const BIA_CU_BIEU_CAM={
 ngac:['giơ tay','ôm đầu','bật ngửa','chỉ tay'],
 tuc:['đập bàn','chỉ tay','chống nạnh','khoanh tay'],
 gian:['chỉ tay','đập bàn','khoanh tay'],
 cuoi:['vẫy tay','giơ tay','đưa tay','nhảy mừng'],
 vui:['vẫy tay','giơ tay','nhảy mừng'],
 vua:['khoanh tay','chỉ tay','chống nạnh'],
 chong_mat:['chóng mặt','ôm đầu','bật ngửa'],
 can_loi:['ôm đầu','khoanh tay','chống nạnh'],
 buon:['thở dài','ôm đầu']
};

function chonCuChiBia(actor,rng){
 if(actor.cu&&typeof CUCHI==='object'&&CUCHI[actor.cu])return actor.cu;
 const ds=BIA_CU_BIEU_CAM[actor.e]||['chỉ tay','giơ tay','khoanh tay'];
 return rng.pick(ds);
}

// Tạo 1 ứng viên cấu hình đầy đủ, story-aware và deterministic
function taoUngVien(info,layout,typoStyle,rng,idx){
 const nMax=Math.min(layout.maxVai,info.chars.length);
 const pickedChars=info.chars.slice(0,Math.max(1,nMax));
 const env=info.envs[idx%info.envs.length]||info.envs[0];
 const env2=info.envs.length>1?info.envs[(idx+1)%info.envs.length]:env;
 const actors=pickedChars.map((ch,i)=>{
  const sl=layout.slots[i]||layout.slots[layout.slots.length-1];
  const exprList=i===0?[ch.e||'ngac','ngac','tuc','vua','cuoi']:[ch.e||'cuoi','ngac','vua','can_loi','tuc'];
  const e=i===0?(ch.e||'ngac'):rng.pick(exprList);
  const prop=(layout.canProp&&!layout.giantProp&&ch.prop&&typeof VAT==='object'&&VAT[ch.prop]&&VAT[ch.prop].cam!=='dat')?ch.prop:null;
  let cu=chonCuChiBia({...ch,e},rng);
  if(prop&&(cu==='giơ tay'||cu==='nhảy mừng'||cu==='ôm đầu'))cu='chỉ tay';
  return{
   ten:ch.ten,vai:ch.id,
   x:sl.x+rng.range(-.04,.04),z:sl.z+rng.range(-.04,.04),
   yaw:sl.yaw+rng.range(-.07,.07),sc:sl.sc*Math.max(.65,Math.min(1.28,ch.scMul||1)),
   e,cu,prop,
   mo:/ngac|tuc|gian|het|cuoi/.test(e)?.65:0,nx:i===0?0:(i===1?.18:-.18)
  };
 });
 const fx=[];
 if(layout.id==='chaos_comedy'||layout.id==='confrontation'||typoStyle==='manga_impact')fx.push('speed_lines');
 if(typoStyle==='retro_pop'||typoStyle==='comic_explosion')fx.push('halftone');
 if(layout.id==='hero_closeup'||layout.id==='promo_poster')fx.push('glow');
 if(layout.id==='chaos_comedy'||layout.id==='giant_prop')fx.push('comic_burst','motion_streaks');
 if(info.conflictCount>=1)fx.push('shock_marks');
 if(rng.next()>.45)fx.push('stars');
 if(layout.id==='giant_prop'&&info.props.length)fx.push('arrow');

 const cam={...layout.cam,x:(layout.cam.x||0)+rng.range(-.05,.05),f:Math.round((layout.cam.f||1500)*rng.range(.96,1.04))};
 const giantPropId=(layout.giantProp||layout.chaos)&&info.props.length?info.props[0]:null;
 return{
  idx,layout,typoStyle,env,env2,actors,cam,fx:[...new Set(fx)],
  giantPropId,title:info.title,badge:info.badge,palette:info.palette,genre:info.genre
 };
}

// Chấm điểm ứng viên theo 6 tiêu chí + quy tắc loại (rejection)
function chamDiemUngVien(cand,info,weights){
 const w={story:.25,character:.20,composition:.15,readability:.15,impact:.15,balance:.10,...(weights||{})};
 const lyDo=[];
 // Rejection checks
 if(!cand.actors.length||!VAI[cand.actors[0].vai])lyDo.push('thiếu nhân vật chính');
 if(!KHO[cand.env.id])lyDo.push('thiếu bối cảnh');
 if(!cand.title||(!cand.title.dong1&&!cand.title.dong2))lyDo.push('thiếu tiêu đề');
 // Kiểm tra chống chồng đè nhân vật trên cùng lớp chiều sâu
 let minDx=9;
 for(let i=0;i<cand.actors.length;i++)for(let j=i+1;j<cand.actors.length;j++){
  const dz=Math.abs(cand.actors[i].z-cand.actors[j].z);
  if(dz<.45)minDx=Math.min(minDx,Math.abs(cand.actors[i].x-cand.actors[j].x));
 }
 if(cand.actors.length>1&&minDx<.45)lyDo.push('nhân vật quá sát nhau');
 if(lyDo.length)return{ok:false,score:0,lyDo};

 // 1. Story relevance (0..100)
 let story=68;
 if(info.chars.length>=2&&cand.layout.id==='confrontation'&&info.conflictCount>=1)story+=24;
 if(info.chars.length===1&&cand.layout.id==='hero_closeup')story+=26;
 if(info.props.length>0&&(cand.layout.giantProp||cand.actors.some(a=>a.prop)))story+=18;
 if(info.events.includes('chaos')&&cand.layout.id==='chaos_comedy')story+=22;
 if(info.envs.length>=2&&cand.layout.split)story+=18;
 if(cand.layout.id==='promo_poster'||cand.layout.id==='group_comedy')story+=14;
 story=Math.min(100,story);

 // 2. Character visibility & expression (0..100)
 let character=72;
 if(/ngac|tuc|gian|vua|chong_mat|cuoi|het/.test(cand.actors[0].e))character+=18;
 if(cand.actors[0].sc>=1.02)character+=10;
 if(cand.actors.length>1&&minDx>=.75)character+=6;
 character=Math.min(100,character);

 // 3. Composition & visual hierarchy (0..100)
 let composition=74+(cand.actors.length<=cand.layout.maxVai?12:0)+(cand.layout.titlePos==='bottom'?8:4);
 composition=Math.min(100,composition);

 // 4. Title readability (0..100)
 const len2=(cand.title.dong2||'').length;
 let readability=len2<=24?94:len2<=36?82:68;
 if(cand.typoStyle==='glitch')readability-=6;

 // 5. Visual impact (0..100)
 let impact=66+Math.min(24,cand.fx.length*6)+(cand.badge?8:0);
 impact=Math.min(100,impact);

 // 6. Balance & safe areas (0..100)
 let balance=84-(cand.fx.length>5?12:0)+(minDx>=.65?10:0);
 balance=Math.max(40,Math.min(100,balance));

 const score=Math.round((story*w.story+character*w.character+composition*w.composition+readability*w.readability+impact*w.impact+balance*w.balance)*10)/10;
 return{ok:true,score,detail:{story,character,composition,readability,impact,balance}};
}

// Fallback an toàn nếu render 3D gặp lỗi
function biaAnToan(kb){
 const out=cvs(W,H),g=out.getContext('2d');
 const G=g.createLinearGradient(0,0,W,H);G.addColorStop(0,'#140b2e');G.addColorStop(.5,'#2a1450');G.addColorStop(1,'#090514');
 g.fillStyle=G;g.fillRect(0,0,W,H);
 const t=rutGonTieuDe((kb&&kb.ten)||'MÉO CAM STUDIO','','');
 veTieuDeBia(g,{title:t,typoStyle:'comic_explosion',palette:BIA_PALETTES.office_comedy,layout:{titlePos:'bottom'}});
 return out;
}

// Điểm vào chính của Thumbnail Director (thay thế hoàn toàn biaKB cũ, không mutate video state)
function taoBiaDaoDien(opt={}){
 const cfg={...BIA_CFG,...(opt||{})};
 const kb=opt.kb||KB_;
 if(!kb||!cfg.enabled)return biaAnToan(kb);
 try{
  const info=phanTichBia(kb);
  const seedStr=cfg.thumbnailSeed!==null&&cfg.thumbnailSeed!==undefined?String(cfg.thumbnailSeed):`${kb.ten||''}|${kb.canh.map(c=>c.id).join(',')}|${cfg.compositionMode}`;
  const seed=biaHash(seedStr);
  const rng=taoRNG(seed);
  // Chọn tập họ bố cục phù hợp với số nhân vật & chế độ
  let pool=BIA_BO_CUC.filter(l=>!(l.giantProp&&(!cfg.allowExaggeratedProps||!info.props.length))&&!(l.split&&info.envs.length<2&&info.chars.length<2));
  if(info.chars.length===1)pool=pool.filter(l=>l.maxVai<=2||l.id==='promo_poster'||l.id==='cinematic_scene');
  if(!pool.length)pool=[BIA_BO_CUC[0]];
  const layouts=rng.shuffle(pool);
  const typos=cfg.typographyMode&&cfg.typographyMode!=='auto'&&BIA_TYPO_STYLES.includes(cfg.typographyMode)?[cfg.typographyMode]:rng.shuffle(BIA_TYPO_STYLES);
  const count=Math.max(1,Math.min(6,cfg.candidateCount||5));
  const cands=[];
  for(let i=0;i<count;i++){
   const layout=(cfg.compositionMode==='manual'&&cfg.layoutId)?(BIA_BO_CUC.find(x=>x.id===cfg.layoutId)||layouts[i%layouts.length]):layouts[i%layouts.length];
   const typo=typos[i%typos.length];
   const c=taoUngVien(info,layout,typo,rng,i);
   const evalRes=chamDiemUngVien(c,info,cfg.weights);
   cands.push({...c,eval:evalRes});
  }
  const ranked=cands.filter(c=>c.eval.ok).sort((a,b)=>b.eval.score-a.eval.score);
  const best=ranked[0]||cands[0];
  let rendered=null;
  for(const cand of(ranked.length?ranked:[best])){
   try{
    const res=veCanhBia(cand,taoRNG(seed+cand.idx*97));
    // Kiểm tra hậu kỳ: chữ không vượt biên ảnh
    const overflow=(res.textMeta.boxes||[]).some(b=>b.x0<10||b.x1>W-10||b.y0<10||b.y1>H-10);
    if(!overflow||cand===ranked[ranked.length-1]){rendered={cand,res};break;}
   }catch(_){}
  }
  if(!rendered)return biaAnToan(kb);
  window.BIA_INFO={
   seed,seedStr,
   selected:{layout:rendered.cand.layout.id,typo:rendered.cand.typoStyle,score:rendered.cand.eval.score,env:rendered.cand.env.id,actors:rendered.cand.actors.map(a=>a.vai),title:rendered.cand.title},
   candidates:cands.map(c=>({layout:c.layout.id,typo:c.typoStyle,score:c.eval.score,ok:c.eval.ok}))
  };
  return rendered.res.canvas;
 }catch(e){
  window.BIA_INFO={error:String(e)};
  return biaAnToan(kb);
 }
}
