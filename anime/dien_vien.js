// DIỄN VIÊN: nét mặt, cử chỉ và cách chuyển từ cử chỉ này sang cử chỉ khác.
const NET=[['het',['mừng rỡ','sung sướng','phấn khích','hò reo']],['khoc',['khóc','nức nở','đau','mếu']],['ngac',['sốc','hoảng','giật mình','sợ','kinh ngạc','ngạc nhiên','bất ngờ','ngơ','khó hiểu','tái mặt']],['gian',['giận','tức','quát','gằn','độc ác','cáu','bực','hét']],['vua',['vênh','nhếch','khinh','kiêu','mỉa','đắc ý','tự hào','tinh nghịch','nham hiểm','gian xảo']],['n',['ấm áp','hiền','bình thường','dịu dàng','yêu','xao xuyến','nhẹ nhàng','tươi']],['cuoi',['cười','vui','hạnh phúc','hớn hở','mừng']],['lanh',['lạnh','nghiêm','tỉnh bơ','quyết tâm','bình thản']],['buon',['ái ngại','lo','buồn','thương','mệt','nhớ','tủi','thở dài','ngại','run','xấu hổ','hối hận','bối rối']]];
const NGHI_T=[-.24,.02,.12,-.9,-.4,-.1],NGHI_P=[.24,.02,.12,.9,-.4,-.1],doiX=a=>[-a[0],a[1],a[2],-a[3],a[4],a[5]];
// Mỗi cử chỉ: (u: giây từ lúc bắt đầu, s: số riêng của người) -> phần cơ thể cần đổi. T: tay trái hình, P: tay phải hình
const S1=Math.sin,CUCHI={
 'chỉ tay':u=>({P:[.27,.47+.02*S1(u*7),.42-.05*S1(u*7),.7,-.6,-.1],than:[.07,-.08,0]}),
 'che miệng':u=>({P:[.06,.655,.335,.9,-.5,.1],than:[-.03,.04,.02],dau:[.06,.05,.05]}),
 'nhìn tay':u=>({P:[.11,.37,.35,.9,-.5,-.1],T:[-.11,.36+.01*S1(u*3),.35,-.9,-.5,-.1],dau:[.24,0,0]}),
 'đưa tay':u=>({P:[.17,.35,.44,.8,-.6,-.1],than:[.11,-.12,0]}),
 'đút túi':u=>({P:[.215,-.02,.06,1,-.2,-.45],T:[-.215,-.02,.06,-1,-.2,-.45],than:[-.03,0,.02]}),
 'khoanh tay':u=>({T:[.09,.30,.255,-.9,-.5,.25],P:[-.09,.25,.285,.9,-.5,.25],than:[-.04,0,.02],dau:[-.03,0,.05]}),
 'chống nạnh':u=>({T:[-.215,.05,.05,-1,0,-.35],P:[.215,.05,.05,1,0,-.35],than:[-.02,0,0]}),
 'giơ tay':u=>({T:[-.36+.03*S1(u*9),.84,.10,-1,-.2,0],P:[.36+.03*S1(u*9+1),.84,.10,1,-.2,0],than:[-.05,0,0],dau:[-.08,0,0]}),
 'giơ cao':u=>({P:[.33,.74+.015*S1(u*5),.24,1,-.4,0],than:[-.03,0,0],dau:[-.06,-.05,0]}),
 'vẫy tay':u=>({P:[.40+.065*S1(u*10),.79,.14,1,-.5,0],than:[0,-.05,.03]}),
 'ôm đầu':u=>({T:[-.315,.78,.08,-1,.1,.1],P:[.315,.78,.08,1,.1,.1],than:[.10,0,0],dau:[.16,.05*S1(u*11),0]}),
 'cúi chào':u=>({than:[.62*mem(u/.45)*(1-.8*mem((u-1.5)/.6)),0,0],dau:[.22*mem(u/.45)*(1-mem((u-1.5)/.6)),0,0],T:[-.19,.0,.12,-.9,-.4,-.1],P:[.19,.0,.12,.9,-.4,-.1],hz:-.05}),
 'quỳ':u=>({hong:.355,bT:[-.11,.075,-.24,1.15],bP:[.11,.075,-.24,1.15],than:[.12,0,0],dau:[.12,0,0],T:[-.15,.03,.24,-.9,-.4,-.1],P:[.15,.03,.24,.9,-.4,-.1]}),
 'ngồi':u=>({hong:.425,gh:1,bT:[-.11,.09,.30,0],bP:[.11,.09,.30,0],T:[-.13,.07,.27,-.9,-.4,-.1],P:[.13,.07,.27,.9,-.4,-.1],than:[.05,0,0]}),
 'run':u=>({than:[.10+.012*S1(u*41),0,.012*S1(u*37)],T:[-.12+.006*S1(u*43),.33,.27,-.9,-.5,-.1],P:[.12+.006*S1(u*39),.33,.27,.9,-.5,-.1],dau:[.08,.012*S1(u*45),0]}),
 'gọi điện':u=>({P:[...TAI_],hc:2,dau:[.02,0,.06]}),
 'xem điện thoại':u=>({P:[.10,.40,.335,.9,-.5,-.1],T:[-.03,.34,.33,-.9,-.5,-.1],hc:3,dau:[.22,.02,0],than:[.06,0,0]}),
 'cầm hộ chiếu':u=>({P:[.31,.47+.015*S1(u*4),.36,.9,-.5,-.1],hc:1,dau:[-.02,.08,0]}),
 'bê bát':u=>({T:[-.105,.33,.33,-.9,-.5,-.1],P:[.105,.33,.33,.9,-.5,-.1],hc:4,dau:[.10,0,0]}),
 'ăn':u=>{const k=.5-.5*Math.cos(Math.min(u,9)*2.1);return{T:[-.105,.33+.13*k,.33,-.9,-.5,-.1],P:[.105,.33+.13*k,.33,.9,-.5,-.1],hc:4,dau:[.20-.06*k,0,0],than:[.06+.05*k,0,0]};},
 'gật đầu':u=>({dau:[.10*S1(u*7)*Math.exp(-u*.6)+.03,0,0]}),
 'lắc đầu':u=>({dau:[.03,.22*S1(u*7.5)*Math.exp(-u*.55),0]}),
 'nhảy mừng':u=>{const p=(u*1.7)%1,h=u<3?.16*4*p*(1-p):0;return{y:h,hong:.668-(u<3?.045*(1-mem(Math.min(p,1-p)*6)):0),T:[-.34,.82,.10,-1,-.2,0],P:[.34,.82,.10,1,-.2,0],dau:[-.10,0,0]};},
 'suy nghĩ':u=>({P:[.12,.585,.325,.8,-.7,-.1],T:[.03,.24,.27,-.9,-.5,.1],dau:[-.02,.10,.10]}),
 'lau nước mắt':u=>({P:[.135+.028*S1(u*8),.755,.325,.9,-.2,.2],dau:[.18,0,.05],than:[.08,0,0]}),
 'lau mồ hôi':u=>({P:[.09+.05*S1(u*5),.875,.285,1,.1,.2],T:[-.215,.05,.05,-1,0,-.35],dau:[.05,0,.06]}),
 'vỗ tay':u=>{const k=Math.abs(S1(u*9));return{T:[-.045-.09*k,.42,.33,-.9,-.5,-.1],P:[.045+.09*k,.42,.33,.9,-.5,-.1]};},
 'làm việc':u=>({T:[-.13+.05*S1(u*4),.24+.03*S1(u*8),.36,-.9,-.4,-.1],P:[.13+.05*S1(u*4+1.4),.24+.03*S1(u*8+1.4),.36,.9,-.4,-.1],than:[.17,.05*S1(u*2),0],dau:[.16,0,0]}),
 'ôm':u=>({T:[-.17,.42,.40,-1,-.3,-.1],P:[.17,.42,.40,1,-.3,-.1],than:[.12,0,0]}),
 'chắp tay':u=>({T:[-.035,.44,.27,-.9,-.5,-.1],P:[.035,.44,.27,.9,-.5,-.1],dau:[.14,0,0],than:[.08+.03*S1(u*3),0,0]}),
 'tát':u=>({P:[.40-.52*mem((u-.12)/.16),.60,.28+.12*S1(Math.PI*kep((u-.1)/.25)),1,-.2,0],than:[.05,.5*mem((u-.12)/.16)-.25,0]}),
 'thở dài':u=>({than:[.06-.05*S1(Math.min(u,1.6)*2)+.05*mem((u-1.2)/.7),0,0],dau:[.10-.12*S1(Math.min(u,1.4)*2.2)+.10*mem((u-1.2)/.7),0,.04]}),
 'quay lưng':u=>({quay:Math.PI*.86}),
 'làm phép':u=>({P:[.32+.05*S1(u*4),.74+.05*Math.cos(u*4),.28,1,-.4,0],T:[-.215,.05,.05,-1,0,-.35],phep:1}),
 'đi':u=>({di:1}),'chạy':u=>({di:2}),'đi vào':u=>({}),'nói':u=>({noi:1})};
const TAI_=[.335,.745,.05,.75,-.55,.35];
const CU_KHAC={'chỉ tay':['chỉ'],'che miệng':['bịt miệng'],'đưa tay':['đưa','trao','mời','chìa','đỡ'],'đút túi':['tay đút túi'],'giơ tay':['ăn mừng','reo'],'vẫy tay':['vẫy','chào tay','tạm biệt'],'ôm đầu':['vò đầu','gãi đầu'],'cúi chào':['cúi đầu','cúi gập','chào','xin lỗi','cúi'],'quỳ':['quỳ xuống'],'ngồi':['ngồi xuống','ngồi thụp','bó gối','ngồi bệt','ngồi một mình'],'run':['run rẩy','rét','lạnh run'],'gọi điện':['nghe điện','nghe máy','gọi video','gọi'],'xem điện thoại':['nhắn tin','đọc tin','lướt','nhìn điện thoại','cầm điện thoại','chụp ảnh'],'cầm hộ chiếu':['hộ chiếu','giơ vé','cầm vé','visa','cầm giấy'],'bê bát':['bê','bưng','cầm bát'],'ăn':['ăn mì','ăn cơm','uống','húp'],'gật đầu':['gật'],'lắc đầu':['lắc'],'nhảy mừng':['nhảy','nhảy lên','tung tăng'],'suy nghĩ':['nghĩ','chống cằm','tính toán','viết','đọc sách','học'],'lau nước mắt':['quệt nước mắt','lau mắt','dụi mắt'],'lau mồ hôi':['lau trán','mồ hôi'],'vỗ tay':['vỗ'],'làm việc':['rửa bát','lau nhà','dọn','nấu','nấu ăn','cấy','quét','phơi đồ','xếp hàng','đóng gói','gõ máy','chẻ củi','giặt'],'ôm':['ôm mẹ','ôm con','ôm nhau'],'chắp tay':['van xin','cầu xin','lạy','cầu nguyện','khấn'],'tát':['đánh'],'quay lưng':['quay đi','quay mặt'],'làm phép':['vung gậy','hóa phép','niệm chú'],'đi':['bước đi','đi bộ','kéo vali','kéo vali đi','đạp xe','đi ra','bỏ đi','bước'],'chạy':['chạy vội','chạy theo'],'đi vào':['bước vào','đi vào','vào'],'nói':['kể','hỏi','thì thầm','la'],'thở dài':['thở']};
const timNet=p=>{const m=NET.find(([,L])=>L.some(x=>p===x))||NET.find(([,L])=>L.some(x=>new RegExp('(^|\\s)'+x+'($|\\s)').test(p)));return m&&m[0];};
const timCu=p=>{if(CUCHI[p])return p;let b=null,d=0;for(const[k,L]of Object.entries({...Object.fromEntries(Object.keys(CUCHI).map(k=>[k,[]])),...CU_KHAC}))for(const x of[k,...L])if(x.length>d&&(p===x||new RegExp('(^|\\s)'+x+'($|\\s)').test(p))){d=x.length;b=k;}return b;};
function docNgoac(s){const r={cu:[],la:[]};for(const p of(s||'').split(/[,;+]/).map(x=>x.normalize('NFC').toLowerCase().trim()).filter(Boolean)){const h=typeof docCam==='function'&&docCam(p);if(h){if(h.kinh)r.kinh=h.kinh;if(h.non)r.non=h.non;if(h.do!==undefined){r.do=h.do;if(h.doc)r.doc=1;}for(const k of h.cu||[])if(!r.cu.includes(k))r.cu.push(k);if(h.thieu){(r.thieu=r.thieu||[]).push(h.thieu);}continue;}const c=timCu(p),n=timNet(p);if(c&&!r.cu.includes(c))r.cu.push(c);if(n)r.e=n;if(!c&&!n)r.la.push(p);}return r;}
// tay khi nói chuyện
const TAY_NOI=[[NGHI_T,[.20,.33,.36,.9,-.6,-.1]],[[-.18,.30,.34,-.9,-.6,-.1],[.20,.36,.34,.9,-.6,-.1]],[[-.26,.38,.31,-.9,-.6,-.1],[.26,.38,.31,.9,-.6,-.1]],[NGHI_T,[.13,.45,.33,.9,-.6,-.1]],[[-.20,.35,.36,-.9,-.6,-.1],NGHI_P],[[-.12,.27,.32,-.9,-.5,-.1],[.12,.28,.32,.9,-.5,-.1]]];
function tayNoi(u,s){const K=[[0,[...NGHI_T,...NGHI_P]]];let t=.05;for(let i=0;t<u+.5&&i<40;i++){const R=sr(i*31+s*17+5),k=TAY_NOI[(R()*TAY_NOI.length)|0],n=.03;K.push([t,[...k[0],...k[1]].map((v,j)=>j%6<3?v+(R()-.5)*n:v)]);t+=.85+R()*1.1;}const r=lx(u,K,1.55,.66);return[r.slice(0,6),r.slice(6)];}
// tư thế ở giây t. P={x,z,vai,s,ev:[{t,cu,cat}],yaw(t),noi(t)}
const XEP=['T',6,'P',6,'than',3,'dau',3,'hong',0,'hz',0,'y',0,'bT',4,'bP',4,'quay',0];
function tuThe(P,t){const g=dung(t,P.s),CT=P.vat?P.vat(t):null,K_=CT&&CT.tay||{},V0={T:K_.T||NGHI_T,P:K_.P||NGHI_P,than:[0,0,0],dau:[0,0,0],hong:.668,hz:0,y:0,bT:g.botT,bP:g.botP,quay:0};const phang=(c,u)=>{let v={...V0};for(const k of c.includes('nói')?['nói',...c.filter(k=>k!=='nói')]:c){const f=CUCHI[k];if(!f)continue;const q=f(u,P.s);if(q.noi){const[a,b]=tayNoi(u,P.s);if(!K_.T)v.T=a;if(!K_.P)v.P=b;}for(const x in q)if(x in v&&!((x==='T'||x==='P')&&K_.T&&!CUCHI[k](u,P.s).hc)&&!(x==='P'&&CT&&/^(dai|xach|keo)$/.test(CT.cam)&&k!=='giơ cao'&&k!=='đưa tay'))v[x]=x==='than'||x==='dau'?q[x].map((y,i)=>y+v[x][i]):q[x];}const r=[];for(let i=0;i<XEP.length;i+=2)XEP[i+1]?r.push(...v[XEP[i]]):r.push(v[XEP[i]]);return r;};
 let r=phang([],0),hc=0,gh=0,di_=0,phep=0,tu=0;for(const e of P.ev){if(e.t>t)break;const u=t-e.t,o=e.cu,f=e.cat&&o.some(k=>k==='ngồi'||k==='quỳ')?1:(()=>{const x=e.cat?u+.24:u,z=.74,w=6.2832*1.75,wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*x)*(Math.cos(wd*x)+z*w/wd*Math.sin(wd*x));})();const v=phang(o,u);r=r.map((x,i)=>x+(v[i]-x)*f);if(u>.16||e.cat){hc=0;gh=0;di_=0;phep=0;for(const k of o){const q=CUCHI[k]?CUCHI[k](u,P.s):{};hc=q.hc||hc;gh=q.gh||gh;di_=q.di||di_;phep=q.phep||phep;}tu=e.t;}}
 const o={};let i=0;for(let k=0;k<XEP.length;k+=2){const n=XEP[k+1];o[XEP[k]]=n?r.slice(i,i+n):r[i];i+=n||1;}
 const n=P.noi?P.noi(t):{mo:0,gat:0},V=P.van?P.van(t):null,gc=.6+.4*nhe(t*.6,P.s+2);
 if(CT&&CT.doc)o.dau[0]+=.17;if(CT&&K_.T&&P.ev.some(e=>e.t<=t&&e.cu.includes('đưa tay')&&t-e.t<4)){for(const a of[o.T,o.P]){a[1]+=.10;a[2]+=.07;}}
 const d={...g,x:P.x,z:P.z,y:o.y,yaw:Math.PI+P.yaw+o.quay+.05*nhe(t*.35,P.s),sc:(VAI[P.vai]||{}).sc||1,hong:o.hong+(g.hong-.668),hz:g.hz+o.hz,than:[g.than[0]+o.than[0],o.than[1]+.03*nhe(t*.5,P.s+7),g.than[2]+o.than[2]],dau:[.02+o.dau[0]+n.gat+.02*nhe(t*.7,P.s+3),o.dau[1]+.05*nhe(t*.45,P.s+5),.03*gc+o.dau[2]+.025*nhe(t*.55,P.s+9)],ikT:o.T,ikP:o.P,botT:o.bT,botP:o.bP,hc,gh,phep};
 if(V){d.x=V.x;d.z=V.z;const w=V.w;if(w>.01){const c=di(V.phi,V.chay?.52:.40),m=(a,b)=>a.map((v,i)=>v+(b[i]-v)*w);d.yaw=Math.PI+P.yaw+(V.yaw-P.yaw)*w;d.hong=tr(d.hong,c.hong,w);d.hx=tr(d.hx,c.hx,w);d.khung=m(d.khung,c.khung);d.botT=m(d.botT,c.botT);d.botP=m(d.botP,c.botP);d.than=[d.than[0]+(V.chay?.16:.05)*w,d.than[1]-c.khung[0]*.9*w,d.than[2]];const v=S1(6.2832*(V.phi-.05))*(V.chay?.22:.15),hy=V.chay?.24:.04;if(hc<1){d.ikT=m(d.ikT,[-.24,hy+Math.abs(v)*.2,.10-v,-.8,-.3,-.7]);d.ikP=m(d.ikP,[.24,hy+Math.abs(v)*.2,.10+v,.8,-.3,-.7]);}}}
 if(d.gh)d.y=0;return d;}
