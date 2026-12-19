// Kiểm tra v101–v102: ô "Danh sách đã chấp hành 1/2" ở Tổng quan đội, in danh sách,
// in ổn định trên trình duyệt in không đồng bộ / báo lỗi khi trình duyệt không in được,
// hiệu ứng chuyển mục ở thanh điều hướng dưới.
const path=require('path');
const {chromium}=require('playwright');
const file='file://'+path.resolve(process.argv[2]);
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN'});
  const pg=await ctx.newPage();
  await pg.clock.setFixedTime(new Date('2026-12-19T09:00:00+07:00'));
  await pg.route(/^https?:\/\//,r=>r.abort());
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
  const ev=(f,...a)=>pg.evaluate(f,...a);
  const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  const vis=id=>ev(i=>{const e=document.getElementById(i);return !!e&&getComputedStyle(e).display!=='none';},id);
  const cls=id=>ev(i=>document.getElementById(i).className,id);
  const disp=id=>ev(i=>document.getElementById(i).style.display,id);
  await pg.goto(file);await pg.waitForTimeout(1500);

  // Hồ sơ mẫu (hôm nay 19/12/2026)
  await ev(()=>{
    window.__warn='';window.showWarn=m=>{window.__warn=m;};
    const mk=(n,a,y,pdM,esc)=>{const s=(i,v)=>document.getElementById(i).value=v;
      s('prisonerName',n);s('arrestDateText',a);s('sY',y);s('sM','');s('sD','');s('pdY','');s('pdM',pdM||'');s('pdD','');
      remissions=[{years:0,months:0}];k7PickShown=true;pickedReduction=null;escapes=esc||[];escOwner=null;
      renderRemissions();setRefMode('today');calculate();saveProfileFromHistory(shownHistoryIdx);
      if(typeof closeSecurity==='function')closeSecurity();closeModal();};
    mk('Nguyễn Văn A','01/01/2020','6 năm');            // 1/2: 01/01/2023, đã hết án 01/01/2026
    mk('Trần Văn B','01/03/2022','8 năm');              // 1/2: 01/03/2026
    mk('Lê Văn C','18/07/2025','6 năm');                // 1/2: 18/07/2028 -> chưa
    mk('Phạm Văn D','19/12/2024','4 năm');              // 1/2: đúng hôm nay -> đạt
    mk('Hoàng Văn E','20/12/2024','4 năm');             // 1/2: ngày mai -> chưa
    mk('Đỗ Văn G','01/06/2024','4 năm','6');            // tạm giam 6 tháng -> 1/2: 01/12/2025
    mk('Vũ Văn H','10/01/2024','3 năm');                // 1/2: 10/07/2025, hết án 10/01/2027 (còn 22 ngày)
    mk('Bùi Văn K','01/01/2023','6 năm',0,[{from:'01/02/2024',to:'31/01/2025'}]);   // trốn 1 năm: 1/2 dời sang 2027 -> chưa
    window.scrollTo(0,0);
  });
  const P=await ev(()=>refreshProfiles().map(p=>({n:p.name,m50:p.m50})));
  ok(P.length===8,'Tạo 8 hồ sơ mẫu');
  const kM=P.find(p=>p.n==='Bùi Văn K').m50, kD=kM.split('/').map(Number);
  ok(new Date(kD[2],kD[1]-1,kD[0])>new Date(2026,11,19),
     'Hồ sơ có thời gian trốn: mốc 1/2 bị dời sau hôm nay ('+kM+')');

  // ===== 1. Ô "Danh sách đã chấp hành 1/2" ở Tổng quan đội =====
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(600);
  const T=await ev(()=>{const ts=[...document.querySelectorAll('#teamBody .tp-stats>.tp-stat')],h=document.getElementById('tpHalfTile'),g=document.querySelector('#teamBody .tp-stats').getBoundingClientRect(),
      hr=h.getBoundingClientRect(),cs=getComputedStyle(h),c0=getComputedStyle(ts[0]);
    return {n:ts.length,last:ts[4]===h,cls:h.className,l:h.querySelector('.tp-stat-l').textContent,v:h.querySelector('.tp-stat-v').firstChild.textContent,
      sm:h.querySelector('.tp-stat-v small').textContent,exp:h.getAttribute('aria-expanded'),full:Math.abs(hr.width-g.width)<1,
      same:cs.borderRadius===c0.borderRadius&&cs.minHeight===c0.minHeight&&getComputedStyle(h.querySelector('.tp-stat-l')).fontSize===getComputedStyle(ts[0].querySelector('.tp-stat-l')).fontSize
        &&getComputedStyle(h.querySelector('.tp-stat-v')).fontSize===getComputedStyle(ts[0].querySelector('.tp-stat-v')).fontSize,
      panel:!!document.getElementById('tpHalf'),filter:!!document.querySelector('.tp-filter,.tp-filter-btn'),
      soonH:(document.getElementById('tpSoon')||{}).textContent,soonCls:(document.getElementById('tpSoon')||{}).className};});
  ok(T.n===5&&T.last&&T.cls.includes('wide')&&T.full&&T.l==='Danh sách đã chấp hành 1/2'&&T.v==='5','Tổng quan: thêm ô thứ 5 “Danh sách đã chấp hành 1/2” rộng hết hàng dưới 4 ô, số 5');
  ok(T.same&&T.sm==='phạm nhân đã qua mốc 1/2 mức án','  Cùng kiểu với 4 ô số liệu (bo góc, cỡ chữ nhãn và số, chiều cao)');
  ok(T.exp==='false'&&!T.panel,'  Mặc định thu gọn, chưa hiện danh sách');
  ok(!T.filter&&T.soonH==='Sắp hết án (60 ngày tới) và đã đến hạn'&&T.soonCls.includes('tp-h'),'  Bỏ nút lọc; phần “Sắp hết án” trở lại như trước');
  await pg.click('#tpHalfTile');await pg.waitForTimeout(450);
  const O=await ev(()=>{const h=document.getElementById('tpHalfTile'),p=document.getElementById('tpHalf');
    return {exp:h.getAttribute('aria-expanded'),ctl:h.getAttribute('aria-controls'),after:!!p&&document.querySelector('#teamBody .tp-stats').nextElementSibling===p,
      chev:getComputedStyle(h.querySelector('.tp-stat-chev')).transform,swap:!!p&&p.classList.contains('tp-swap'),note:p?p.querySelector('.tp-list-note').textContent:'',
      soon:[...document.querySelectorAll('#teamBody > .tp-item .tp-item-name')].map(x=>x.textContent).join(',')};});
  ok(O.exp==='true'&&O.ctl==='tpHalf'&&O.after,'Bấm ô: danh sách hiện ngay bên dưới 4+1 ô số liệu');
  ok(O.chev!=='none'&&O.swap&&O.note==='Tính đến ngày 19/12/2026, xếp theo ngày đạt mốc 1/2','  Mũi tên lật lên, danh sách hiện dần, ghi ngày tính');
  ok(O.soon==='Nguyễn Văn A,Vũ Văn H','  Danh sách Sắp hết án bên dưới không đổi');
  const L=await ev(()=>[...document.querySelectorAll('#tpHalf .tp-item')].map(x=>({n:x.querySelector('.tp-item-name').textContent,
    sub:[...x.querySelectorAll('.tp-item-sub')].map(y=>y.textContent).join(' | '),pill:(x.querySelector('.tp-pill')||{}).textContent||'',pc:(x.querySelector('.tp-pill')||{}).className||''})));
  ok(L.map(x=>x.n).join(',')==='Nguyễn Văn A,Vũ Văn H,Đỗ Văn G,Trần Văn B,Phạm Văn D','  Đúng 5 người, xếp theo ngày đạt mốc 1/2 — '+L.map(x=>x.n).join(', '));
  ok(L.find(x=>x.n==='Phạm Văn D').sub==='Đạt 1/2 ngày 19/12/2026 | Hết án 19/12/2028','  Đạt mốc 1/2 đúng hôm nay: có trong danh sách (2 dòng: ngày đạt 1/2, ngày hết án)');
  ok(!L.some(x=>x.n==='Hoàng Văn E'||x.n==='Lê Văn C'||x.n==='Bùi Văn K'),'  Chưa đạt (mốc 1/2 ngày mai, năm 2028, bị dời do trốn): không có trong danh sách');
  ok(L.find(x=>x.n==='Nguyễn Văn A').pill==='Đã hết án'&&L.find(x=>x.n==='Nguyễn Văn A').pc.includes('red'),'  Người đã hết án: nhãn đỏ “Đã hết án”');
  ok(L.find(x=>x.n==='Đỗ Văn G').pill==='Còn 11 tháng 12 ngày'&&L.find(x=>x.n==='Trần Văn B').pill==='Còn 3 năm 2 tháng'&&L.find(x=>x.n==='Phạm Văn D').pill==='Còn 2 năm'
     &&L.find(x=>x.n==='Trần Văn B').pc.includes('green')
     &&L.find(x=>x.n==='Vũ Văn H').pill==='Còn 22 ngày','  Nhãn thời gian còn lại gọn (tối đa 2 đơn vị, bỏ đơn vị 0; ≤ 60 ngày đếm như danh sách Sắp hết án) — '+L.map(x=>x.pill).join(' / '));
  ok(L.find(x=>x.n==='Đỗ Văn G').sub.startsWith('Đạt 1/2 ngày 01/12/2025'),'  Có tạm giam 6 tháng: mốc 1/2 sớm hơn 6 tháng (01/12/2025)');
  // Đối chiếu với hàm tính: mốc 1/2 của từng hồ sơ = kết quả tính lại theo hôm nay
  const X=await ev(()=>{const t=profileToday();return refreshProfiles().map(p=>{const r=liveProfileCompute(p,t);return {n:p.name,same:fmtDate(r.m50)===p.m50,reached:r.m50<=t};});});
  ok(X.every(x=>x.same)&&X.filter(x=>x.reached).map(x=>x.n).sort().join()===L.map(x=>x.n).sort().join(),'  Danh sách trùng khớp mốc 1/2 tính lại bằng hàm tính án (8/8 hồ sơ)');
  // Bấm vào một người: mở chi tiết hồ sơ
  await ev(()=>[...document.querySelectorAll('#tpHalf .tp-item')].find(x=>x.textContent.includes('Trần Văn B')).click());await pg.waitForTimeout(300);
  ok(await vis('profDetailOverlay')&&(await ev(()=>document.getElementById('profDetailOverlay').textContent)).includes('Trần Văn B'),'  Bấm vào một người: mở chi tiết hồ sơ');
  await ev(()=>closeProfDetail());

  // ===== 2. In danh sách ≥ 1/2 =====
  await ev(()=>{window.__pc=0;window.print=()=>{window.dispatchEvent(new Event('beforeprint'));window.__pc++;window.__ph=document.getElementById('printArea').innerHTML;window.__pcls=document.documentElement.className;};});
  await pg.click('.tp-print');await pg.waitForTimeout(150);
  ok(await vis('printInfoOverlay'),'In danh sách ≥ 1/2: hỏi thông tin trên bản in');
  await ev(()=>{document.getElementById('pi_unit').value='Trại giam Y';confirmPrintInfo();});await pg.waitForTimeout(250);
  const PH=await ev(()=>({n:window.__pc,t:(window.__ph||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),c:window.__pcls,page:document.getElementById('printPageStyle').textContent,
    rows:(window.__ph.match(/<tr><td class="c">/g)||[]).length,pd:loadProfiles().find(p=>p.name==='Đỗ Văn G').preDet}));
  ok(PH.n===1&&PH.c.includes('printing')&&PH.page.includes('landscape')&&PH.t.includes('DANH SÁCH PHẠM NHÂN ĐÃ CHẤP HÀNH TỪ 1/2 MỨC ÁN PHẠT TÙ TRỞ LÊN')
     &&PH.t.includes('Tính đến ngày 19/12/2026 · Tổng số: 5 phạm nhân')&&PH.t.includes('TRẠI GIAM Y'),'  Bản in: tiêu đề, ngày tính, tổng số 5, tên đơn vị, khổ A4 ngang');
  ok(PH.rows===5&&PH.t.includes('Ngày đạt 1/2 mức án')&&PH.t.includes('Đỗ Văn G 01/06/2024 4 năm '+PH.pd)&&/6 tháng/.test(PH.pd)&&PH.t.includes('Đã hết án 01/01/2026'),'  Bảng in: 5 dòng + tiêu đề, có tạm giam, ghi “Đã hết án” cho người đã hết án');
  await pg.keyboard.press('Shift');await pg.waitForTimeout(50);

  // Thẻ "Hết án ≤ 30 ngày" vẫn cuộn tới phần Sắp hết án như trước
  await ev(()=>document.querySelector('.tp-stat.red').click());await pg.waitForTimeout(700);
  ok(await ev(()=>{const r=document.getElementById('tpSoon').getBoundingClientRect(),sr=document.getElementById('teamScroll').getBoundingClientRect();return r.top>=sr.top-2&&r.top<sr.bottom-40;}),
     'Bấm ô “Hết án ≤ 30 ngày”: cuộn tới phần Sắp hết án');
  await ev(()=>{closeTeam();});await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(600);
  ok(await ev(()=>document.getElementById('tpHalfTile').getAttribute('aria-expanded')==='true'&&!!document.getElementById('tpHalf')),'Đóng rồi mở lại Tổng quan: danh sách 1/2 vẫn đang mở');
  await pg.click('#tpHalfTile');await pg.waitForTimeout(300);
  ok(await ev(()=>document.getElementById('tpHalfTile').getAttribute('aria-expanded')==='false'&&!document.getElementById('tpHalf')),'Bấm ô lần nữa: thu gọn danh sách');
  await pg.click('#tpHalfTile');await pg.waitForTimeout(300);
  // Chưa ai đạt 1/2: ô số 0, không bấm được, không hiện danh sách
  await ev(()=>{window.__bak=JSON.stringify(loadProfiles());});
  const noHalf=await ev(()=>{const list=loadProfiles().filter(p=>parseVnDate(p.m50)>profileToday());persistProfiles(list);renderTeam();
    const h=document.getElementById('tpHalfTile');
    return {dis:h.disabled,v:h.querySelector('.tp-stat-v').textContent,panel:!!document.getElementById('tpHalf'),chev:!!h.querySelector('.tp-stat-chev'),btn:!!document.querySelector('.tp-print')};});
  ok(noHalf.dis&&noHalf.v==='0chưa có phạm nhân nào'&&!noHalf.panel&&!noHalf.chev&&!noHalf.btn,'Không ai đạt 1/2: ô ghi 0, không bấm được, không hiện danh sách');
  await ev(()=>{persistProfiles(JSON.parse(window.__bak));renderTeam();});
  ok((await ev(()=>refreshProfiles().length))===8,'  (khôi phục 8 hồ sơ mẫu)');

  // ===== 3. In ổn định trên mọi trình duyệt =====
  // Giả lập lệnh in của từng loại trình duyệt (không dùng new Function: CSP chặn eval)
  const runPrint=async(mode,wait)=>{await ev(m=>{window.__warn='';const E=t=>window.dispatchEvent(new Event(t));
      window.print={async:()=>{setTimeout(()=>E('beforeprint'),400);},chrome:()=>{E('beforeprint');E('afterprint');},none:()=>{},
        'throw':()=>{throw new Error('x');},blur:()=>{setTimeout(()=>E('blur'),200);}}[m];},mode);
    await ev(()=>printHalfList());await pg.waitForTimeout(150);await ev(()=>confirmPrintInfo());await pg.waitForTimeout(wait);};
  // a) Safari iPhone/iPad, Firefox Android: print() trả về ngay, bản in dựng sau vài giây
  await runPrint('async',3200);
  ok(await ev(()=>document.documentElement.classList.contains('printing'))&&(await ev(()=>window.__warn))==='',
     'In không đồng bộ (Safari/Firefox Android): sau 3 giây vẫn giữ mẫu in, không báo lỗi');
  await pg.emulateMedia({media:'print'});
  const PM=await ev(()=>({area:getComputedStyle(document.getElementById('printArea')).display,nav:getComputedStyle(document.getElementById('bottomNav')).display,
    team:getComputedStyle(document.getElementById('teamOverlay')).display}));
  await pg.emulateMedia({media:'screen'});
  ok(PM.area==='block'&&PM.nav==='none'&&PM.team==='none','  Khi trình duyệt dựng bản in: chỉ in mẫu, ẩn giao diện ứng dụng');
  await pg.mouse.click(5,420);await pg.waitForTimeout(80);
  ok(!(await ev(()=>document.documentElement.classList.contains('printing'))),'  Chạm lại vào trang: trả lại giao diện bình thường');
  // b) Chrome máy tính: print() chặn tới khi đóng hộp thoại
  await runPrint('chrome',2900);
  ok((await ev(()=>window.__warn))===''&&await ev(()=>document.documentElement.classList.contains('printing')),'In trên Chrome: không báo lỗi');
  await pg.keyboard.press('Shift');
  // c) Trình duyệt trong Zalo: lệnh in không làm gì
  const setUA=(ua,st)=>ev(([u,s])=>{Object.defineProperty(navigator,'userAgent',{get:()=>u,configurable:true});
    Object.defineProperty(navigator,'standalone',{get:()=>s,configurable:true});},[ua,st]);
  await setUA('Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 Zalo android/12100',false);
  await runPrint('none',2900);
  let W=await ev(()=>window.__warn);
  ok(W.includes('trình duyệt của Zalo')&&W.includes('Mở bằng trình duyệt')&&!(await ev(()=>document.documentElement.classList.contains('printing'))),'Mở trong Zalo (không in được): báo mở bằng Chrome/Safari — '+W.slice(0,70)+'…');
  await setUA('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]',false);
  await runPrint('none',2900);
  ok((await ev(()=>window.__warn)).includes('trình duyệt của Facebook'),'Mở trong Facebook/Messenger: báo tương tự');
  await setUA('Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',false);
  await runPrint('none',2900);
  ok((await ev(()=>window.__warn)).includes('trình duyệt bên trong một ứng dụng khác'),'WebView của ứng dụng khác: báo mở bằng trình duyệt');
  // d) Ứng dụng cài trên màn hình chính iPhone
  await setUA('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',true);
  await runPrint('none',2900);
  ok((await ev(()=>window.__warn)).includes('màn hình chính của iPhone/iPad')&&(await ev(()=>window.__warn)).includes('Safari'),'Ứng dụng cài trên màn hình chính iPhone không in được: hướng dẫn mở bằng Safari');
  // e) Trình duyệt khác không có hộp thoại in / ném lỗi
  await setUA('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36',false);
  await runPrint('none',2900);
  ok((await ev(()=>window.__warn)).includes('Chrome, Edge hoặc Safari'),'Trình duyệt không mở hộp thoại in: báo đổi trình duyệt hoặc Xuất Excel');
  await runPrint('throw',200);
  ok((await ev(()=>window.__warn)).includes('không mở được hộp thoại in')&&!(await ev(()=>document.documentElement.classList.contains('printing'))),'Lệnh in báo lỗi: báo ngay, trả lại giao diện');
  // f) Người dùng rời trang sang hộp thoại in của hệ thống (mất focus) nhưng trình duyệt không bắn beforeprint: không báo nhầm
  await runPrint('blur',2900);
  ok((await ev(()=>window.__warn))==='','Có dấu hiệu hộp thoại in (trang mất focus): không báo nhầm');
  await pg.keyboard.press('Shift');
  await ev(()=>{delete navigator.userAgent;delete navigator.standalone;window.print=()=>{window.dispatchEvent(new Event('beforeprint'));};});

  // ===== 4. Hiệu ứng thanh điều hướng =====
  await ev(()=>{closeTeamPages();setNav(null);window.scrollTo(0,0);});await pg.waitForTimeout(300);
  const ind=()=>ev(()=>({i:document.getElementById('bottomNav').style.getPropertyValue('--bn-i'),jelly:document.querySelector('.bn-ind').classList.contains('jelly'),
    on:document.querySelector('#bottomNav .bn-item.on').dataset.k,cur:document.querySelector('#bottomNav [aria-current="page"]').dataset.k,
    tf:getComputedStyle(document.querySelector('.bn-ind')).transitionProperty}));
  ok(await ev(()=>!!document.querySelector('#bottomNav .bn-ind[aria-hidden="true"]')),'Thanh dưới có viên nền chỉ mục đang chọn (ẩn với trình đọc màn hình)');
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(60);
  let I=await ind();
  ok(I.i==='1'&&I.jelly&&I.on==='team'&&I.cur==='team'&&I.tf.includes('transform'),'Bấm Tổng quan: viên nền trượt tới mục 2 (co giãn), mục được chọn đúng');
  ok((await cls('teamOverlay')).includes('nav-up'),'  Từ màn hình Tính án: trang Tổng quan trồi lên');
  ok(await ev(()=>document.querySelector('#bottomNav .bn-item[data-k="team"]').classList.contains('tap')),'  Chạm vào mục: có gợn sóng');
  await pg.waitForTimeout(600);
  await pg.click('#bottomNav .bn-item[data-k="profiles"]');await pg.waitForTimeout(60);
  ok((await cls('profilesOverlay')).includes('nav-r')&&(await cls('profilesOverlay')).includes('nav-bgoff')&&(await disp('teamOverlay'))==='flex'&&(await cls('teamOverlay')).includes('nav-xl'),
     'Tổng quan → Hồ sơ: trang mới trượt vào từ phải, trang cũ lùi sang trái');
  ok(await ev(()=>getComputedStyle(document.getElementById('teamOverlay')).pointerEvents==='none'),'  Trang đang lùi không nhận thao tác');
  await pg.waitForTimeout(600);
  ok((await disp('teamOverlay'))==='none'&&!(await cls('teamOverlay')).includes('nav-')&&!(await cls('profilesOverlay')).includes('nav-bgoff')&&(await vis('profilesOverlay')),
     '  Xong hiệu ứng: trang cũ ẩn hẳn, trang mới có nền tối bình thường');
  I=await ind();ok(I.i==='2'&&I.on==='profiles','  Viên nền ở mục Hồ sơ');
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(60);
  ok((await cls('teamOverlay')).includes('nav-l')&&(await cls('profilesOverlay')).includes('nav-xr'),'Hồ sơ → Tổng quan: trượt từ trái sang');
  await pg.waitForTimeout(600);
  await ev(()=>document.querySelector('.tp-stat').click());await pg.waitForTimeout(60);   // thẻ "Hồ sơ quản lý" -> goNav('profiles')
  ok((await cls('profilesOverlay')).includes('nav-r')&&(await ind()).i==='2','Mở trang từ thẻ trong Tổng quan: cũng có hiệu ứng, viên nền theo đúng mục');
  await pg.waitForTimeout(600);
  await pg.click('#bottomNav .bn-item[data-k="review"]');await pg.waitForTimeout(600);
  ok((await vis('reviewOverlay'))&&!(await vis('profilesOverlay'))&&(await ind()).i==='4','Hồ sơ → Xét giảm: chỉ còn trang Xét giảm');
  await pg.click('#bottomNav .bn-item[data-k="calc"]');await pg.waitForTimeout(60);
  ok((await cls('reviewOverlay')).includes('nav-out')&&(await disp('reviewOverlay'))==='flex'&&(await ind()).on==='calc','Bấm Tính án: trang đang mở trượt xuống, mờ dần');
  await pg.waitForTimeout(400);
  ok((await disp('reviewOverlay'))==='none'&&!(await cls('reviewOverlay')).includes('nav-'),'  Sau hiệu ứng: trang ẩn hẳn');
  // Bấm Tính án rồi bấm ngay lại Tổng quan: không bị ẩn mất
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(600);
  await pg.click('#bottomNav .bn-item[data-k="calc"]');await pg.waitForTimeout(50);
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(500);
  ok((await disp('teamOverlay'))==='flex'&&(await ind()).on==='team','Bấm Tính án rồi bấm ngay Tổng quan: trang Tổng quan vẫn mở');
  // Bấm liên tục nhiều mục: chỉ còn đúng một trang hiện
  for(const k of ['profiles','grades','review','team','grades'])await pg.click('#bottomNav .bn-item[data-k="'+k+'"]');
  await pg.waitForTimeout(700);
  const open=await ev(()=>['teamOverlay','profilesOverlay','gradeOverlay','reviewOverlay'].filter(i=>getComputedStyle(document.getElementById(i)).display!=='none'));
  ok(open.join()==='gradeOverlay'&&(await ind()).on==='grades'&&!(await cls('teamOverlay')).includes('nav-'),'Bấm liên tục 5 mục: chỉ còn trang Xếp loại, không sót lớp hiệu ứng');
  // Đóng bằng nút Đóng / khóa PIN: ẩn ngay như trước
  await ev(()=>closeGrades());
  ok((await disp('gradeOverlay'))==='none'&&(await ind()).i==='0','Nút Đóng: ẩn ngay, viên nền về Tính án');
  // Người dùng tắt hiệu ứng (giảm chuyển động): không chạy hiệu ứng trang
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.click('#bottomNav .bn-item[data-k="team"]');await pg.waitForTimeout(50);
  ok(!(await cls('teamOverlay')).includes('nav-')&&(await vis('teamOverlay')),'Chế độ giảm chuyển động: mở trang không có hiệu ứng');
  ok(await ev(()=>getComputedStyle(document.querySelector('.bn-ind')).transitionDuration==='0s'),'  Viên nền chuyển ngay, không trượt');
  await pg.click('#bottomNav .bn-item[data-k="calc"]');await pg.waitForTimeout(30);
  ok((await disp('teamOverlay'))==='none','  Bấm Tính án: ẩn trang ngay');
  await pg.emulateMedia({reducedMotion:'no-preference'});

  console.log('Lỗi JS:',errs.length?errs:'không');
  await b.close();
})();
