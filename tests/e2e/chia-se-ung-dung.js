// Kiểm tra v105: popup "Chia sẻ ứng dụng" hiện sau màn hình intro, 3 trang trượt ngang
// (Giới thiệu | 1. Cài đặt trên iPhone | 2. Cài đặt trên Android), nút "Bỏ qua" dưới cùng.
const path=require('path');
const {chromium}=require('playwright');
const file='file://'+path.resolve(process.argv[2]);
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',hasTouch:true,isMobile:true,deviceScaleFactor:2});
  const pg=await ctx.newPage();
  await pg.clock.setFixedTime(new Date('2026-12-20T09:00:00+07:00'));
  await pg.route(/^https?:\/\//,r=>r.abort());
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
  const ev=(f,...a)=>pg.evaluate(f,...a);
  const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  const open=()=>ev(()=>document.getElementById('appShareOverlay').style.display==='flex');
  const st=()=>ev(()=>({i:appShareIdx,tab:document.querySelector('#appShareOverlay .as-tab.on').textContent,
    sel:[...document.querySelectorAll('#appShareOverlay .as-tab')].map(t=>t.getAttribute('aria-selected')).join(),
    dot:[...document.querySelectorAll('#appShareOverlay .as-dots i')].findIndex(d=>d.classList.contains('on')),
    ind:document.getElementById('appShareInd').style.transform,x:Math.round(document.getElementById('appShareTrack').scrollLeft/document.getElementById('appShareTrack').clientWidth*100)/100}));

  // ===== 1. Hiện sau màn hình intro =====
  await pg.goto(file);
  await pg.waitForTimeout(500);
  ok(!(await open())&&await ev(()=>!!document.getElementById('splash')&&!document.getElementById('splash').classList.contains('hide')),'Trong lúc màn hình intro còn hiện: chưa có popup');
  await pg.waitForFunction(()=>document.getElementById('appShareOverlay').style.display==='flex',null,{timeout:7000});
  const A=await ev(()=>({sp:document.getElementById('splash'),hide:!!document.getElementById('splash')&&document.getElementById('splash').classList.contains('hide')}));
  ok(A.sp===null||A.hide,'Intro kết thúc (đang mờ dần/đã gỡ) thì popup “Chia sẻ ứng dụng” hiện lên');
  await pg.waitForTimeout(800);
  const H=await ev(()=>{const o=document.getElementById('appShareOverlay'),box=o.querySelector('.as-box'),r=box.getBoundingClientRect(),sk=document.getElementById('appShareSkip'),skr=sk.getBoundingClientRect();
    const last=box.lastElementChild.lastElementChild;
    return {title:document.getElementById('appShareTitle').textContent.trim(),tabs:[...o.querySelectorAll('.as-tab')].map(t=>t.textContent).join('|'),
      pages:[...o.querySelectorAll('.as-page')].map(p=>(p.querySelector('.annex-title')||{}).textContent||''),
      skip:sk.textContent,lastIsSkip:last===sk,inView:r.top>=0&&r.bottom<=innerHeight&&skr.bottom<=innerHeight,
      dialog:box.getAttribute('role')==='dialog'&&box.getAttribute('aria-modal')==='true',z:getComputedStyle(o).zIndex,
      cover:document.elementFromPoint(195,830)===o,lock:document.body.classList.contains('no-scroll')};});
  ok(H.title==='Chia sẻ ứng dụng'&&H.dialog,'Tên popup “Chia sẻ ứng dụng” (hộp thoại)');
  ok(H.tabs==='Giới thiệu|iPhone|Android','  3 tab: Giới thiệu | iPhone | Android');
  ok(H.pages[0]==='Giới thiệu'&&H.pages[1].startsWith('1. Cài đặt trên iPhone')&&H.pages[2].startsWith('2. Cài đặt trên Android'),'  3 trang: '+H.pages.map(x=>x.replace(/\s+/g,' ')).join(' / '));
  ok(H.skip==='Bỏ qua'&&H.lastIsSkip&&H.inView,'  Nút “Bỏ qua” ở dưới cùng popup, nằm trong màn hình');
  ok(H.z==='1500'&&H.cover&&H.lock,'  Popup phủ cả thanh điều hướng, khóa cuộn trang phía sau');
  // nội dung nằm sẵn trong popup (phần Hướng dẫn sử dụng không còn lặp lại): ảnh QR, 4 bước + 4 ảnh mỗi hệ điều hành
  const C=await ev(()=>{const pg=[...document.querySelectorAll('#appShareTrack .as-page')],gd=document.getElementById('guideOverlay');
    return {qr:!!pg[0].querySelector('.guide-qr-img')&&pg[0].querySelector('.guide-qr-img').src.startsWith('data:image/png;base64,'),
      addr:pg[0].textContent.includes('tranduchai8891-bot.github.io/tinhanphat'),
      ios:[pg[1].querySelectorAll('.guide-step').length,pg[1].querySelectorAll('.guide-shot-img').length],and:[pg[2].querySelectorAll('.guide-step').length,pg[2].querySelectorAll('.guide-shot-img').length],
      same:!gd.querySelector('[data-share],.guide-qr-img,.guide-shot-img')&&!/Cài đặt trên (iPhone|Android)|Giới thiệu/.test([...gd.querySelectorAll('.annex-title')].map(x=>x.textContent).join('|')),
      ios26:pg[1].textContent.includes('iOS 26'),ids:pg.some(p=>p.querySelector('.as-sec [id]')),
      next:[...document.querySelectorAll('#appShareTrack .as-next')].map(x=>x.textContent)};});
  ok(C.qr&&C.addr,'Trang Giới thiệu: mã QR và địa chỉ truy cập');
  ok(C.ios.join()==='4,4'&&C.and.join()==='4,4'&&!C.ids,'  Trang iPhone, Android: đủ 4 bước + 4 ảnh');
  ok(C.same,'  Phần Hướng dẫn sử dụng không còn lặp lại mục Giới thiệu, Cài đặt trên iPhone, Cài đặt trên Android');
  ok(C.ios26,'  Hướng dẫn iPhone có thao tác cho iOS 26 (nút ⋯ → Chia sẻ)');
  ok(C.next.join('|')==='Tiếp: Cài đặt trên iPhone|Tiếp: Cài đặt trên Android'.replace('Tiếp: C','Tiếp: 1. C').replace('|Tiếp: C','|Tiếp: 2. C'),'  Cuối trang có nút “Tiếp: …” sang trang sau — '+C.next.join(' / '));

  // ===== 2. Trượt ngang giữa các trang =====
  let S=await st();
  ok(S.i===0&&S.tab==='Giới thiệu'&&S.sel==='true,false,false'&&S.dot===0&&S.x===0,'Mở ra ở trang Giới thiệu');
  const box=await pg.locator('#appShareTrack').boundingBox();
  const cdp=await ctx.newCDPSession(pg);
  const swipe=async(from,to)=>{const y=box.y+box.height*0.45,x0=box.x+box.width*from,x1=box.x+box.width*to;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y}]});
    for(let k=1;k<=10;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*k/10,y}]});await pg.waitForTimeout(16);}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(900);};
  await swipe(.85,.15);
  S=await st();
  ok(S.i===1&&S.tab==='iPhone'&&S.sel==='false,true,false'&&S.dot===1&&S.x===1&&S.ind==='translateX(100%)','Vuốt sang trái: sang trang iPhone, tab và chấm đổi theo, viên chỉ dưới tab trượt theo');
  await swipe(.85,.15);
  S=await st();
  ok(S.i===2&&S.tab==='Android'&&S.x===2,'  Vuốt tiếp: sang trang Android');
  await swipe(.85,.15);
  ok((await st()).i===2,'  Ở trang cuối vuốt tiếp: đứng yên');
  await swipe(.15,.85);
  ok((await st()).i===1,'  Vuốt sang phải: quay lại trang iPhone');
  // bấm tab, nút Tiếp, phím mũi tên
  await pg.click('#appShareTab0');await pg.waitForTimeout(900);
  ok((await st()).i===0&&(await st()).x===0,'Bấm tab Giới thiệu: trượt về trang 1');
  await ev(()=>document.querySelector('#appSharePage0 .as-next').click());await pg.waitForTimeout(900);
  ok((await st()).i===1,'  Bấm “Tiếp: 1. Cài đặt trên iPhone”: sang trang iPhone');
  await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(900);
  ok((await st()).i===2,'  Phím → : sang trang Android');
  await pg.keyboard.press('ArrowLeft');await pg.waitForTimeout(900);
  ok((await st()).i===1,'  Phím ← : về trang iPhone');
  // trang dài cuộn dọc bên trong, không cuộn trang phía sau
  const V=await ev(()=>{const p=document.getElementById('appSharePage1');p.scrollTop=400;return {can:p.scrollHeight>p.clientHeight,top:p.scrollTop,win:scrollY};});
  ok(V.can&&V.top>0&&V.win===0,'  Nội dung dài cuộn dọc ngay trong trang của popup');

  // ===== 3. Chia sẻ đường dẫn, cài đặt trực tiếp =====
  await ev(()=>appShareGo(0,true));await pg.waitForTimeout(200);
  await ctx.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
  await ev(()=>{window.__copied=null;window.copyText=t=>{window.__copied=t;return Promise.resolve(true);};});
  await pg.click('#appShareCopy');await pg.waitForTimeout(150);
  const CP=await ev(()=>({c:window.__copied,m:document.getElementById('appShareMsg').textContent}));
  ok(CP.c==='https://tranduchai8891-bot.github.io/tinhanphat/'&&CP.m.startsWith('Đã sao chép đường dẫn'),'Nút “Sao chép đường dẫn”: chép địa chỉ chính thức (mở từ file) — '+CP.c);
  // nút cài đặt ngay khi trình duyệt cho phép (Chrome/Edge)
  ok(await ev(()=>document.getElementById('appShareInstall').hidden),'Trang Android: chưa hiện “Cài đặt ngay” khi trình duyệt chưa cho cài trực tiếp');
  await ev(()=>{const e=new Event('beforeinstallprompt');window.__prompted=0;e.prompt=()=>{window.__prompted++;};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e);});
  ok(!(await ev(()=>document.getElementById('appShareInstall').hidden)),'  Trình duyệt cho cài trực tiếp: hiện nút “Cài đặt ngay”');
  await ev(()=>appShareGo(2,true));await pg.waitForTimeout(200);
  await pg.click('#appShareInstall .modal-btn');await pg.waitForTimeout(200);
  ok((await ev(()=>window.__prompted))===1&&(await ev(()=>document.getElementById('appShareInstall').textContent)).includes('Đã cài ứng dụng'),'  Bấm “Cài đặt ngay”: mở hộp thoại cài của trình duyệt, cài xong báo đã cài');

  // ===== 4. Bỏ qua / Không hiện lại =====
  await pg.click('#appShareSkip');await pg.waitForTimeout(200);
  ok(!(await open())&&!(await ev(()=>document.body.classList.contains('no-scroll'))),'Bấm “Bỏ qua”: đóng popup, trả lại cuộn trang');
  ok((await ev(()=>localStorage.getItem('prison_share_hide')))===null,'  (không chọn “Không hiện lại” thì không ghi nhớ gì)');
  await ev(()=>localStorage.setItem('prison_pc_ad_seen','1'));   // đã xem giới thiệu bản máy tính (thứ tự hai popup: xem gioi-thieu-ban-may-tinh.js)
  await pg.reload();await pg.waitForFunction(()=>document.getElementById('appShareOverlay').style.display==='flex',null,{timeout:7000});
  ok(true,'Mở lại ứng dụng: popup lại hiện sau intro');
  await pg.waitForTimeout(600);
  await pg.click('.as-hide');await pg.click('#appShareSkip');
  ok((await ev(()=>localStorage.getItem('prison_share_hide')))==='1','Đánh dấu “Không hiện lại khi mở ứng dụng” rồi Bỏ qua: ghi nhớ trên máy');
  await pg.reload();await pg.waitForTimeout(2600);
  ok(!(await open()),'  Mở lại ứng dụng: không hiện popup nữa');
  // mở lại từ chân trang
  const FB=await ev(()=>[...document.querySelectorAll('.footer .footer-guide-btn')].map(b=>b.textContent.trim()));
  ok(FB[1]==='Chia sẻ ứng dụng','Chân trang có nút “Chia sẻ ứng dụng” ngay sau Hướng dẫn sử dụng');
  await ev(()=>document.getElementById('appShareFooterBtn').click());await pg.waitForTimeout(400);
  ok(await open()&&await ev(()=>document.getElementById('appShareHide').checked)&&(await st()).i===0,'  Bấm nút: mở popup ở trang đầu, ô “Không hiện lại” đang được chọn');
  await pg.click('.as-hide');
  ok((await ev(()=>localStorage.getItem('prison_share_hide')))===null,'  Bỏ chọn: lần sau mở ứng dụng lại hiện popup');
  await pg.keyboard.press('Escape');await pg.waitForTimeout(150);
  ok(!(await open()),'Phím Esc đóng popup');
  await ev(()=>openAppShare());await pg.waitForTimeout(300);
  await pg.mouse.click(195,8);await pg.waitForTimeout(150);
  ok(!(await open()),'Bấm ra ngoài popup: đóng');
  // Hướng dẫn sử dụng có lối sang popup (cách cài đặt)
  await ev(()=>{closeAppShare();openGuide();});await pg.waitForTimeout(300);
  const GL=await ev(()=>{const l=document.querySelector('#guideOverlay .guide-share-link');return {t:l?l.textContent.trim():'',head:document.querySelector('#guideOverlay .result-header').textContent.trim()};});
  ok(GL.head==='📖 Hướng dẫn sử dụng'&&GL.t.startsWith('Cách cài đặt ứng dụng trên iPhone, Android: xem Chia sẻ ứng dụng'),'Hướng dẫn sử dụng: có dòng chỉ sang “Chia sẻ ứng dụng” để xem cách cài đặt');
  await ev(()=>document.querySelector('#guideOverlay .guide-share-link').click());await pg.waitForTimeout(400);
  ok(await open()&&!(await ev(()=>getComputedStyle(document.getElementById('guideOverlay')).display!=='none')),'  Bấm vào: đóng Hướng dẫn, mở popup Chia sẻ ứng dụng');
  await ev(()=>closeAppShare());
  // trang tự kiểm tra (#kiemthu): không hiện popup
  await pg.goto(file+'#kiemthu');await pg.waitForTimeout(2600);
  ok(!(await open()),'Trang tự kiểm tra (#kiemthu): không hiện popup');

  // ===== 5. Màn hình nhỏ (iPhone SE) và chế độ giảm chuyển động =====
  const ctx2=await b.newContext({viewport:{width:320,height:568},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',reducedMotion:'reduce'});
  const pg2=await ctx2.newPage();await pg2.route(/^https?:\/\//,r=>r.abort());pg2.on('pageerror',e=>errs.push(e.message));
  await pg2.goto(file);await pg2.waitForFunction(()=>document.getElementById('appShareOverlay').style.display==='flex',null,{timeout:7000});
  const SM=await pg2.evaluate(()=>{const box=document.querySelector('#appShareOverlay .as-box').getBoundingClientRect(),sk=document.getElementById('appShareSkip').getBoundingClientRect(),
      tr=document.getElementById('appShareTrack').getBoundingClientRect();
    return {fit:box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&sk.bottom<=innerHeight,track:tr.height,anim:getComputedStyle(document.querySelector('.as-box')).animationName};});
  ok(SM.fit&&SM.track>200,'Màn hình 320×568: popup và nút Bỏ qua vừa màn hình, vùng nội dung cao '+Math.round(SM.track)+'px');
  await pg2.evaluate(()=>appShareGo(2));
  ok(SM.anim==='none'&&(await pg2.evaluate(()=>appShareIdx))===2,'  Giảm chuyển động: không chạy hiệu ứng, chuyển trang ngay');
  console.log('Lỗi JS:',errs.length?errs:'không');
  await b.close();
})();
