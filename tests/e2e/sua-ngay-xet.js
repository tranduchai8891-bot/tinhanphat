// Trang "Đề nghị xét giảm": bấm vào đợt = chọn đợt; GIỮ 2 GIÂY = mở popup sửa ngày xét của đợt đó.
// Ngày xét đã đổi được dùng ở mọi chỗ tính đợt xét; tự kiểm tra (#kiemthu) vẫn chạy với ngày mặc định.
const path=require('path');
const {chromium}=require('playwright');
const file='file://'+path.resolve(process.argv[2]);
(async()=>{
  const b=await chromium.launch();
  const errs=[];
  const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  const open=async(time)=>{
    const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN'});
    const pg=await ctx.newPage();
    await pg.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{try{localStorage.setItem('prison_share_hide','1');localStorage.setItem('prison_pc_ad_seen','1')}catch(e){}},{once:true});});   // không hiện popup Chia sẻ ứng dụng khi kiểm thử (ghi lúc DOMContentLoaded: ghi sớm hơn dễ đè dữ liệu trang trước vừa lưu khi tải lại)
    await pg.clock.setFixedTime(new Date(time));
    await pg.route(/^https?:\/\//,r=>r.abort());
    pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
    await pg.goto(file);await pg.waitForTimeout(1300);
    return pg;
  };
  const pg=await open('2026-12-19T09:00:00+07:00');
  const ev=(f,...a)=>pg.evaluate(f,...a);
  const popupOpen=()=>ev(()=>document.getElementById('rvDateOverlay').style.display==='flex');
  const seg=()=>ev(()=>[...document.querySelectorAll('.rv-seg-btn')].map(x=>({t:x.textContent,on:x.classList.contains('on')})));
  const hold=async(i,ms,page)=>{
    const p=page||pg;
    const bx=await p.locator('.rv-seg-btn').nth(i).boundingBox();
    await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);await p.mouse.down();
    await p.waitForTimeout(ms);await p.mouse.up();await p.waitForTimeout(150);
  };
  const save=async v=>{await ev(v=>{document.getElementById('rvDateInput').value=v;},v);await pg.click('#rvDateOverlay .modal-btn.close');await pg.waitForTimeout(150);};
  const err=()=>ev(()=>{const e=document.querySelector('#rvDateField .field-err');return e?e.textContent:'';});
  const tagOf=name=>ev(n=>{const r=[...document.querySelectorAll('.rv-row')].find(x=>x.querySelector('.rv-name').textContent===n);
    return r?{tag:r.querySelector('.rv-tag').textContent,on:r.querySelector('input').checked}:null;},name);

  // Hồ sơ mẫu: bắt 18/07/2025, án 6 năm -> mốc 1/3 đạt 18/07/2027 (sau 15/07, trước 20/07/2027); đến trại 01/08/2025
  await ev(()=>{
    window.showWarn=()=>{};
    const s=(i,v)=>document.getElementById(i).value=v;
    s('prisonerName','PN Mau');s('arrestDateText','18/07/2025');s('sY','6 năm');s('sM','');s('sD','');s('pdY','');s('pdM','');s('pdD','');
    remissions=[{years:0,months:0}];k7PickShown=true;pickedReduction=null;escapes=[];
    renderRemissions();setRefMode('today');calculate();
    openRemissionPage();
    const el=document.getElementById('rmArrival');el.value='01/08/2025';el.dispatchEvent(new Event('input',{bubbles:true}));
    closeRemissionPage();saveProfileFromHistory(shownHistoryIdx);
    if(typeof closeSecurity==='function')closeSecurity();
    closeModal();
  });
  ok((await ev(()=>refreshProfiles().length))===1,'Tạo 1 hồ sơ mẫu (mốc 1/3 đạt 18/07/2027)');

  // 1. Trang Đề nghị xét giảm: 3 đợt với ngày xét mặc định, có dòng hướng dẫn giữ 1 giây
  await ev(()=>goNav('review'));
  let S=await seg();
  ok(S.length===3&&S[0].t.includes('xét 15/03/2027')&&S[1].t.includes('2/9/2027')&&S[1].t.includes('xét 15/07/2027')&&S[2].t.includes('xét 15/12/2027'),'3 đợt sắp tới, ngày xét mặc định: '+S.map(x=>x.t).join(' | '));
  ok((await ev(()=>document.querySelector('.rv-seg-hint').textContent))==='Giữ 1 giây vào một đợt để sửa ngày xét.','Có dòng hướng dẫn “Giữ 1 giây vào một đợt để sửa ngày xét.”');

  // 2. Bấm thường: chỉ chọn đợt, không mở popup
  await pg.locator('.rv-seg-btn').nth(1).click();await pg.waitForTimeout(150);
  S=await seg();
  ok(S[1].on&&!S[0].on&&!(await popupOpen()),'Bấm thường vào đợt 2/9/2027: chọn đợt, không mở popup');
  let T=await tagOf('PN Mau');
  ok(T&&T.tag!=='Đủ điều kiện'&&!T.on,'Ngày xét 15/07/2027: hồ sơ mẫu chưa đủ điều kiện ('+(T&&T.tag)+')');

  // 3. Giữ nửa giây rồi thả: không mở popup
  await hold(1,500);
  ok(!(await popupOpen())&&(await seg())[1].on,'Giữ nửa giây rồi thả: không mở popup');
  // Kéo tay khi đang giữ: hủy thao tác giữ
  {const bx=await pg.locator('.rv-seg-btn').nth(1).boundingBox();
   await pg.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);await pg.mouse.down();await pg.waitForTimeout(300);
   ok(await ev(()=>document.querySelectorAll('.rv-seg-btn')[1].classList.contains('holding')),'Đang giữ: nút có vệt chạy (class holding)');
   await pg.mouse.move(bx.x+bx.width/2+30,bx.y+bx.height/2+30);await pg.waitForTimeout(1200);await pg.mouse.up();await pg.waitForTimeout(150);
   ok(!(await popupOpen()),'Giữ rồi kéo tay ra: không mở popup');}

  // 4. Giữ 1 giây trên đợt chưa chọn: mở popup, không đổi đợt đang chọn
  await hold(2,1200);
  ok(await popupOpen(),'Giữ 1 giây vào đợt Tết 2028: mở popup sửa ngày xét');
  ok((await ev(()=>document.getElementById('rvDateTitle').textContent))==='Ngày xét đợt Tết Nguyên Đán 2028'&&(await ev(()=>document.getElementById('rvDateInput').value))==='15/12/2027','  Tiêu đề “Ngày xét đợt Tết Nguyên Đán 2028”, ô Ngày xét điền sẵn 15/12/2027');
  ok((await seg())[1].on,'  Đợt đang chọn vẫn là 2/9/2027 (thao tác giữ không tính là bấm chọn)');
  // Ô nhập giống ô ngày bắt
  const css=await ev(()=>{const g=id=>{const c=getComputedStyle(document.getElementById(id));return [c.fontSize,c.fontWeight,c.height,c.borderTopWidth,c.borderTopColor,c.borderRadius,c.paddingLeft].join(',');};
    const l=id=>{const c=getComputedStyle(document.querySelector('label[for="'+id+'"]')||document.getElementById(id).closest('.field').querySelector('label'));return [c.fontSize,c.fontWeight,c.color].join(',');};
    return {a:g('arrestDateText'),r:g('rvDateInput'),la:l('arrestDateText'),lr:l('rvDateInput'),
      btns:[...document.querySelectorAll('#rvDateOverlay .modal-btn')].map(x=>x.textContent),ph:document.getElementById('rvDateInput').placeholder,
      clear:!!document.querySelector('#rvDateOverlay .input-clearable .input-clear-btn')};});
  ok(css.a===css.r&&css.la===css.lr&&css.ph==='ngày/tháng/năm'&&css.clear,'  Ô “Ngày xét” cùng kiểu ô ngày bắt (chữ, cao, viền, bo góc, nhãn, nút ✕): '+css.r);
  ok(css.btns.join('|')==='Hủy|Lưu','  Hai nút: Hủy, Lưu');
  await pg.screenshot({path:require('os').tmpdir()+'/sua-ngay-xet-popup.png'});

  // 5. Hủy: không đổi gì; Escape cũng đóng
  await ev(()=>{document.getElementById('rvDateInput').value='20/12/2027';});
  await pg.click('#rvDateOverlay .modal-btn.ghost');await pg.waitForTimeout(150);
  ok(!(await popupOpen())&&(await seg())[2].t.includes('xét 15/12/2027')&&(await ev(()=>localStorage.getItem('prison_review_dates')))===null,'Hủy: đóng popup, giữ nguyên ngày xét');
  await hold(2,1200);await pg.keyboard.press('Escape');await pg.waitForTimeout(150);
  ok(!(await popupOpen()),'Phím Esc đóng popup');

  // 6. Kiểm tra ngày nhập
  await hold(1,1200);
  ok((await ev(()=>document.getElementById('rvDateInput').value))==='15/07/2027','Giữ 1 giây vào đợt 2/9/2027: điền sẵn 15/07/2027');
  await save('31/04/2027');
  ok((await popupOpen())&&(await err()).includes('ngày có thật'),'Ngày không có thật (31/04/2027): báo lỗi tại ô, không lưu');
  await save('01/11/2027');
  let e1=await err();
  ok((await popupOpen())&&e1==='Ngày xét đợt 2/9/2027 phải trong khoảng 01/06/2027 – 31/10/2027.','Ngoài các tháng của đợt: '+e1);
  ok(await ev(()=>document.getElementById('rvDateInput').classList.contains('invalid')),'  Ô nhập viền đỏ như ô ngày bắt khi lỗi');
  await pg.fill('#rvDateInput','20/07/2027');
  ok((await err())==='','  Gõ lại: dòng lỗi tự mất');

  // 7. Lưu ngày hợp lệ (nhập năm tắt 27 -> 2027)
  await pg.fill('#rvDateInput','');await pg.type('#rvDateInput','200727');
  await pg.click('#rvDateOverlay .modal-btn.close');await pg.waitForTimeout(200);
  S=await seg();
  ok(!(await popupOpen())&&S[1].t.includes('xét 20/07/2027')&&S[1].on,'Lưu 20/07/2027 (gõ 200727): popup đóng, đợt 2/9/2027 hiện “xét 20/07/2027” và đang được chọn');
  ok((await ev(()=>localStorage.getItem('prison_review_dates')))==='{"2027-07-15":"2027-07-20"}','  Lưu trên máy: {"2027-07-15":"2027-07-20"}');
  T=await tagOf('PN Mau');
  ok(T&&T.tag==='Đủ điều kiện'&&T.on,'  Xét tính đến 20/07/2027: hồ sơ mẫu ĐỦ ĐIỀU KIỆN và được chọn sẵn ('+(T&&T.tag)+')');
  ok((await ev(()=>document.getElementById('reviewCount').textContent)).includes('đợt 2/9/2027'),'  Dòng đếm: '+await ev(()=>document.getElementById('reviewCount').textContent));

  // 8. Ngày xét hiện hành dùng cho danh sách đề nghị và các lần tính MỚI; hồ sơ, lịch sử đã lưu giữ ngày xét lúc lưu
  const calc=(name,arrest)=>ev(([n,a])=>{
    closeModal();
    const s=(i,v)=>document.getElementById(i).value=v;
    s('prisonerName',n);s('arrestDateText',a);s('sY','6 năm');s('sM','');s('sD','');s('pdY','');s('pdM','');s('pdD','');
    remissions=[{years:0,months:0}];k7PickShown=true;pickedReduction=null;escapes=[];renderRemissions();setRefMode('today');calculate();
    return document.getElementById('eligibleText').textContent;},[name,arrest]);
  const U=await ev(()=>withReviewDates(savedReviewDates,()=>({
    fe:(r=>r.name+' '+fmtDate(r.date))(findEligibleReview(new Date(2027,6,16))),
    fe2:(r=>r.name+' '+fmtDate(r.date))(findEligibleReview(new Date(2027,6,21))),
    k7:fmtDate(k7EarliestNext(new Date(2026,6,20))),
    ro:fmtDate(reviewRoundOf(new Date(2027,7,1)).date),
    up:upcomingReviews(new Date(2027,6,18),1).map(r=>r.label+' '+fmtDate(r.date)).join()})));
  ok(U.fe==='Quốc khánh 2/9 20/07/2027'&&U.fe2==='Tết Nguyên Đán 15/12/2027','Theo ngày xét hiện hành: đạt mốc 16/07/2027 → đợt 2/9 xét 20/07/2027; đạt mốc 21/07/2027 → đợt Tết');
  ok(U.k7==='20/07/2027'&&U.ro==='20/07/2027','  Khoản 7: giảm đợt 2/9/2026 → sớm nhất xét 20/07/2027');
  ok(U.up==='2/9/2027 20/07/2027','  Từ 18/07/2027 đợt sắp tới là 2/9/2027 (xét 20/07/2027)');
  await ev(()=>closeReview());
  // Tính MỚI cho phạm nhân chưa có hồ sơ (mốc 1/3 đạt 16/07/2027): dùng ngày xét đã sửa
  let et=await calc('PN Moi','16/07/2025');
  ok(et.includes('đợt Quốc khánh 2/9')&&et.includes('(ngày xét 20/07/2027)'),'Tính mới (chưa có hồ sơ): '+et);
  const hMoi=await ev(()=>JSON.stringify(loadHistory()[0]._prof.reviewDates));
  ok(hMoi==='{"2027-07-15":"2027-07-20"}','  Lịch sử ghi lại ngày xét đã dùng: '+hMoi);
  await ev(()=>{openRemissionPage();});
  const rmMoi=await ev(()=>document.getElementById('rmConclusion').textContent);
  ok(rmMoi.includes('20/07/2027')&&!rmMoi.includes('15/07/2027'),'  Trang Tra cứu giảm án theo ngày xét 20/07/2027');
  await ev(()=>{closeRemissionPage();saveProfileFromHistory(shownHistoryIdx);if(typeof closeSecurity==='function')closeSecurity();closeModal();});
  ok((await ev(()=>JSON.stringify(loadProfiles().find(p=>p.name==='PN Moi').data.reviewDates)))==='{"2027-07-15":"2027-07-20"}','  Lưu hồ sơ PN Moi: hồ sơ giữ ngày xét 20/07/2027');
  // Hồ sơ lưu TRƯỚC khi sửa (PN Mau, mốc 18/07/2027): mở lại vẫn theo ngày xét mặc định
  ok((await ev(()=>JSON.stringify(loadProfiles().find(p=>p.name==='PN Mau').data.reviewDates||{})))==='{}','Hồ sơ PN Mau lưu trước khi sửa: không bị đổi ngày xét');
  await ev(()=>{loadProfile(loadProfiles().findIndex(p=>p.name==='PN Mau'));calculate();});
  et=await ev(()=>document.getElementById('eligibleText').textContent);
  ok(et.includes('đợt Tết Nguyên Đán')&&et.includes('(ngày xét 15/12/2027)')&&!et.includes('20/07/2027'),'  Mở lại hồ sơ PN Mau, tính lại: vẫn ngày xét mặc định — '+et);
  await ev(()=>{openRemissionPage();});
  const rmMau=await ev(()=>document.getElementById('rmConclusion').textContent);
  ok(!rmMau.includes('20/07/2027'),'  Trang Tra cứu giảm án của PN Mau không dùng ngày 20/07/2027');
  await ev(()=>{closeRemissionPage();closeModal();});
  ok((await ev(()=>JSON.stringify(loadHistory()[0]._prof.reviewDates)))==='{}','  Lần tính lại PN Mau ghi lịch sử với ngày xét mặc định');
  // Lịch sử tra cứu từ trước (lần tính PN Mau đầu tiên, trước khi sửa): xem lại vẫn ngày mặc định
  await ev(()=>{const H=loadHistory();openHistoryDetail(H.length-1);});
  et=await ev(()=>document.getElementById('eligibleText').textContent);
  ok(et.includes('(ngày xét 15/12/2027)')&&!et.includes('20/07/2027'),'Xem lại lịch sử từ trước: vẫn ngày xét mặc định — '+et);
  await ev(()=>closeModal());
  // Danh sách đề nghị vẫn xét mọi hồ sơ (cả PN Mau lưu trước) theo ngày xét đã sửa
  await ev(()=>goNav('review'));await pg.waitForTimeout(500);
  await pg.locator('.rv-seg-btn').nth(1).click();await pg.waitForTimeout(150);
  T=await tagOf('PN Mau');
  ok(T&&T.tag==='Đủ điều kiện','Danh sách đề nghị đợt 2/9/2027 vẫn xét PN Mau theo ngày 20/07/2027 ('+(T&&T.tag)+')');

  // 9. Tự kiểm tra #kiemthu vẫn ĐẠT khi máy đã đổi ngày xét, và không làm mất ngày đã đổi
  const st=await ev(()=>{const r=runSelfTest();document.getElementById('selfTestOverlay').remove();return {pass:r.pass,fail:r.fail,after:withReviewDates(savedReviewDates,()=>fmtDate(findEligibleReview(new Date(2027,6,16)).date))};});
  ok(st.fail===0&&st.pass===66,'Tự kiểm tra khi đã đổi ngày xét: '+st.pass+' ĐẠT, '+st.fail+' KHÔNG ĐẠT');
  ok(st.after==='20/07/2027','  Sau tự kiểm tra vẫn giữ ngày xét đã đổi');

  // 10. Mở lại ứng dụng: vẫn giữ ngày đã đổi
  await pg.reload();await pg.waitForTimeout(1300);
  await ev(()=>goNav('review'));
  await pg.waitForTimeout(500);   // chờ popup mở xong (hiệu ứng) rồi mới giữ
  ok((await seg())[1].t.includes('xét 20/07/2027'),'Mở lại ứng dụng: đợt 2/9/2027 vẫn xét 20/07/2027');

  // 11. Đợt Tết đổi ngày xét sang tháng 1 năm sau
  await hold(2,1200);
  ok((await ev(()=>document.getElementById('rvDateNote').textContent)).includes('15/12/2027'),'Popup ghi ngày xét mặc định 15/12/2027');
  await save('10/01/2028');
  S=await seg();
  const tet=await ev(()=>withReviewDates(savedReviewDates,()=>({a:(r=>r.name+' '+fmtDate(r.date))(findEligibleReview(new Date(2028,0,5))),b:(r=>r.name+' '+fmtDate(r.date))(findEligibleReview(new Date(2028,0,11))),
    lbl:shortReviewLabel('Tết Nguyên Đán',new Date(2028,0,10))})));
  ok(S[2].t.includes('Tết Nguyên Đán 2028')&&S[2].t.includes('xét 10/01/2028'),'Đợt Tết 2028 đổi sang 10/01/2028: '+S[2].t);
  ok(tet.a==='Tết Nguyên Đán 10/01/2028'&&tet.b==='30/4 - 1/5 15/03/2028','  Đạt mốc 05/01/2028 → đợt Tết xét 10/01/2028; đạt mốc 11/01/2028 → đợt 30/4-1/5/2028');

  // 12. Để trống rồi Lưu: về ngày mặc định
  await hold(1,1200);
  ok((await ev(()=>document.getElementById('rvDateInput').value))==='20/07/2027','Mở lại popup đợt 2/9/2027: điền sẵn ngày đã đổi 20/07/2027');
  await pg.click('#rvDateOverlay .input-clear-btn');
  await pg.click('#rvDateOverlay .modal-btn.close');await pg.waitForTimeout(150);
  await hold(2,1200);await save('15/12/2027');
  S=await seg();
  ok(S[1].t.includes('xét 15/07/2027')&&S[2].t.includes('xét 15/12/2027')&&(await ev(()=>localStorage.getItem('prison_review_dates')))===null,'Để trống + Lưu, hoặc nhập lại đúng ngày mặc định: về 15/07/2027, 15/12/2027, xóa dữ liệu đã lưu');
  await pg.locator('.rv-seg-btn').nth(1).click();await pg.waitForTimeout(150);
  T=await tagOf('PN Mau');
  ok(T&&T.tag!=='Đủ điều kiện'&&!T.on,'  Chọn lại đợt 2/9/2027: hồ sơ mẫu trở lại chưa đủ điều kiện, không chọn sẵn ('+(T&&T.tag)+')');

  // Về mặc định rồi: hồ sơ, lịch sử tạo lúc đã sửa (PN Moi) vẫn giữ ngày xét 20/07/2027; tính mới dùng ngày mặc định
  await ev(()=>closeReview());
  await ev(()=>{loadProfile(loadProfiles().findIndex(p=>p.name==='PN Moi'));calculate();});
  et=await ev(()=>document.getElementById('eligibleText').textContent);
  ok(et.includes('(ngày xét 20/07/2027)'),'Đã về mặc định: mở lại hồ sơ PN Moi vẫn giữ ngày xét 20/07/2027 — '+et);
  await ev(()=>{closeModal();const H=loadHistory();openHistoryDetail(H.findIndex(h=>h.name==='PN Moi'));});
  et=await ev(()=>document.getElementById('eligibleText').textContent);
  ok(et.includes('(ngày xét 20/07/2027)'),'  Xem lại lịch sử PN Moi vẫn ngày xét 20/07/2027');
  et=await calc('PN Khac','16/07/2025');
  ok(et.includes('(ngày xét 15/12/2027)'),'  Tính mới phạm nhân khác: dùng ngày mặc định — '+et);
  await ev(()=>closeModal());
  // Xuất rồi nhập lại dữ liệu hồ sơ: giữ ngày xét của từng hồ sơ
  ok(await ev(()=>{const p=loadProfiles().find(x=>x.name==='PN Moi');return JSON.stringify(sanitizeProfile(p).data.reviewDates)==='{"2027-07-15":"2027-07-20"}'
     &&JSON.stringify(sanitizeProfile({name:'X',data:{reviewDates:{'2027-07-15':'2027-07-20','bad':'x','2027-12-15':5}}}).data.reviewDates)==='{"2027-07-15":"2027-07-20"}';}),
     'Xuất/nhập dữ liệu (sanitizeProfile) giữ ngày xét của hồ sơ, loại giá trị sai');

  // 13. Không được trước hôm nay (hôm nay 01/07/2027, đợt 2/9/2027)
  const pg2=await open('2027-07-01T09:00:00+07:00');
  await pg2.evaluate(()=>goNav('review'));
  await pg2.waitForTimeout(500);
  await hold(0,1200,pg2);
  await pg2.evaluate(()=>{document.getElementById('rvDateInput').value='20/06/2027';});
  await pg2.click('#rvDateOverlay .modal-btn.close');await pg2.waitForTimeout(150);
  const e2=await pg2.evaluate(()=>{const e=document.querySelector('#rvDateField .field-err');return e?e.textContent:'';});
  ok(e2==='Ngày xét không được trước hôm nay (01/07/2027).','Ngày xét trước hôm nay: '+e2);

  ok(!errs.length,'Không có lỗi JS'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
})();
