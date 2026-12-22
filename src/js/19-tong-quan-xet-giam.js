// =====================================================================================
// TỔNG QUAN ĐỘI · ĐỀ NGHỊ XÉT GIẢM THEO ĐỢT · IN ẤN · NHẮC SAO LƯU · THANH ĐIỀU HƯỚNG
// Không có cách tính riêng ở đây: số liệu hồ sơ lấy từ refreshProfiles() (liveProfileValues),
// kết luận xét giảm lấy từ evaluateRemission() với đúng dữ liệu mà trang Tra cứu giảm án dùng.
// =====================================================================================

// Biểu tượng nét (sprite ở 01-dau-trang.html)
function icon(n,w){return '<svg class="ic" width="'+(w||18)+'" height="'+(w||18)+'" aria-hidden="true"><use href="#ic-'+n+'"></use></svg>';}
const dayDiff=(a,b)=>Math.round((a-b)/86400000);

// ----- Dữ liệu xét giảm của 1 hồ sơ tại ngày T (dựng giống hệt trang Tra cứu giảm án khi mở hồ sơ) -----
function profileRemissionCtx(p,T){
  const d=p&&p.data;
  if(!d)return null;
  const arrest=parseVnDate(p.arrestDate), sen=parseYMDText(p.sentence);
  const pd=p.preDet?parseYMDText(p.preDet):{months:0,days:0};
  if(!arrest||!sen||!pd||(!sen.months&&!sen.days))return null;
  let esc=null;
  if(Array.isArray(d.escapes)&&d.escapes.length){
    const er=parseEscapeRows(d.escapes,arrest);
    if(er.error)return null;
    if(er.list.length)esc=er.list;
  }
  const e={arrestDate:arrest, today:T, sentMonths:sen.months, sentExtraDays:sen.days,
           preDetMonths:pd.months, preDetDays:pd.days,
           oneThirdDate:escShift(calcOneThirdDate(arrest,sen.months,sen.days,pd.months,pd.days),esc), esc};
  const x={priority:!!d.minor, penalty:parseInt(d.penalty)||0, arrival:parseStrictDateText(d.arrival),
           grades:d.grades||{}, picked:(d.picked&&d.picked.value)?d.picked:null,
           k7:{on:false,value:0,label:'',date:null},
           k8:{on:!!d.k8on, need:parseInt(d.k8type)||0, date:parseStrictDateText(d.k8date), dec:parseStrictDateText(d.k8dec)},
           k9:{on:!!d.k9on, type:parseInt(d.k9type)||0, life:!!d.k9life}};
  // Có kỳ giảm án -> tự xác định kỳ giảm đã được xét (như autoFillK7 trên trang giảm án)
  const n=(d.remissions||[]).filter(r=>(r.years||0)||(r.months||0)).length;
  if(n){
    const s=detectReductionSeries(e,x,n);
    if(s.length){const rv=s[s.length-1];
      x.k7={on:true, value:rv.date.getTime(), label:rv.name+' (ngày xét '+fmtDate(rv.date)+')', date:rv.date};}
  }
  return {e,x};
}
const stripTags=h=>String(h||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const sameDay=(a,b)=>!!a&&!!b&&a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
// Các đợt xét từ ngày "from" trở đi. date = ngày xét (đã đổi nếu có); def = ngày xét mặc định;
// key cố định theo ngày mặc định để đổi ngày xét không làm mất đợt đang chọn / danh sách đã chọn.
function upcomingReviews(from,n){
  return withReviewDates(savedReviewDates,()=>{
  const out=[];
  for(let y=from.getFullYear()-1;out.length<n&&y<from.getFullYear()+3;y++)
    for(const r of REVIEW_DATES){
      const d=reviewDate(y,r), def=defaultReviewDate(y,r);
      if(d>=from&&out.length<n)out.push({name:r.name,date:d,def,r,y,edited:d.getTime()!==def.getTime(),
        label:shortReviewLabel(r.name,d),key:String(def.getTime())});
    }
  return out;
  });
}
// Ngày hết án của hồ sơ, tính lại bằng đúng cách tính của màn hình tính án (đã trừ tạm giam, giảm án, cộng trốn/tạm đình chỉ)
function profileRelease(p,at){
  const v=liveProfileValues(p,at);
  return parseVnDate(v?v.release:p.release);
}
// Kết quả xét của 1 hồ sơ cho 1 đợt: kind = ok (đủ điều kiện đợt này) | later | wait | no | na | done
//   done = hết án trước hoặc đúng ngày xét của đợt: KHÔNG được chọn vào danh sách đề nghị.
// Luôn xét theo bộ ngày xét HIỆN HÀNH (ngày đã sửa ở trang này), kể cả hồ sơ lưu trước đó.
function reviewStatus(p,rd){return withReviewDates(savedReviewDates,()=>reviewStatusAt(p,rd));}
function reviewStatusAt(p,rd){
  const rel=profileRelease(p,rd.date);
  if(rel&&rel<=rd.date){
    const past=rel<=profileToday();
    return {kind:'done', rel, tag:past?'Đã hết án':'Hết án trước ngày xét',
      note:past?('Đã hết án ngày '+fmtDate(rel)+'.'):('Hết án ngày '+fmtDate(rel)+(sameDay(rel,rd.date)?', đúng ngày xét ':', trước ngày xét ')+fmtDate(rd.date)+'.')};
  }
  const c=profileRemissionCtx(p,rd.date);
  if(!c)return {kind:'na', tag:'Thiếu dữ liệu', note:'Mở lại hồ sơ, tính án rồi lưu lại để cập nhật.'};
  const r=evaluateRemission(c.e,c.x);
  const head=((r.html.match(/rc-head">([^<]*)</)||[])[1]||'').replace(/^[✓◷✕]\s*/,'').trim();
  const note=stripTags(r.html.replace(/<span class="rc-head">[^<]*<\/span>/,''));
  const ms=remissionMilestone(c.e,c.x);
  const qs=c.x.arrival?completedQuarters(c.x.arrival,rd.date):[];
  const st=gradeStats(qs,remissionGradeFn(c.e,c.x));
  const base={ms, rel, rdDate:rd.date, qTotal:st.total, qAdj:st.adj, qCount:qs.length, head, note, cls:r.cls};
  if(/\bok\b/.test(r.cls)){
    if(r.review&&sameDay(r.review.date,rd.date))return Object.assign(base,{kind:'ok', tag:'Đủ điều kiện'});
    if(r.review)return Object.assign(base,{kind:'later', tag:'Đợt '+shortReviewLabel(r.review.name,r.review.date)});
    return Object.assign(base,{kind:'wait', tag:'Cần xem'});
  }
  return Object.assign(base,{kind:/\bpending\b/.test(r.cls)?'wait':'no', tag:head||'Chưa đủ điều kiện'});
}
// Còn trong diện xét nhưng sắp hết án ngay sau ngày xét: nhắc để cân nhắc trước khi lập danh sách
const RV_NEAR_DAYS=60;
function reviewNearNote(s,rd){
  if(!s.rel||s.kind==='done')return '';
  const n=Math.round((s.rel-rd.date)/86400000);
  return n<=RV_NEAR_DAYS?('Hết án ngày '+fmtDate(s.rel)+', chỉ '+n+' ngày sau ngày xét.'):'';
}
function reviewInfoLine(p,s){
  if(!s.ms)return s.note;
  return p.sentence+' · đạt '+s.ms.txt+' ngày '+fmtDate(s.ms.date)
    +(s.qCount?(' · '+s.qAdj+' quý Khá liên tục'):' · chưa có ngày đến trại');
}

// ----- Mở trang khi dữ liệu đang khóa bằng mã PIN -----
function needUnlock(then){
  if(lockEnabled()&&!lockIsOpen()){openPin('unlock',then);return true;}
  return false;
}

// ===== TỔNG QUAN ĐỘI =====
function openTeam(){
  if(needUnlock(openTeam))return;
  closeTeamPages('team');
  tlAt=null;                       // mỗi lần mở trang: xem theo hôm nay
  renderTeam();
  document.getElementById('teamOverlay').style.display='flex';
  document.getElementById('teamScroll').scrollTop=0;
  setNav('team');
}
function closeTeam(){document.getElementById('teamOverlay').style.display='none';setNav(null);}
function renderTeam(){
  const box=document.getElementById('teamBody');
  const ps=refreshProfiles();
  const today=profileToday(), at=teamDate();
  document.getElementById('teamDate').textContent='(ngày '+fmtDate(at)+')';
  if(!ps.length){
    box.innerHTML='<div class="tp-empty"><b>Chưa có hồ sơ nào.</b><br>Tính án cho phạm nhân rồi bấm “Lưu hồ sơ”, hoặc nhập cả danh sách từ Excel.</div>'
      +'<div class="rv-actions"><button type="button" class="modal-btn ghost" onclick="downloadImportTemplate()">Tải file Excel mẫu</button>'
      +'<button type="button" class="modal-btn close" onclick="startExcelImport()">Nhập từ Excel</button></div>';
    return;
  }
  tlPeople=teamPeople(ps);
  const next=upcomingReviews(today,1)[0];
  const st=ps.map((p,i)=>({p,i,s:reviewStatus(p,next)}));
  const ok=st.filter(o=>o.s.kind==='ok').length;
  const check=st.filter(o=>o.s.kind==='wait'||o.s.kind==='na').length;
  const inTerm=st.filter(o=>o.s.kind!=='done').length;   // còn chấp hành án vào ngày xét
  const soon=tlPeople.map(o=>({p:o.p,i:o.i,d:dayDiff(o.r,today)})).filter(o=>o.d<=60).sort((a,b)=>a.d-b.d);
  const noArr=missingArrival(ps).length;
  const daysToReview=dayDiff(next.date,today);
  const n=teamCounts(at);
  const tile=(cls,lbl,k,val,fn,more)=>'<button type="button" class="tp-stat '+cls+'" onclick="'+fn+'"'+(more||'')+'>'
    +'<span class="tp-stat-l">'+lbl+'</span><span class="tp-stat-v" data-n="'+k+'">'+val+'</span>'+(more?icon('down').replace('class="ic"','class="ic tp-stat-chev"'):'')+'</button>';
  box.innerHTML=backupReminderHTML()
    +'<div class="tp-stats tp-stats4">'
    + tile('','Đang chấp hành','dang',n.dang,"goNav('profiles')")
    + tile('red','Hết án ≤ 30 ngày','sap',n.sap,"document.getElementById('tpSoon').scrollIntoView({behavior:'smooth'})")
    + tile('green','Đã đạt 1/3','ba',n.ba,"openReview()")
    + tile('blue on-half','Đã chấp hành 1/2','hai',n.hai,"tpToggleHalf()",' id="tpHalfTile" aria-controls="tpHalf" aria-expanded="'+(tpHalfOpen?'true':'false')+'"')
    +'</div>'
    + halfPanel(teamHalfList(ps,at),at)
    + teamTimelineHTML(at)
    + teamDateHTML(at)
    +'<div class="dk-2"><div>'
    +'<div class="rm-card tp-round">'
    +  '<div class="tp-round-top"><span class="pd-sub" style="margin:0">Đợt xét gần nhất</span><span class="tp-days">còn '+daysToReview+' ngày</span></div>'
    +  '<div class="tp-round-name">'+escHtml(next.label)+'</div>'
    +  '<div class="tp-round-sub">Ngày xét '+fmtDate(next.date)+' · <b>'+ok+'</b> người đủ điều kiện'+(check?(', '+check+' người cần xem lại'):'')+'</div>'
    +  '<div class="tp-bar"><div style="width:'+Math.round(ok/Math.max(1,inTerm)*100)+'%"></div></div>'
    +  '<button type="button" class="modal-btn close tp-wide" onclick="openReview()">Lập danh sách đề nghị</button>'
    +'</div>'
    +'<button type="button" class="tp-link" id="tpGrades" onclick="openGrades()"><span><b>Xếp loại thi đua theo quý</b><small>Tám quý gần nhất của cả đội trên một bảng</small></span>'+icon('chev')+'</button>'
    +(noArr?'<button type="button" class="tp-link warn" id="tpNoArr" onclick="openGrades()"><span><b>'+noArr+' người chưa có ngày đến trại</b><small>Bấm để nhập, có ngày đến trại mới xếp loại và xét giảm được</small></span>'+icon('chev')+'</button>':'')
    +'</div><div>'
    +'<div class="pd-sub tp-h" id="tpSoon">Sắp hết án (60 ngày tới) và đã đến hạn</div>'
    +(soon.length?soon.slice(0,8).map(o=>{
      const lbl=o.d<0?'Đã qua '+(-o.d)+' ngày':(o.d===0?'Hết án hôm nay':'Còn '+o.d+' ngày');
      return '<button type="button" class="tp-item" onclick="openProfDetail('+o.i+')">'
        +'<span class="tp-item-main"><span class="tp-item-name">'+escHtml(o.p.name)+'</span>'
        +'<span class="tp-item-sub">Hết án '+escHtml(o.p.release)+'</span></span>'
        +'<span class="tp-pill'+(o.d<=30?' red':'')+'">'+lbl+'</span></button>';
    }).join(''):'<div class="tp-none">Không có phạm nhân nào hết án trong 60 ngày tới.</div>')
    +'</div></div>';
  paintTeam();
}
// ----- Ô "Đã chấp hành 1/2": bấm để mở/thu gọn danh sách ngay bên dưới 4 ô số liệu.
// Danh sách luôn được dựng sẵn (thu gọn bằng CSS) nên mở/thu gọn KHÔNG dựng lại trang -> không chớp nháy.
// Mốc 1/2 (đã tính tạm giam, thời gian trốn/tạm đình chỉ) đối chiếu với ngày đang xem ở dòng thời gian:
// mốc 1/2 <= ngày đang xem và chưa hết án là có trong danh sách. Thời gian còn lại cũng tính đến ngày đó.
let tpHalfOpen=false;
function halfPanel(half,at){
  return '<div class="tp-half-wrap'+(tpHalfOpen?' open':'')+'" id="tpHalfWrap"><div class="tp-half-in">'
    +'<div class="tp-half" id="tpHalf" role="region" aria-label="Danh sách đã chấp hành 1/2"'+(tpHalfOpen?'':' inert aria-hidden="true"')+'>'
    +'<div class="tp-list-head"><span class="tp-list-note" id="tpHalfNote">Tính đến ngày '+fmtDate(at)+'</span>'
    +'<button type="button" class="tp-head-btn" id="tpHalfDateBtn" onclick="openHalfDate()">'+icon('cal',14)+'Ngày xét</button></div>'
    +'<div id="tpHalfList">'+halfRows(half,at)+'</div>'
    +'</div></div></div>';
}
function halfRows(half,at){
  const isToday=+at===+profileToday();
  return (half.length?half.map(o=>{
      const d=o.r?Math.round((o.r-at)/86400000):null;
      // ≤ 60 ngày: đếm ngày tới ngày hết án như danh sách Sắp hết án; xa hơn: thời hạn còn lại rút gọn
      const lbl=d===null?'':(d<0?'Đã hết án':(d===0?(isToday?'Hết án hôm nay':'Hết án đúng ngày xét'):(d<=60?'Còn '+d+' ngày':tpShortLeft(o.remaining,d))));
      return '<button type="button" class="tp-item" onclick="openProfDetail('+o.i+')">'
        +'<span class="tp-item-main"><span class="tp-item-name">'+escHtml(o.p.name)+'</span>'
        +'<span class="tp-item-sub">Đạt 1/2: '+escHtml(o.m50)+'</span><span class="tp-item-sub">Hết án: '+escHtml(o.release)+'</span></span>'
        +(lbl?'<span class="tp-pill '+(d<=0?'red':'green')+'">'+lbl+'</span>':'')+'</button>';
    }).join(''):'<div class="tp-none">Chưa có phạm nhân nào đạt mốc 1/2 mức án tính đến ngày '+fmtDate(at)+'.</div>');
}
// Danh sách người đang chấp hành án có mốc 1/2 <= ngày `at` (người đã hết án trước ngày đó không còn trong danh sách). Hồ sơ đã được tính lại theo hôm nay (refreshProfiles);
// ngày xét khác hôm nay thì tính lại theo ngày xét (thời gian còn lại thay đổi theo ngày xét).
function teamHalfList(ps,at){
  const today=profileToday(), same=+at===+today;
  return ps.map((p,i)=>{
    const v=same?null:liveProfileValues(p,at);
    const m50=v?v.m50:p.m50, release=v?v.release:p.release, remaining=v?v.remaining:p.remaining;
    return {p,i,m50,release,remaining,m:parseVnDate(m50),r:parseVnDate(release)};
  }).filter(o=>o.m&&o.m<=at&&(!o.r||o.r>=at))
    .sort((a,b)=>(a.m-b.m)||String(a.p.name).localeCompare(String(b.p.name),'vi'));
}
// "2 năm 0 tháng 5 ngày" -> "Còn 2 năm 5 ngày" (tối đa 2 đơn vị khác 0)
function tpShortLeft(txt,d){
  const parts=(String(txt||'').match(/\d+\s*(năm|tháng|ngày)/g)||[]).filter(x=>!/^0\s/.test(x)).slice(0,2);
  return 'Còn '+(parts.length?parts.join(' '):d+' ngày');
}
// Mở/thu gọn tại chỗ (đổi lớp CSS), không dựng lại trang
function tpToggleHalf(){
  const w=document.getElementById('tpHalfWrap'), t=document.getElementById('tpHalfTile'), p=document.getElementById('tpHalf');
  tpHalfOpen=!tpHalfOpen;
  if(!w||!t||!p){renderTeam();return;}
  w.classList.toggle('open',tpHalfOpen);
  t.setAttribute('aria-expanded',tpHalfOpen?'true':'false');
  if(tpHalfOpen){p.removeAttribute('inert');p.removeAttribute('aria-hidden');}
  else{p.setAttribute('inert','');p.setAttribute('aria-hidden','true');}
  // mở ra mà phần danh sách nằm khuất dưới đáy -> cuộn nhẹ tới
  if(tpHalfOpen)setTimeout(()=>{
    const sc=document.getElementById('teamScroll');if(!sc||!w.isConnected)return;
    const r=w.getBoundingClientRect(), sr=sc.getBoundingClientRect();
    if(r.top>sr.bottom-140)sc.scrollTo({top:sc.scrollTop+(r.top-sr.top)-90,behavior:'smooth'});
  },380);
}
// ----- Popup nhập đúng ngày cần xem (nút ngày ở dòng thời gian, nút "Ngày xét" của danh sách 1/2)
function openHalfDate(){
  const today=profileToday(), inp=document.getElementById('halfDateInput');
  inp.value=fmtDate(teamDate());
  clearFieldErrors(document.getElementById('halfDateField'));
  dateAdjustNote(inp,'');
  toggleClearBtn(inp);
  document.getElementById('halfDateNote').textContent='Số liệu, dòng thời gian và danh sách đã chấp hành 1/2 được tính đến ngày này. '
    +'Để trống rồi bấm Lưu để về hôm nay ('+fmtDate(today)+').';
  document.getElementById('halfDateOverlay').style.display='flex';
}
function closeHalfDate(){document.getElementById('halfDateOverlay').style.display='none';}
function saveHalfDate(){
  const inp=document.getElementById('halfDateInput');
  expandYearOnBlur(inp);
  clearFieldErrors(document.getElementById('halfDateField'));
  const v=inp.value.trim(), today=profileToday();
  let d=today;
  if(v){
    const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
    d=m?new Date(+m[3],+m[2]-1,+m[1]):null;
    if(!d||d.getDate()!==+m[1]||d.getMonth()!==+m[2]-1)
      return fieldError(['halfDateInput'],'Ngày chưa đúng: nhập đủ ngày/tháng/năm và là ngày có thật.');
    if(d<today)return fieldError(['halfDateInput'],'Ngày cần xem không được trước hôm nay ('+fmtDate(today)+').');
  }
  closeHalfDate();
  setTeamDate(d);
  const p=document.getElementById('tpHalf');
  if(p&&tpHalfOpen){p.classList.remove('tp-swap');void p.offsetWidth;p.classList.add('tp-swap');}   // các dòng hiện dần để thấy danh sách đã tính lại
}

// ===== ĐỀ NGHỊ XÉT GIẢM THEO ĐỢT =====
let rvRoundKey=null, rvFilter='all';
const rvSel={};      // {khóa đợt: {khóa hồ sơ: true/false}} — chỉ giữ trong phiên làm việc
const profKey=p=>prisonerKey(p.name,p.arrestDate);
function openReview(){
  if(needUnlock(openReview))return;
  closeTeamPages('review');
  renderReview();
  document.getElementById('reviewOverlay').style.display='flex';
  document.getElementById('reviewScroll').scrollTop=0;
  setNav('review');
}
function closeReview(){document.getElementById('reviewOverlay').style.display='none';setNav(null);}
function reviewRounds(){return upcomingReviews(profileToday(),3);}
function currentRound(){
  const rs=reviewRounds();
  return rs.find(r=>r.key===rvRoundKey)||rs[0];
}
function reviewData(){
  const rd=currentRound();
  const ps=refreshProfiles();
  const sel=rvSel[rd.key]||(rvSel[rd.key]={});
  const rows=ps.map((p,i)=>{
    const s=reviewStatus(p,rd), k=profKey(p);
    if(s.kind==='done')delete sel[k];                      // đã hết án: không bao giờ được chọn
    else if(!(k in sel))sel[k]=(s.kind==='ok');
    return {p,i,s,k,on:s.kind!=='done'&&!!sel[k]};
  });
  // Đủ điều kiện lên trước, rồi theo tên; người đã hết án xuống nhóm cuối
  const rank={ok:0,later:1,wait:2,na:3,no:4,done:5};
  rows.sort((a,b)=>(rank[a.s.kind]-rank[b.s.kind])||a.p.name.localeCompare(b.p.name,'vi',{sensitivity:'base'}));
  return {rd,rows};
}
function renderReview(){
  const {rd,rows}=reviewData();
  rvRoundKey=rd.key;
  const box=document.getElementById('reviewBody');
  const nOk=rows.filter(r=>r.s.kind==='ok').length, nDone=rows.filter(r=>r.s.kind==='done').length, nOther=rows.length-nOk-nDone;
  if(rvFilter==='done'&&!nDone)rvFilter='all';
  const seg=reviewRounds().map(r=>'<button type="button" class="rv-seg-btn'+(r.key===rd.key?' on':'')+'" aria-pressed="'+(r.key===rd.key)+'" data-k="'+r.key+'"'
    +' title="Giữ 1 giây để sửa ngày xét">'+escHtml(r.label)+'<small>xét '+fmtDate(r.date)+'</small></button>').join('');
  const chip=(f,t)=>'<button type="button" class="rv-chip'+(rvFilter===f?' on':'')+'" aria-pressed="'+(rvFilter===f)+'" onclick="rvFilter=\''+f+'\';renderReview()">'+t+'</button>';
  const grp=r=>r.s.kind==='ok'?'ok':(r.s.kind==='done'?'done':'other');
  const shown=rows.filter(r=>r.s.kind!=='done'&&(rvFilter==='all'||grp(r)===rvFilter));
  const done=rvFilter==='all'||rvFilter==='done'?rows.filter(r=>r.s.kind==='done'):[];
  let html='<div class="rv-seg" role="group" aria-label="Chọn đợt xét">'+seg+'</div>'
    +'<div class="rv-seg-hint">Giữ 1 giây vào một đợt để sửa ngày xét.</div>'
    +'<div class="rv-chips">'+chip('all','Tất cả · '+rows.length)+chip('ok','Đủ điều kiện · '+nOk)+chip('other','Chưa đủ · '+nOther)+(nDone?chip('done','Hết án · '+nDone):'')+'</div>';
  if(!rows.length)html+='<div class="tp-empty"><b>Chưa có hồ sơ nào.</b><br>Lưu hồ sơ phạm nhân để lập danh sách.</div>';
  html+='<div class="rv-list">'+shown.map(r=>{
    const s=r.s, cls=s.kind==='ok'?'ok':(s.kind==='later'?'later':(s.kind==='no'?'no':'wait')), near=reviewNearNote(s,rd);
    return '<div class="rv-row'+(r.on?' on':'')+'">'
      +'<label class="rv-check"><input type="checkbox"'+(r.on?' checked':'')+' data-k="'+escHtml(r.k)+'" onchange="rvToggle(this.dataset.k,this.checked)">'
      +'<span class="rv-main"><span class="rv-top"><span class="rv-name">'+escHtml(r.p.name)+'</span><span class="rv-tag '+cls+'">'+escHtml(s.tag)+'</span></span>'
      +'<span class="rv-info">'+escHtml(reviewInfoLine(r.p,s))+'</span></span></label>'
      +'<button type="button" class="rv-more" aria-label="Xem hồ sơ '+escHtml(r.p.name)+'" onclick="openProfDetail('+r.i+')">'
      +'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></button>'
      +(s.kind!=='ok'&&s.note?('<div class="rv-note">'+escHtml(s.note)+'</div>'):'')
      +(near?('<div class="rv-note near">'+escHtml(near)+'</div>'):'')
      +'</div>';
  }).join('')+'</div>';
  // Người hết án trước (hoặc đúng) ngày xét: tách nhóm riêng, không có ô chọn
  if(done.length)html+='<div class="rv-out" role="group" aria-label="Không đưa vào danh sách"><div class="rv-out-h"><span>Không đưa vào danh sách</span><span>'+done.length+' người</span></div><div class="rv-out-rows">'
    +done.map(r=>'<button type="button" class="rv-out-row" onclick="openProfDetail('+r.i+')"><span class="rv-name">'+escHtml(r.p.name)+'</span><span class="rv-info">'+escHtml(r.s.note)+'</span></button>').join('')+'</div></div>';
  box.innerHTML=html;
  box.querySelectorAll('.rv-seg-btn').forEach(bindRoundButton);
  const n=rows.filter(r=>r.on).length;
  document.getElementById('reviewCount').innerHTML='Đã chọn <b>'+n+'</b> người · đợt '+escHtml(rd.label);
}
// ----- Nút đợt xét: bấm = chọn đợt; GIỮ 1 GIÂY = mở popup sửa ngày xét của đợt đó -----
const RV_HOLD_MS=1000;
function bindRoundButton(btn){
  let timer=null, fired=false, sx=0, sy=0;
  const stop=()=>{if(timer){clearTimeout(timer);timer=null;}btn.classList.remove('holding');};
  btn.addEventListener('pointerdown',e=>{
    if(e.button>0)return;
    stop(); fired=false; sx=e.clientX; sy=e.clientY;
    btn.classList.add('holding');                 // vệt chạy dưới nút trong 1 giây giữ
    timer=setTimeout(()=>{
      timer=null; fired=true; btn.classList.remove('holding');
      if(typeof haptic==='function')haptic(25);
      openRvDate(btn.dataset.k);
    },RV_HOLD_MS);
  });
  btn.addEventListener('pointermove',e=>{if(timer&&(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10))stop();});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>btn.addEventListener(t,stop));
  btn.addEventListener('contextmenu',e=>e.preventDefault());   // giữ lâu trên điện thoại không bật menu
  btn.addEventListener('click',e=>{
    if(fired){fired=false;e.preventDefault();return;}          // vừa giữ 1 giây -> không tính là bấm chọn
    rvRoundKey=btn.dataset.k; renderReview();
  });
}
// ----- Popup sửa ngày xét của một đợt -----
let rvEdit=null;
function openRvDate(k){
  const rd=reviewRounds().find(r=>r.key===k);
  if(!rd)return;
  rvEdit=rd;
  document.getElementById('rvDateTitle').textContent='Ngày xét đợt '+rd.label;
  const inp=document.getElementById('rvDateInput');
  inp.value=fmtDate(rd.date);
  clearFieldErrors(document.getElementById('rvDateField'));
  dateAdjustNote(inp,'');
  toggleClearBtn(inp);
  document.getElementById('rvDateNote').textContent='Ngày xét mặc định: '+fmtDate(rd.def)
    +'. Để trống rồi bấm Lưu để dùng lại ngày mặc định.';
  document.getElementById('rvDateOverlay').style.display='flex';
}
function closeRvDate(){document.getElementById('rvDateOverlay').style.display='none';rvEdit=null;}
function saveRvDate(){
  if(!rvEdit)return closeRvDate();
  const inp=document.getElementById('rvDateInput');
  expandYearOnBlur(inp);
  clearFieldErrors(document.getElementById('rvDateField'));
  const v=inp.value.trim(), rd=rvEdit;
  let d=null;
  if(v){
    const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
    d=m?new Date(+m[3],+m[2]-1,+m[1]):null;
    if(!d||d.getDate()!==+m[1]||d.getMonth()!==+m[2]-1)
      return fieldError(['rvDateInput'],'Ngày xét chưa đúng: nhập đủ ngày/tháng/năm và là ngày có thật.');
    const w=reviewWindow(rd.y,rd.r);
    if(d<w.from||d>w.to)
      return fieldError(['rvDateInput'],'Ngày xét đợt '+rd.label+' phải trong khoảng '+fmtDate(w.from)+' – '+fmtDate(w.to)+'.');
    const today=profileToday();
    if(d<today)return fieldError(['rvDateInput'],'Ngày xét không được trước hôm nay ('+fmtDate(today)+').');
  }
  // Đổi ngày xét thì kết quả xét của đợt này thay đổi -> chọn sẵn lại theo kết quả mới
  if((d?d.getTime():rd.def.getTime())!==rd.date.getTime())delete rvSel[rd.key];
  setReviewOverride(rd.def,d);
  rvRoundKey=rd.key;
  closeRvDate();
  renderReview();
}

function rvToggle(k,on){
  const rd=currentRound();
  (rvSel[rd.key]||(rvSel[rd.key]={}))[k]=on;   // người đã hết án bị loại lại ở reviewData()
  renderReview();
}
function reviewSelected(){
  const {rd,rows}=reviewData();
  return {rd,rows:rows.filter(r=>r.on)};
}
function reviewTableRows(rows){
  return rows.map((r,i)=>[i+1,r.p.name,r.p.arrestDate,r.p.sentence,r.p.preDet||'',r.p.remission||'',r.p.escape||'',
    r.s.ms?(r.s.ms.txt+': '+fmtDate(r.s.ms.date)):'', r.s.qCount?(r.s.qAdj+' quý liên tục / '+r.s.qTotal+' quý'):'',
    r.s.tag, r.s.kind==='ok'?reviewNearNote(r.s,currentRound()):r.s.note]);
}
const REVIEW_HEAD=['STT','Họ tên','Ngày bắt','Mức án','Tạm giam','Đã giảm','Trốn/tạm đình chỉ','Mốc thời gian','Xếp loại Khá trở lên','Kết quả','Ghi chú'];
function exportReviewExcel(){
  const {rd,rows}=reviewSelected();
  if(!rows.length){showWarn('Chưa chọn phạm nhân nào trong danh sách.');return}
  const lbl=rd.label.replace(/[^\dA-Za-zÀ-ỹ]+/g,'-').replace(/^-|-$/g,'');
  downloadXls(REVIEW_HEAD,reviewTableRows(rows),'de-nghi-xet-giam-'+lbl+'-'+dateStamp()+'.xlsx','Đề nghị xét giảm',
    [{wch:5},{wch:20},{wch:12},{wch:20},{wch:16},{wch:14},{wch:18},{wch:18},{wch:22},{wch:16},{wch:50}]);
}
function printReview(){
  const {rd,rows}=reviewSelected();
  if(!rows.length){showWarn('Chưa chọn phạm nhân nào trong danh sách.');return}
  openPrintInfo(()=>{
    const body='<table class="pr-table"><thead><tr>'+['STT','Họ và tên','Ngày bắt','Mức án','Tạm giam','Đã giảm','Mốc thời gian','Quý Khá trở lên (liền kề/tổng)','Ghi chú']
      .map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'
      +rows.map((r,i)=>'<tr><td class="c">'+(i+1)+'</td><td>'+escHtml(r.p.name)+'</td><td class="c">'+escHtml(r.p.arrestDate)+'</td><td>'+escHtml(r.p.sentence)
        +'</td><td>'+escHtml(r.p.preDet||'')+'</td><td>'+escHtml(r.p.remission||'')+'</td><td>'+(r.s.ms?escHtml(r.s.ms.txt+': '+fmtDate(r.s.ms.date)):'')
        +'</td><td>'+(r.s.qCount?(r.s.qAdj+'/'+r.s.qTotal+' quý'):'')+'</td><td>'+escHtml(r.s.kind==='ok'?(r.p.escape?('Trốn/tạm đình chỉ '+r.p.escape):''):r.s.tag)+'</td></tr>').join('')
      +'</tbody></table>';
    printDoc('DANH SÁCH PHẠM NHÂN ĐỀ NGHỊ XÉT GIẢM THỜI HẠN CHẤP HÀNH ÁN PHẠT TÙ',
      'Đợt '+rd.label+' (ngày xét '+fmtDate(rd.date)+') · Tổng số: '+rows.length+' phạm nhân',body,true);
  });
}

// ===== IN ẤN (A4, thể thức văn bản hành chính) =====
const PRINT_INFO_KEY='prison_print_info';
const PRINT_FIELDS=[['org','Cơ quan cấp trên'],['unit','Tên đơn vị'],['place','Địa danh'],['maker','Người lập'],['title','Chức vụ người ký'],['signer','Họ tên người ký']];
function loadPrintInfo(){try{return JSON.parse(localStorage.getItem(PRINT_INFO_KEY)||'{}')||{};}catch(e){return {};}}
let printAfter=null;
function openPrintInfo(after){
  printAfter=after;
  const v=loadPrintInfo();
  document.getElementById('printInfoBody').innerHTML=PRINT_FIELDS.map(([k,l])=>
    '<div class="field" style="margin-bottom:9px"><label for="pi_'+k+'">'+l+'</label>'
    +'<input type="text" id="pi_'+k+'" class="pi-input" maxlength="80" value="'+escHtml(v[k]||'')+'"></div>').join('');
  document.getElementById('printInfoOverlay').style.display='flex';
}
function closePrintInfo(){document.getElementById('printInfoOverlay').style.display='none';printAfter=null;}
function confirmPrintInfo(){
  const v={};PRINT_FIELDS.forEach(([k])=>{v[k]=(document.getElementById('pi_'+k).value||'').trim();});
  try{localStorage.setItem(PRINT_INFO_KEY,JSON.stringify(v));}catch(e){}
  const fn=printAfter;closePrintInfo();
  if(typeof fn==='function')fn();
}
function printDoc(title,sub,bodyHTML,landscape){printPages([printPageHTML(title,sub,bodyHTML)],landscape);}
// Một trang in hoàn chỉnh (quốc hiệu, tên đơn vị, tiêu đề, nội dung, chữ ký)
function printPageHTML(title,sub,bodyHTML){
  const v=loadPrintInfo(), t=profileToday(), e=s=>escHtml(s||'');
  return '<div class="pr-page">'
    +'<table class="pr-head"><tr><td>'+(v.org?e(v.org.toUpperCase())+'<br>':'')+'<b>'+(v.unit?e(v.unit.toUpperCase()):'&nbsp;')+'</b><div class="pr-rule" style="width:35%"></div></td>'
    +'<td><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập - Tự do - Hạnh phúc</b><div class="pr-rule" style="width:52%"></div>'
    +'<i class="pr-date">'+(v.place?e(v.place)+', ':'')+'ngày '+pad2(t.getDate())+' tháng '+pad2(t.getMonth()+1)+' năm '+t.getFullYear()+'</i></td></tr></table>'
    +'<h1 class="pr-title">'+e(title)+'</h1>'+(sub?'<p class="pr-sub">'+e(sub)+'</p>':'')
    +bodyHTML
    +'<table class="pr-sign"><tr><td><b>NGƯỜI LẬP</b><br><i>(Ký, ghi rõ họ tên)</i><div class="pr-gap"></div><b>'+e(v.maker)+'</b></td>'
    +'<td><b>'+(v.title?e(v.title.toUpperCase()):'&nbsp;')+'</b><br><i>(Ký, ghi rõ họ tên, đóng dấu)</i><div class="pr-gap"></div><b>'+e(v.signer)+'</b></td></tr></table>'
    +'<div class="pr-foot">Lập từ phần mềm Tính thời hạn chấp hành án phạt tù</div>'
    +'</div>';
}
function printPages(pages,landscape){
  let host=document.getElementById('printArea');
  if(!host){host=document.createElement('div');host.id='printArea';document.body.appendChild(host);}
  host.innerHTML=pages.join('');
  let st=document.getElementById('printPageStyle');
  if(!st){st=document.createElement('style');st.id='printPageStyle';document.head.appendChild(st);}
  st.textContent='@page{size:A4 '+(landscape?'landscape':'portrait')+';margin:20mm 15mm 20mm '+(landscape?'20mm':'30mm')+'}';
  document.documentElement.classList.add('printing');
  printEvt=false;
  let away=false;
  const onAway=()=>{away=true;}, unhook=()=>{window.removeEventListener('blur',onAway);document.removeEventListener('visibilitychange',onAway);};
  window.addEventListener('blur',onAway);document.addEventListener('visibilitychange',onAway);
  setTimeout(()=>{
    try{window.print();}catch(err){unhook();endPrintMode();printNotOpened();return;}
    armPrintEnd();
    // Không thấy dấu hiệu nào của hộp thoại in (trình duyệt trong Zalo/Facebook… bỏ qua lệnh in) -> báo cách khắc phục
    setTimeout(()=>{unhook();if(!printEvt&&!away){endPrintMode();printNotOpened();}},PRINT_CHECK_MS);
  },60);
}
// Giữ mẫu in (html.printing) tới khi người dùng chạm/gõ lại vào trang, KHÔNG gỡ theo hẹn giờ:
// Safari (iPhone/iPad) và Firefox Android in không đồng bộ — window.print() trả về ngay, bản xem trước dựng sau đó,
// nên nếu gỡ mẫu in sau 1,5 giây như trước thì bản in ra là màn hình ứng dụng chứ không phải mẫu.
// Lớp printing chỉ có tác dụng khi in (@media print), màn hình vẫn hiển thị bình thường.
const PRINT_CHECK_MS=2500;
let printEvt=false;
window.addEventListener('beforeprint',()=>{printEvt=true;});
try{const mq=window.matchMedia('print'),f=e=>{if(e.matches)printEvt=true;};
  if(mq.addEventListener)mq.addEventListener('change',f);else if(mq.addListener)mq.addListener(f);}catch(e){}
function endPrintMode(){document.documentElement.classList.remove('printing');}
const PRINT_END_EVENTS=['pointerdown','keydown','touchstart'];
let printEndFn=null;
function armPrintEnd(){
  if(printEndFn)PRINT_END_EVENTS.forEach(t=>window.removeEventListener(t,printEndFn,true));
  const fn=printEndFn=()=>{endPrintMode();PRINT_END_EVENTS.forEach(t=>window.removeEventListener(t,fn,true));if(printEndFn===fn)printEndFn=null;};
  setTimeout(()=>{if(printEndFn===fn)PRINT_END_EVENTS.forEach(t=>window.addEventListener(t,fn,true));},300);
}
// Trình duyệt nằm trong ứng dụng khác (không có hộp thoại in)
function inAppBrowserName(){
  const ua=navigator.userAgent||'';
  if(/Zalo/i.test(ua))return 'Zalo';
  if(/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua))return 'Facebook';
  if(/Instagram/i.test(ua))return 'Instagram';
  if(/\bLine\//.test(ua))return 'Line';
  if(/TikTok|musical_ly|Bytedance/i.test(ua))return 'TikTok';
  if(/; wv\)/.test(ua))return '?';
  return '';
}
function printNotOpened(){
  const ua=navigator.userAgent||'', app=inAppBrowserName();
  const ios=/iP(hone|ad|od)/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let standalone=navigator.standalone===true;
  try{standalone=standalone||window.matchMedia('(display-mode: standalone)').matches;}catch(e){}
  let msg;
  if(app)msg='Không mở được hộp thoại in vì ứng dụng đang chạy trong '+(app==='?'?'trình duyệt bên trong một ứng dụng khác':'trình duyệt của '+app)
    +' — loại trình duyệt này không in được. Hãy bấm nút ⋯ (hoặc ⋮) ở góc màn hình, chọn “Mở bằng trình duyệt” (Chrome hoặc Safari) rồi in lại.';
  else if(ios&&standalone)msg='Ứng dụng cài trên màn hình chính của iPhone/iPad không mở được hộp thoại in. Hãy mở trang này bằng Safari rồi in lại.';
  else msg='Trình duyệt này không mở được hộp thoại in. Hãy mở bằng Chrome, Edge hoặc Safari bản mới rồi in lại, hoặc dùng “Xuất Excel”.';
  showWarn(msg);
}

// ===== NHẮC SAO LƯU ĐỊNH KỲ =====
const BACKUP_KEY='prison_backup_last', BACKUP_SEEN_KEY='prison_backup_seen', BACKUP_DAYS=7;
function markBackupDone(){try{localStorage.setItem(BACKUP_KEY,String(Date.now()));}catch(e){}}
function backupDaysSince(){
  let last=0,seen=0;
  try{last=+localStorage.getItem(BACKUP_KEY)||0;seen=+localStorage.getItem(BACKUP_SEEN_KEY)||0;
      if(!seen){seen=Date.now();localStorage.setItem(BACKUP_SEEN_KEY,String(seen));}}catch(e){return 0;}
  return Math.floor((Date.now()-Math.max(last,seen))/86400000);
}
function backupReminderHTML(){
  if(!loadProfiles().length)return '';
  const n=backupDaysSince();
  if(n<BACKUP_DAYS)return '';
  let last=0;try{last=+localStorage.getItem(BACKUP_KEY)||0;}catch(e){}
  return '<div class="bk-remind"><span>'+(last?('Đã '+n+' ngày chưa sao lưu dữ liệu hồ sơ.'):'Dữ liệu hồ sơ chưa được sao lưu lần nào.')+'</span>'
    +'<button type="button" onclick="exportProfilesFile()">Sao lưu</button></div>';
}

// ===== THANH ĐIỀU HƯỚNG DƯỚI ĐÁY =====
const TEAM_PAGES={team:'teamOverlay',profiles:'profilesOverlay',cal:'calOverlay',review:'reviewOverlay',grades:'gradeOverlay',sim:'simOverlay'};
// animate=true (chỉ khi bấm "Tính án" ở thanh dưới): trang đang mở trượt xuống rồi mới ẩn
function closeTeamPages(except,animate){
  const soft=animate&&!navReducedMotion()&&!isDesk();
  Object.keys(TEAM_PAGES).forEach(k=>{
    if(k===except)return;
    const o=document.getElementById(TEAM_PAGES[k]);
    if(!o)return;
    if(soft&&o.style.display==='flex'){
      if(o.classList.contains('nav-out'))return;      // đang trượt xuống rồi
      navAnimClear(o);o.classList.add('nav-out');
      o._navT=setTimeout(()=>{o._navT=null;o.classList.remove('nav-out');o.style.display='none';},NAV_OUT_MS);
    }else{
      if(!soft&&o.style.display==='flex'&&!['nav-out','nav-xl','nav-xr'].some(c=>o.classList.contains(c))){navLeaving=o;setTimeout(()=>{navLeaving=null;},0);}
      navAnimClear(o);o.style.display='none';
    }
  });
}
// ----- Hiệu ứng thanh điều hướng: viên nền trượt theo mục đang chọn (có độ nảy), icon bật lên,
// Năm mục: Tổng quan · Hồ sơ · Tính án (nút nổi ở giữa) · Lịch · Xét giảm. Trang Xếp loại mở từ Tổng quan nên sáng mục Tổng quan.
// trang mở theo hướng: từ "Tính án" thì trồi lên, giữa các trang thì trượt ngang theo thứ tự mục.
// Các trang như một chồng thẻ: sang mục bên phải -> thẻ mới trượt từ phải vào, nằm lên trên; thẻ cũ thu nhỏ,
// lùi vào chồng phía sau và tối dần. Sang mục bên trái -> thẻ trên cùng trượt ra phải, để lộ thẻ phía sau
// nhô lên từ chồng.
const NAV_ORDER=['team','profiles','calc','cal','review'], NAV_PARENT={grades:'team',sim:'profiles'};
const NAV_POS={team:0,grades:.5,profiles:1,sim:1.5,calc:2,cal:3,review:4}, NAV_OUT_MS=220, NAV_SWAP_MS=440, NAV_STAGGER_MS=800;
const NAV_CLASSES=['nav-up','nav-r','nav-l','nav-out','nav-xl','nav-xr','nav-bgoff','nav-stagger'];
let navKey='calc', navLeaving=null;   // navLeaving: trang vừa bị ẩn bởi closeTeamPages trong cùng lượt bấm
function navReducedMotion(){try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
function navAnimClear(o){
  if(o._navT){clearTimeout(o._navT);o._navT=null;}
  if(o._navST){clearTimeout(o._navST);o._navST=null;}
  o.classList.remove(...NAV_CLASSES);
}
// Nội dung hiện lần lượt chỉ trong lúc trang vừa mở; gỡ ngay sau đó để lần dựng lại sau (đổi ngày xét, lưu hồ sơ…)
// không chạy lại hiệu ứng -> không chớp nháy.
function navStagger(o){
  o.classList.add('nav-stagger');
  o._navST=setTimeout(()=>{o._navST=null;o.classList.remove('nav-stagger');},NAV_STAGGER_MS);
}
function setNav(k){
  const cur=k||navMainTab(), tab=NAV_PARENT[cur]||cur;
  document.querySelectorAll('#bottomNav .bn-item').forEach(b=>{
    const on=b.dataset.k===tab;
    b.classList.toggle('on',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('#sideNav button[data-k]').forEach(b=>{
    const on=b.dataset.k===cur;
    b.classList.toggle('on',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  const prev=navKey, i=NAV_ORDER.indexOf(tab);
  navKey=cur;
  const nav=document.getElementById('bottomNav');
  if(nav){
    nav.style.setProperty('--bn-i',i);
    nav.classList.toggle('mid',tab==='calc');           // nút nổi ở giữa tự sáng viền vàng, không cần viên nền
    const ind=nav.querySelector('.bn-ind');
    if(ind&&tab!==(NAV_PARENT[prev]||prev)){ind.classList.remove('jelly');void ind.offsetWidth;ind.classList.add('jelly');}
  }
  const leaving=navLeaving; navLeaving=null;
  if(k&&TEAM_PAGES[k]&&cur!==prev&&!navReducedMotion()&&!isDesk()){
    const o=document.getElementById(TEAM_PAGES[k]);
    if(o){
      navAnimClear(o);
      if(prev!=='calc'&&leaving&&leaving!==o){
        const fwd=NAV_POS[cur]>NAV_POS[prev];
        navAnimClear(leaving);leaving.style.display='flex';
        if(fwd){
          // thẻ mới nằm trên (nền trong suốt để thấy thẻ cũ lùi vào chồng), thẻ cũ nằm dưới
          o.classList.add('nav-r','nav-bgoff');navStagger(o);
          leaving.classList.add('nav-xl');
          o._navT=setTimeout(()=>{o._navT=null;o.classList.remove('nav-bgoff');},NAV_SWAP_MS);
        }else{
          // thẻ cũ nằm trên trượt ra phải, thẻ mới nhô lên từ chồng phía sau
          o.classList.add('nav-l');
          leaving.classList.add('nav-xr','nav-bgoff');
        }
        leaving._navT=setTimeout(()=>{leaving._navT=null;leaving.classList.remove('nav-xl','nav-xr','nav-bgoff');leaving.style.display='none';},NAV_SWAP_MS);
      }else{o.classList.add('nav-up');navStagger(o);}
    }
  }
}
// Gợn sóng khi chạm vào mục ở thanh dưới
(function(){
  const nav=document.getElementById('bottomNav');
  if(!nav)return;
  nav.addEventListener('pointerdown',e=>{
    const b=e.target.closest&&e.target.closest('.bn-item');
    if(!b)return;
    b.classList.remove('tap');void b.offsetWidth;b.classList.add('tap');
  });
  nav.addEventListener('animationend',e=>{if(e.animationName==='bnRipple')e.target.classList.remove('tap');});
})();
let navMainK='calc';
function navMainTab(){return navMainK;}
function goNav(k){
  if(k==='team')return openTeam();
  if(k==='review')return openReview();
  if(k==='profiles')return openProfiles();
  if(k==='grades')return openGrades();
  if(k==='cal')return openCal();
  if(k==='sim')return openSim();
  closeTeamPages(null,true);
  navMainK='calc';setNav(null);
  setTimeout(()=>window.scrollTo({top:0,behavior:'smooth'}),60);
}
// ===== TRANG HỒ SƠ ĐỘI PHẠM NHÂN (popup, giống trang Tổng quan) =====
function openProfiles(){
  if(needUnlock(openProfiles))return;
  closeTeamPages('profiles');
  document.getElementById('profilesOverlay').style.display='flex';
  renderProfiles();
  document.getElementById('profilesScroll').scrollTop=0;
  setNav('profiles');
}
function closeProfiles(){document.getElementById('profilesOverlay').style.display='none';setNav(null);}
// Ẩn thanh điều hướng khi đang gõ (bàn phím điện thoại) để không che ô nhập
document.addEventListener('focusin',e=>{
  const t=e.target;
  if(t&&(t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|file|range)$/i.test(t.type))))document.body.classList.add('typing');
});
document.addEventListener('focusout',()=>{setTimeout(()=>{
  const a=document.activeElement;
  if(!a||!(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|file|range)$/i.test(a.type))))document.body.classList.remove('typing');
},120);});
