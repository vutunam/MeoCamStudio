// NÉT BÚT: đổi hình 3D của kho chung (HP) thành hình vẽ tay viền đen, màu phẳng, hợp kho ảnh Vẽ tay.
(()=>{const MUC='#17130f',cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
// khoanh sát phần có hình
function cat(c){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let a=w,b=h,e=0,f=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>60){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y;}return e<=a?[0,0,w,h]:[a,b,e-a+1,f-b+1];}
// dồn màu về vài bậc và kẻ nét ở chỗ đổi màu mạnh
function phang(c,net,mem){const w=c.width,h=c.height,g=c.getContext('2d'),I=g.getImageData(0,0,w,h),d=I.data,n=w*h,L=new Float32Array(n*3),A=new Uint8Array(n);
 for(let i=0;i<n;i++){A[i]=d[i*4+3]>110?1:0;for(let k=0;k<3;k++)L[i*3+k]=d[i*4+k];}
 const E=new Uint8Array(n),r=2;for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){const i=y*w+x;if(!A[i])continue;let s=0;for(let k=0;k<3;k++)s+=Math.abs(L[(i+r)*3+k]-L[(i-r)*3+k])+Math.abs(L[(i+r*w)*3+k]-L[(i-r*w)*3+k]);if(s>150&&A[i+r]&&A[i-r]&&A[i+r*w]&&A[i-r*w])E[i]=1;}
 for(let i=0;i<n;i++){if(!A[i])continue;const R=L[i*3],G=L[i*3+1],B=L[i*3+2],m=Math.max(R,G,B)||1,b=m>232?255:m>190?222:m>140?178:m>90?124:m>50?78:40,f=mem?1.03:b/m,t=(R+G+B)/3;for(let k=0;k<3;k++){const v=L[i*3+k];d[i*4+k]=Math.min(255,(t+(v-t)*1.18)*f);}d[i*4+3]=255;}
 g.putImageData(I,0,0);const o=cv(w,h),q=o.getContext('2d'),J=q.createImageData(w,h);for(let i=0;i<n;i++)if(E[i]){J.data[i*4]=23;J.data[i*4+1]=19;J.data[i*4+2]=15;J.data[i*4+3]=255;}q.putImageData(J,0,0);for(const[x,y]of net>5?[[0,0],[1,0],[0,1],[-1,0],[0,-1]]:[[0,0]])g.drawImage(o,x,y);return c;}
// viền đen bao quanh
function vien(c,net){const w=c.width+net*2+4,h=c.height+net*2+4,b=cv(w,h),g=b.getContext('2d');g.drawImage(c,net+2,net+2);g.globalCompositeOperation='source-in';g.fillStyle=MUC;g.fillRect(0,0,w,h);const o=cv(w,h),q=o.getContext('2d');for(let i=0;i<28;i++)q.drawImage(b,Math.cos(i/28*6.283)*net,Math.sin(i/28*6.283)*net);q.drawImage(c,net+2,net+2);return o;}
function mot(id,co){const s=HP.hinhVat(id,900),[x,y,w,h]=cat(s),k=co/Math.max(w,h),c=cv(Math.round(w*k),Math.round(h*k)),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,x,y,w,h,0,0,c.width,c.height);return vien(phang(c,7),7);}
// ghép 1 đến 3 món thành một hình, thêm vài nét nhấn màu cam
window.netBut=ids=>{const n=ids.length,H=ids.map((id,i)=>mot(id,n===1?640:i===0&&n===3?520:n===2?450:380)),W=900,o=cv(W,760),g=o.getContext('2d'),day=700;
 if(n===1)g.drawImage(H[0],(W-H[0].width)/2,(760-H[0].height)/2);
 else{const P=n===2?[[.29,0],[.71,0]]:[[.5,-70],[.24,0],[.76,0]];H.forEach((h,i)=>g.drawImage(h,W*P[i][0]-h.width/2,day+P[i][1]-h.height));}
 const[x,y,w,h]=cat(o);g.strokeStyle='#ee8014';g.lineWidth=11;g.lineCap='round';for(const[a,r]of[[-.35,1],[-.75,1.15],[-1.15,1]]){const px=Math.min(W-80,x+w-10),py=Math.max(70,y+34);g.beginPath();g.moveTo(px+Math.cos(a)*30,py+Math.sin(a)*30);g.lineTo(px+Math.cos(a)*(30+42*r),py+Math.sin(a)*(30+42*r));g.stroke();}
 const[a,b,e,f]=cat(o),z=cv(e+16,f+16);z.getContext('2d').drawImage(o,8-a,8-b);return z;};
window.netCanh=id=>{const s=HP.hinhCanh(id,900,560,{}),c=cv(900,560),g=c.getContext('2d');g.beginPath();g.roundRect(0,0,900,560,34);g.clip();g.drawImage(s,0,0,900,560);return vien(phang(c,5,1),7);};
})();
