// Kiểm tra báo lỗi tại ô nhập và chân trang (nút Chia sẻ dữ liệu thay cho nút Chữ lớn)
const path=require('path');
const {chromium}=require('playwright');
const file='file://'+path.resolve(process.argv[2]);
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true,timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN'});
  const pg=await ctx.newPage();
  await pg.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{try{localStorage.setItem('prison_share_hide','1');localStorage.setItem('prison_pc_ad_seen','1')}catch(e){}},{once:true});});   // không hiện popup Chia sẻ ứng dụng khi kiểm thử (ghi lúc DOMContentLoaded: ghi sớm hơn dễ đè dữ liệu trang trước vừa lưu khi tải lại)
  await pg.clock.setFixedTime(new Date('2026-10-30T09:00:00+07:00'));
  await pg.route(/^https?:\/\//,r=>r.abort());
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
  const ev=(f,...a)=>pg.evaluate(f,...a);
  const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  await pg.goto(file);await pg.waitForTimeout(1300);
  const st=()=>ev(()=>({errs:[...document.querySelectorAll('.field-err')].map(e=>e.textContent),inv:[...document.querySelectorAll('.invalid')].map(e=>e.id),
    modal:document.getElementById('modalOverlay').classList.contains('show'),warn:getComputedStyle(document.getElementById('quarterWarn')).display!=='none'}));
  // 1. Thiếu ngày bắt
  await ev(()=>calculate());
  let s=await st();
  ok(s.errs.join()==='Nhập đủ ngày/tháng/năm, ví dụ 01/12/2025.'&&s.inv.join()==='arrestDateText'&&!s.modal&&!s.warn,'Thiếu ngày bắt: báo ngay dưới ô (viền đỏ), không bật popup');
  await pg.click('#arrestDateText');await pg.keyboard.type('0903');
  s=await st();
  ok(!s.errs.length&&!s.inv.length,'Gõ vào ô: hết báo lỗi');
  await pg.keyboard.type('1984');
  // 2. Thiếu mức án
  await ev(()=>{document.activeElement.blur();calculate();});
  s=await st();
  ok(s.errs.join()==='Nhập mức án (năm, tháng hoặc ngày).'&&s.inv.join()==='sY,sM,sD','Thiếu mức án: viền đỏ cả 3 ô năm/tháng/ngày');
  // 3. Ngày giả định trống
  await ev(()=>{document.getElementById('sY').value='6 năm';setRefMode('custom');calculate();});
  s=await st();
  ok(s.errs.join()==='Nhập ngày giả định, ví dụ 17/06/2026.'&&s.inv.join()==='refDate'&&!s.inv.includes('sY'),'Thiếu ngày giả định: báo tại ô ngày giả định, lỗi cũ tự xóa');
  await ev(()=>{setRefMode('today');calculate();});
  s=await st();
  ok(s.modal&&!s.errs.length,'Đủ thông tin: ra kết quả, không còn báo lỗi');
  await ev(()=>closeModal());
  // 4. Chân trang: nút "Chia sẻ dữ liệu" thay cho nút "Chữ lớn"
  const foot=await ev(()=>[...document.querySelectorAll('.footer .footer-guide-btn')].map(b=>b.textContent.trim()));
  ok(foot.join(' | ')==='Hướng dẫn sử dụng | Chia sẻ ứng dụng | Bảo mật | Chia sẻ dữ liệu','Chân trang: '+foot.join(' | ')+' (không còn nút Chữ lớn)');
  // Chân trang phương án F (chờ thanh điều hướng trượt về chỗ sau khi rời ô nhập)
  await ev(()=>window.scrollTo(0,document.body.scrollHeight));await pg.waitForTimeout(200);
  await pg.click('.footer-version');await pg.waitForTimeout(450);   // chạm ra ngoài ô nhập: hết chế độ đang gõ, thanh điều hướng hiện lại
  const FT=await ev(()=>{window.scrollTo(0,document.body.scrollHeight);
    const f=document.querySelector('.footer'),r=f.getBoundingClientRect(),nav=document.getElementById('bottomNav').getBoundingClientRect(),app=document.querySelector('.app').getBoundingClientRect(),
      c=document.querySelector('.footer-copy').getBoundingClientRect();
    return {heads:[...f.querySelectorAll('.ff-h')].map(x=>x.textContent).join('|'),ver:f.querySelector('.footer-version').textContent,
      law:[...f.querySelectorAll('.ff-law-list li')].map(x=>x.textContent),lawLeft:[...f.querySelectorAll('.ff-law-list li')].every(x=>getComputedStyle(x).textAlign==='left'),
      lawX:[...new Set([...f.querySelectorAll('.ff-law-list li')].map(x=>Math.round(x.getBoundingClientRect().left)))].length,
      note:f.querySelector('.footer-note').textContent,noteC:getComputedStyle(f.querySelector('.footer-note')).textAlign,
      hot:f.querySelector('.footer-hotline').getAttribute('href'),logo:(f.querySelector('.ff-logo').src||'').startsWith('data:image/png'),
      full:Math.round(r.left)===Math.round(app.left)&&Math.round(r.right)===Math.round(app.right),toBottom:Math.abs(r.bottom-innerHeight)<=1&&Math.round(scrollY+innerHeight)===document.documentElement.scrollHeight,
      gap:Math.round(nav.top-c.bottom),dark:getComputedStyle(f).backgroundImage.includes('gradient')};});
  ok(FT.heads==='Tiện ích|Dữ liệu'&&FT.dark&&FT.full&&FT.logo,'Chân trang kiểu dải tối liền mạch: tràn hết bề ngang, có logo, 2 cột Tiện ích / Dữ liệu');
  ok(FT.ver==='Phiên bản 2.11.0. Cập nhật 31/12/2026.','  Phiên bản: '+FT.ver);
  ok(FT.law.join('|')==='Điều 134 Bộ luật Tố tụng hình sự 2015|Nghị quyết 03/2024/NQ-HĐTP|Điều 123 Luật Tư pháp người chưa thành niên|Nghị định 170/2026/NĐ-CP (hiệu lực 01/7/2026)',
     '  Căn cứ áp dụng: Điều 134 BLTTHS 2015 đứng đầu, đủ 4 căn cứ');
  ok(FT.lawLeft&&FT.lawX===1,'  Mỗi căn cứ một dòng, thẳng hàng theo lề trái');
  ok(FT.note==='Chỉ mang tính tham khảo. Cần đối chiếu quyết định của cơ quan có thẩm quyền.'&&FT.noteC==='center','  Dòng lưu ý căn giữa');
  ok(FT.hot==='tel:0818178999','  Hotline bấm là gọi');
  ok(FT.toBottom&&FT.gap>=8&&FT.gap<=24,'  Dải tối chạy sát đáy trang, nội dung kết thúc ngay trên thanh điều hướng (cách '+FT.gap+'px, không thừa khoảng trống)');
  ok(!(await ev(()=>!!document.querySelector('#profilesOverlay [onclick="openShareOpt()"]'))),'Popup Hồ sơ đội phạm nhân không có nút Chia sẻ dữ liệu (đã ở chân trang)');
  await ev(()=>goNav('profiles'));
  ok(await ev(()=>getComputedStyle(document.getElementById('profileEmpty')).display!=='none'&&getComputedStyle(document.getElementById('profileBtns')).display==='none'&&!loadProfiles().length),
    '  Máy chưa có hồ sơ: popup Hồ sơ báo "Chưa có hồ sơ nào", có nút nhập từ Excel');
  await ev(()=>closeProfiles());
  await pg.click('#shareFooterBtn');
  const opts=await ev(()=>({show:document.getElementById('shareOptOverlay').style.display==='flex',t:[...document.querySelectorAll('#shareOptOverlay .exp-opt-t')].map(x=>x.textContent)}));
  ok(opts.show&&opts.t.join(',')==='Xuất dữ liệu,Nhập dữ liệu,Nhập danh sách từ Excel,Tải file Excel mẫu','Bấm nút ở chân trang: mở popup Chia sẻ dữ liệu ngay cả khi chưa có hồ sơ ('+opts.t.join(', ')+')');
  await ev(()=>closeShareOpt());
  // Máy đã từng bật chữ lớn ở bản trước: nay hiển thị cỡ thường
  await ev(()=>localStorage.setItem('prison_big_text','1'));await pg.reload();await pg.waitForTimeout(1300);
  ok(!(await ev(()=>document.documentElement.classList.contains('big'))),'Máy đã từng bật chữ lớn: nay hiển thị cỡ thường');
  // Đang khóa PIN: bấm Chia sẻ dữ liệu thì hỏi mã PIN trước, đúng mã mới mở popup
  await ev(async()=>{await enablePin('246810');await lockNow();});
  await pg.click('#shareFooterBtn');await pg.waitForTimeout(200);
  const lk=await ev(()=>({pin:getComputedStyle(document.getElementById('pinOverlay')).display!=='none',share:document.getElementById('shareOptOverlay').style.display==='flex'}));
  ok(lk.pin&&!lk.share,'Đang khóa PIN: bấm Chia sẻ dữ liệu thì hỏi mã PIN trước');
  await ev(async()=>{document.getElementById('pinA').value='246810';await confirmPin();});await pg.waitForTimeout(400);
  ok(await ev(()=>document.getElementById('shareOptOverlay').style.display==='flex'),'  Nhập đúng mã PIN: mở popup Chia sẻ dữ liệu');
  await ev(()=>closeShareOpt());
  const lay=await ev(()=>{const s=(i,v)=>document.getElementById(i).value=v;s('arrestDateText','09/03/1984');s('sY','6 năm');s('sM','6 tháng');s('sD','20 ngày');
    escapes=[{from:'13/11/1985',to:'29/03/1986'}];escOwner=null;k7PickShown=true;calculate();
    document.querySelector('#modalOverlay .modal-box').getAnimations().forEach(x=>x.finish());
    const box=document.querySelector('#modalOverlay .modal-box').getBoundingClientRect();
    const r={docW:document.documentElement.scrollWidth,vw:innerWidth,boxOk:box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight};
    closeModal();openEscape();
    const a=document.getElementById('escF0').getBoundingClientRect(),t=document.getElementById('escT0').getBoundingClientRect();
    r.side=Math.abs(t.top-a.top)<2&&t.left>a.right-1;closeEscape();
    goNav('team');document.querySelector('#teamOverlay .modal-box').getAnimations().forEach(x=>x.finish());   // đo bố cục sau hiệu ứng mở trang
    const tb=document.querySelector('#teamOverlay .modal-box').getBoundingClientRect(),nav=document.getElementById('bottomNav').getBoundingClientRect();
    r.teamOk=tb.bottom<=nav.top+1&&nav.right<=innerWidth+1;closeTeam();
    const f=document.querySelector('.footer').getBoundingClientRect();r.footOk=f.right<=innerWidth+1&&f.left>=-1;
    return r;});
  ok(lay.docW===lay.vw&&lay.boxOk&&lay.footOk,'Màn hình 360px: không tràn ngang, popup kết quả và chân trang vừa màn hình');
  ok(lay.side,'  Ô Từ ngày / Đến ngày nằm ngang hàng');
  ok(lay.teamOk,'  Trang Tổng quan không bị thanh điều hướng che');
  await ev(()=>{const f=document.querySelector('.footer');f.scrollIntoView({block:'end'});});await pg.waitForTimeout(200);
  await pg.screenshot({path:require('os').tmpdir()+'/chan-trang.png'});
  console.log('Lỗi JS:',errs.length?errs:'không');
  await b.close();
})();
