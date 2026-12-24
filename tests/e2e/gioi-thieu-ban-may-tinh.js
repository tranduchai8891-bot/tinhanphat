// Kiểm tra v110: popup giới thiệu bản dùng trên máy tính (hiện một lần, không chồng popup Chia sẻ ứng dụng)
// và dải giới thiệu cuối trang Tính án.
const path=require('path');
const {chromium}=require('playwright');
const file='file://'+path.resolve(process.argv[2]);
(async()=>{
  const b=await chromium.launch();
  const errs=[], ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  const mo=async(o,init)=>{const ctx=await b.newContext({timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',...o});const pg=await ctx.newPage();
    pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
    await pg.route(/^https?:\/\//,r=>r.abort());if(init)await pg.addInitScript(init);await pg.goto(file);return pg;};
  const hien=pg=>pg.evaluate(()=>['appShareOverlay','pcAdOverlay'].filter(i=>document.getElementById(i).style.display==='flex').join());
  const cho=(pg,id)=>pg.waitForFunction(i=>document.getElementById(i).style.display==='flex',id,{timeout:7000}).then(()=>true,()=>false);
  const st=pg=>pg.evaluate(()=>{const t=document.getElementById('pcAdTrack');return {i:pcAdIdx,cap:document.getElementById('pcAdCap').textContent,dot:[...document.querySelectorAll('#pcAdDots i')].findIndex(d=>d.classList.contains('on')),x:Math.round(t.scrollLeft/t.clientWidth*100)/100,auto:!!pcAdTimer};});

  // ===== 1. Thứ tự hiện: mỗi lần mở một popup =====
  const pg=await mo({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  ok(await cho(pg,'appShareOverlay')&&(await hien(pg))==='appShareOverlay','Máy mới, lần mở đầu: chỉ hiện “Chia sẻ ứng dụng”');
  await pg.evaluate(()=>closeAppShare());await pg.waitForTimeout(700);
  ok((await hien(pg))==='','  Đóng popup đó: không bật tiếp popup thứ hai');
  await pg.reload();
  ok(await cho(pg,'pcAdOverlay')&&(await hien(pg))==='pcAdOverlay','Lần mở thứ hai: chỉ hiện giới thiệu bản máy tính');
  await pg.waitForTimeout(700);

  // ===== 2. Nội dung =====
  const N=await pg.evaluate(()=>{const o=document.getElementById('pcAdOverlay'),box=o.querySelector('.pc-box'),r=box.getBoundingClientRect(),c=o.querySelector('.pc-call'),im=[...o.querySelectorAll('.pc-track img')];
    return {tieude:document.getElementById('pcAdTitle').textContent,txt:document.getElementById('pcAdText').textContent,tel:c.getAttribute('href'),telT:c.textContent.trim(),hot:document.querySelector('.footer-hotline').getAttribute('href'),
      n:im.length,load:im.every(x=>x.complete&&x.naturalWidth===1120&&x.naturalHeight===700&&x.src.startsWith('data:image/webp;base64,')),alt:im.every(x=>x.alt.startsWith('Bản máy tính')),
      motDong:(h=>Math.round(h.getBoundingClientRect().height/parseFloat(getComputedStyle(h).lineHeight)))(document.getElementById('pcAdTitle'))===1,dlg:box.getAttribute('role')==='dialog'&&box.getAttribute('aria-modal')==='true',fit:r.top>=0&&r.bottom<=innerHeight&&box.scrollHeight<=box.clientHeight+1,lock:document.body.classList.contains('no-scroll'),
      ov:box.scrollWidth-box.clientWidth};});
  ok(N.tieude==='Phiên bản offline trên máy tính'&&N.motDong,'Tiêu đề nằm trọn một dòng: '+N.tieude);
  ok(N.txt==='Ứng dụng “Tính án phạt” đã có phiên bản dùng offline trên máy tính nội bộ. Liên hệ nhà phát triển để được cung cấp sử dụng.','Đúng nội dung: '+N.txt);
  ok(N.tel==='tel:0818178999'&&N.tel===N.hot&&N.telT==='Liên hệ nhà phát triển0818.178.999','  Nút liên hệ gọi đúng số Hotline ở chân trang');
  ok(N.n===4&&N.load&&N.alt,'  4 ảnh chụp nhúng sẵn, đều hiện được khi không có mạng, có mô tả');
  ok(N.dlg&&N.fit&&N.lock&&N.ov<=0,'  Popup vừa màn hình điện thoại, không phải cuộn, khóa cuộn trang phía sau');

  // ===== 3. Chuyển ảnh =====
  let S=await st(pg);
  ok(S.auto&&S.i===0&&S.cap==='Tính án phạt','Mở ra ở ảnh đầu, ảnh tự chuyển');
  await pg.waitForFunction(()=>pcAdIdx===1,null,{timeout:6000}).catch(()=>{});await pg.waitForTimeout(700);
  S=await st(pg);ok(S.i===1&&S.x===1&&S.cap==='Hồ sơ đội'&&S.dot===1,'  Sau 4 giây tự sang ảnh 2, tên ảnh và chấm đổi theo');
  await pg.click('.pc-ar[aria-label="Ảnh tiếp theo"]');await pg.waitForTimeout(800);
  S=await st(pg);ok(S.i===2&&S.x===2&&!S.auto&&S.cap==='Tổng quan đội','  Bấm mũi tên: sang ảnh 3 và thôi tự chuyển');
  await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(800);
  S=await st(pg);ok(S.i===3&&S.x===3&&S.cap==='Đề nghị xét giảm','  Phím →: sang ảnh 4');
  await pg.click('.pc-ar[aria-label="Ảnh tiếp theo"]');await pg.waitForTimeout(1000);
  S=await st(pg);ok(S.i===0&&S.x===0,'  Hết ảnh 4 quay lại ảnh 1');
  const bx=await pg.locator('#pcAdTrack').boundingBox(),cdp=await pg.context().newCDPSession(pg),y=bx.y+bx.height/2;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bx.x+bx.width*.85,y}]});
  for(let k=1;k<=10;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:bx.x+bx.width*(.85-.07*k),y}]});await pg.waitForTimeout(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(1100);
  S=await st(pg);ok(S.i===1&&S.x===1&&S.dot===1,'  Vuốt ngang: sang ảnh kế tiếp, tên ảnh và chấm đổi theo');

  // ===== 4. Đóng, không tự hiện lại, mở lại từ dải giới thiệu =====
  await pg.click('.pc-close');await pg.waitForTimeout(200);
  ok((await hien(pg))===''&&!(await st(pg)).auto&&!(await pg.evaluate(()=>document.body.classList.contains('no-scroll'))),'Bấm Đóng: đóng popup, dừng tự chuyển ảnh, trả lại cuộn trang');
  await pg.reload();
  ok(await cho(pg,'appShareOverlay')&&(await hien(pg))==='appShareOverlay','Lần mở thứ ba: không tự hiện nữa, “Chia sẻ ứng dụng” hiện như cũ');
  await pg.evaluate(()=>closeAppShare());
  const D=await pg.evaluate(()=>{const e=document.getElementById('pcBanner'),f=document.querySelector('.footer'),i=document.getElementById('pcBannerImg'),r=e.getBoundingClientRect();
    return {t:e.textContent.replace(/\s+/g,' ').trim(),truoc:e.nextElementSibling===f,anh:i.naturalWidth===1120,trong:r.left>=0&&r.right<=innerWidth,
      motDong:(b=>Math.round(b.getBoundingClientRect().height/parseFloat(getComputedStyle(b).lineHeight)))(e.querySelector('b'))===1};});
  ok(D.t==='Phiên bản offline trên máy tínhXem hình ảnh và liên hệ nhà phát triển'&&D.truoc&&D.anh&&D.trong&&D.motDong,'Dải giới thiệu nằm ngay trên chân trang, có ảnh nhỏ, tên nằm trọn một dòng');
  await pg.locator('#pcBanner').scrollIntoViewIfNeeded();await pg.evaluate(()=>document.getElementById('pcBanner').click());await pg.waitForTimeout(500);
  ok((await hien(pg))==='pcAdOverlay','  Bấm vào: mở lại popup giới thiệu');
  await pg.keyboard.press('Escape');await pg.waitForTimeout(150);
  ok((await hien(pg))==='','  Phím Esc đóng popup');
  await pg.evaluate(()=>openPcAd());await pg.waitForTimeout(300);await pg.mouse.click(195,6);await pg.waitForTimeout(150);
  ok((await hien(pg))==='','  Bấm ra ngoài: đóng popup');

  // ===== 5. Máy đã tắt popup Chia sẻ ứng dụng; các cỡ màn hình =====
  for(const [ten,o] of [['điện thoại nhỏ 320×568',{viewport:{width:320,height:568},hasTouch:true,isMobile:true}],['điện thoại nằm ngang 844×390',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}],
    ['máy tính bảng 820×1180',{viewport:{width:820,height:1180}}],['máy tính 1366×768',{viewport:{width:1366,height:768}}]]){
    const p=await mo(o,()=>{localStorage.setItem('prison_share_hide','1');});
    const co=await cho(p,'pcAdOverlay');await p.waitForTimeout(700);
    const R=await p.evaluate(()=>{const q=document.querySelector('.pc-box'),r=q.getBoundingClientRect(),c=document.querySelector('.pc-close').getBoundingClientRect(),h=document.getElementById('pcAdTitle');
      return {vua:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&c.bottom<=r.bottom,du:q.scrollHeight-q.clientHeight,dong:Math.round(h.getBoundingClientRect().height/parseFloat(getComputedStyle(h).lineHeight))};});
    ok(co&&(await hien(p))==='pcAdOverlay'&&R.vua&&R.du<=1&&R.dong<=(o.viewport.width>=760&&o.viewport.width<1040?2:1),'Đã tắt “Chia sẻ ứng dụng”, '+ten+': hiện giới thiệu ngay lần mở đầu, đủ nút trong một màn hình'+(R.du>1?' (dư '+R.du+'px)':''));
    await p.context().close();
  }
  // iPhone có tai thỏ, vạch gạt Home: lề dưới nút Đóng bằng lề hai bên, không cộng thêm phần chừa của vạch Home
  {
    const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage(),d=await c.newCDPSession(p);
    p.on('pageerror',e=>errs.push(e.message));
    await d.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}});
    await p.addInitScript(()=>{localStorage.setItem('prison_share_hide','1');});await p.route(/^https?:\/\//,r=>r.abort());await p.goto(file);
    await cho(p,'pcAdOverlay');await p.waitForTimeout(700);
    const R=await p.evaluate(()=>{const e=document.createElement('div');e.style.cssText='position:fixed;height:env(safe-area-inset-bottom)';document.body.appendChild(e);const sa=e.offsetHeight;e.remove();
      const q=document.querySelector('.pc-box').getBoundingClientRect(),c=document.querySelector('.pc-close').getBoundingClientRect();
      return {sa,duoi:Math.round(q.bottom-c.bottom),ben:Math.round(q.right-c.right),nut:document.querySelectorAll('.pc-box [aria-label="Đóng"],.pc-box .pc-x').length};});
    ok(R.sa===34&&R.duoi===R.ben&&R.duoi===20,'iPhone có vạch gạt Home: dưới nút Đóng cách '+R.duoi+'px, bằng lề hai bên');
    ok(R.nut===0,'  Không còn dấu × ở góc trên, chỉ còn nút Đóng');
    await c.close();
  }
  const g=await mo({viewport:{width:390,height:844},reducedMotion:'reduce'},()=>{localStorage.setItem('prison_share_hide','1');});
  await cho(g,'pcAdOverlay');await g.waitForTimeout(300);S=await st(g);
  await g.evaluate(()=>pcAdStep(1));
  ok(!S.auto&&(await st(g)).x===1,'Giảm chuyển động: ảnh không tự chạy, bấm là chuyển ngay');
  await g.evaluate(()=>{localStorage.removeItem('prison_pc_ad_seen');location.hash='kiemthu';});await g.reload();await g.waitForTimeout(2400);
  ok((await hien(g))==='','Trang tự kiểm tra (#kiemthu): không hiện popup');
  console.log('Lỗi JS:',errs.length?errs:'không');
  await b.close();
})();
