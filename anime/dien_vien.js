// DIỄN VIÊN: nét mặt, cử chỉ và cách chuyển từ cử chỉ này sang cử chỉ khác.
const NET=[['het',['mừng rỡ','sung sướng','phấn khích','hò reo','hào hứng']],['buon_non',['buồn nôn','mắc ói','ói','nôn nao','say xe','muốn nôn','phát ốm']],['chong_mat',['chóng mặt','choáng','choáng váng','hoa mắt','xây xẩm','xỉu','ngất','say sẩm']],['ngai',['ngại','đỏ mặt','ngượng','xấu hổ','e thẹn','bẽn lẽn','ngại ngùng']],['gian_hon',['giận hờn','hờn dỗi','dỗi','phồng má','hờn','giận dỗi']],['ghet',['ghét','chán ghét','khó chịu','ác cảm','kỳ thị','nhăn mặt','cau có','khinh']],['can_loi',['cạn lời','bó tay','ngán ngẩm','bất lực','cứng họng']],['tuc',['tức','tức giận','tức điên','nổi điên','nổi đóa','điên tiết','cay cú','uất ức']],['khoc',['khóc','nức nở','đau','mếu']],['ngac',['sốc','hoảng','giật mình','sợ','kinh ngạc','ngạc nhiên','bất ngờ','ngơ','khó hiểu','tái mặt']],['gian',['giận','quát','gằn','độc ác','cáu','bực','hét']],['vua',['vênh','nhếch','kiêu','mỉa','đắc ý','tự hào','tinh nghịch','nham hiểm','gian xảo']],['vui',['vui','vui vẻ','hạnh phúc','hớn hở','tươi vui','thích thú']],['n',['ấm áp','hiền','bình thường','dịu dàng','yêu','xao xuyến','nhẹ nhàng','tươi']],['cuoi',['cười','mừng']],['lanh',['lạnh','nghiêm','tỉnh bơ','quyết tâm','bình thản']],['buon',['ái ngại','lo','buồn','thương','mệt','nhớ','tủi','thở dài','run','hối hận','bối rối']]];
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
 'nhảy mừng':u=>{const chu=(u*1.45)%1,act=u<3.2?1:0;const crouch=chu<.18?Math.sin(chu/.18*Math.PI):0,air=chu>=.18&&chu<.78?(chu-.18)/.60:0,h=act&&air?0.22*4*air*(1-air):0,land=chu>=.78?Math.sin((chu-.78)/.22*Math.PI):0,armUp=air?1:.55;return{y:h,hong:.668-act*(.065*crouch+.055*land),than:[act*(.09*crouch-.06*air+.07*land),0,0],T:[-.35,.76+.14*armUp,.11,-1,-.2,0],P:[.35,.76+.14*armUp,.11,1,-.2,0],dau:[-.10*air+.04*crouch,0,0]};},
 'nhảy':u=>{const chu=(u*1.35)%1,act=u<2.6?1:0;const crouch=chu<.20?Math.sin(chu/.20*Math.PI):0,air=chu>=.20&&chu<.80?(chu-.20)/.60:0,h=act&&air?0.28*4*air*(1-air):0,land=chu>=.80?Math.sin((chu-.80)/.20*Math.PI):0;return{y:h,hong:.668-act*(.08*crouch+.065*land),than:[act*(.12*crouch-.08*air+.09*land),0,0],bT:[-.09,.09+act*.08*air,.06*air-.04*crouch,act*-.28*air],bP:[.09,.09+act*.08*air,-.04*air+.04*crouch,act*-.28*air],T:[-.32,.40+.38*air,.18-.05*crouch,-1,-.3,0],P:[.32,.40+.38*air,.18-.05*crouch,1,-.3,0],dau:[-.08*air+.06*crouch,0,0]};},
 'suy nghĩ':u=>({P:[.12,.585,.325,.8,-.7,-.1],T:[.03,.24,.27,-.9,-.5,.1],dau:[-.02,.10,.10]}),
 'lau nước mắt':u=>({P:[.135+.028*S1(u*8),.755,.325,.9,-.2,.2],dau:[.18,0,.05],than:[.08,0,0]}),
 'lau mồ hôi':u=>({P:[.09+.05*S1(u*5),.875,.285,1,.1,.2],T:[-.215,.05,.05,-1,0,-.35],dau:[.05,0,.06]}),
 'vỗ tay':u=>{const k=Math.abs(S1(u*9));return{T:[-.045-.09*k,.42,.33,-.9,-.5,-.1],P:[.045+.09*k,.42,.33,.9,-.5,-.1]};},
 'làm việc':u=>({T:[-.14+.045*S1(u*5.5),.24+.028*S1(u*11),.38,-.9,-.4,-.1],P:[.14+.045*S1(u*5.5+1.7),.24+.028*S1(u*11+1.7),.38,.9,-.4,-.1],than:[.14+.02*S1(u*2.4),.04*S1(u*1.8),0],dau:[.15+.015*S1(u*2.6),0,0]}),
 'gõ máy':u=>({hong:.425,gh:1,bT:[-.11,.09,.30,0],bP:[.11,.09,.30,0],T:[-.13+.025*S1(u*14),.25+.018*Math.abs(S1(u*19)),.38,-.9,-.4,-.1],P:[.13+.025*S1(u*14+1.2),.25+.018*Math.abs(S1(u*19+1.8)),.38,.9,-.4,-.1],than:[.12,.015*S1(u*4),0],dau:[.14+.015*S1(u*3.2),0,0]}),
 'chỉ bảng':u=>({P:[.38+.03*S1(u*4),.68+.04*Math.cos(u*3.5),.26,1,-.5,-.1],T:[-.22,.06,.12,-.9,-.4,-.1],than:[.02,-.18,0],dau:[-.06,-.24,0]}),
 'uống cà phê':u=>{const k=mem(Math.sin(u*1.8)*.5+.5);return{P:[tr(.22,.09,k),tr(.38,.67,k),tr(.40,.34,k),.9,-.45,.05],dau:[tr(.02,-.12,k),0,0],than:[tr(.02,-.04,k),0,0]};},
 'vươn vai':u=>{const k=Math.sin(Math.min(u,2.4)/2.4*Math.PI);return{T:[-.28-.08*k,.40+.48*k,.12,-1,-.2,0],P:[.28+.08*k,.40+.48*k,.12,1,-.2,0],than:[-.10*k,0,0],dau:[-.12*k,0,0]};},
 'ngáp':u=>{const k=Math.sin(Math.min(u,2.2)/2.2*Math.PI);return{P:[.06,.64,.35,.9,-.5,.1],T:[-.23,.05,.12,-.9,-.4,-.1],than:[-.06*k,0,.03*k],dau:[-.14*k,0,.05*k]};},
 'giật mình':u=>{const k=Math.exp(-u*4.5);return{y:.06*Math.sin(Math.min(u,.35)/.35*Math.PI),than:[-.16*k,0,0],T:[-.34,.52+.12*k,.24,-1,-.4,0],P:[.34,.52+.12*k,.24,1,-.4,0],dau:[-.10*k,0,0]};},
 'chóng mặt':u=>({than:[.06+.05*Math.sin(u*3.6),0,.09*Math.sin(u*2.8)],dau:[.08+.06*Math.cos(u*3.2),.18*Math.sin(u*2.4),.14*Math.sin(u*2.8)],T:[-.28,.62+.05*Math.sin(u*4),.20,-1,-.3,0],P:[.28,.62-.05*Math.sin(u*4),.20,1,-.3,0]}),
 'buồn nôn':u=>({than:[.24+.04*Math.sin(u*6),0,0],dau:[.20+.04*Math.sin(u*7),0,.04],P:[.06,.60,.34,.9,-.5,.1],T:[-.10,.16,.24,-.9,-.4,.1]}),
 'giận hờn':u=>({than:[.02,.18,.04],dau:[.06,.34,.08],T:[.09,.30,.255,-.9,-.5,.25],P:[-.09,.25,.285,.9,-.5,.25]}),
 'ký giấy':u=>({T:[-.15,.30,.38,-.9,-.5,-.1],P:[.06+.06*S1(u*9),.32+.025*Math.cos(u*11),.40,.9,-.45,-.1],than:[.16,0,0],dau:[.24,.04,0]}),
 'đóng dấu':u=>{const k=Math.sin(Math.min(u*2.8,Math.PI)),hit=u>.45&&u<.75?1:0;return{T:[-.17,.26,.36,-.9,-.5,-.1],P:[.16,.58-.34*mem((u-.35)/.16)+.06*k,.40,.9,-.4,-.1],than:[.05+.16*hit,0,0],dau:[.08+.12*hit,0,0]};},
 'in máy':u=>({T:[-.18,.32+.03*S1(u*4),.42,-.9,-.4,-.1],P:[.20+.04*S1(u*8),.35+.025*Math.cos(u*8),.42,.9,-.4,-.1],than:[.12,.04*S1(u*2),0],dau:[.14,.05*S1(u*2),0]}),
 'đập bàn':u=>{const slam=mem((u-.22)/.14),up=1-slam;return{T:[-.20,.56*up+.24*slam,.40,-.9,-.4,-.1],P:[.20,.56*up+.24*slam,.40,.9,-.4,-.1],than:[-.08*up+.22*slam,0,0],dau:[-.06*up+.14*slam,0,0]};},
 'tung giấy':u=>{const k=mem(u/.28);return{T:[-.36,.35+.54*k,.28,-1,-.2,0],P:[.36,.35+.54*k,.28,1,-.2,0],than:[-.12*k,0,0],dau:[-.18*k,0,0]};},
 'lén lút':u=>({hong:.59,than:[.24,.06*S1(u*3.5),0],dau:[.05,.22*S1(u*2.6),0],T:[-.16,.24,.34,-.9,-.5,.1],P:[.16,.24,.34,.9,-.5,.1]}),
 'bật ngửa':u=>{const k=mem(u/.24);return{than:[-.28*k,0,.06*S1(u*14)],dau:[-.22*k,0,0],T:[-.38,.66*k+.2,.24,-1,-.2,0],P:[.38,.66*k+.2,.24,1,-.2,0]};},
 'bắt tay':u=>({P:[.14,.32+.035*S1(u*8),.48,.8,-.5,-.1],T:[-.22,.04,.12,-.9,-.4,-.1],than:[.10,-.10,0],dau:[.04*S1(u*8),0,0]}),
 'chạy nước rút':u=>({di:2}),
 'nhảy cẫng':u=>{const chu=(u*2.0)%1,act=u<3.0?1:0,h=act?0.26*4*chu*(1-chu):0;return{y:h,hong:.668-act*.05*(1-Math.sin(Math.PI*chu)),T:[-.38,.86,.12,-1,-.2,0],P:[.38,.86,.12,1,-.2,0],dau:[-.12,0,0]};},
 'ôm':u=>({T:[-.18,.42,.41,-1,-.3,-.1],P:[.18,.42,.41,1,-.3,-.1],than:[.12,0,0]}),
 'chắp tay':u=>({T:[-.035,.44,.27,-.9,-.5,-.1],P:[.035,.44,.27,.9,-.5,-.1],dau:[.14,0,0],than:[.08+.03*S1(u*3),0,0]}),
 'tát':u=>({P:[.40-.52*mem((u-.12)/.16),.60,.28+.12*S1(Math.PI*kep((u-.1)/.25)),1,-.2,0],than:[.05,.5*mem((u-.12)/.16)-.25,0]}),
 'thở dài':u=>({than:[.06-.05*S1(Math.min(u,1.6)*2)+.05*mem((u-1.2)/.7),0,0],dau:[.10-.12*S1(Math.min(u,1.4)*2.2)+.10*mem((u-1.2)/.7),0,.04]}),
 'gọi món':u=>({P:[.34+.04*S1(u*6),.82,.16,1,-.45,0],T:[-.20,.16,.24,-.9,-.4,-.1],than:[-.04,-.06,0],dau:[-.08,-.12,0]}),
 'phục vụ':u=>({T:[-.18,.34,.42,-.9,-.45,-.1],P:[.18,.34,.42,.9,-.45,-.1],than:[.14,0,0],dau:[.10,0,0]}),
 'trả tiền':u=>({P:[.18,.38,.46,.85,-.55,-.1],T:[-.16,.18,.26,-.9,-.4,-.1],than:[.08,-.08,0],dau:[.06,-.06,0]}),
 'nhận đồ':u=>({T:[-.14,.34,.44,-.9,-.5,-.1],P:[.14,.34,.44,.9,-.5,-.1],than:[.09,0,0],dau:[.08,0,0]}),
 'bấm thang máy':u=>({P:[.22,.52,.44,.85,-.55,-.1],T:[-.22,.04,.12,-.9,-.4,-.1],than:[.06,-.05,0],dau:[-.04,-.04,0]}),
 'chờ đợi':u=>({T:[-.12,.34,.32,-.9,-.5,.1],P:[.20,.06,.12,.9,-.4,-.1],dau:[.14,.08*S1(u*1.8),.04],than:[.02,.04*S1(u*1.2),0]}),
 'nhìn quanh':u=>({dau:[.02,.32*S1(u*2.4),.04*S1(u*1.6)],than:[0,.10*S1(u*2.2),0]}),
 'chào nghiêm':u=>({P:[.22,.82,.26,.95,.15,.25],T:[-.22,.02,.10,-.9,-.4,-.1],than:[-.04,0,0],dau:[-.03,0,0]}),
 'rót trà':u=>{const k=.5-.5*Math.cos(u*2.8);return{P:[.14,.42+.10*k,.42,.85,-.55,-.1],T:[-.14,.28,.38,-.9,-.45,-.1],than:[.12+.05*k,0,0],dau:[.18,0,0]};},
 'gói hàng':u=>({T:[-.12+.04*S1(u*6),.30+.03*Math.cos(u*8),.40,-.9,-.45,-.1],P:[.12-.04*S1(u*6),.30+.03*Math.sin(u*8),.40,.9,-.45,-.1],than:[.16,0,0],dau:[.22,0,0]}),
 'cân hàng':u=>({T:[-.16,.34,.40,-.9,-.45,-.1],P:[.16,.36+.05*S1(u*4),.42,.9,-.45,-.1],than:[.10,0,0],dau:[.16,.06*S1(u*3),0]}),
 'lau cốc':u=>({T:[-.10,.34,.36,-.9,-.45,-.1],P:[.10+.05*S1(u*9),.38+.04*Math.cos(u*9),.38,.9,-.45,-.1],than:[.08,0,0],dau:[.14,0,0]}),
 'mời khách':u=>({P:[.30+.05*S1(u*5),.48,.36,.85,-.55,-.1],T:[-.22,.16,.24,-.9,-.4,-.1],than:[.10,-.10,0],dau:[.04,-.06,0]}),
 'ngồi xổm':u=>({hong:.39,bT:[-.13,.09,.24,.15],bP:[.13,.09,.24,.15],T:[-.16,.12,.32,-.9,-.4,-.1],P:[.16,.12,.32,.9,-.4,-.1],than:[.24,0,0],dau:[.08,0,0]}),
 'vấp ngã':u=>{const k=mem(u/.32),rec=mem((u-1.1)/.5);const fall=k*(1-rec*.85);return{hong:.668-.28*fall,than:[.42*fall,0,.18*fall],dau:[.18*fall,0,0],T:[-.34,.45-.2*fall,.36,-1,-.2,0],P:[.34,.45-.2*fall,.36,1,-.2,0],bT:[-.12,.09,.18*fall,.3*fall],bP:[.12,.09,-.14*fall,-.2*fall]};},
 'đá':u=>{const a=mem(u/.15)*(1-mem((u-.15)/.12)),ex=Math.sin(kep((u-.14)/.30)*Math.PI),rec=mem((u-.44)/.28);return{bP:[.10,.09+.14*a+.30*ex,-.12*a+.46*ex,-.2*a-.45*ex],than:[.06*a-.14*ex*(1-rec*.4),.10*ex,0],T:[-.32,.30+.16*ex,.18,-1,-.3,0],P:[.28,.22,.12,1,-.3,0]};},
 'lùi lại':u=>{const k=mem(u/.35),r=mem((u-.85)/.40);const v=k*(1-r*.3);return{hz:-.24*v,than:[-.12*v,0,0],T:[-.28,.40,.28,-1,-.3,0],P:[.28,.40,.28,1,-.3,0]};},
 'đẩy':u=>{const a=mem(u/.14)*(1-mem((u-.14)/.12)),ex=mem((u-.14)/.22)*(1-mem((u-.55)/.35)*.45);return{hz:-.08*a+.18*ex,than:[-.08*a+.24*ex,0,0],T:[-.18,.44,.18-.06*a+.38*ex,-.9,-.3,-.1],P:[.18,.44,.18-.06*a+.38*ex,.9,-.3,-.1],dau:[.08*ex,0,0]};},
 'kéo':u=>{const a=mem(u/.15),ex=mem((u-.15)/.32);return{hz:.10*a-.24*ex,than:[.10*a-.24*ex,0,0],T:[-.16,.38,.46-.22*ex,-.9,-.5,-.1],P:[.16,.38,.46-.22*ex,.9,-.5,-.1]};},
 'ném':u=>{const w=mem(u/.20)*(1-mem((u-.20)/.12)),r=mem((u-.20)/.18),ft=1-mem((u-.45)/.35)*.4;return{P:[.32-.12*r,.76*w+.42*r*ft,.08+.48*r*ft,.9,-.3,0],than:[-.16*w+.26*r*ft,-.24*w+.32*r*ft,0],dau:[.06*r*ft,0,0]};},
 'hét':u=>{const a=mem(u/.14)*(1-mem((u-.14)/.12)),ex=mem((u-.14)/.18);return{than:[.10*a-.16*ex+.02*S1(u*28),0,0],dau:[.12*a-.26*ex,0,.04*S1(u*24)],T:[-.36,.58+.18*ex,.20,-1,-.2,0],P:[.36,.58+.18*ex,.20,1,-.2,0]};},
 'chạy tới':u=>({di:2,than:[.20,0,0],dau:[-.06,0,0]}),
 'bắt':u=>({T:[-.20,.46,.44,-.9,-.3,-.1],P:[.20,.46,.44,.9,-.3,-.1],than:[.12,0,0],dau:[-.06,0,0]}),
 'gãi đầu':u=>({P:[.22+.03*S1(u*11),.84,.18,1,.1,.2],T:[-.22,.04,.10,-.9,-.4,-.1],dau:[.08,.06*S1(u*4),.08]}),
 'ngước nhìn':u=>({dau:[-.34,0,0],than:[-.10,0,0]}),
 'cúi nhìn':u=>({dau:[.32,0,0],than:[.12,0,0]}),
 'tựa':u=>({hx:.12,than:[.04,0,-.14],T:[.08,.28,.26,-.9,-.5,.2],P:[-.08,.24,.28,.9,-.5,.2]}),
 'đứng dậy':u=>({hong:tr(.425,.668,mem(u/.45)),than:[.10*(1-mem(u/.45)),0,0]}),
 'quay lưng':u=>({quay:Math.PI*.86}),
 'làm phép':u=>({P:[.32+.05*S1(u*4),.74+.05*Math.cos(u*4),.28,1,-.4,0],T:[-.215,.05,.05,-1,0,-.35],phep:1}),
 'đi':u=>({di:1}),'chạy':u=>({di:2}),'đi vào':u=>({}),'nói':u=>({noi:1})};
const TAI_=[.335,.745,.05,.75,-.55,.35];
const CU_KHAC={'chỉ tay':['chỉ'],'che miệng':['bịt miệng'],'đưa tay':['đưa','trao','mời','chìa','đỡ'],'đút túi':['tay đút túi'],'giơ tay':['ăn mừng','reo'],'vẫy tay':['vẫy','chào tay','tạm biệt'],'ôm đầu':['vò đầu','gãi đầu'],'cúi chào':['cúi đầu','cúi gập','chào','xin lỗi','cúi'],'quỳ':['quỳ xuống'],'ngồi':['ngồi xuống','ngồi thụp','bó gối','ngồi bệt','ngồi một mình'],'run':['run rẩy','rét','lạnh run'],'gọi điện':['nghe điện','nghe máy','gọi video','gọi'],'xem điện thoại':['nhắn tin','đọc tin','lướt','nhìn điện thoại','cầm điện thoại','chụp ảnh'],'cầm hộ chiếu':['hộ chiếu','giơ vé','cầm vé','visa','cầm giấy'],'bê bát':['bê','bưng','cầm bát'],'ăn':['ăn mì','ăn cơm','uống','húp'],'gật đầu':['gật'],'lắc đầu':['lắc'],'nhảy mừng':['nhảy mừng','tung tăng','nhảy cẫng'],'nhảy':['nhảy','nhảy lên','bật nhảy'],'suy nghĩ':['nghĩ','chống cằm','tính toán','viết','đọc sách','học'],'lau nước mắt':['quệt nước mắt','lau mắt','dụi mắt'],'lau mồ hôi':['lau trán','mồ hôi'],'vỗ tay':['vỗ'],'làm việc':['rửa bát','lau nhà','dọn','nấu','nấu ăn','cấy','quét','phơi đồ','xếp hàng','đóng gói','chẻ củi','giặt'],'gõ máy':['đánh máy','gõ phím','gõ laptop','ngồi làm việc','làm máy tính'],'chỉ bảng':['thuyết trình','trình bày','giảng','chỉ màn hình'],'uống cà phê':['uống cafe','uống nước','nhâm nhi','hớp cà phê'],'vươn vai':['duỗi người','giãn cơ','thư giãn'],'ngáp':['buồn ngủ','ngủ gật'],'giật mình':['hoảng hốt','giật nảy','hốt hoảng'],'chóng mặt':['choáng','choáng váng','hoa mắt','xây xẩm'],'buồn nôn':['mắc ói','nôn nao','muốn nôn','ói'],'giận hờn':['dỗi','hờn dỗi','quay mặt dỗi'],'ký giấy':['ký tên','ký','đặt bút ký','viết giấy','ký hợp đồng'],'đóng dấu':['đập dấu','cộp dấu','đóng mộc'],'in máy':['photo','in tài liệu','đứng máy in','bấm máy in','in giấy'],'đập bàn':['vỗ bàn','đập tay xuống bàn'],'tung giấy':['ném giấy','quăng hồ sơ','xé giấy','tung hồ sơ'],'lén lút':['rình','nhòm','nhón chân','đi lén'],'bật ngửa':['xỉu ngang','ngã ngửa','té ngửa'],'bắt tay':['bắt tay hợp tác','chốt kèo'],'chạy nước rút':['chạy bán sống bán chết','bỏ chạy','chạy thoát'],'nhảy cẫng':['nhảy cao','nhảy tưng tưng'],'ôm':['ôm mẹ','ôm con','ôm nhau'],'chắp tay':['van xin','cầu xin','lạy','cầu nguyện','khấn'],'tát':['đánh'],'quay lưng':['quay đi','quay mặt'],'làm phép':['vung gậy','hóa phép','niệm chú'],'đi':['bước đi','đi bộ','kéo vali','kéo vali đi','đạp xe','đi ra','bỏ đi','bước'],'chạy':['chạy vội','chạy theo','chạy nhanh'],'đi vào':['bước vào','đi vào','vào'],'nói':['kể','hỏi','thì thầm','la'],'thở dài':['thở'],'gọi món':['đặt món','order','gọi phục vụ','kêu món'],'phục vụ':['bưng đồ','mang đồ ăn','bê đồ ăn','dọn món'],'trả tiền':['thanh toán','tính tiền','rút ví','trả hóa đơn'],'nhận đồ':['đón lấy','nhận lấy','cầm lấy'],'bấm thang máy':['bấm nút','gọi thang máy'],'chờ đợi':['đứng chờ','chờ xe','xem đồng hồ','đợi'],'nhìn quanh':['ngó nghiêng','quan sát','dò xét'],'chào nghiêm':['báo cáo','chào điều lệnh'],'rót trà':['rót nước','pha trà','châm trà'],'gói hàng':['gói xôi','bọc hàng','đóng gói hàng','múc xôi'],'cân hàng':['cân hoa quả','cân trái cây','chọn quả'],'lau cốc':['rửa cốc','lau ly'],'mời khách':['chào khách','vẫy khách','mời vào'],'ngồi xổm':['cúi thấp','núp','thu người'],'vấp ngã':['té ngã','ngã','vấp','trượt chân'],'đá':['đá chân','sút'],'lùi lại':['giật lùi','bước lùi'],'đẩy':['đẩy bàn','đẩy cửa','xô'],'kéo':['kéo cửa','giật lại'],'ném':['quăng','phi'],'bắt':['chụp lấy','đón bắt'],'gãi đầu':['gãi tai','bối rối gãi đầu'],'ngước nhìn':['nhìn lên','ngẩng đầu'],'cúi nhìn':['nhìn xuống'],'tựa':['dựa tường','dựa bàn'],'hét':['hét to','la lớn','gào','gọi to','hét lên'],'chạy tới':['lao tới','chạy về phía trước'],'đứng dậy':['đứng lên','rời ghế']};
const timNet=p=>{const m=NET.find(([,L])=>L.some(x=>p===x))||NET.find(([,L])=>L.some(x=>new RegExp('(^|\\s)'+x+'($|\\s)').test(p)));return m&&m[0];};
const timCu=p=>{if(CUCHI[p])return p;let b=null,d=0;for(const[k,L]of Object.entries({...Object.fromEntries(Object.keys(CUCHI).map(k=>[k,[]])),...CU_KHAC}))for(const x of[k,...L])if(x.length>d&&(p===x||new RegExp('(^|\\s)'+x+'($|\\s)').test(p))){d=x.length;b=k;}return b;};
function docNgoac(s){const r={cu:[],la:[]};for(const p of(s||'').split(/[,;+]/).map(x=>x.normalize('NFC').toLowerCase().trim()).filter(Boolean)){const h=typeof docCam==='function'&&docCam(p);if(h){if(h.kinh)r.kinh=h.kinh;if(h.non)r.non=h.non;if(h.do!==undefined){r.do=h.do;if(h.doc)r.doc=1;}for(const k of h.cu||[])if(!r.cu.includes(k))r.cu.push(k);if(h.thieu){(r.thieu=r.thieu||[]).push(h.thieu);}continue;}const c=timCu(p),n=timNet(p);if(c&&!r.cu.includes(c))r.cu.push(c);if(n)r.e=n;if(!c&&!n)r.la.push(p);}return r;}
// tay khi nói chuyện
const TAY_NOI=[[NGHI_T,[.20,.33,.36,.9,-.6,-.1]],[[-.18,.30,.34,-.9,-.6,-.1],[.20,.36,.34,.9,-.6,-.1]],[[-.26,.38,.31,-.9,-.6,-.1],[.26,.38,.31,.9,-.6,-.1]],[NGHI_T,[.13,.45,.33,.9,-.6,-.1]],[[-.20,.35,.36,-.9,-.6,-.1],NGHI_P],[[-.12,.27,.32,-.9,-.5,-.1],[.12,.28,.32,.9,-.5,-.1]]];
function tayNoi(u,s){const K=[[0,[...NGHI_T,...NGHI_P]]];let t=.05;for(let i=0;t<u+.5&&i<40;i++){const R=sr(i*31+s*17+5),k=TAY_NOI[(R()*TAY_NOI.length)|0],n=.03;K.push([t,[...k[0],...k[1]].map((v,j)=>j%6<3?v+(R()-.5)*n:v)]);t+=.85+R()*1.1;}const r=lx(u,K,1.55,.66);return[r.slice(0,6),r.slice(6)];}
// Hệ 7 lớp hoạt họa có chủ quyền kênh & độ ưu tiên (Workstream B2)
const ANIM_LAYERS={
 locomotion:{priority:10,mode:'override',channels:['hong','hz','y','bT','bP','quay']},
 full_body:{priority:20,mode:'override',channels:['hong','hz','y','bT','bP','than','T','P','dau','quay']},
 torso:{priority:30,mode:'additive',channels:['than','hz']},
 arm_hand:{priority:40,mode:'override',channels:['T','P']},
 head_gaze:{priority:50,mode:'additive',channels:['dau']},
 face_mouth:{priority:60,mode:'override',channels:['mat','moi']},
 secondary:{priority:70,mode:'additive',channels:['toc','tho']}
};
// Đường cong 5 pha cho hành động có trọng lượng: chuẩn bị -> thực hiện -> tiếp xúc -> theo đà -> hồi về (Workstream B3)
function phaHanhDong(u,o={}){
 const ant=o.ant??.14,exec=o.exec??.22,hold=o.hold??.28,rec=o.rec??.30;
 if(u<0)return{phase:'idle',ant:0,exec:0,contact:0,follow:0,rec:0,val:0};
 if(u<ant){const k=mem(u/Math.max(.01,ant));return{phase:'anticipation',ant:k,exec:0,contact:0,follow:0,rec:0,val:-.25*Math.sin(k*Math.PI)};}
 if(u<ant+exec){const k=mem((u-ant)/Math.max(.01,exec));return{phase:'execution',ant:1-k,exec:k,contact:k>.85?1:0,follow:0,rec:0,val:k};}
 if(u<ant+exec+hold){const k=(u-ant-exec)/Math.max(.01,hold);const ov=Math.exp(-k*6)*Math.sin(k*12)*.08;return{phase:'contact',ant:0,exec:1,contact:1,follow:1-k,rec:0,val:1+ov};}
 if(u<ant+exec+hold+rec){const k=mem((u-ant-exec-hold)/Math.max(.01,rec));return{phase:'recovery',ant:0,exec:1-k,contact:0,follow:0,rec:k,val:1-k};}
 return{phase:'settled',ant:0,exec:0,contact:0,follow:0,rec:1,val:0};
}
const LOP_CUCHI=k=>{
 if(['ngồi','quỳ','ngồi xổm','vấp ngã','nhảy','nhảy mừng','nhảy cẫng','đứng dậy','bật ngửa','lùi lại','lén lút','tựa'].includes(k))return'full_body';
 if(['đi','chạy','chạy tới','chạy nước rút','quay lưng'].includes(k))return'locomotion';
 if(['gật đầu','lắc đầu','nhìn quanh','ngước nhìn','cúi nhìn'].includes(k))return'head_gaze';
 if(['cúi chào','thở dài','giật mình','chóng mặt','buồn nôn','run'].includes(k))return'torso';
 return'arm_hand';
};
// tư thế ở giây t (đánh giá theo 7 lớp ưu tiên, ghi nhận xung đột kênh, khóa chân & hướng nhìn người nói)
const XEP=['T',6,'P',6,'than',3,'dau',3,'hong',0,'hz',0,'y',0,'bT',4,'bP',4,'quay',0];
function tuThe(P,t){const g=dung(t,P.s),CT=P.vat?P.vat(t):null,K_=CT&&CT.tay||{},V0={T:K_.T||NGHI_T,P:K_.P||NGHI_P,than:[0,0,0],dau:[0,0,0],hong:.668,hz:0,y:0,bT:g.botT,bP:g.botP,quay:0};
 const phang=(c,u)=>{
  let v={...V0,than:[...V0.than],dau:[...V0.dau]};
  const owner={},conflicts=[];
  const ordered=[...c].sort((a,b)=>(ANIM_LAYERS[LOP_CUCHI(a)]?.priority||40)-(ANIM_LAYERS[LOP_CUCHI(b)]?.priority||40));
  if(ordered.includes('nói')){const idx=ordered.indexOf('nói');ordered.splice(idx,1);ordered.unshift('nói');}
  for(const k of ordered){
   const f=CUCHI[k];if(!f)continue;
   const q=f(u,P.s),layName=LOP_CUCHI(k),lay=ANIM_LAYERS[layName]||ANIM_LAYERS.arm_hand;
   if(q.noi){const[a,b]=tayNoi(u,P.s);if(!K_.T)v.T=a;if(!K_.P)v.P=b;}
   for(const x in q){
    if(!(x in v))continue;
    if((x==='T'||x==='P')&&K_.T&&!q.hc)continue;
    if(x==='P'&&CT&&/^(dai|xach|keo)$/.test(CT.cam)&&k!=='giơ cao'&&k!=='đưa tay')continue;
    if(owner[x]&&owner[x].layer===layName&&owner[x].gesture!==k){
     conflicts.push({channel:x,prev:owner[x].gesture,next:k,layer:layName,resolvedBy:'priority_order'});
    }
    if(x==='than'||x==='dau'){v[x]=q[x].map((y,i)=>y+v[x][i]);}
    else if(!owner[x]||lay.priority>=owner[x].priority){v[x]=q[x];}
    owner[x]={gesture:k,layer:layName,priority:lay.priority};
   }
  }
  if(conflicts.length)P._layerConflicts=conflicts;
  const r=[];for(let i=0;i<XEP.length;i+=2)XEP[i+1]?r.push(...v[XEP[i]]):r.push(v[XEP[i]]);return r;
 };
 let r=phang([],0),hc=0,gh=0,di_=0,phep=0,tu=0;for(const e of P.ev){if(e.t>t)break;const u=t-e.t,o=e.cu,f=e.cat&&o.some(k=>k==='ngồi'||k==='quỳ')?1:(()=>{const x=e.cat?u+.24:u,z=.74,w=6.2832*1.75,wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*x)*(Math.cos(wd*x)+z*w/wd*Math.sin(wd*x));})();const v=phang(o,u);r=r.map((x,i)=>x+(v[i]-x)*f);if(u>.16||e.cat){hc=0;gh=0;di_=0;phep=0;for(const k of o){const q=CUCHI[k]?CUCHI[k](u,P.s):{};hc=q.hc||hc;gh=q.gh||gh;di_=q.di||di_;phep=q.phep||phep;}tu=e.t;}}
 const o={};let i=0;for(let k=0;k<XEP.length;k+=2){const n=XEP[k+1];o[XEP[k]]=n?r.slice(i,i+n):r[i];i+=n||1;}
 const n=P.noi?P.noi(t):{mo:0,gat:0},V=P.van?P.van(t):null,gc=.6+.4*nhe(t*.6,P.s+2);
 if(CT&&CT.doc)o.dau[0]+=.17;if(CT&&K_.T&&P.ev.some(e=>e.t<=t&&e.cu.includes('đưa tay')&&t-e.t<4)){for(const a of[o.T,o.P]){a[1]+=.10;a[2]+=.07;}}
 const baseSc=(VAI[P.vai]||{}).sc||1,scMul=typeof P.scMul==='function'?P.scMul(t):(Number.isFinite(P.scMul)?P.scMul:1);
 const sc=Math.max(.35,Math.min(2.65,baseSc*scMul));
 // Nếu nhân vật phóng to chạm trần trong nhà, tự khom nhẹ tránh xuyên trần
 const vuotTran=P.tran&&1.72*sc>P.tran-.08?Math.min(.42,(1.72*sc-(P.tran-.08))*.45):0;
 const nhinCao=typeof P.nhinCao==='function'?P.nhinCao(t):(P.nhinCao||0);
 // LookAt & phản ứng lắng nghe cho nhân vật không nói trong cảnh hội thoại (Workstream B5)
 const gaze=typeof P.gaze==='function'?P.gaze(t):(P.gaze||{yaw:0,pitch:0,nod:0});
 // Foot-locking: khi không di chuyển và không nhảy, giữ 2 chân bám sát mặt sàn (y=0.09)
 const footLocked=!V&&o.y<=.001&&!gh;
 const bT=footLocked?[o.bT[0],Math.max(.088,o.bT[1]),o.bT[2],o.bT[3]]:o.bT;
 const bP=footLocked?[o.bP[0],Math.max(.088,o.bP[1]),o.bP[2],o.bP[3]]:o.bP;
 const d={...g,x:P.x,z:P.z,y:o.y,yaw:Math.PI+P.yaw+o.quay+.05*nhe(t*.35,P.s),sc,hong:o.hong+(g.hong-.668)-vuotTran*.18,hz:g.hz+o.hz,than:[g.than[0]+o.than[0]+vuotTran,o.than[1]+.03*nhe(t*.5,P.s+7)+gaze.yaw*.18,g.than[2]+o.than[2]],dau:[.02+o.dau[0]+n.gat+nhinCao+gaze.pitch+gaze.nod+.02*nhe(t*.7,P.s+3),o.dau[1]+gaze.yaw+.05*nhe(t*.45,P.s+5),.03*gc+o.dau[2]+.025*nhe(t*.55,P.s+9)],ikT:o.T,ikP:o.P,botT:bT,botP:bP,hc,gh,phep,_footLocked:footLocked};
 if(V){d.x=V.x;d.z=V.z;const w=mj(V.w);if(w>.01){const c=di(V.phi,V.chay?.58:.42,V.chay),m=(a,b)=>a.map((v,i)=>v+(b[i]-v)*w);d.yaw=Math.PI+P.yaw+(V.yaw-P.yaw)*w;d.hong=tr(d.hong,c.hong,w);d.hx=tr(d.hx,c.hx,w);d.khung=m(d.khung,c.khung);d.botT=m(d.botT,c.botT);d.botP=m(d.botP,c.botP);d.than=[d.than[0]+(V.chay?.18:.055)*w,d.than[1]-c.khung[0]*.95*w,d.than[2]+c.khung[1]*.3*w];const v=S1(6.2832*(V.phi-.05))*(V.chay?.26:.16),hy=V.chay?.26:.05;if(hc<1){const tayWalk=V.chay?[-.26,hy+Math.max(0,-v)*.35,.14-v,-.85,-.35,-.75]:[-.25,hy+Math.abs(v)*.18,.12-v,-.82,-.32,-.68],tayWalkP=V.chay?[.26,hy+Math.max(0,v)*.35,.14+v,.85,-.35,-.75]:[.25,hy+Math.abs(v)*.18,.12+v,.82,-.32,-.68];if(!(CT&&CT.tay&&CT.tay.T))d.ikT=m(d.ikT,tayWalk);if(!(CT&&/^(dai|xach|keo|mot|hai)$/.test(CT.cam)))d.ikP=m(d.ikP,tayWalkP);}}}
 if(d.gh){if(d.sc<baseSc){d.y=Math.max(0,(baseSc-d.sc)*o.hong);d.gh=0;}else d.y=0;}return d;}
