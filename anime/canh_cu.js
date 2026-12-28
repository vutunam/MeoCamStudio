// Ba cảnh dựng đầu tiên, đưa vào kho chung
KHO.canh_dong={ten:'Cánh đồng làng quê',kenh:'duhoc',buoi:['chieu'],ngoaiTroi:1,bongDat:1,thu:['nam',0,2.7,0],cam:{y:1.30,z:-1.2,hor:1010},hat:['canh'],
 dung:L=>{if(!L_.troi)chuanBi();L.hop(-.01,-9,60,.01,-8.9,60.1,'#000');},nen:(q,cam,t)=>{nen(q,cam,{dx:860});co(q,cam,t,2.75-(-1.2),30,{cao:.8});},phu:(g,cam,t)=>co(g,cam,t,.5,2.3,{khong:1,cao:.5})};
KHO.phong_tro={ten:'Phòng trọ, đêm mưa',kenh:'duhoc',buoi:['nha'],den:DEN_,sang:1,toi:1,cua:[-.72,2.52,.72,1.12,4.05],cuaRa:'pho',mua:1,thu:['nam',-.28,2.45,-.2],cam:{y:1.32,z:-1.2,hor:950},hat:['bui'],quang:[[...DEN_,1.5,'255,190,105',.62]],hoi:[[1.12,.89,3.27,1]],luoi:luoiPhong,anh:g=>g.drawImage(ATL(),0,0),
 theo:{nha:{huong:[.6,.5,-.6],MS:[1,.90,.78],MB:[.64,.62,.98],RIM:[.60,.75,1]}}};
KHO.quan_mi={ten:'Quán mì bò',kenh:'duhoc',buoi:['nha'],den:DEN_Q,sang:2.3,cs:.8,cw:[-1.3,1.2,4.9],cua:[-2.0,2.15,-.62,0,4.72],cuaRa:'pho',mua:1,thu:['nam_lam',.1,3.35,-.2],cam:{y:1.34,z:-.75,f:1360,hor:930},quang:[[-.05,2.2,2.55,1.5,'255,196,110'],[-1.55,2.52,3.2,.75,'255,90,60'],[1.35,2.55,3.05,.75,'255,90,60'],[-.75,2.62,3.9,.6,'255,90,60']],hoi:[[1.52,1.24,3.53,2.6]],luoi:luoiQuan,anh:g=>g.drawImage(atlQuan(),0,0),
 theo:{nha:{MS:[1,.93,.82],MB:[.78,.66,.92],RIM:[1,.62,.40]}}};
