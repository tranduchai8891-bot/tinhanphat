// Danh sách đề nghị xét giảm: KHÔNG được chọn người đã hết án, hoặc hết án trước/đúng ngày xét của đợt
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const SP=require('os').tmpdir()+'/';
const file='file://'+path.resolve(process.argv[2]);
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',acceptDownloads:true});
  const pg=await ctx.newPage();
  await pg.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{try{localStorage.setItem('prison_share_hide','1');localStorage.setItem('prison_pc_ad_seen','1')}catch(e){}},{once:true});});
  await pg.clock.setFixedTime(new Date('2026-12-22T09:00:00+07:00'));
  await pg.route(/^https?:\/\//,r=>r.abort());
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('dialog '+d.message());d.dismiss();});
  const ev=(f,...a)=>pg.evaluate(f,...a);
  const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  await pg.goto(file);await pg.waitForTimeout(1300);
  await ev(()=>{window.print=()=>{window.dispatchEvent(new Event('beforeprint'));window.__printHTML=document.getElementById('printArea').innerHTML;};});
  // Hồ sơ dựng sẵn: [tên, ngày bắt, mức án (năm), kỳ giảm (tháng), ngày đến trại]
  await ev(()=>{
    const mk=(name,arrest,y,rem,arrival)=>({name,arrestDate:arrest,sentence:y+' năm',preDet:'0 ngày',remission:rem?rem+' tháng':'0 ngày',release:'',served:'',remaining:'',m25:'',m33:'',m50:'',refDate:'22/12/2026',calcMode:'qlpn',saved:'x',
      data:{arrestText:arrest,sY:y+' năm',sM:'',sD:'',pdY:'',pdM:'',pdD:'',remissions:rem?[{years:0,months:rem}]:[],picked:null,arrival,penalty:'',minor:false,k8on:false,grades:{},reviewDates:{}}});
    persistProfiles([
      mk('Đã Hết Án','12/08/2020',6,0,'20/08/2020'),       // hết án 12/08/2026
      mk('Hết Trước Ngày Xét','10/01/2024',3,0,'01/06/2024'), // 10/01/2027
      mk('Hết Đúng Ngày Xét','15/03/2023',4,0,'01/06/2023'),  // 15/03/2027
      mk('Hết Sau Một Ngày','16/03/2023',4,0,'01/06/2023'),   // 16/03/2027
      mk('Còn Dài','20/02/2023',6,0,'08/08/2023')]);          // 20/02/2029
  });
  await ev(()=>goNav('team'));await pg.waitForTimeout(200);
  const T=await ev(()=>document.querySelector('#teamBody .tp-round').innerText);
  ok(/2 người đủ điều kiện/.test(T),'Tổng quan: chỉ đếm 2 người đủ điều kiện (không tính 3 người hết án trước/đúng ngày xét)');
  await ev(()=>goNav('review'));await pg.waitForTimeout(700);
  const R=()=>ev(()=>({rows:[...document.querySelectorAll('.rv-row')].map(r=>r.querySelector('.rv-name').textContent+(r.querySelector('input').checked?' ✓':'')),
    out:[...document.querySelectorAll('.rv-out-row')].map(r=>r.querySelector('.rv-name').textContent+': '+r.querySelector('.rv-info').textContent),outInput:document.querySelectorAll('.rv-out input').length,
    near:[...document.querySelectorAll('.rv-note.near')].map(n=>n.closest('.rv-row').querySelector('.rv-name').textContent+': '+n.textContent),
    chips:[...document.querySelectorAll('.rv-chip')].map(c=>c.textContent).join(' | '),count:document.getElementById('reviewCount').textContent}));
  let r=await R();
  ok(r.rows.join()==='Còn Dài ✓,Hết Sau Một Ngày ✓','Chọn sẵn đúng 2 người còn chấp hành án vào ngày xét: '+r.rows.join(', '));
  ok(r.out.length===3&&r.out.some(x=>x==='Đã Hết Án: Đã hết án ngày 12/08/2026.')&&r.out.some(x=>x==='Hết Trước Ngày Xét: Hết án ngày 10/01/2027, trước ngày xét 15/03/2027.')
    &&r.out.some(x=>x==='Hết Đúng Ngày Xét: Hết án ngày 15/03/2027, đúng ngày xét 15/03/2027.'),'3 người còn lại nằm ở nhóm "Không đưa vào danh sách", có lý do');
  ok(r.outInput===0,'  Nhóm này không có ô chọn');
  ok(r.near.join()==='Hết Sau Một Ngày: Hết án ngày 16/03/2027, chỉ 1 ngày sau ngày xét.','  Người hết án ngay sau ngày xét: vẫn được xét, có dòng nhắc');
  ok(r.chips==='Tất cả · 5 | Đủ điều kiện · 2 | Chưa đủ · 0 | Hết án · 3'&&r.count.includes('Đã chọn 2 người'),'Bộ lọc và số đã chọn: '+r.chips);
  // Cố tình ghi chọn người đã hết án (vd còn lại từ phiên trước) -> vẫn bị loại
  await ev(()=>{const rd=currentRound();loadProfiles().forEach(p=>{rvSel[rd.key][profKey(p)]=true;});renderReview();});
  r=await R();
  ok(r.count.includes('Đã chọn 2 người')&&(await ev(()=>reviewSelected().rows.map(x=>x.p.name).sort().join()))==='Còn Dài,Hết Sau Một Ngày','Ép chọn người đã hết án: vẫn bị loại khỏi danh sách');
  const [dl]=await Promise.all([pg.waitForEvent('download'),ev(()=>exportReviewExcel())]);
  const x=SP+'review-hetan.xlsx';await dl.saveAs(x);const sx=fs.readFileSync(x).toString('utf8');
  ok(sx.includes('Còn Dài')&&!sx.includes('Đã Hết Án')&&!sx.includes('Hết Trước Ngày Xét')&&!sx.includes('Hết Đúng Ngày Xét'),'Xuất Excel: không có người đã hết án');
  await ev(()=>{printReview();confirmPrintInfo();});await pg.waitForTimeout(200);
  const P=await ev(()=>window.__printHTML||'');
  ok(P.includes('Còn Dài')&&P.includes('Tổng số: 2 phạm nhân')&&!P.includes('Đã Hết Án'),'In danh sách: 2 người, không có người đã hết án');
  await pg.keyboard.press('Shift');
  // Đợt sau: người hết án 16/03/2027 cũng bị loại
  await pg.click('.rv-seg-btn:nth-child(2)');r=await R();
  ok(r.rows.join()==='Còn Dài ✓'&&r.out.length===4,'Đợt 2/9/2027: người hết án 16/03/2027 cũng bị loại');
  // Lọc "Hết án"
  await pg.click('.rv-chip:nth-child(4)');r=await R();
  ok(r.rows.length===0&&r.out.length===4,'Lọc "Hết án": chỉ hiện nhóm đã hết án');
  await pg.click('.rv-chip:nth-child(1)');
  // Sửa ngày xét sớm hơn ngày hết án -> người đó được xét lại
  await ev(()=>{rvRoundKey=null;const rd=reviewRounds()[0];setReviewOverride(rd.def,new Date(2027,2,10));renderReview();});r=await R();
  ok(r.rows.some(n=>n.startsWith('Hết Đúng Ngày Xét')),'Sửa ngày xét về 10/03/2027: người hết án 15/03/2027 trở lại diện xét');
  console.log('Lỗi JS:',errs.length?errs.join(' | '):'không');
  await b.close();
  process.exit(errs.length?1:0);
})();
