// DIỄN XUẤT: cử động như người thật, không lắc theo nhịp đều.
const mj=x=>{x=kep(x);return x*x*x*(10-15*x+6*x*x);};
// Lò xo: K=[[giây, tư thế],...]. Mỗi mốc là một "ý muốn", cơ thể đuổi theo nó, hơi lố rồi lắng lại. f: nhanh/chậm, z: nhỏ thì nảy nhiều
function lx(t,K,f=1.8,z=.7){const ar=Array.isArray(K[0][1]),n=ar?K[0][1].length:1,w=6.2832*f,wd=w*Math.sqrt(Math.max(1e-4,1-z*z)),S=x=>x<=0?0:z>=.999?1-Math.exp(-w*x)*(1+w*x):1-Math.exp(-z*w*x)*(Math.cos(wd*x)+z*w/wd*Math.sin(wd*x));const r=Array.from({length:n},(_,k)=>ar?K[0][1][k]:K[0][1]);for(let i=1;i<K.length;i++){const s=S(t-K[i][0]);if(!s)continue;for(let k=0;k<n;k++)r[k]+=((ar?K[i][1][k]:K[i][1])-(ar?K[i-1][1][k]:K[i-1][1]))*s;}return ar?r:r[0];}
const nhe=(t,s)=>(Math.sin(t*.93+s)+.5*Math.sin(t*1.71+2.1*s)+.3*Math.sin(t*2.83+.7*s))/1.8; // rung nhẹ không lặp
// Đứng: chân bám đất, thở, dồn trọng lượng chân này sang chân kia
function dung(t,s=0){const hx=.022*nhe(t*.8,s),tho=Math.sin(t*1.75+s);return{hong:.668+tho*.0025,hx,hz:.006*nhe(t*.7,s+4),khung:[0,-hx*1.3],botT:[-.105,.09,.03,0],botP:[.105,.09,-.02,0],than:[.03+tho*.008,0,hx*1.1],tho,vaiT:[tho*.006,0],vaiP:[tho*.006,0]};}
// Bước đi / chạy: phi là số bước đôi đã đi; chay=1 khi chạy (nhấc gối cao, nghiêng người, có pha bay nhẹ)
function di(phi,S=.44,chay=0){const chan=(p,x)=>{p=((p%1)+1)%1;if(chay){if(p<.38){const u=p/.38,s=Math.sin(Math.PI*u);return[x,.085+.04*u*u,S*.52-S*1.04*u,u<.25?-.22*(1-u/.25):.92*Math.pow(u,1.5)];}const v=(p-.38)/.62,e=v*v*(3-2*v),lift=Math.sin(Math.PI*v);return[x,.085+.04*(1-v)+.145*lift*lift,-S*.52+S*1.04*e,.92*Math.pow(1-v,1.3)-.24*v*v];}
  if(p<.56){const u=p/.56,k=kep((u-.62)/.38),heel=u<.18?-.30*(1-u/.18):0,toe=.72*k*k;return[x,.088+.062*k*k,S/2-S*u+.025*k*k,heel+toe];}
  const v=(p-.56)/.44,e=v*v*v*(10-15*v+6*v*v);return[x,.088+.062*(1-v)*(1-v)+.075*Math.sin(Math.PI*v),-S/2+.025*(1-e)+S*e,.72*Math.pow(1-v,1.4)-.30*v*v];};
 const c=6.2832*(phi-.28);return{botT:chan(phi,chay?-.082:-.078),botP:chan(phi+.5,chay?.082:.078),hong:(chay?.642:.654)+(chay?.034:.016)*Math.cos(2*c),hx:(chay?-.032:-.028)*Math.cos(c),khung:[(chay?-.19:-.14)*Math.cos(c+1.885),(chay?.075:.055)*Math.cos(c)]};}
// Nói: miệng mở theo từng tiếng, đầu nhấn nhẹ
function noi(t,a,b){const e=mem((t-a)/.12)*(1-mem((t-b)/.15));if(e<=0)return{mo:0,gat:0};const q=(t-a)*4.4,i=Math.floor(q),h=Math.abs(Math.sin((i+1)*12.9898)*43758.5453)%1,nghi=h<.13?0:1;return{mo:e*nghi*(.35+.65*h)*Math.pow(Math.sin(Math.PI*(q-i)),.7),gat:e*(.022*Math.sin(q*3.1416)*h+.012*nhe(t*3,1))};}
const chop=(t,L)=>{let r=0;for(const a of L){const x=t-a;r=Math.max(r,x<-.07||x>.15?0:x<0?1+x/.07:x<.03?1:1-(x-.03)/.12);}return r;}; // chớp mắt: nhắm nhanh, mở chậm hơn
function raNgoai(d,j){const c=Math.cos(d.yaw),s=Math.sin(d.yaw);return[(j[0]*c+j[2]*s)*d.sc+d.vt[0],j[1]*d.sc+d.vt[1],(-j[0]*s+j[2]*c)*d.sc+d.vt[2]];}
// hai cổ tay đỡ hai bên bát (thế giới)
function quanhBat(b,yaw,sc=1,r=.11){const x=Math.cos(yaw)*r*sc,z=-Math.sin(yaw)*r*sc,fx=Math.sin(yaw)*.075*sc,fz=Math.cos(yaw)*.075*sc;return[[b[0]-x-fx,b[1]-.0,b[2]-z-fz],[b[0]+x-fx,b[1]-.0,b[2]+z-fz]];}
// Dựng dáng và cho tóc trễ theo chuyển động đầu
function dien(fn,t,gio=[0,0]){const d=dang(fn(t)),dinh=(e)=>raNgoai(e,cong(e.J[2],nv(cv(e.HM),[0,.24,0]))),A=dinh(d),v=[0,0,0];for(const[u,k]of[[.05,.55],[.12,.45]]){const e=dang(fn(Math.max(0,t-u))),B=dinh(e);for(let i=0;i<3;i++)v[i]+=(B[i]-A[i])/u*k*.055;}
 const c=Math.cos(d.yaw),s=Math.sin(d.yaw),L=nv(d.HM,[v[0]*c-v[2]*s,v[1],v[0]*s+v[2]*c]),m=x=>.045*Math.tanh(x/.045);d.toc=[m(L[0])+gio[0],0,m(L[2]-Math.min(0,L[1])*.3)+gio[1]];return d;}
