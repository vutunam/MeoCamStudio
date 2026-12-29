// CẢNH GHÉP TỪ KHUÔN: mỗi cảnh chỉ là vài dòng chữ. Muốn thêm cảnh mới thì thêm một khối ở CANH_KHUON.
// D: {ten, ngoai, buoi:[...], tuong, san, kieu, L:[dòng biển/sau/tường/bên/trần]}
function taoCanh(id,D,o={}){const ng=!!D.ngoai,B=D.buoi||(ng?['sang','chieu','dem']:['nhaSang','nha']),kieu=D.kieu||'';
 return KHO[id]={...o,ten:D.ten,kenh:o.kenh||'duhoc',buoi:B,khuon:1,ngoaiTroi:ng?1:0,troi:1,lang:ng&&/cỏ/.test(kieu)?1:0,nui:ng?undefined:0,loc:'dem',dx:(maSo(id)*37)%1500,den:[.5,2.7,1.6],sang:ng?{dem:1.4}:{nha:2.5,nhaSang:1.6},cs:.4,thu:['nam',0,2.75,-.1],cam:ng?{y:1.45,z:-1.6,hor:985}:{y:1.4},hat:ng?{sang:['canh'],chieu:['canh'],dem:['dom']}:['bui'],
  anh(g){this.ve_=g;},dung(L,b){const g=this.ve_,dem=b==='dem'||b==='nha';let i=0;const A=f=>{const x=(i%8)*256,y=((i/8|0)%8)*256;i++;if(g){g.save();g.translate(x,y);g.beginPath();g.rect(0,0,256,256);g.clip();g.textAlign='center';g.textBaseline='middle';f(g);g.restore();}return[(x+2)/2048,(y+2)/2048,(x+254)/2048,(y+254)/2048];};
   const san=mauSan(D.san||(ng?'#a8b878':'#c9a27a'));if(ng){const co=/cỏ/.test(kieu),X={ngoai:1,L:D.L,rong:this.rong};datNen(L,co?'#7fae5a':san,9,-1.6,14,/gạch/.test(kieu)?.3:/trơn/.test(kieu)?0:13);const P=xepPhong(X);if(co&&!P.mon.some(r=>r.M.nen))thamCo(L,-8,8,3.6,12,3000,{hoa:.03,tranh:(x,z)=>P.mon.some(r=>Math.abs(x-r.x)<r.M.w/2+.1&&z>5.6+r.z-1&&z<5.8+r.z)});}
   else{const t=mauTuong(D.tuong||'#eadfc8');phongHop(L,{x:this.rong||2.7,z:5,h:3,t,s:san,sm:/gạch/.test(kieu)?.3:/trơn/.test(kieu)?0:2,tr_:mix(t,'#ffffff',.5)});L.hop(-(this.rong||2.7),.95,4.985,this.rong||2.7,1.0,5,mix(t,'#8a5a3a',.25));}
   vePhong(L,{ngoai:ng,dem,L:D.L,rong:this.rong},A);}};}
const maSo=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%9973;return h;};
const CANH_KHUON=`
tiem_cat_toc | Tiệm cắt tóc | tiệm làm tóc, tiệm tóc, salon tóc, salon, hiệu cắt tóc, quán cắt tóc, tiệm gội đầu | trong nhà | tường #cfeae4 | sàn #dfe3e6 gạch
biển: "CẮT TÓC" #2f7f86
sau: bàn gương, ghế cắt tóc, bàn gương
bên: ghế chờ, chậu cây
phong_an | Phòng ăn | bàn ăn, phòng ăn nhà bác, bữa cơm, nhà ăn gia đình | trong nhà | tường #f4e0b8 | sàn #b9784c gỗ
sau: kệ hàng, bàn ăn
tường: tranh, đồng hồ
bên: tủ lạnh, chậu cây
trần: đèn tròn #e2705a
nha_bep | Nhà bếp | bếp, căn bếp, gian bếp, phòng bếp, bếp chung | trong nhà | tường #f6ecd4 | sàn #e2d8c8 gạch
sau: bếp, tủ lạnh
tường: tủ treo
bên: thùng hàng, chậu cây
trần: đèn tròn #f0a23e
phong_ngu | Phòng ngủ | buồng ngủ, trong buồng | trong nhà | tường #dce6f4 | sàn #c98c50 gỗ
sau: giường, đèn cây
tường: rèm cửa #8f9ad8, tranh
bên: tủ quần áo, chậu cây
ky_tuc_xa | Ký túc xá | ktx, phòng ký túc, phòng ktx, xóm trọ | trong nhà | tường #e4ecd8 | sàn #d8c4a8 gạch
sau: giường #7ab86a, bàn học
tường: cửa sổ, lịch
bên: tủ quần áo, quạt cây
benh_vien | Phòng bệnh | bệnh viện, phòng cấp cứu, trạm xá, viện | trong nhà | tường #dcf0f0 | sàn #dfe8ea gạch
sau: giường bệnh, ghế chờ
tường: cửa sổ, đồng hồ
bên: tủ thuốc, chậu cây
phong_kham | Phòng khám | phòng bác sĩ, nha khoa, phòng khám răng, phòng y tế | trong nhà | tường #e2f2ee | sàn #e2e6e8 gạch
biển: "PHÒNG KHÁM" #2f9a86
sau: bàn bác sĩ, ghế nha khoa #4fa3c8
bên: tủ thuốc, chậu cây
hieu_thuoc | Hiệu thuốc | tiệm thuốc, nhà thuốc, quầy thuốc | trong nhà | tường #e6f6ea | sàn #e2e6e8 gạch
biển: "HIỆU THUỐC" #2f9a5a
sau: kệ thuốc, quầy, kệ thuốc
ngan_hang | Ngân hàng | quầy giao dịch, phòng giao dịch | trong nhà | tường #e4eaf4 | sàn #d8dce4 gạch
biển: "NGÂN HÀNG" #2f5fa8
sau: quầy lễ tân, quầy lễ tân #6f8fb8
bên: chậu cây, ghế chờ
buu_dien | Bưu điện | chỗ gửi hàng, điểm gửi hàng | trong nhà | tường #fbeccf | sàn #dcd4c8 gạch
biển: "BƯU ĐIỆN" #e2a22e
sau: quầy, thùng hàng
bên: thùng hàng, chậu cây
quan_ca_phe | Quán cà phê | cà phê, tiệm cà phê, quán cafe, quán nước, tiệm trà sữa, quán trà sữa, trà sữa | trong nhà | tường #f0dcc0 | sàn #a8683a gỗ
biển: "CÀ PHÊ" #7a4a2c
sau: quầy pha chế, bàn cà phê
tường: bảng giá "THỰC ĐƠN"
bên: chậu cây, bàn cà phê
trần: đèn tròn #e2564a
tiem_banh | Tiệm bánh | tiệm bánh ngọt, lò bánh, hàng bánh, bánh mì | trong nhà | tường #ffe6d8 | sàn #d8b48a gỗ
biển: "TIỆM BÁNH" #e2705a
sau: tủ bánh, lò nướng
tường: bảng giá "BÁNH MỚI"
bên: chậu cây, kệ hàng
quan_an | Quán ăn | nhà hàng, quán cơm, quán nhậu, tiệm ăn, quán lẩu | trong nhà | tường #fbe2c0 | sàn #b9784c gạch
biển: "QUÁN CƠM NHÀ" #c8433a
sau: bàn ăn, bàn ăn
bên: tủ lạnh, chậu cây
trần: đèn lồng
bep_quan | Bếp nhà hàng | bếp quán, sau bếp, chỗ rửa bát, khu rửa bát | trong nhà | tường #e8eef0 | sàn #c8d0d4 gạch
sau: bếp #9aa8b4, bồn rửa, bồn rửa
tường: kệ treo
bên: tủ lạnh, thùng hàng
thu_vien | Thư viện | phòng đọc sách, hiệu sách, nhà sách, tiệm sách | trong nhà | tường #f0e6d0 | sàn #b9784c gỗ
sau: kệ sách, bàn dài, kệ sách
tường: đồng hồ
bên: kệ sách, chậu cây
phong_hop | Phòng họp | phòng phỏng vấn, văn phòng giám đốc, phòng giám đốc | trong nhà | tường #dfe6ee | sàn #8f9ab0 trơn
sau: bàn họp, chậu cây
tường: màn chiếu, đồng hồ
bên: tủ, chậu cây
khach_san | Khách sạn | sảnh khách sạn, sảnh, quầy lễ tân | trong nhà | tường #f4e6c8 | sàn #e0d0b0 gạch
biển: "KHÁCH SẠN" #a8763a
sau: chậu cây, quầy lễ tân, sô pha #a83a4a
trần: đèn chùm
phong_gym | Phòng tập | phòng gym, phòng tập gym, phòng tập thể hình | trong nhà | tường #dfe4ec | sàn #5a6070 trơn
biển: "PHÒNG TẬP" #e2564a
sau: máy tập, giá tạ, máy tập
bên: loa, máy bán nước
nha_ve_sinh | Nhà vệ sinh | nhà tắm, phòng tắm, toilet, wc | trong nhà | tường #d4ecf4 | sàn #c8dce4 gạch
sau: bồn cầu, bồn rửa, bồn tắm
tường: gương, khăn treo
tiem_quan_ao | Tiệm quần áo | cửa hàng quần áo, shop quần áo, tiệm đồ cũ, trung tâm thương mại | trong nhà | tường #fbe4ea | sàn #e2d0b8 gỗ
biển: "THỜI TRANG" #d85a86
sau: giá treo quần áo, bàn gương, giá treo quần áo
bên: chậu cây, đèn cây
tiem_sua_xe | Tiệm sửa xe | gara, chỗ sửa xe, hiệu sửa xe | trong nhà | tường #dfe0d8 | sàn #9a9a98 trơn
biển: "SỬA XE" #e2862e
sau: xe máy, kệ hàng, xe đạp
bên: thùng hàng, quạt cây
karaoke | Phòng karaoke | quán karaoke, phòng hát | trong nhà | tường #c8a8e8 | sàn #5a4a80 trơn
sau: loa, tivi, loa
bên: sô pha #a83a7a, bàn cà phê
trần: dây đèn
phong_khach | Phòng khách | nhà chủ, trong nhà bạn, căn hộ | trong nhà | tường #e6ead8 | sàn #c98c50 gỗ
sau: sô pha, tivi
tường: tranh, đồng hồ
bên: đèn cây, chậu cây
tiec | Tiệc sinh nhật | bữa tiệc, tiệc, liên hoan, sinh nhật | trong nhà | tường #ffe9c8 | sàn #c98c50 gỗ
biển: "CHÚC MỪNG" #e2564a
sau: bàn tiệc, bàn tiệc
bên: chậu cây, loa
trần: bóng bay
don_canh_sat | Đồn cảnh sát | đồn công an, công an phường, trụ sở công an, sở di dân, phòng xuất nhập cảnh, ủy ban, cơ quan | trong nhà | tường #dfe8f4 | sàn #d0d6de gạch
biển: "CÔNG AN PHƯỜNG" #2f5fa8
sau: quầy, ghế chờ
bên: tủ, chậu cây
tiep_dan_cong_an | Quầy tiếp dân công an | phòng tiếp dân, tiếp dân công an, quầy công an, bàn trực ban, phòng trực ban | trong nhà | tường #e4ecf6 | sàn #cfd6df gạch
biển: "PHÒNG TIẾP DÂN" #1f4f96
sau: quầy lễ tân #2f5fa8, ghế chờ
tường: đồng hồ
bên: tủ, chậu cây
quan_pho | Quán phở bún | quán phở, quán bún, quán bún bò, quán hủ tiếu, quán mì gần công ty, tiệm phở | trong nhà | tường #fbe7c6 | sàn #c89662 gạch
biển: "PHỞ BÒ GIA TRUYỀN" #c83e32
sau: quầy, bàn ăn
tường: bảng giá "PHỞ · BÚN"
bên: bàn ăn, chậu cây
trần: đèn tròn #f0a23e
via_he_cty | Vỉa hè cạnh công ty | vỉa hè công ty, vỉa hè gần công ty, lề đường, đi bộ vỉa hè | ngoài trời | sàn #c4c6cc gạch
sau: nhà #e2e8f0, cây, nhà #f0dcc0
bên: cột đèn, ghế đá
duong_canh_cty | Đường cạnh công ty | đường trước công ty, mặt đường, đường lớn, ngã tư, con đường gần công ty | ngoài trời | sàn #9aa0aa trơn
sau: tòa nhà, cây, tòa nhà
bên: cột đèn, bụi hoa
cong_lang | Cổng làng quê | cổng làng, đầu làng quê, lối vào làng, đường vào làng | ngoài trời | sàn #c8b088 đất
biển: "LÀNG QUÊ" #8a4a2c
sau: cây, nhà #ecca86, cây
bên: bụi hoa, hàng rào
duong_lang | Đường làng quê | đường làng, con đường làng, ngõ làng, lối nhỏ trong làng, đường quê | ngoài trời | sàn #c9b086 đất
sau: nhà #f0d8a8, cây, nhà #e8cfa0
bên: hàng rào, bụi hoa
san_khau_nha | Sân khấu | hội trường, buổi biểu diễn, phòng hội trường, lễ tốt nghiệp | trong nhà | tường #e8d4dc | sàn #a8683a gỗ
sau: sân khấu
bên: loa, loa
cong_vien | Công viên | vườn hoa, vườn, khu vui chơi | ngoài trời | sàn #7fae5a cỏ
sau: cây, ghế đá, cột đèn, cây
bên: bụi hoa, bụi hoa
bai_bien | Bãi biển | biển, bờ biển, ra biển | ngoài trời | sàn #f0dcae cát
nền: biển
sau: cây dừa, ô che nắng, cây dừa
ben_xe | Bến xe | trạm xe buýt, bến xe buýt, trạm xe, xe buýt | ngoài trời | sàn #c8ccd4 gạch
sau: xe buýt
bên: cột đèn, ghế đá
cong_truong_xd | Công trường | công trình, chỗ xây nhà, công trường xây dựng | ngoài trời | sàn #c8a878 đất
sau: giàn giáo, tòa nhà
bên: thùng hàng, thùng rác
hoi_cho | Hội chợ | lễ hội, phiên chợ, chợ tết, chợ hoa | ngoài trời | sàn #d8b48a đất
biển: "HỘI CHỢ" #e2564a
sau: quầy hàng, quầy hàng #4fa3c8
bên: cột đèn, bụi hoa
khu_vui_choi | Khu vui chơi | công viên giải trí, sân chơi | ngoài trời | sàn #d8c8a8 gạch
sau: đu quay, cầu trượt
bên: bụi hoa, cột đèn
khu_pho | Khu phố | phố, ngoài phố, con phố, ngõ, đầu ngõ, trước cửa nhà, vỉa hè | ngoài trời | sàn #c8c4bc gạch
sau: nhà #f0d49a, nhà #cfe0e8
bên: cột đèn, bụi hoa
bai_do_xe | Bãi đỗ xe | bãi xe, chỗ đỗ xe, trong xe, taxi, ô tô | ngoài trời | sàn #aab0b8 trơn
sau: ô tô, ô tô #4f8fc8
bên: cột đèn, cây
rap_xiec | Rạp xiếc | gánh xiếc, đoàn xiếc | ngoài trời | sàn #c89a68 đất
sau: cột đèn, rạp xiếc, cột đèn
bên: quầy hàng, thùng hàng
nong_trai | Nông trại | trang trại, ruộng rau, vườn rau | ngoài trời | sàn #7fae5a cỏ
sau: đống rơm, nhà, đống rơm
bên: hàng rào, luống rau
be_boi | Bể bơi | hồ bơi, bên hồ, đài phun nước | ngoài trời | sàn #d8e4e8 gạch
sau: ô che nắng, hồ nước
bên: bụi hoa, chậu cây
`.trim().split('\n');
{let c=null;const xong=()=>{if(c)taoCanh(c.id,c,{goi:c.goi});};for(const l of CANH_KHUON){const p=l.split('|').map(s=>s.trim());if(p.length>3){xong();c={id:p[0],ten:p[1],goi:p[2].split(',').map(s=>s.trim()).filter(Boolean),ngoai:/ngoài/.test(p[3]),L:[]};for(const q of p.slice(4)){const m=(q.match(/#[0-9a-f]{6}/i)||[])[0];if(/^tường/.test(q))c.tuong=m;if(/^sàn/.test(q)){c.san=m;c.kieu=q;}}}else c.L.push(l);}xong();}
