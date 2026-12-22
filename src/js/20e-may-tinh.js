// =====================================================================================
// BÀN LÀM VIỆC TRÊN MÁY TÍNH: menu bên trái, bảng hồ sơ đội, chi tiết bên phải, chọn nhiều người một lần
// Bật khi cửa sổ rộng từ 1080px (thẻ html có lớp "desk"). Số liệu lấy từ hồ sơ đã tính lại (refreshProfiles),
// kết quả xét lấy từ reviewStatus() — không có cách tính riêng.
// =====================================================================================
const DESK_MQ='(min-width:1080px) and (min-height:480px)';
function isDesk(){return document.documentElement.classList.contains('desk');}
let dkQ='', dkF='on', dkSort='release', dkDesc=false, dkCur=null;
const dkSel=new Set();     // khóa hồ sơ đang chọn

(function(){
  let mq;try{mq=window.matchMedia(DESK_MQ);}catch(e){return;}
  const apply=()=>{
    const on=mq.matches, was=isDesk();
    document.documentElement.classList.toggle('desk',on);
    const l=document.getElementById('sideLogo'), h=document.querySelector('.logo-img');
    if(on&&l&&!l.getAttribute('src')&&h)l.src=h.src;
    // Màn hình Kết quả trên máy tính chia 2 cột: "Dòng thời gian" nằm ở cột trái, mở sẵn
    const tb=document.querySelector('#modalOverlay .act-box'), cols=document.querySelectorAll('#modalOverlay .res-col');
    if(tb&&cols.length===2&&tb.parentElement!==cols[on?0:1]){cols[on?0:1].appendChild(tb);if(document.getElementById('resTimeline').hidden===on)toggleResTimeline();}
    if(on===was)return;
    // Đổi giữa hai kiểu bố cục khi đang mở trang: dựng lại trang đó
    if(document.getElementById('profilesOverlay').style.display==='flex')renderProfiles();
    if(document.getElementById('simOverlay').style.display==='flex')renderSim();
  };
  apply();
  if(mq.addEventListener)mq.addEventListener('change',apply);else if(mq.addListener)mq.addListener(apply);
})();

const DK_FILTERS=[
  ['on','Đang quản lý',o=>!o.done],
  ['ok','Đủ điều kiện',o=>o.s.kind==='ok'],
  ['half','Qua mốc 1/2',o=>!o.done&&o.m50&&o.m50<=o.today],
  ['soon','Sắp hết án',o=>!o.done&&o.r&&dayDiff(o.r,o.today)<=30],
  ['noarr','Thiếu ngày đến',o=>!o.done&&!(o.p.data&&parseStrictDateText(o.p.data.arrival))],
  ['done','Đã chấp hành xong',o=>o.done]];
const vnFold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();

function dkRows(){
  const today=profileToday(), rd=upcomingReviews(today,1)[0], ps=refreshProfiles();
  const rows=ps.map((p,i)=>{const r=parseVnDate(p.release);
    return {p,i,k:profKey(p),r,today,m33:parseVnDate(p.m33),m50:parseVnDate(p.m50),done:!!(r&&r<today),s:reviewStatus(p,rd)};});
  return {rows,rd,today};
}
// Dựng khung bảng (một lần mỗi khi mở trang), phần thay đổi theo thao tác do dkPaint() lo
function renderDeskProfiles(){
  const box=document.getElementById('deskProf'), ov=document.getElementById('profilesOverlay');
  const has=loadProfiles().length>0;
  ov.classList.toggle('none',!has);
  if(!has){box.innerHTML='';return;}
  if(!box.firstChild){
    box.innerHTML='<section class="dk-main"><div class="dk-top"><h1>Hồ sơ đội</h1>'
      +'<div class="dk-q">'+icon('search',19)+'<input type="text" id="dkSearch" placeholder="Tìm tên, không cần dấu" aria-label="Tìm theo tên" oninput="dkQ=this.value;dkPaint()"></div>'
      +'<button type="button" class="dk-btn" onclick="startExcelImport()">'+icon('file')+'Nhập Excel</button>'
      +'<button type="button" class="dk-btn" onclick="openExportOpt()">'+icon('file')+'Xuất Excel</button>'
      +'<button type="button" class="dk-btn pri" onclick="newCalc()">'+icon('plus')+'Tính án mới</button></div>'
      +'<div id="dkRemind"></div><div class="dk-chips" id="dkChips" role="group" aria-label="Lọc hồ sơ"></div>'
      +'<div class="dk-tw"><table class="dk-t" id="dkTable"></table><div class="dk-none" id="dkNone" hidden></div></div>'
      +'<div class="dk-bulk" id="dkBulk" hidden></div></section><aside class="dk-side" id="dkSide" aria-label="Chi tiết hồ sơ"></aside>';
  }
  dkPaint();
}
function dkPaint(){
  const {rows,rd,today}=dkRows();
  document.getElementById('dkRemind').innerHTML=backupReminderHTML();
  const keys=new Set(rows.map(o=>o.k));
  [...dkSel].forEach(k=>{if(!keys.has(k))dkSel.delete(k);});
  const count=f=>rows.filter(f).length;
  if(!DK_FILTERS.some(f=>f[0]===dkF))dkF='on';
  document.getElementById('dkChips').innerHTML=DK_FILTERS.map(([k,t,f])=>'<button type="button" class="dk-chip'+(dkF===k?' on':'')+'" aria-pressed="'+(dkF===k)+'" onclick="dkF=\''+k+'\';dkPaint()">'+t+' <b>'+count(f)+'</b></button>').join('');
  const q=vnFold(dkQ), flt=DK_FILTERS.find(f=>f[0]===dkF)[2];
  // Đang tìm tên thì tìm trong mọi hồ sơ, không giới hạn theo bộ lọc
  const list=rows.filter(o=>q?vnFold(o.p.name).includes(q):flt(o));
  const val={name:o=>null,m33:o=>+o.m33||0,m50:o=>+o.m50||0,release:o=>+o.r||0};
  list.sort((a,b)=>{
    const n=String(a.p.name).localeCompare(String(b.p.name),'vi',{sensitivity:'base'});
    const c=dkSort==='name'?n:(val[dkSort](a)-val[dkSort](b))||n;
    return dkDesc?-c:c;});
  const th=(k,t)=>'<th scope="col"'+(dkSort===k?' aria-sort="'+(dkDesc?'descending':'ascending')+'"':'')+'><button type="button" aria-pressed="'+(dkSort===k)+'" onclick="dkSortBy(\''+k+'\')">'+t+(dkSort===k?(dkDesc?' ↓':' ↑'):'')+'</button></th>';
  const all=list.length>0&&list.every(o=>dkSel.has(o.k));
  const dt=(d,t)=>'<span class="'+(d&&d<=today?'hit':'miss')+'">'+escHtml(t||'')+'</span>';
  const none=document.getElementById('dkNone'), tb=document.getElementById('dkTable');
  none.hidden=list.length>0;tb.hidden=!list.length;
  none.textContent=q?'Không có hồ sơ nào khớp tên “'+dkQ.trim()+'”.':'Không có hồ sơ nào trong nhóm này.';
  tb.innerHTML='<thead><tr><th scope="col" style="width:36px"><input type="checkbox" id="dkAll" aria-label="Chọn tất cả người đang hiện"'+(all?' checked':'')+' onchange="dkPickAll(this.checked)"></th>'
    +th('name','Họ tên')+'<th scope="col">Mức án</th><th scope="col">Đã giảm</th>'+th('m33','Mốc 1/3')+th('m50','Mốc 1/2')+th('release','Hết án')+'<th scope="col">Còn lại</th><th scope="col" title="Đợt '+escHtml(rd.label)+', ngày xét '+fmtDate(rd.date)+'">Đợt '+escHtml(rd.label.replace(/(-1\/5)?\/\d{4}$/,'$1').replace(/^Tết Nguyên Đán/,'Tết'))+'</th></tr></thead><tbody>'
    +list.map(o=>{
      const tag=dkTag(o), red=o.p.remission&&o.p.remission!=='0 ngày'?o.p.remission:'–', d=o.r?dayDiff(o.r,today):null;
      return '<tr class="'+(dkSel.has(o.k)?'sel':'')+(dkCur===o.k?' cur':'')+'" data-k="'+escHtml(o.k)+'" data-i="'+o.i+'"><td><input type="checkbox" aria-label="Chọn '+escHtml(o.p.name)+'"'+(dkSel.has(o.k)?' checked':'')+'></td>'
        +'<th scope="row">'+escHtml(o.p.name)+'</th><td>'+escHtml(o.p.sentence)+'</td><td>'+escHtml(red)+'</td><td>'+dt(o.m33,o.p.m33)+'</td><td>'+dt(o.m50,o.p.m50)+'</td><td class="b">'+escHtml(o.p.release)+'</td>'
        +'<td>'+(o.done?'Đã hết án':(d===0?'Hôm nay':(d<=60?d+' ngày':escHtml(dkLeft(o.p.remaining,d)))))+'</td><td><span class="dk-tag '+tag[0]+'">'+escHtml(tag[1])+'</span></td></tr>';
    }).join('')+'</tbody>';
  const bk=document.getElementById('dkBulk');bk.hidden=!dkSel.size;
  if(dkSel.size)bk.innerHTML='<span>Đã chọn '+dkSel.size+' người</span><button type="button" onclick="openBulkGrade()">'+icon('star')+'Xếp loại</button>'
    +'<button type="button" onclick="dkToReview()">'+icon('review')+'Đưa vào đợt xét</button><button type="button" onclick="dkPrint()">'+icon('print')+'In phiếu</button>'
    +'<button type="button" onclick="dkDelete()">'+icon('x')+'Xóa</button><button type="button" onclick="dkSel.clear();dkPaint()">Bỏ chọn</button>';
  if(!dkCur||!list.some(o=>o.k===dkCur))dkCur=list.length?list[0].k:null;
  dkSidePaint(rows.find(o=>o.k===dkCur),rd);
  const tr=tb.querySelector('tr[data-k="'+(window.CSS&&CSS.escape?CSS.escape(dkCur||''):'')+'"]');if(tr)tr.classList.add('cur');
}
// Cột "Còn lại": chỉ năm và tháng cho gọn (dưới 60 ngày đã ghi số ngày)
function dkLeft(t,d){return (String(t||'').match(/\d+\s*(năm|tháng)/g)||[]).filter(x=>!/^0\s/.test(x)).join(' ')||d+' ngày';}
function dkTag(o){
  const s=o.s;
  if(s.kind==='ok')return ['ok','Đủ điều kiện'];
  if(s.kind==='done')return ['done',o.done?'Đã hết án':'Hết án trước'];
  if(s.kind==='na')return ['wait','Thiếu dữ liệu'];
  if(s.ms&&s.ms.date&&s.ms.date>s.rdDate)return ['no','Chưa đạt '+String(s.ms.txt||'').replace(/ mức án.*/,'')];
  if(!(o.p.data&&parseStrictDateText(o.p.data.arrival)))return ['wait','Thiếu ngày đến'];
  if(s.kind==='later')return ['no',s.tag];
  return [s.kind==='wait'?'wait':'no',s.kind==='wait'?'Cần xem lại':'Chưa đủ'];
}
function dkSortBy(k){if(dkSort===k)dkDesc=!dkDesc;else{dkSort=k;dkDesc=false;}dkPaint();}
function dkPickAll(on){document.querySelectorAll('#dkTable tbody tr').forEach(tr=>{if(on)dkSel.add(tr.dataset.k);else dkSel.delete(tr.dataset.k);});dkPaint();}
// Bấm ô chọn: chọn người; bấm chỗ khác trên dòng: xem chi tiết (cột phải, hoặc popup khi cửa sổ hẹp)
document.addEventListener('click',e=>{
  const tr=e.target.closest&&e.target.closest('#dkTable tbody tr');if(!tr)return;
  if(e.target.closest('td:first-child')){
    const inp=tr.querySelector('input'), on=e.target===inp?inp.checked:!inp.checked;
    if(on)dkSel.add(tr.dataset.k);else dkSel.delete(tr.dataset.k);
    dkPaint();return;
  }
  dkCur=tr.dataset.k;
  if(getComputedStyle(document.getElementById('dkSide')).display==='none')openProfDetail(+tr.dataset.i);
  dkPaint();
});
function dkSidePaint(o,rd){
  const el=document.getElementById('dkSide');
  if(!o){el.innerHTML='<div class="dk-none">Bấm vào một dòng để xem chi tiết.</div>';return;}
  const p=o.p, d=p.data||{}, res=liveProfileCompute(p,profileToday()), sh=res?resultShares(res):null;
  const rems=(d.remissions||[]).filter(r=>(r.years||0)||(r.months||0)).length, tag=dkTag(o);
  const kv=(a,b)=>'<div class="dk-kv"><span>'+a+'</span><b>'+escHtml(b)+'</b></div>';
  const note={ok:rd.label+', ngày xét '+fmtDate(rd.date),done:o.s.note}[o.s.kind]||o.s.note||'';
  el.innerHTML='<div><h2>'+escHtml(p.name)+'</h2><div class="sub">Bắt '+escHtml(p.arrestDate)+(d.arrival?' · đến trại '+escHtml(d.arrival):' · chưa có ngày đến trại')+'</div></div>'
    +'<div class="dk-hero"><div class="l">Hết án dự kiến</div><div class="d">'+escHtml(p.release)+'</div><div>'+(o.done?'Đã hết án':'Còn '+escHtml(shortSpan(p.remaining)))+'</div>'
      +(sh?'<div class="hero-track" title="Đã chấp hành '+sh.pct+'%"><i class="hb-served" style="width:'+sh.served.toFixed(2)+'%"></i><i class="hb-red" style="width:'+sh.red.toFixed(2)+'%"></i></div>':'')+'</div>'
    +'<div>'+kv('Mức án',p.sentence)+kv('Đã chấp hành',shortSpan(p.served,2))+kv('Tạm giam',p.preDet||'0 ngày')+kv('Đã giảm',rems?rems+' kỳ, '+p.remission:'Chưa giảm')
      +(p.escape?kv('Trốn/tạm đình chỉ',p.escape):'')+kv('Mốc 1/3',p.m33)+kv('Mốc 1/2',p.m50)+(o.s.qCount?kv('Quý Khá liên tục',o.s.qAdj+' quý'):'')+'</div>'
    +'<div class="dk-note '+tag[0]+'">'+icon(o.s.kind==='ok'?'tick':'flag',18)+'<span><b>'+(o.s.kind==='ok'?'Đủ điều kiện đợt tới':escHtml(tag[1]))+'</b>'+escHtml(note)+'</span></div>'
    +'<div class="dk-act">'+(o.done?'':'<button type="button" class="dk-btn pri" onclick="openSim(dkCur)">'+icon('swap')+'Thử mức giảm</button>')
      +'<button type="button" class="dk-btn" onclick="loadProfile('+o.i+')">'+icon('edit',17)+'Sửa</button><button type="button" class="dk-btn" onclick="profDetailIdx='+o.i+';printProfilePhieu();profDetailIdx=null">'+icon('print',17)+'In phiếu</button>'
      +(d.arrival||!p.data?'':'<button type="button" class="dk-btn" style="grid-column:1/-1" onclick="openArrival('+o.i+')">'+icon('cal',17)+'Nhập ngày đến trại</button>')
      +'<button type="button" class="dk-link" onclick="openProfDetail('+o.i+')">Xem đầy đủ</button><button type="button" class="dk-link" onclick="deleteProfile('+o.i+')">Xóa hồ sơ</button></div>';
}
const dkPicked=()=>loadProfiles().map((p,i)=>({p,i,k:profKey(p)})).filter(o=>dkSel.has(o.k));

// ----- Xử lý một lần cho nhiều người -----
let bulkQ=null;
function openBulkGrade(){
  const q=quarterList(profileToday(),1)[0];bulkQ=q;
  const rows=gradeRowsAll().filter(r=>dkSel.has(profKey(r.p))), okR=rows.filter(r=>!r.cell(q).off);
  if(!okR.length){showWarn('Không có ai trong số người đang chọn xếp loại được '+q.label+' (thiếu ngày đến trại, chưa đủ thời gian hoặc đã hết án).');return;}
  document.getElementById('bulkGradeTitle').textContent='Xếp loại '+q.label+' cho '+okR.length+' người'+(okR.length<rows.length?' (bỏ qua '+(rows.length-okR.length)+' người chưa xếp loại được)':'');
  document.getElementById('bulkGradeList').innerHTML=GRADES.map(g=>'<button type="button" class="qpick-opt '+g.c+'" onclick="bulkGrade(\''+g.k+'\')">'+g.t+'</button>').join('');
  document.getElementById('bulkGradeOverlay').style.display='flex';
}
function closeBulkGrade(){document.getElementById('bulkGradeOverlay').style.display='none';}
function bulkGrade(g){
  const idx=gradeRowsAll().filter(r=>dkSel.has(profKey(r.p))&&!r.cell(bulkQ).off).map(r=>r.i);
  closeBulkGrade();
  const n=setProfileGrades(idx,bulkQ.key,g);
  dkPaint();
  showWarn('Đã xếp loại '+GRADE_SHORT[g]+' '+bulkQ.label+' cho '+n+' người.');
}
function dkToReview(){
  const rd=upcomingReviews(profileToday(),1)[0], sel=rvSel[rd.key]||(rvSel[rd.key]={}), rows=dkPicked();
  const inn=rows.filter(o=>reviewStatus(o.p,rd).kind!=='done');
  if(!inn.length){showWarn('Những người đang chọn đều hết án trước ngày xét '+fmtDate(rd.date)+' nên không đưa vào danh sách được.');return;}
  inn.forEach(o=>{sel[o.k]=true;});
  rvRoundKey=rd.key;rvFilter='all';openReview();
  if(inn.length<rows.length)showWarn('Đã đưa '+inn.length+' người vào danh sách đợt '+rd.label+'. Bỏ '+(rows.length-inn.length)+' người hết án trước ngày xét.');
}
function dkPrint(){
  const t=profileToday(), rs=dkPicked().map(o=>({p:o.p,r:liveProfileCompute(o.p,t)})).filter(o=>o.r);
  if(!rs.length){showWarn('Những hồ sơ đang chọn chưa đủ dữ liệu để in phiếu.');return;}
  openPrintInfo(()=>printPages(rs.map(o=>printPageHTML('PHIẾU TÍNH THỜI HẠN CHẤP HÀNH ÁN PHẠT TÙ','Tính đến ngày '+fmtDate(o.r.today)+' · '+CALC_MODE_NAME[o.r.mode],phieuHTML(o.r,o.p.name))),false));
}
function dkDelete(){
  const n=dkSel.size;
  askConfirm('Xóa '+n+' hồ sơ đang chọn?','Xóa',()=>{persistProfiles(loadProfiles().filter(p=>!dkSel.has(profKey(p))));dkSel.clear();renderProfiles();});
}
// Tính án cho người mới: xóa trắng ô nhập, về màn hình Tính án
function newCalc(){
  ['prisonerName','arrestDateText','sY','sM','sD','pdY','pdM','pdD','refDate'].forEach(id=>{const e=document.getElementById(id);if(e){e.value='';if(e.parentElement&&e.parentElement.querySelector('.input-clear-btn'))toggleClearBtn(e);}});
  clearFieldErrors();clearRemissions();
  escapes=[];escOwner=null;renderEscSummary();
  useRmContext(prisonerKey('',''));
  setRefMode('today');
  goNav('calc');
  setTimeout(()=>{try{document.getElementById('prisonerName').focus({preventScroll:true});}catch(e){}},300);
}
