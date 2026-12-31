// Header mừng Tết Đinh Mùi 2027: bật, đổi lời chúc và tự tắt đúng ngày; không đổi chiều cao; dòng thông báo chạy.
const {chromium}=require('playwright'),path=require('path');
const url='file://'+path.resolve(process.argv[2]);
const res=[];const check=(n,c,x)=>{res.push([!!c,n]);console.log((c?'PASS':'FAIL')+' '+n+(c||x===undefined?'':'\n   '+JSON.stringify(x)));};
const XUAN='Mừng xuân Đinh Mùi 2027', TET='Chúc mừng năm mới Đinh Mùi 2027', CU='Tra cứu thời gian chấp hành và điều kiện giảm án';
(async()=>{
  const b=await chromium.launch();const errs=[],net=[];
  const open=async(now,w=390,h=844,o={})=>{
    const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:!o.pc,hasTouch:!o.pc,timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',reducedMotion:o.giam?'reduce':'no-preference'});
    const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text()))errs.push(m.text());});
    await pg.route(/^https?:\/\//,r=>{net.push(r.request().url());r.abort();});
    await pg.clock.setFixedTime(new Date(now));
    await pg.addInitScript(()=>{localStorage.setItem('prison_share_hide','1');localStorage.setItem('prison_pc_ad_seen','1');});
    await pg.goto(url);await pg.waitForTimeout(250);return pg;
  };
  const xem=pg=>pg.evaluate(()=>{const H=document.getElementById('appHeader'),s=document.getElementById('headerSub'),r=document.createRange();r.selectNodeContents(s);
    const a=H.getBoundingClientRect(),t=r.getBoundingClientRect(),hien=q=>[...document.querySelectorAll(q)].filter(e=>e.getClientRects().length).length;
    return {chu:s.textContent,hoa:hien('.tet-l,.tet-r'),nhanh:hien('.tet-wl,.tet-wr'),roi:hien('.tet-roi'),cao:Math.round(a.height*2)/2,rong:a.width,lot:t.left>=a.left&&t.right<=a.right&&t.bottom<=a.bottom,nen:getComputedStyle(H).backgroundImage};});

  // ===== 1. Đúng ngày =====
  for(const [ngay,chu] of [['2026-12-31T15:00:00',XUAN],['2027-02-05T23:59:00',XUAN],['2027-02-06T00:01:00',TET],['2027-02-15T23:59:00',TET],['2027-02-16T00:01:00',CU],['2028-01-26T08:00:00',CU]]){
    const pg=await open(ngay+'+07:00'),r=await xem(pg),on=chu!==CU;
    check(ngay.replace('T',' ')+': "'+chu+'"'+(on?', có hoa':', header cũ'),r.chu===chu&&(r.hoa===2)===on&&(r.roi>0)===on,r);
    if(chu===CU)check('  Nền header trở về như cũ',r.nen.includes('rgb(138, 28, 28)'),r.nen);
    await pg.context().close();
  }
  // Để ứng dụng mở qua đêm
  let pg=await open('2027-02-05T23:58:00+07:00');
  const qua=async t=>{await pg.clock.setFixedTime(new Date(t));await pg.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));return (await xem(pg));};
  check('Mở qua đêm giao thừa: lời chúc tự đổi',(await qua('2027-02-06T00:00:30+07:00')).chu===TET);
  const sau=await qua('2027-02-16T00:00:30+07:00');check('Mở qua đêm mùng 10: tự về header cũ',sau.chu===CU&&sau.hoa===0,sau);
  await pg.context().close();

  // ===== 2. Các cỡ màn hình: chiều cao không đổi, chữ không tràn, nhánh ngang chỉ khi header rộng =====
  for(const [w,h,pc] of [[320,568],[360,740],[375,667],[390,844],[430,932],[667,375],[844,390],[820,1180],[1000,700,1],[1366,768,1]]){
    const a=await open('2027-02-07T08:00:00+07:00',w,h,{pc}),x=await xem(a);await a.context().close();
    const c=await open('2027-03-01T08:00:00+07:00',w,h,{pc}),y=await xem(c);await c.context().close();
    check(w+'×'+h+': chiều cao như header cũ, lời chúc nằm gọn, nhánh hoa dài chỉ hiện khi đủ rộng',Math.abs(x.cao-y.cao)<=1.5&&x.lot&&(x.nhanh===2)===(x.rong>=720)&&(x.nhanh===2||x.nhanh===0),{x,y:y.cao});
  }

  // ===== 3. Không cản thao tác, trình đọc màn hình bỏ qua, giảm chuyển động =====
  pg=await open('2026-12-31T15:00:00+07:00');
  check('Hoa không chặn thao tác chạm, trình đọc màn hình bỏ qua',await pg.evaluate(()=>{const t=document.getElementById('tetDeco');return getComputedStyle(t).pointerEvents==='none'&&t.getAttribute('aria-hidden')==='true';}));
  check('Công an hiệu và tên ứng dụng giữ nguyên',await pg.evaluate(()=>document.querySelector('.header .logo-img').offsetWidth===56&&document.querySelector('.header-title').innerText.replace(/\s+/g,' ')==='Tính thời hạn chấp hành án phạt tù'));
  check('Dòng thông báo đúng nội dung',await pg.evaluate(()=>document.querySelector('.ticker-txt').textContent)==='Phần mềm đã cập nhật Bộ luật Hình sự 2026 & Bộ luật tố tụng hình sự 2026 tại Thư viện pháp luật. Mọi kết quả tra cứu chỉ mang tính tham khảo.');
  await pg.context().close();
  pg=await open('2026-12-31T15:00:00+07:00',390,844,{giam:true});const g=await xem(pg);
  check('Máy bật giảm chuyển động: hoa đứng yên, không có cánh rơi',g.hoa===2&&g.roi===0,g);
  await pg.context().close();
  check('Không tải gì từ mạng',!net.filter(u=>!/^https:\/\/static\.cloudflareinsights\.com\/beacon/.test(u)).length,net);
  console.log('Lỗi JS: '+(errs.length?errs.join(' | '):'không'));
  await b.close();const f=res.filter(r=>!r[0]).length;console.log(res.length-f+'/'+res.length+' đạt');process.exit(f||errs.length?1:0);
})().catch(e=>{console.log('FAIL dừng giữa chừng: '+e.message);process.exit(1);});
