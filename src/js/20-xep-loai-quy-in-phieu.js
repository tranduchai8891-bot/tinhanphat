// =====================================================================================
// XẾP LOẠI QUÝ CẢ ĐỘI · DÒNG THỜI GIAN · PHIẾU IN A4
// =====================================================================================

// ----- Số liệu đầy đủ (kết quả computeSentence) của 1 hồ sơ tại ngày today — cùng cách với liveProfileValues -----
function liveProfileCompute(p,today){
  const arrest=parseVnDate(p.arrestDate);
  const sen=parseYMDText(p.sentence);
  const pd=p.preDet?parseYMDText(p.preDet):{months:0,days:0};
  const rm=p.remission?parseYMDText(p.remission):{months:0,days:0};
  if(!arrest||!sen||!pd||!rm||rm.days)return null;
  const d=p.data||{};
  const inp={name:p.name, arrestDate:arrest, sentMonths:sen.months, sD:sen.days,
             preDetMonths:pd.months, pdD:pd.days, remMonths:rm.months,
             remissionsSnapshot:(d.remissions||[]).map(r=>({months:(r.years||0)*12+(r.months||0)}))};
  const escRows=Array.isArray(d.escapes)?d.escapes:[];
  if(escRows.length){
    const er=parseEscapeRows(escRows,arrest);
    if(er.error)return null;
    if(er.list.length)inp.escapes=er.list;
  }
  const mode=resolveCalcMode(p.calcMode,
    m=>escShift(calcRelease(arrest,inp.sentMonths,inp.sD,inp.preDetMonths+inp.remMonths,inp.pdD,m),inp.escapes,m),p.release);
  return computeSentence(inp,today,mode);
}

// ===== DÒNG THỜI GIAN (theo thứ tự ngày) =====
// Các mốc có ngày được xếp theo thời gian; khấu trừ tạm giam, giảm án (không gắn ngày) đứng ngay sau ngày bắt.
function timelineHTML(res){
  const row=(dot,lbl,val)=>'<div class="tl-row"><div class="tl-dot '+dot+'"></div><div class="tl-content"><div class="lbl">'+lbl+'</div><div class="val">'+val+'</div></div></div>';
  let head=row('blue','Ngày bắt giam',fmtDate(res.arrestDate));
  if(res.preDetMonths>0||res.pdD>0)head+=row('amber','Khấu trừ tạm giam','− '+fmtDays(res.preDetMonths,res.pdD));
  (res.inp.remissionsSnapshot||[]).forEach((r,i)=>{if(r.months>0)head+=row('amber','Giảm án kỳ '+(i+1),'− '+fmtDays(r.months,0));});
  const ev=[];   // {t, o: thứ tự khi trùng ngày, h}
  (res.esc||[]).forEach(p=>ev.push({t:+p.from,o:1,h:row('red','Trốn/tạm đình chỉ lần '+p.n+': '+fmtDate(p.from)+' – '+fmtDate(p.to),'+ '+ymdText(p.dur))}));
  [['m25','1/4'],['m33','1/3'],['m50','1/2']].forEach(([k,t])=>ev.push({t:+res[k],o:2,h:row('gold','Đạt mốc '+t+' mức án',fmtDate(res[k]))}));
  if(res.today>=res.arrestDate&&res.today<res.releaseDate)
    ev.push({t:+res.today,o:3,h:row('dark','Tính đến ngày '+fmtDate(res.today),'Đã chấp hành '+fmtDaysFull(res.servedDiff))});
  ev.push({t:+res.releaseDate,o:4,h:row('green','Ngày hết án dự kiến',fmtDate(res.releaseDate))});
  ev.sort((a,b)=>(a.t-b.t)||(a.o-b.o));
  return head+ev.map(e=>e.h).join('');
}

// ===== PHIẾU TÍNH THỜI HẠN CHẤP HÀNH ÁN (A4 dọc) =====
function phieuHTML(res,name){
  const e=s=>escHtml(s==null?'':String(s));
  const one=escShift(calcOneThirdDate(res.arrestDate,res.sentMonths,res.sD,res.preDetMonths,res.pdD),res.esc);
  const rv=findEligibleReview(one);
  const rems=(res.inp.remissionsSnapshot||[]).filter(r=>r.months>0);
  const rows=[
    ['Họ và tên phạm nhân','<b>'+e(name||'')+'</b>'],
    ['Ngày bắt / bắt đầu chấp hành án',e(fmtDate(res.arrestDate))],
    ['Mức án',e(fmtDays(res.sentMonths,res.sD))],
    ['Thời gian tạm giam trước đó',e(fmtDays(res.preDetMonths,res.pdD))],
    ['Tổng thời gian được giảm',e(fmtDays(res.remMonths,0))
      +(rems.length?' <i>('+rems.map((r,i)=>'kỳ '+(i+1)+': '+fmtDays(r.months,0)).join('; ')+')</i>':'')],
  ];
  if(res.esc)rows.push(['Thời gian trốn/tạm đình chỉ',e(ymdText(res.escTotal)+' ('+res.esc.length+' lần)')]);
  rows.push(['Thời gian đã chấp hành',e(fmtDaysFull(res.servedDiff))],
    ['Thời hạn còn lại',e(fmtDaysFull(res.remainingDiff))],
    ['Ngày đạt mốc 1/4 · 1/3 · 1/2',e(fmtDate(res.m25)+' · '+fmtDate(res.m33)+' · '+fmtDate(res.m50))],
    ['Đợt xét giảm án đủ điều kiện thời gian',rv?e('Đợt '+shortReviewLabel(rv.name,rv.date)+' (ngày xét '+fmtDate(rv.date)+')'):''],
    ['Ngày hết án dự kiến','<b>'+e(fmtDate(res.releaseDate))+'</b>']);
  let html='<table class="pr-table pr-kv"><tbody>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</tbody></table>';
  if(res.esc)html+='<p class="pr-p">Thời gian trốn/tạm đình chỉ (không tính vào thời gian đã chấp hành án phạt tù): '
    +res.esc.map(p=>'lần '+p.n+' từ '+fmtDate(p.from)+' đến '+fmtDate(p.to)+' ('+ymdText(p.dur)+')').join('; ')+'.</p>';
  html+='<p class="pr-p pr-note">Ghi chú: Kết quả chỉ mang tính tham khảo, cần đối chiếu quyết định của cơ quan có thẩm quyền.</p>';
  return html;
}
function printPhieu(res,name){
  openPrintInfo(()=>printDoc('PHIẾU TÍNH THỜI HẠN CHẤP HÀNH ÁN PHẠT TÙ',
    'Tính đến ngày '+fmtDate(res.today)+' · '+CALC_MODE_NAME[res.mode],phieuHTML(res,name),false));
}
// In từ popup Kết quả tính toán / từ Chi tiết hồ sơ
function printResultPhieu(){if(lastCalcRaw)printPhieu(lastCalcRaw,lastCalcRaw.inp.name);}
function printProfilePhieu(){
  const p=profDetailIdx!=null?loadProfiles()[profDetailIdx]:null;
  const r=p&&liveProfileCompute(p,profileToday());
  if(!r){showWarn('Hồ sơ này chưa đủ dữ liệu để in phiếu.');return}
  printPhieu(r,p.name);
}

// ===== XẾP LOẠI QUÝ CẢ ĐỘI: bảng 8 quý, chọn ô rồi chọn loại ở khung dưới =====
const GP_SPAN=8, GP_STEP=4;      // mỗi lần xem 8 quý; mũi tên lùi/tiến 4 quý (1 năm)
let gpBack=0;                    // số quý lùi so với quý mới nhất
let gpSel=null;                  // {pk: khóa hồ sơ, q: khóa quý} — ô đang chọn
const GP_NAME={Tot:'Tốt',Kha:'Khá',TB:'TB',Kem:'Kém',No:'–'};
function quarterList(today,n){
  const out=[];
  for(let y=today.getFullYear()+1;y>=today.getFullYear()-Math.ceil(n/4)-1&&out.length<n;y--){
    for(let i=QUARTER_DEFS.length-1;i>=0&&out.length<n;i--){
      const q=QUARTER_DEFS[i];
      const end=new Date(y,q.endMonth-1,lastDayOfMonth(y,q.endMonth));
      if(end>today)continue;
      const start=new Date(y+q.startYearOffset,q.startMonth-1,1);
      out.push({key:y+'-'+q.name, name:q.name, y, label:'Quý '+q.name+'/'+y, start, end});
    }
  }
  return out;   // mới nhất trước
}
function openGrades(){
  if(needUnlock(openGrades))return;
  closeTeamPages('grades');
  gpBack=0;gpSel=null;
  renderGrades();
  document.getElementById('gradeOverlay').style.display='flex';
  document.getElementById('gradeScroll').scrollTop=0;
  setNav('grades');
}
function closeGrades(){document.getElementById('gradeOverlay').style.display='none';setNav(null);}
// Xếp loại từng quý của mỗi hồ sơ: quý chọn tay, quý tự xếp theo Điều 25, 26, còn lại mặc định Khá.
// cell(q) = {g, note, manual} hoặc {off: lý do}
function gradeRowsAll(){
  const today=profileToday();
  return loadProfiles().map((p,i)=>{
    const d=p.data, rel=parseVnDate(p.release), done=!!(rel&&rel<today);
    if(!d)return {p,i,done,miss:'old',cell:()=>({off:'Hồ sơ cũ chưa có dữ liệu chi tiết'})};
    const arrival=parseStrictDateText(d.arrival);
    if(!arrival)return {p,i,done,miss:done?null:'arrival',cell:()=>({off:'Chưa có ngày đến trại'})};
    const keys=new Set(completedQuarters(arrival,today).map(q=>q.key));
    const auto=autoGrades({arrival, today, k8on:!!d.k8on, k8dec:d.k8on?parseStrictDateText(d.k8dec):null,
      k8ok:d.k8on?parseStrictDateText(d.k8date):null, k9on:!!d.k9on});
    const manual=d.grades||{};
    return {p,i,done,cell:q=>{
      if(!keys.has(q.key))return {off:'Chưa đủ thời gian xếp loại quý này'};
      if(rel&&q.end>rel)return {off:'Đã hết án '+fmtDate(rel)};
      const isManual=Object.prototype.hasOwnProperty.call(manual,q.key);
      return {g:effectiveGrade(q.key,manual,auto),manual:isManual,
        note:!isManual&&auto.kem[q.key]?'Tự xếp Kém theo Điều 26':(!isManual&&auto.tb[q.key]?'Tự xếp Trung bình theo Điều 25':(isManual?'':'Mặc định Khá'))};
    }};
  }).sort((a,b)=>(a.done-b.done)||a.p.name.localeCompare(b.p.name,'vi',{sensitivity:'base'}));
}
function gradeWindow(){
  const all=quarterList(profileToday(),60);
  gpBack=Math.max(0,Math.min(gpBack,all.length-GP_SPAN));
  return {all,qs:all.slice(gpBack,gpBack+GP_SPAN).reverse()};     // cũ -> mới, trái sang phải
}
function renderGrades(){
  const {all,qs}=gradeWindow(), rows=gradeRowsAll();
  const box=document.getElementById('gradeBody'), foot=document.getElementById('gradeFoot');
  if(!rows.length){box.innerHTML='<div class="tp-empty"><b>Chưa có hồ sơ nào.</b><br>Lưu hồ sơ phạm nhân để xếp loại.</div>';foot.hidden=true;return;}
  foot.hidden=false;
  // Ô đang chọn: giữ nguyên nếu còn hợp lệ; chưa có -> người đầu tiên xếp được ở quý mới nhất đang xem
  const find=()=>{const r=gpSel&&rows.find(r=>profKey(r.p)===gpSel.pk), q=gpSel&&qs.find(q=>q.key===gpSel.q);return r&&q&&!r.cell(q).off?{r,q}:null;};
  let cur=find();
  if(!cur){
    const lastQ=qs.find(q=>gpSel&&q.key===gpSel.q)||qs[qs.length-1], r=rows.find(r=>!r.cell(lastQ).off);
    gpSel=r?{pk:profKey(r.p),q:lastQ.key}:null;cur=find();
  }
  const curQ=cur?cur.q:qs[qs.length-1];
  // Tóm tắt quý đang chọn: số đã xếp loại / tổng số, kèm số từng loại
  const cnt={Tot:0,Kha:0,TB:0,Kem:0};
  rows.forEach(r=>{const c=r.cell(curQ);if(!c.off&&cnt[c.g]!=null)cnt[c.g]++;});
  const graded=cnt.Tot+cnt.Kha+cnt.TB+cnt.Kem;
  const years=[];qs.forEach(q=>{const l=years[years.length-1];if(l&&l.y===q.y)l.n++;else years.push({y:q.y,n:1});});
  const arrow=(dir,lbl,dis)=>'<button type="button" class="gp-arrow" aria-label="'+lbl+'"'+(dis?' disabled':'')+' onclick="gpMove('+dir+')">'+icon(dir>0?'back':'chev',18)+'</button>';
  let html='<div class="gp-q">'+arrow(GP_STEP,'Các quý trước',gpBack+GP_SPAN>=all.length)
    +'<div class="gp-q-mid"><div class="gp-q-name">'+(gpBack?'Quý '+qs[0].name+'/'+qs[0].y+' – '+qs[qs.length-1].name+'/'+qs[qs.length-1].y:'Tám quý gần nhất')+'</div>'
    +'<div class="gp-q-sub">'+(gpBack?'Tám quý':'Quý '+qs[0].name+'/'+qs[0].y+' – Quý '+qs[qs.length-1].name+'/'+qs[qs.length-1].y)+'</div></div>'
    +arrow(-GP_STEP,'Các quý sau',gpBack<=0)+'</div>'
    +'<div class="gp-sum" id="gpSum">'+curQ.label+': <b>'+graded+'/'+rows.length+'</b> phạm nhân được xếp loại: '
    +cnt.Tot+' tốt; '+cnt.Kha+' khá; '+cnt.TB+' trung bình; '+cnt.Kem+' kém.</div>'
    +'<table class="qm" id="gradeTable"><thead><tr><th scope="col" rowspan="2" class="qm-n">Phạm nhân</th>'+years.map(y=>'<th scope="colgroup" colspan="'+y.n+'">'+y.y+'</th>').join('')+'</tr>'
    +'<tr>'+qs.map(q=>'<th scope="col"'+(q.key===curQ.key?' class="on"':'')+' title="'+fmtDate(q.start)+' – '+fmtDate(q.end)+'">'+q.name+'</th>').join('')+'</tr></thead><tbody>'
    +rows.map(r=>{
      const on=cur&&r===cur.r;
      return '<tr class="'+(on?'on':'')+(r.done?' out':'')+'"><th scope="row"><button type="button" onclick="openProfDetail('+r.i+')">'+escHtml(r.p.name)+'</button></th>'
        +qs.map(q=>{
          const c=r.cell(q), nm=escHtml(r.p.name)+', '+q.label+': ';
          if(c.off)return '<td><button type="button" class="qc na" disabled title="'+escHtml(c.off)+'" aria-label="'+nm+escHtml(c.off)+'">–</button></td>';
          const sel=on&&q.key===cur.q.key, def=!c.manual&&c.note==='Mặc định Khá';
          return '<td><button type="button" class="qc '+c.g+(def?' def':'')+(sel?' cur':'')+'" data-i="'+r.i+'" data-q="'+q.key+'" onclick="gpPick('+r.i+',\''+q.key+'\')" title="'+(c.note||q.label)+'" aria-pressed="'+!!sel+'" aria-label="'+nm+(GRADE_SHORT[c.g]||c.g)+(def?' (mặc định)':'')+'">'+GP_NAME[c.g]+'</button></td>';
        }).join('')+'</tr>';
    }).join('')+'</tbody></table>'
    +'<div class="qm-lg"><span><i class="qc Kha def" style="height:14px"></i>Mặc định Khá, chưa ghi nhận</span><span><i class="qc na" style="height:14px"></i>Không xếp loại</span></div>';
  rows.filter(r=>r.miss==='arrival').forEach(r=>{
    html+='<div class="gp-miss"><span><b>'+escHtml(r.p.name)+'</b>Thiếu ngày đến trại nên chưa xếp loại</span><button type="button" onclick="openArrival('+r.i+')">Nhập</button></div>';});
  rows.filter(r=>r.miss==='old').forEach(r=>{
    html+='<div class="gp-miss"><span><b>'+escHtml(r.p.name)+'</b>Hồ sơ cũ chưa có dữ liệu chi tiết: mở lại, tính án rồi lưu lại</span></div>';});
  box.innerHTML=html;
  // Khung chọn loại + nút chung
  let ed='<div class="gp-ed"><div class="gp-top"><span class="gp-name">Chưa có ai xếp loại được ở quý này</span></div></div>';
  if(cur){
    const c=cur.r.cell(cur.q);
    ed='<div class="gp-ed" id="gpEdit"><div class="gp-top"><span class="gp-name">'+escHtml(cur.r.p.name)+' · '+cur.q.label+'</span><span class="gp-note'+(c.note.indexOf('Điều')>=0?' auto':'')+'">'+(c.note||gradeStreakText(cur.r.p))+'</span></div>'
      +'<div class="gp-opts" role="group" aria-label="Xếp loại '+escHtml(cur.r.p.name)+', '+cur.q.label+'">'
      +[['Tot','Tốt'],['Kha','Khá'],['TB','TB'],['Kem','Kém'],['No','Chưa ĐK']].map(([k,t])=>'<button type="button" class="gp-opt '+k+(c.g===k?' on':'')+'" aria-pressed="'+(c.g===k)+'" onclick="gpSet(\''+k+'\')">'+t+'</button>').join('')+'</div></div>';
  }
  const left=rows.filter(r=>{const c=r.cell(curQ);return !c.off&&!c.manual&&c.note==='Mặc định Khá';}).length;
  foot.innerHTML=ed+'<div class="rv-actions"><button type="button" class="modal-btn ghost" onclick="printGrades()">In bảng xếp loại</button>'
    +'<button type="button" class="modal-btn close" id="gpAllKha"'+(left?'':' disabled style="opacity:.45"')+' onclick="gpAllKha()">'+(left?'Ghi nhận Khá ('+left+')':'Đã ghi nhận đủ')+'</button></div>';
}
function gradeStreakText(p){
  const a=parseStrictDateText(p.data&&p.data.arrival);if(!a)return '';
  const t=profileToday();return gradeStats(completedQuarters(a,t),profileGradeFn(p.data,a,t)).adj+' quý Khá liên tục';
}
function gpKeep(fn){const sc=document.getElementById('gradeScroll'),top=sc.scrollTop;fn();sc.scrollTop=top;}
function gpMove(n){gpBack+=n;if(gpSel)gpSel=null;renderGrades();}
function gpPick(i,q){const p=loadProfiles()[i];if(!p)return;gpSel={pk:profKey(p),q};gpKeep(renderGrades);}
// Chọn loại cho ô đang chọn, rồi chuyển sang người kế tiếp ở cùng quý để nhập nhanh cả đội
function gpSet(g){
  if(!gpSel)return;
  const i=loadProfiles().findIndex(p=>profKey(p)===gpSel.pk);
  if(i<0)return;
  setProfileGrades([i],gpSel.q,g);
  const q=gradeWindow().qs.find(q=>q.key===gpSel.q), rows=gradeRowsAll(), k=rows.findIndex(r=>profKey(r.p)===gpSel.pk);
  const nx=rows.slice(k+1).find(r=>!r.cell(q).off);
  if(nx)gpSel={pk:profKey(nx.p),q:q.key};
  gpKeep(renderGrades);
  const c=document.querySelector('#gradeTable .qc.cur');if(c)c.scrollIntoView({block:'nearest'});
}
// Ghi xếp loại một quý cho các hồ sơ (chỉ số trong mảng lưu trữ)
function setProfileGrades(idx,qk,g){
  const list=loadProfiles();let n=0;
  idx.forEach(i=>{
    const p=list[i];if(!p||!p.data)return;
    p.data.grades=p.data.grades||{};p.data.grades[qk]=g;n++;
    // Đang mở đúng phạm nhân này trên trang giảm án -> đồng bộ luôn
    if(typeof rmCtx!=='undefined'&&rmCtx&&prisonerKey(p.name,p.arrestDate)===rmCtx.key)quarterGrades[qk]=g;
  });
  if(n)persistProfiles(list);
  return n;
}
// Ghi nhận Khá cho mọi người còn ở mức mặc định của quý đang chọn (không đụng tới quý đã chọn tay, quý tự xếp Kém/Trung bình)
function gpAllKha(){
  const {qs}=gradeWindow(), q=qs.find(q=>gpSel&&q.key===gpSel.q)||qs[qs.length-1];
  const idx=gradeRowsAll().filter(r=>{const c=r.cell(q);return !c.off&&!c.manual&&c.note==='Mặc định Khá';}).map(r=>r.i);
  if(!idx.length)return;
  askConfirm('Ghi nhận loại Khá '+q.label+' cho '+idx.length+' người chưa được xếp loại?','Ghi nhận',()=>{setProfileGrades(idx,q.key,'Kha');gpKeep(renderGrades);});
}
function printGrades(){
  const {qs}=gradeWindow(), rows=gradeRowsAll();
  if(!rows.length)return;
  openPrintInfo(()=>{
    const body='<table class="pr-table"><thead><tr><th>STT</th><th>Họ và tên</th>'+qs.map(q=>'<th>'+q.name+'/'+q.y+'</th>').join('')+'<th>Quý Khá liên tục</th></tr></thead><tbody>'
      +rows.map((r,k)=>'<tr><td class="c">'+(k+1)+'</td><td>'+escHtml(r.p.name)+'</td>'+qs.map(q=>{const c=r.cell(q);return '<td class="c">'+(c.off?'–':(GP_NAME[c.g]==='–'?'Chưa ĐK':GP_NAME[c.g]))+'</td>';}).join('')
        +'<td class="c">'+(gradeStreakText(r.p).replace(/ quý.*/,'')||'–')+'</td></tr>').join('')+'</tbody></table>';
    printDoc('BẢNG XẾP LOẠI THI ĐUA CHẤP HÀNH ÁN PHẠT TÙ','Từ '+qs[0].label+' đến '+qs[qs.length-1].label+' · Tổng số: '+rows.length+' phạm nhân',body,true);
  });
}

// ===== NHẬP NGÀY ĐẾN TRẠI cho hồ sơ còn thiếu =====
let arrivalKey=null;
function openArrival(i){
  const p=loadProfiles()[i];if(!p||!p.data)return;
  arrivalKey=profKey(p);
  document.getElementById('arrivalTitle').textContent='Ngày đến trại: '+p.name;
  const inp=document.getElementById('arrivalInput');
  inp.value=p.data.arrival||'';
  clearFieldErrors(document.getElementById('arrivalField'));dateAdjustNote(inp,'');toggleClearBtn(inp);
  document.getElementById('arrivalNote').textContent='Ngày bắt '+p.arrestDate+'. Quý được xếp loại tính từ ngày đến trại (Điều 21 Nghị định 170/2026/NĐ-CP).';
  document.getElementById('arrivalOverlay').style.display='flex';
  setTimeout(()=>{try{inp.focus();}catch(e){}},120);
}
function closeArrival(){document.getElementById('arrivalOverlay').style.display='none';arrivalKey=null;}
function saveArrival(){
  const inp=document.getElementById('arrivalInput');
  expandYearOnBlur(inp);
  clearFieldErrors(document.getElementById('arrivalField'));
  const list=loadProfiles(), p=list.find(x=>profKey(x)===arrivalKey);
  if(!p||!p.data)return closeArrival();
  const d=parseStrictDateText(inp.value), a=parseVnDate(p.arrestDate), t=profileToday();
  if(!d)return fieldError(['arrivalInput'],'Nhập đủ ngày/tháng/năm và là ngày có thật, ví dụ 05/11/2024.');
  if(a&&d<a)return fieldError(['arrivalInput'],'Ngày đến trại không được trước ngày bắt ('+p.arrestDate+').');
  if(d>t)return fieldError(['arrivalInput'],'Ngày đến trại không được sau hôm nay ('+fmtDate(t)+').');
  p.data.arrival=fmtDate(d);
  persistProfiles(list);
  // Đang mở đúng phạm nhân này ở trang giảm án -> đồng bộ để lần lưu sau không ghi đè ngày cũ
  if(rmCtx&&prisonerKey(p.name,p.arrestDate)===rmCtx.key){rmCtx.arrival=p.data.arrival;const el=document.getElementById('rmArrival');if(el)el.value=p.data.arrival;}
  closeArrival();
  if(document.getElementById('gradeOverlay').style.display==='flex')gpKeep(renderGrades);
  if(document.getElementById('profilesOverlay').style.display==='flex')renderProfiles();
}
