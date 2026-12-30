// Thư viện pháp luật: văn bản nhúng đúng bản gốc trong src/luat, tra cứu, đọc, ghim, sao chép, nhãn hiệu lực.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),http=require('http');
// Phát qua máy chủ tại chỗ: Chromium đôi khi làm mất localStorage khi tải lại trang file://
const trang=fs.readFileSync(path.resolve(process.argv[2]));let url;
const LUAT=path.join(__dirname,'../../src/luat');
const res=[];const check=(n,c,x)=>{res.push([!!c,n]);console.log((c?'PASS':'FAIL')+' '+n+(c||x===undefined?'':'\n   '+JSON.stringify(x)));};
(async()=>{
  const may=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(trang);});
  await new Promise(k=>may.listen(0,'127.0.0.1',k));url='http://127.0.0.1:'+may.address().port+'/';
  const b=await chromium.launch();const errs=[],net=[];
  const open=async(w,h,o={})=>{
    const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<900,hasTouch:w<900,timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',serviceWorkers:'block'});
    const pg=await ctx.newPage();pg.setDefaultTimeout(8000);
    pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|404/.test(m.text()))errs.push(m.text());});
    await pg.route(u=>/^https?:/.test(u.href)&&!u.href.startsWith(url),r=>{net.push(r.request().url());r.abort();});
    if(o.now)await pg.clock.setFixedTime(new Date(o.now));
    await pg.addInitScript(cu=>{localStorage.setItem('prison_share_hide','1');localStorage.setItem('prison_pc_ad_seen','1');
      if(cu)delete window.DecompressionStream;
      window.__chep=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__chep.push(t);}}});},!!o.cu);
    await pg.goto(url);await pg.waitForTimeout(o.now?300:2600);
    return pg;
  };
  let pg=await open(390,844);
  const ev=(f,...a)=>pg.evaluate(f,...a), txt=s=>ev(q=>{const e=document.querySelector(q);return e?e.textContent.trim():null;},s);
  const see=s=>ev(q=>{const e=document.querySelector(q);return !!e&&e.getClientRects().length>0;},s);
  const go=async q=>{await pg.fill('#libQ',q);await pg.waitForTimeout(260);};
  const rows=()=>ev(()=>[...document.querySelectorAll('#libList .lib-row')].map(r=>r.dataset.k));

  // ===== 1. Mở từ trang Tính án; hai nút cũ đã gộp vào thư viện =====
  check('Chưa mở thư viện thì chưa giải nén văn bản',await ev(()=>Object.keys(libData).length===0));
  await pg.click('.btn-annex[onclick="openLib()"]');await pg.waitForFunction(()=>Object.keys(libData).length===3);await pg.waitForTimeout(300);
  check('Mở được từ nút ở trang Tính án',await see('#lib'));
  check('Trang đầu có 4 văn bản',JSON.stringify(await ev(()=>[...document.querySelectorAll('.lib-card b')].map(x=>x.textContent)))==='["Bộ luật Hình sự 2026","Bộ luật Tố tụng hình sự 2026","Nghị định 170, Mục 4","Phụ lục điều kiện xét giảm"]');
  check('Không còn popup Phụ lục, Nghị định riêng',await ev(()=>!document.getElementById('annexOverlay')&&!document.getElementById('decreeOverlay')&&typeof window.openAnnex==='undefined'));
  check('Trang nền bị khóa cuộn khi mở thư viện',await ev(()=>document.body.classList.contains('no-scroll')));
  check('Đầu popup chỉ có một nút đóng',await ev(()=>[...document.querySelectorAll('.lib-h button')].filter(x=>x.offsetParent).length===1));

  // ===== 2. Văn bản nhúng đúng từng chữ với src/luat; số điều liên tục =====
  for(const [id,f,a,z] of [['blhs','blhs-2026',1,417],['bltths','bltths-2026',1,527],['nd170','nd170-muc4',21,29]]){
    const goc=fs.readFileSync(path.join(LUAT,f+'.txt'),'utf8');
    check(f+': văn bản nhúng trùng bản gốc',await ev(i=>libText(i),id)===goc);
    check(f+': bộ giải nén dự phòng cho máy cũ ra đúng bản gốc',await ev(i=>{const s=atob(document.getElementById('luat-'+i).textContent.trim());return new TextDecoder().decode(inflateRaw(Uint8Array.from(s,c=>c.charCodeAt(0))));},id)===goc);
    check(f+': đủ Điều '+a+' đến '+z+', điều nào cũng có tên và nội dung',await ev(([i,a,z])=>{const A=libData[i].arts;return A.length===z-a+1&&A.every((x,k)=>x.n===a+k&&x.t&&x.p.length&&x.cap.length);},[id,a,z]));
    check(f+': mọi điều đều nằm trong mục lục',await ev(i=>{const n=[];libData[i].heads.forEach(h=>h.arts.forEach(x=>n.push(x.n)));return n.length===libData[i].arts.length&&n.every((x,k)=>!k||x===n[k-1]+1);},id));
    // Nội dung hiện ra khi đọc phải đủ chữ như bản gốc
    check(f+': màn hình đọc hiện đủ chữ của mọi điều',await ev(i=>{const g=s=>s.replace(/\s+/g,' ').trim();let sai=[];
      libData[i].arts.forEach(x=>{libRd={id:i,n:x.n};libMark='';libRenderArt();const B=document.getElementById('libArt');
        const t=g(B.querySelector('h3').textContent)+'|'+[...B.querySelectorAll('.lib-tools~p:not(.lib-note)')].map(p=>g(p.textContent)).join('|');
        if(t!==g('Điều '+x.n+'. '+x.t)+'|'+x.p.map(g).join('|'))sai.push(x.n);});libRd=null;libRenderArt();return sai;},id).then(s=>s.length===0));
  }
  check('Điều 66 BLHS: Giảm mức hình phạt đã tuyên',await ev(()=>libData.blhs.arts[65].t)==='Giảm mức hình phạt đã tuyên');
  check('Điều 414 BLHS ghi ngày hiệu lực 01/3/2027',await ev(()=>/01 tháng 3 năm 2027/.test(libData.blhs.arts[413].p[0])));

  // ===== 3. Mục lục trên điện thoại =====
  await pg.click('.lib-card >> nth=0');
  check('Bộ luật Hình sự có 25 chương',await ev(()=>document.querySelectorAll('.lib-ch').length)===25);
  check('Chương gập sẵn, bấm mới hiện điều',(await ev(()=>document.querySelectorAll('.lib-ch.open').length))===0);
  await pg.click('.lib-chb >> nth=8');
  check('Mở Chương IX thấy Điều 63 đến 71',(await rows()).slice(0,9).join()==='blhs-63,blhs-64,blhs-65,blhs-66,blhs-67,blhs-68,blhs-69,blhs-70,blhs-71',await rows());
  await pg.click('[data-k="blhs-66"]');
  check('Bấm Điều 66 là đọc được, tiêu đề và danh mục đúng',await txt('#libTitle')==='Điều 66'&&/^Điều 66\. Giảm mức hình phạt đã tuyên$/.test(await txt('#libArt h3'))&&!await see('#libList'));
  await pg.click('#libNext');check('Điều sau',await txt('#libTitle')==='Điều 67');
  await pg.click('#libPrev');await pg.click('#libPrev');check('Điều trước',await txt('#libTitle')==='Điều 65');
  const top0=await ev(()=>libListTop['blhs|']);
  await pg.click('#libBackBtn');
  check('Quay lại: danh mục giữ chương đang mở và chỗ đang xem',await see('#libList')&&await ev(()=>document.querySelectorAll('.lib-ch.open').length)===1&&await ev(()=>document.getElementById('libList').scrollTop)===top0);
  await pg.click('#libBackBtn');check('Quay lại lần nữa về trang đầu thư viện',await txt('#libTitle')==='Thư viện pháp luật'&&!await see('#libBackBtn'));
  await ev(()=>openLib('blhs',1));check('Điều đầu tiên không có nút Điều trước',await ev(()=>document.getElementById('libPrev').style.visibility==='hidden'));
  await ev(()=>openLib('blhs',417));check('Điều cuối không có nút Điều sau',await ev(()=>document.getElementById('libNext').style.visibility==='hidden'));

  // ===== 4. Tìm kiếm =====
  await ev(()=>openLib());
  await go('66');check('Gõ "66" ra Điều 66 của hai bộ luật',(await rows()).join()==='blhs-66,bltths-66',await rows());
  await go('Điều 66 hình sự');check('Gõ "Điều 66 hình sự" ra đúng một điều',(await rows()).join()==='blhs-66',await rows());
  await go('d 134 tố tụng');check('Gõ "d 134 tố tụng" ra Điều 134 BLTTHS',(await rows()).join()==='bltths-134',await rows());
  await go('điều 25');check('Gõ "điều 25" có cả Nghị định 170',(await rows()).join()==='blhs-25,bltths-25,nd170-25',await rows());
  await go('điều 900');check('Số điều không có thì báo không thấy',/^Không thấy/.test(await txt('.lib-count')));
  await go('tha tù trước thời hạn');const co=await rows();await go('tha tu truoc thoi han');const dau=(await rows())[0];
  const tim=q=>ev(q=>libSearch(q,null).map(r=>r.id+'-'+r.a.n),q), khong=await tim('tha tu truoc thoi han');
  check('Gõ không dấu ra đủ kết quả như gõ có dấu',co.length>3&&co[0]==='blhs-69'&&dau==='blhs-69'&&co.every(k=>khong.includes(k)),{co,khong});
  await go('THA TÙ TRƯỚC THỜI HẠN');check('Không phân biệt chữ hoa, chữ thường',JSON.stringify(await rows())===JSON.stringify(co));
  await go('giet nguoi');check('"giet nguoi" ra tội giết người trước tiên',await ev(()=>/^Tội giết người/.test(document.querySelector('.lib-row span').textContent)),await txt('.lib-row'));
  check('Tô đúng chữ có dấu khi gõ không dấu',await txt('.lib-row mark')==='giết người');
  // Đối chiếu kết quả "đúng cụm từ" với cách đếm độc lập trên tệp gốc
  const dem=(f,q)=>{let n=0,cur='';const xong=()=>{if(cur&&new RegExp('(^|[^\\p{L}\\d])'+q,'iu').test(cur))n++;};fs.readFileSync(path.join(LUAT,f+'.txt'),'utf8').split('\n').forEach(l=>{if(/^@ /.test(l)){xong();cur=l.replace(/^@ \d+\|/,'');}else if(cur&&!/^[!#]/.test(l))cur+='\n'+l;});xong();return n;};
  for(const q of ['phạt cải tạo không giam giữ','người bào chữa','tù chung thân']){
    const n=await ev(q=>libSearch(q,null).filter(r=>r.s>=50).length,q), m=dem('blhs-2026',q)+dem('bltths-2026',q)+dem('nd170-muc4',q);
    check('"'+q+'": đủ '+m+' điều có đúng cụm từ',n===m&&m>0,{n,m});}
  await go('<img src=x onerror=alert(1)>');check('Chuỗi lạ không thành mã HTML',await ev(()=>!document.querySelector('#libList img')));
  await go('người bị kết án');check('Kết quả nhiều thì hiện dần 40 điều',(await rows()).length===40&&await see('.lib-wide'));
  await pg.click('.lib-wide');check('Bấm "Xem thêm" hiện thêm',(await rows()).length>40);
  await go('người bào chữa');await pg.click('.lib-row >> nth=2');
  check('Mở từ kết quả tìm: từ khóa được tô và nằm trong tầm nhìn',await ev(()=>{const m=document.querySelector('#libArt mark'),b=document.getElementById('libArt').getBoundingClientRect(),r=m&&m.getBoundingClientRect();return !!m&&r.top>=b.top&&r.bottom<=b.bottom;}));
  await pg.click('#libBackBtn');check('Quay lại vẫn còn từ khóa và danh sách kết quả',await ev(()=>document.getElementById('libQ').value)==='người bào chữa'&&(await rows()).length===40);
  await pg.click('#libClr');check('Xóa từ khóa về trang đầu',await see('.lib-cards'));

  // ===== 5. Ghim, sao chép, cỡ chữ, phụ lục =====
  await ev(()=>openLib('blhs',66));await pg.click('#libPinBtn');
  check('Ghim được',await txt('#libPinBtn')==='Đã ghim');
  await pg.click('#libCopyBtn');
  const chep=await ev(()=>window.__chep[0]);
  check('Sao chép kèm tên điều, số hiệu, ngày hiệu lực',/^Điều 66\. Giảm mức hình phạt đã tuyên\n1\. /.test(chep)&&/\(Bộ luật Hình sự số 36\/2026\/QH16, hiệu lực từ 01\/3\/2027\)$/.test(chep),chep&&chep.slice(-90));
  const fs0=await ev(()=>getComputedStyle(document.querySelector('#libArt .k')).fontSize);await pg.click('.lib-fs button >> nth=1');
  check('Phóng to chữ',parseFloat(await ev(()=>getComputedStyle(document.querySelector('#libArt .k')).fontSize))>parseFloat(fs0));
  await pg.reload();await pg.waitForTimeout(2600);await ev(()=>openLib());await pg.waitForFunction(()=>document.querySelector('[data-k="blhs-66"]'));
  check('Mở lại ứng dụng: điều đã ghim và cỡ chữ còn nguyên',await ev(()=>document.getElementById('lib').dataset.fs)==='2');
  await pg.click('[data-k="blhs-66"]');await pg.click('#libPinBtn');await pg.click('#libBackBtn');
  check('Bỏ ghim thì hết ở trang đầu',!(await rows()).length);
  await pg.click('.lib-card >> nth=3');
  check('Phụ lục hiện đủ nội dung cũ',await ev(()=>{const a=document.getElementById('libArt').textContent.replace(/\s+/g,' '),c=document.getElementById('annexContent').textContent.replace(/\s+/g,' ');return c.length>2000&&a.includes(c.trim());}));
  await pg.click('#libBackBtn');check('Từ phụ lục quay về trang đầu',await see('.lib-cards'));
  await pg.click('.lib-close');check('Đóng thư viện, trang nền cuộn lại được',!await see('#lib')&&await ev(()=>!document.body.classList.contains('no-scroll')));

  // ===== 6. Không tràn khung ở các cỡ màn hình =====
  for(const [w,h] of [[320,568],[360,740],[430,932],[844,390],[820,1180]]){
    await pg.setViewportSize({width:w,height:h});const loi=[];
    for(const m of ["openLib()","openLib('bltths')","openLib('bltths',111)","openLib('blhs',355)","openLib();libOpenDoc('phuluc')"]){
      await ev(c=>{(0,eval)(c);document.getElementById('lib').style.animation='none';},m);await pg.waitForTimeout(60);
      const t=await ev(()=>{const L=document.getElementById('lib').getBoundingClientRect(),o=[];if(L.right>innerWidth||L.bottom>innerHeight||L.top<0)o.push('khung');
        document.querySelectorAll('#lib *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>L.right+1||r.left<L.left-1))o.push(e.className||e.tagName);});return o.slice(0,3);});
      if(t.length)loi.push([m,t]);}
    check('Không tràn khung ở '+w+'×'+h,!loi.length,loi);await ev(()=>closeLib());
  }
  await pg.context().close();

  // ===== 7. Nhãn hiệu lực theo ngày xem =====
  const nhan=()=>ev(()=>[['blhs'],['bltths'],['bltths',111],['bltths',112],['bltths',117],['bltths',118],['bltths',134],['nd170']].map(a=>libStatus(...a).txt).join(' | '));
  const D='Đang có hiệu lực',M='Hiệu lực từ 01/3/2027',N='Hiệu lực từ 01/01/2028';
  for(const [now,mong] of [['2026-12-02T12:00:00+07:00',[M,M,M,'Hiệu lực từ 03/12/2026','Hiệu lực từ 03/12/2026',M,N,D]],['2026-12-30T12:00:00+07:00',[M,M,M,D,D,M,N,D]],['2027-02-28T23:59:00+07:00',[M,M,M,D,D,M,N,D]],['2027-03-01T00:01:00+07:00',[D,D,D,D,D,D,N,D]],['2028-01-01T00:01:00+07:00',[D,D,D,D,D,D,D,D]]]){
    pg=await open(390,844,{now});const r=await nhan();check('Nhãn hiệu lực ngày '+now.slice(0,10),r===mong.join(' | '),r);
    await ev(()=>{openLib('bltths',111);});await pg.waitForFunction(()=>libData.bltths&&document.querySelector('#libArt h3'));
    const co=await see('#libArt .lib-note');check('Ghi chú điểm đ khoản 3 Điều 111 ngày '+now.slice(0,10),co===(now<'2027-03'));
    await pg.context().close();}

  // ===== 8. Máy cũ chưa có DecompressionStream =====
  pg=await open(390,844,{cu:true});await ev(()=>openLib('bltths',527));await pg.waitForFunction(()=>document.querySelector('#libArt h3'));
  check('Máy cũ vẫn đọc được',await ev(()=>typeof DecompressionStream)==='undefined'&&/^Điều 527\. Quy định chi tiết$/.test(await txt('#libArt h3')));
  await pg.context().close();

  // ===== 9. Máy tính: hai khung =====
  pg=await open(1366,768);
  await pg.click('.side-ft button[onclick="openLib()"]');await pg.waitForFunction(()=>Object.keys(libData).length===3);
  check('Máy tính: mở từ menu trái, con trỏ ở ô tìm',await ev(()=>document.activeElement.id)==='libQ');
  await pg.click('.lib-card >> nth=0');await pg.click('.lib-chb >> nth=0');await pg.click('.lib-chb >> nth=8');await pg.click('[data-k="blhs-66"]');
  check('Danh mục và nội dung cùng hiện, dòng đang đọc được tô',await see('#libList')&&await see('#libArt h3')&&await ev(()=>[...document.querySelectorAll('.lib-row.on')].map(r=>r.dataset.k).join())==='blhs-66');
  check('Chọn điều không làm gập các chương đang mở',await ev(()=>document.querySelectorAll('.lib-ch.open').length)===2);
  await ev(()=>{for(let i=0;i<6;i++)libStep(1);});
  check('Bấm Điều sau sang chương khác thì chương đó mở ra và dòng nằm trong tầm nhìn',await ev(()=>{const r=document.querySelector('.lib-row.on'),b=document.getElementById('libList').getBoundingClientRect(),q=r&&r.getBoundingClientRect();return !!r&&r.dataset.k==='blhs-72'&&q.top>=b.top&&q.bottom<=b.bottom;}));
  await pg.keyboard.press('Escape');check('Phím Esc: về trang đầu, nội dung đang đọc vẫn còn',await see('.lib-cards')&&await txt('#libArt h3 span')==='Điều 72.');
  await pg.keyboard.press('Escape');check('Esc lần nữa: đóng thư viện',!await see('#lib'));
  await pg.context().close();
  check('Không gửi gì ra mạng',!net.filter(u=>!/^https:\/\/static\.cloudflareinsights\.com\/beacon/.test(u)).length,net);
  console.log('Lỗi JS: '+(errs.length?errs.join(' | '):'không'));
  await b.close();const f=res.filter(r=>!r[0]).length;console.log(res.length-f+'/'+res.length+' đạt');process.exit(f||errs.length?1:0);
})().catch(e=>{console.log('FAIL dừng giữa chừng: '+e.message);process.exit(1);});
