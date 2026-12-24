// Giao diện v108: màn hình Kết quả, Lịch mốc và tệp lịch, dòng thời gian của đội, Giả định giảm án, Bàn làm việc trên máy tính
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const SP=require('os').tmpdir()+'/';
const file='file://'+path.resolve(process.argv[2]);
// [tên, ngày bắt, năm, tháng, tạm giam (tháng), giảm (tháng), ngày đến trại]
const P=[['Hoàng Văn Em','10/01/2024',3,0,0,0,'01/06/2024'],['Đỗ Thành Giang','01/06/2024',4,0,6,0,'05/11/2024'],['Bùi Xuân Khoa','20/02/2023',5,6,0,0,'08/08/2023'],['Phạm Đức Dũng','19/12/2024',4,0,0,0,'10/06/2025'],
 ['Trần Quốc Bình','01/03/2022',8,0,0,6,'15/09/2022'],['Lê Minh Cường','18/07/2025',6,0,0,0,''],['Vũ Hải Hà','05/09/2021',12,0,3,3,'12/04/2022'],['Nguyễn Văn An','12/03/2019',9,0,3,16,'20/08/2019']];
const seed=P=>{
  const t=(y,m)=>[y?y+' năm':'',m?m+' tháng':''].filter(Boolean).join(' ')||'0 ngày';
  persistProfiles(P.map(([name,a,y,m,pd,rm,ar])=>({name,arrestDate:a,sentence:t(y,m),preDet:t(0,pd),remission:t(Math.floor(rm/12),rm%12),release:'',served:'',remaining:'',m25:'',m33:'',m50:'',refDate:'',calcMode:'qlpn',saved:'x',
    data:{arrestText:a,sY:y+' năm',sM:m?m+' tháng':'',sD:'',pdY:'',pdM:pd?pd+' tháng':'',pdD:'',remissions:rm?[{years:Math.floor(rm/12),months:rm%12}]:[],picked:null,arrival:ar,penalty:'',minor:false,k8on:false,grades:{},reviewDates:{}}})));
  refreshProfiles();
};
(async()=>{
  const b=await chromium.launch();
  const errs=[], ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  const open=async(w,h,locked)=>{
    const ctx=await b.newContext({viewport:{width:w,height:h},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',acceptDownloads:true});
    const pg=await ctx.newPage();
    await pg.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{try{localStorage.setItem('prison_share_hide','1');localStorage.setItem('prison_pc_ad_seen','1')}catch(e){}},{once:true});});
    await pg.clock.setFixedTime(new Date('2026-12-22T09:00:00+07:00'));
    await pg.route(/^https?:\/\//,r=>r.abort());
    pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
    await pg.goto(file);await pg.waitForTimeout(1300);
    await pg.evaluate(()=>{window.print=()=>{window.dispatchEvent(new Event('beforeprint'));window.__printHTML=document.getElementById('printArea').innerHTML;};window.showWarn=m=>{window.__warn=m;};});
    await pg.evaluate(seed,P);
    return pg;
  };
  let pg=await open(390,844);
  const ev=(f,...a)=>pg.evaluate(f,...a), vis=id=>ev(i=>getComputedStyle(document.getElementById(i)).display!=='none',id);

  // ===== 1. Màn hình Kết quả =====
  await ev(()=>{const S=(i,v)=>{document.getElementById(i).value=v;};S('prisonerName','Ngô Văn Khải');S('arrestDateText','12/03/2019');S('sY','9 năm');S('sM','6 tháng');S('pdM','4 tháng');
    remissions=[{years:0,months:6},{years:0,months:9}];renderRemissions();k7PickShown=true;calculate();});
  await pg.waitForTimeout(1400);
  const R=await ev(()=>{const t=i=>document.getElementById(i).textContent.trim(),w=i=>parseFloat(document.getElementById(i).style.width),bx=document.querySelector('#modalOverlay .modal-box').getBoundingClientRect(),h=document.getElementById('r-release').getBoundingClientRect();
    return {name:t('resTitle'),sub:document.querySelector('#modalOverlay .pg-sub').textContent,rel:t('r-release'),left:t('progressDaysLeft'),pct:t('progressPct'),served:w('progressBar'),red:w('progressRed'),
      full:bx.width===innerWidth&&Math.round(bx.height)===innerHeight,top:h.bottom<innerHeight*.25,ms:[...document.querySelectorAll('.ms')].map(m=>m.textContent.trim()+(m.classList.contains('wait')?' (chưa)':'')).join(' | '),
      foot:[...document.querySelectorAll('.res-foot button')].map(b=>b.textContent.trim()).join(','),tl:document.getElementById('resTimeline').hidden};});
  ok(R.name==='Ngô Văn Khải'&&R.sub==='Tính đến ngày 22/12/2026 · cách tính QLPN cũ'&&R.full,'Kết quả: toàn màn hình, tên phạm nhân và cách tính ở trên cùng');
  ok(R.rel==='12/02/2027'&&R.left==='Còn 1 tháng 20 ngày'&&R.top,'  Ngày hết án 12/02/2027, còn 1 tháng 20 ngày, nằm ngay đầu màn hình');
  // 8 năm 1 tháng 10 ngày + giảm 1 năm 3 tháng + còn 1 tháng 20 ngày = 9 năm 6 tháng
  ok(R.pct==='Đã chấp hành (85%)'&&Math.abs(R.served-97.333/114*100)<.1&&Math.abs(R.red-15/114*100)<.1,'  Thanh tiến độ tính cả tạm giam và phần được giảm: '+R.served.toFixed(1)+'% + '+R.red.toFixed(1)+'%');
  ok(R.ms==='Mốc 1/427/03/2021 | Mốc 1/312/01/2022 | Mốc 1/212/08/2023'&&R.foot==='Lưu hồ sơ,In phiếu,Sao chép'&&R.tl,'  Ba mốc đã đạt; chân màn hình có Lưu hồ sơ, In phiếu, Sao chép; Dòng thời gian thu gọn');
  await pg.click('#btnTimeline');
  ok(await ev(()=>!document.getElementById('resTimeline').hidden&&document.querySelectorAll('#timeline .tl-row').length>=6),'  Bấm Dòng thời gian: mở ra các mốc');
  const SH=await ev(()=>{const bad=[];for(const [y,m,pd,rm,a] of [[3,0,0,0,'10/01/2024'],[12,0,3,3,'05/09/2021'],[1,0,0,0,'01/12/2026'],[6,0,0,6,'01/01/2015']]){
      const inp={name:'',arrestDate:parseVnDate(a),sentMonths:y*12+m,sD:0,preDetMonths:pd,pdD:0,remMonths:rm,remissionsSnapshot:[]},r=computeSentence(inp,profileToday(),'qlpn'),s=resultShares(r);
      const mon=o=>o.years*12+o.months+o.days/30;if(Math.abs(s.served+s.red+mon(r.remainingDiff)/(y*12+m)*100-100)>.35||s.served>100||s.red<0)bad.push(JSON.stringify([y,a,s]));}return bad;});
  ok(SH.length===0,'  Đã chấp hành + được giảm + còn lại luôn đủ 100% mức án '+SH.join());
  await pg.click('#resSaveBtn');await pg.waitForTimeout(150);
  ok((await ev(()=>loadProfiles().some(p=>p.name==='Ngô Văn Khải'&&p.release==='12/02/2027'))),'  Lưu hồ sơ ngay từ màn hình kết quả');
  await ev(()=>{closeSecurity();const i=loadProfiles().findIndex(p=>p.name==='Ngô Văn Khải'),l=loadProfiles();l.splice(i,1);persistProfiles(l);});

  // ===== 2. Giả định giảm án (điện thoại) =====
  // Mỗi mức giả định = đúng kết quả khi nhập thêm một kỳ giảm vào ô nhập rồi tính án
  const SM=await ev(()=>{const t=profileToday(),out=[];refreshProfiles().forEach(p=>{const res=liveProfileCompute(p,t);if(!res||res.left<=0)return;
      [3,6,9,12,17].forEach(k=>{const a=simRun(res,k);const q=JSON.parse(JSON.stringify(p));const rm=parseYMDText(p.remission).months+k;q.remission=fmtDays(rm,0);q.data.remissions.push({years:0,months:k});
        const v=liveProfileValues(q,t);out.push(fmtDate(a.releaseDate)===v.release&&fmtDaysFull(a.remainingDiff)===v.remaining);});});return {n:out.length,same:out.filter(Boolean).length};});
  ok(SM.n===35&&SM.same===SM.n,'Giả định: '+SM.same+'/'+SM.n+' trường hợp trùng khớp khi tính án thật với kỳ giảm đó');
  await ev(()=>{closeModal();openSim(profKey(loadProfiles().find(p=>p.name==='Vũ Hải Hà')));});await pg.waitForTimeout(300);
  const simT=()=>ev(()=>({d:document.getElementById('simDate').textContent,s:document.querySelector('.sim-hero .hero-s').textContent,chk:document.querySelector('.sim-chk.ok,.sim-chk.bad').textContent.trim(),
    rows:[...document.querySelectorAll('.sim-r')].map(r=>r.querySelector('.n').textContent+': '+r.querySelector('.d').textContent).join(' | '),warn:(document.querySelector('.sim-chk.note')||{}).textContent||''}));
  let S=await simT();
  ok(S.d==='05/06/2032'&&S.s==='Sớm hơn 9 tháng so với hiện nay'&&S.chk==='Thực chấp hành 11 năm, đủ 1/2 mức án','Vũ Hải Hà giảm thêm 9 tháng: hết án 05/06/2032, thực chấp hành 11 năm');
  ok(S.rows==='Hiện nay: 05/03/2033 | Giảm 3 tháng: 05/12/2032 | Giảm 6 tháng: 05/09/2032 | Giảm 9 tháng: 05/06/2032 | Giảm 1 năm: 05/03/2032','  Bảng so sánh: '+S.rows);
  await pg.click('.sim-k button:nth-child(5)');await pg.fill('#simCus','60');await pg.waitForTimeout(100);S=await simT();
  ok(S.d==='05/03/2028'&&S.chk.startsWith('Thực chấp hành 6 năm 9 tháng, đủ'),'  Mức khác, 60 tháng: hết án '+S.d+', '+S.chk);
  const before=await ev(()=>JSON.stringify(loadProfiles().find(p=>p.name==='Vũ Hải Hà')));
  await ev(()=>{window.__printHTML='';printSim();confirmPrintInfo();});await pg.waitForTimeout(150);
  ok((await ev(()=>window.__printHTML)).includes('BẢNG SO SÁNH NGÀY HẾT ÁN KHI ĐƯỢC GIẢM THÊM')&&before===await ev(()=>JSON.stringify(loadProfiles().find(p=>p.name==='Vũ Hải Hà'))),'  In bảng so sánh; hồ sơ không bị thay đổi');
  await pg.keyboard.press('Shift');
  // Giảm quá nửa: báo không đủ 1/2 mức án; mức giảm vượt thời hạn còn lại; hết án trước ngày xét
  const LM=await ev(()=>{const t=profileToday(),rd=upcomingReviews(t,1)[0].date,mk=(a,y,rm)=>computeSentence({name:'',arrestDate:parseVnDate(a),sentMonths:y*12,sD:0,preDetMonths:0,pdD:0,remMonths:rm,remissionsSnapshot:[]},t,'qlpn');
    const lo=simRows(mk('01/01/2026',6,30),[0,9],rd)[1], ov=simRows(mk('01/06/2023',4,0),[0,12],rd)[1];
    return {lo:lo.halfOk,loT:lo.realTxt,ov:ov.over,ovT:ov.endTxt,ovR:ov.realTxt};});
  ok(LM.lo===false&&LM.loT==='2 năm 9 tháng','Án 6 năm đã giảm 30 tháng, giảm thêm 9 tháng: báo chưa đủ 1/2 mức án ('+LM.loT+')');
  ok(LM.ov&&LM.ovT==='Ngay khi được giảm'&&LM.ovR==='3 năm 9 tháng 14 ngày','Mức giảm vượt thời hạn còn lại: chỉ giảm hết phần còn lại, thực chấp hành tính đến ngày xét ('+LM.ovR+')');
  await ev(()=>openSim(profKey(loadProfiles().find(p=>p.name==='Hoàng Văn Em'))));
  S=await ev(()=>({t:document.getElementById('simBody').textContent,rows:document.querySelectorAll('.sim-r').length,pr:document.getElementById('simPrint').hidden}));
  ok(S.t.includes('trước ngày xét 15/03/2027 nên không còn trong diện xét')&&S.rows===0&&S.pr,'Người hết án trước ngày xét: báo rõ, không đưa ra con số giả định');
  await pg.click('#simOverlay .pg-back');ok(!(await vis('simOverlay')),'  Mũi tên quay lại: đóng trang');
  await ev(()=>openProfDetail(loadProfiles().findIndex(p=>p.name==='Nguyễn Văn An')));
  ok(await ev(()=>document.getElementById('profDetailSim').hidden),'Người đã hết án: chi tiết hồ sơ không có nút Giả định');
  await ev(()=>closeProfDetail());

  // ===== 3. Dòng thời gian của đội =====
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(700);
  const TM=()=>ev(()=>({t:[...document.querySelectorAll('.tp-stat-v')].map(x=>x.textContent).join(),r:[...document.querySelectorAll('#tlRows .tl-p')].map(x=>x.querySelector('.tl-pn').textContent+': '+x.querySelector('.tl-ps').textContent)}));
  let T=await TM();
  ok(T.t==='7,1,6,5'&&T.r[0]==='Hoàng Văn Em: còn 19 ngày'&&T.r[7]==='Nguyễn Văn An: đã hết án 12/08/2026','Tổng quan hôm nay: đang chấp hành 7, sắp hết án 1, đạt 1/3 6, đạt 1/2 5');
  await pg.click('.tl-jump button:nth-child(2)');await pg.waitForTimeout(100);T=await TM();
  ok(T.t==='6,0,5,4'&&T.r[0]==='Hoàng Văn Em: đã hết án 10/01/2027'&&T.r[2]==='Bùi Xuân Khoa: còn 1 năm 5 tháng','  Bấm ngày xét 15/03/2027: 6, 0, 5, 4; Hoàng Văn Em đã hết án');
  await ev(()=>{const r=document.getElementById('tlRange');r.value=600;r.dispatchEvent(new Event('input',{bubbles:true}));});await pg.waitForTimeout(100);
  const at=await ev(()=>({d:document.getElementById('tlDateBtn').textContent,same:(()=>{const at=teamDate(),D=parseVnDate,on=loadProfiles().filter(p=>D(p.release)>=at);
    return [on.length,on.filter(p=>dayDiff(D(p.release),at)<=30).length,on.filter(p=>D(p.m33)<=at).length,on.filter(p=>D(p.m50)<=at).length].join()===[...document.querySelectorAll('.tp-stat-v')].map(x=>x.textContent).join();})()}));
  ok(at.d==='13/08/2028'&&at.same,'  Kéo tới 13/08/2028: bốn ô số liệu khớp khi đếm lại từ hồ sơ');

  // ===== 4. Lịch mốc =====
  await pg.click('#bottomNav .bn-item[data-k="cal"]');await pg.waitForTimeout(700);
  const C=()=>ev(()=>({m:document.getElementById('calTitle').textContent,l:[...document.querySelectorAll('#calList .cal-r')].map(r=>r.querySelector('.cal-b').textContent+' '+r.querySelector('b').textContent+' ('+r.querySelector('.act-t>span').textContent+')'),
    a:[...document.querySelectorAll('#calLater .cal-r')].map(r=>r.querySelector('.cal-b').textContent+' '+r.querySelector('b').textContent),pad:document.querySelectorAll('.cal-g>span:not(.wd)').length}));
  let K=await C();
  ok(K.m==='Tháng 12/2026'&&K.pad===1&&K.l.join(' | ')==='15Th 12 Ngày xét đợt Tết Nguyên Đán 2027 (Đã qua) | 19Th 12 Phạm Đức Dũng đạt mốc 1/2 (Mức án 4 năm)','Lịch tháng 12/2026 (ngày 1 là thứ Ba): '+K.l.join(' | '));
  await pg.click('.cal-nav button:last-child');K=await C();
  ok(K.m==='Tháng 1/2027'&&K.pad===4&&K.l.join(' | ')==='10Th 1 Hoàng Văn Em hết án (Còn 19 ngày) | 18Th 1 Lê Minh Cường đạt mốc 1/4 (Mức án 6 năm)','Tháng 1/2027: '+K.l.join(' | '));
  ok(K.a[0]==='28Th 2 Kết thúc Quý I/2027'&&K.a[1]==='15Th 3 Ngày xét đợt 30/4-1/5/2027','  Các tháng sau: '+K.a.join(' | '));
  await pg.click('.cal-d.ev >> nth=0');
  ok((await ev(()=>document.querySelectorAll('#calList .cal-r').length))===1&&!(await ev(()=>!!document.getElementById('calLater'))),'  Bấm một ngày: chỉ hiện việc của ngày đó');
  const CX=await ev(()=>{const e=calEvents(loadProfiles(),new Date(2026,11,22),new Date(2035,0,1));const D=ymdKey;let miss=0;loadProfiles().forEach(p=>{[['release','het'],['m33','m33'],['m50','m50']].forEach(([f,k])=>{const d=parseVnDate(p[f]);if(d>=profileToday()&&!e.some(x=>x.kind===k&&D(x.d)===D(d)&&x.t.startsWith(p.name)))miss++;});});return miss;});
  ok(CX===0,'  Mọi mốc sắp tới của hồ sơ đều có trên lịch');
  await pg.click('.cal-ics');
  ok((await ev(()=>document.getElementById('cfmTitle').textContent)).includes('chỉ ghi số người, không ghi tên'),'Đưa vào lịch điện thoại: hỏi lại, nói rõ không ghi tên');
  const [dl]=await Promise.all([pg.waitForEvent('download'),ev(()=>acceptConfirm())]);
  const f=SP+'lich.ics';await dl.saveAs(f);const ics=fs.readFileSync(f,'utf8'), un=ics.replace(/\r\n /g,'');
  ok(dl.suggestedFilename().endsWith('.ics')&&!P.some(p=>p[0].split(' ').slice(-2).some(w=>un.includes(p[0])||un.includes(w+' hết án'))),'  Tệp lịch không có tên phạm nhân nào');
  ok(un.includes('SUMMARY:1 phạm nhân hết án')&&un.includes('DTSTART;VALUE=DATE:20270110')&&un.includes('SUMMARY:Ngày xét đợt 30/4-1/5/2027 (5 người đủ điều kiện)')&&un.includes('DTSTART;VALUE=DATE:20270315'),'  Có ngày hết án 10/01/2027, ngày xét 15/03/2027');
  ok(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75)&&(ics.match(/BEGIN:VEVENT/g)||[]).length===(ics.match(/END:VEVENT/g)||[]).length&&ics.endsWith('END:VCALENDAR\r\n'),'  Đúng chuẩn iCalendar (mỗi dòng tối đa 75 byte)');

  // ===== 5. Khóa PIN: các trang mới cũng phải mở khóa =====
  await ev(async()=>{await enablePin('123456');await lockNow();});
  ok(!(await vis('calOverlay')),'Khóa PIN: trang Lịch đóng lại ngay');
  await ev(()=>goNav('cal'));ok((await vis('pinOverlay'))&&!(await vis('calOverlay')),'  Đang khóa: bấm Lịch thì hỏi mã PIN');
  await ev(()=>{document.getElementById('pinOverlay').style.display='none';goNav('sim');});ok((await vis('pinOverlay'))&&!(await vis('simOverlay')),'  Đang khóa: mở Giả định cũng hỏi mã PIN');
  await pg.context().close();

  // ===== 6. Bàn làm việc trên máy tính =====
  pg=await open(1366,768);
  const LY=await ev(()=>({desk:isDesk(),side:document.getElementById('sideNav').getBoundingClientRect().width,nav:getComputedStyle(document.getElementById('bottomNav')).display,items:[...document.querySelectorAll('#sideNav button[data-k]')].map(b=>b.textContent.trim()).join(' · '),ovf:document.documentElement.scrollWidth<=innerWidth}));
  ok(LY.desk&&LY.side===212&&LY.nav==='none'&&LY.ovf&&LY.items==='Tổng quan · Hồ sơ đội · Tính án · Xếp loại quý · Đề nghị xét giảm · Giả định giảm án · Lịch mốc','Máy tính: menu trái thay thanh dưới: '+LY.items);
  await pg.click('#sideNav button[data-k="profiles"]');await pg.waitForTimeout(400);
  const D=()=>ev(()=>({chips:[...document.querySelectorAll('.dk-chip')].map(c=>c.textContent).join(' | '),rows:[...document.querySelectorAll('#dkTable tbody tr')].map(r=>[...r.children].slice(1).map(c=>c.textContent).join('; ')),
    fit:document.querySelector('.dk-tw').scrollWidth<=document.querySelector('.dk-tw').clientWidth,side:document.querySelector('#dkSide h2')&&document.querySelector('#dkSide h2').textContent,bulk:document.getElementById('dkBulk').hidden?'':document.getElementById('dkBulk').textContent}));
  let X=await D();
  ok(X.chips==='Đang quản lý 7 | Đủ điều kiện 5 | Qua mốc 1/2 5 | Sắp hết án 1 | Thiếu ngày đến 1 | Đã chấp hành xong 1'&&X.rows.length===7&&X.fit,'Bảng hồ sơ đội: 7 người đang quản lý, vừa màn hình 1366; '+X.chips);
  ok(X.rows[0]==='Hoàng Văn Em; 3 năm; –; 10/01/2025; 10/07/2025; 10/01/2027; 19 ngày; Hết án trước'&&X.rows[6]==='Vũ Hải Hà; 12 năm; 3 tháng; 05/06/2025; 05/06/2027; 05/03/2033; 6 năm 2 tháng; Đủ điều kiện'&&X.rows[5].endsWith('Chưa đạt 1/3'),'  Số liệu từng dòng đúng, xếp theo ngày hết án gần nhất');
  await pg.fill('#dkSearch','nguyen van');X=await D();
  ok(X.rows.length===1&&X.rows[0].startsWith('Nguyễn Văn An')&&(await ev(()=>document.activeElement.id))==='dkSearch','Tìm "nguyen van" không dấu: ra Nguyễn Văn An (đã hết án), vẫn gõ tiếp được');
  await pg.fill('#dkSearch','zzz');ok((await ev(()=>document.getElementById('dkNone').textContent)).includes('Không có hồ sơ nào khớp'),'  Không có tên khớp: báo rõ');
  await pg.fill('#dkSearch','');
  await pg.click('.dk-t thead th:nth-child(2) button');X=await D();
  ok(X.rows[0].startsWith('Bùi Xuân Khoa')&&X.rows[6].startsWith('Vũ Hải Hà'),'Bấm tiêu đề Họ tên: xếp theo tên');
  await pg.click('#dkTable tbody tr:has(th:text-is("Vũ Hải Hà")) th');X=await D();
  ok(X.side==='Vũ Hải Hà'&&(await ev(()=>document.getElementById('dkSide').textContent)).includes('19 quý')&&!(await vis('profDetailOverlay')),'Bấm một dòng: chi tiết hiện ở cột phải');
  // Chọn nhiều người
  await pg.click('.dk-chip:nth-child(1)');
  for(const n of ['Hoàng Văn Em','Trần Quốc Bình','Vũ Hải Hà'])await pg.click('#dkTable tbody tr:has(th:text-is("'+n+'")) td:first-child');
  X=await D();ok(X.bulk.startsWith('Đã chọn 3 người'),'Chọn 3 người: hiện thanh xử lý một lần');
  await ev(()=>{openBulkGrade();bulkGrade('Tot');});
  ok((await ev(()=>loadProfiles().filter(p=>p.data.grades['2026-IV']==='Tot').map(p=>p.name).sort().join()))==='Hoàng Văn Em,Trần Quốc Bình,Vũ Hải Hà','  Xếp loại Tốt Quý IV/2026 cho 3 người một lần');
  await ev(()=>{window.__printHTML='';dkPrint();confirmPrintInfo();});await pg.waitForTimeout(150);
  ok((await ev(()=>(window.__printHTML.match(/class="pr-page"/g)||[]).length))===3,'  In phiếu 3 người: 3 trang trong một lần in');
  await pg.keyboard.press('Shift');
  await ev(()=>{const rd=upcomingReviews(profileToday(),1)[0];rvSel[rd.key]={};loadProfiles().forEach(p=>{rvSel[rd.key][profKey(p)]=false;});dkToReview();});await pg.waitForTimeout(300);
  ok((await ev(()=>reviewSelected().rows.map(r=>r.p.name).sort().join()))==='Trần Quốc Bình,Vũ Hải Hà'&&(await ev(()=>window.__warn)).includes('Bỏ 1 người hết án trước ngày xét')&&await vis('reviewOverlay'),'  Đưa vào đợt xét: 2 người được đưa vào, bỏ người hết án trước ngày xét');
  await pg.click('#sideNav button[data-k="profiles"]');await pg.waitForTimeout(200);
  await ev(()=>{dkSel.clear();dkSel.add(profKey(loadProfiles().find(p=>p.name==='Nguyễn Văn An')));dkDelete();acceptConfirm();});
  ok((await ev(()=>loadProfiles().map(p=>p.name).join())).indexOf('Nguyễn Văn An')<0&&(await ev(()=>loadProfiles().length))===7,'  Xóa nhiều người: hỏi lại rồi xóa đúng hồ sơ đã chọn');
  // Các trang khác trên máy tính
  for(const [k,id] of [['team','teamOverlay'],['grades','gradeOverlay'],['review','reviewOverlay'],['sim','simOverlay'],['cal','calOverlay']]){
    await pg.click('#sideNav button[data-k="'+k+'"]');await pg.waitForTimeout(250);
    const o=await ev(([id,k])=>{const r=document.getElementById(id).getBoundingClientRect(),s=document.querySelector('#'+id+' .modal-scroll');return {l:r.left,w:r.right===innerWidth,on:[...document.querySelectorAll('#sideNav .on')].map(b=>b.dataset.k).join()===k,one:Object.values(TEAM_PAGES).filter(i=>getComputedStyle(document.getElementById(i)).display!=='none').length,x:s.scrollWidth<=s.clientWidth+1};},[id,k]);
    ok(o.l===212&&o.w&&o.on&&o.one===1&&o.x,'  Trang '+k+': nằm bên phải menu, không tràn ngang, đúng mục đang chọn');
  }
  await pg.click('#sideNav button[data-k="profiles"]');await pg.waitForTimeout(200);
  await pg.click('.dk-top .dk-btn.pri');await pg.waitForTimeout(500);
  ok(!(await vis('profilesOverlay'))&&(await ev(()=>document.getElementById('prisonerName').value===''&&document.activeElement.id==='prisonerName')),'Tính án mới: xóa trắng ô nhập, con trỏ vào ô tên');
  // Thu cửa sổ về cỡ điện thoại: trở lại thanh dưới
  await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(200);
  ok(await ev(()=>!isDesk()&&getComputedStyle(document.getElementById('bottomNav')).display!=='none'&&getComputedStyle(document.getElementById('sideNav')).display==='none'),'Thu nhỏ cửa sổ: trở lại giao diện điện thoại');
  // 200 hồ sơ: các trang mở nhanh, kéo ngày mượt
  const SPD=await ev(()=>{const l=loadProfiles(),out=[];for(let i=0;i<200;i++){const p=JSON.parse(JSON.stringify(l[i%l.length]));p.name+=' '+i;out.push(p);}persistProfiles(out);
    const t=f=>{const a=performance.now();f();return Math.round(performance.now()-a);};const r={team:t(()=>openTeam())};tlAll=true;renderTeam();r.slide=t(()=>{tlAt=new Date(2027,5,1);paintTeam();});r.grades=t(()=>openGrades());r.cal=t(()=>openCal());r.review=t(()=>openReview());r.desk=t(()=>dkRows());return r;});
  ok(Math.max(SPD.team,SPD.grades,SPD.cal,SPD.review)<2500&&SPD.slide<400,'200 hồ sơ: mở trang và kéo ngày vẫn nhanh (ms): '+JSON.stringify(SPD));
  console.log('Lỗi JS:',errs.length?errs.join(' | '):'không');
  await b.close();
  process.exit(errs.length?1:0);
})();
