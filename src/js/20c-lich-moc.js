// =====================================================================================
// LỊCH MỐC CỦA ĐỘI: ngày hết án, mốc 1/4 - 1/3 - 1/2, ngày xét của từng đợt, ngày kết thúc quý xếp loại
// Đưa vào lịch điện thoại bằng tệp .ics: CHỈ GHI SỐ NGƯỜI, KHÔNG GHI TÊN (lịch điện thoại thường đồng bộ lên mạng).
// =====================================================================================
let calMonth=null;      // ngày 1 của tháng đang xem
let calDay=null;        // ngày đang chọn (null = cả tháng)
const CAL_AFTER=6;      // số dòng ở "Các tháng sau"

function openCal(){
  if(needUnlock(openCal))return;
  closeTeamPages('cal');
  const t=profileToday();calMonth=new Date(t.getFullYear(),t.getMonth(),1);calDay=null;
  renderCal();
  document.getElementById('calOverlay').style.display='flex';
  document.getElementById('calScroll').scrollTop=0;
  setNav('cal');
}
function closeCal(){document.getElementById('calOverlay').style.display='none';setNav(null);}

// Sự kiện trong khoảng [from, to]: {d, c: màu, kind, t: dòng chính, s: dòng phụ, go: thao tác khi bấm, w: thứ tự trong ngày}
function calEvents(ps,from,to){
  const today=profileToday(), out=[], inR=d=>d&&d>=from&&d<=to;
  let active=0;
  ps.forEach((p,i)=>{
    const r=parseVnDate(p.release);
    if(r&&r>=today&&p.data&&parseStrictDateText(p.data.arrival))active++;
    const go='openProfDetail('+i+')', nm=p.name||'(chưa có tên)';
    if(inR(r)){const n=dayDiff(r,today);out.push({d:r,c:'red',kind:'het',t:nm+' hết án',s:n<0?'Đã qua '+(-n)+' ngày':(n===0?'Hôm nay':'Còn '+(n<=60?n+' ngày':shortSpan(p.remaining,2))),go,w:0});}
    [['m25','1/4'],['m33','1/3'],['m50','1/2']].forEach(([k,l])=>{const d=parseVnDate(p[k]);
      if(inR(d)&&!(r&&d>r))out.push({d,c:'grn',kind:k,l,t:nm+' đạt mốc '+l,s:'Mức án '+p.sentence,go,w:2});});
  });
  withReviewDates(savedReviewDates,()=>{
    for(let y=from.getFullYear()-1;y<=to.getFullYear()+1;y++)for(const rv of REVIEW_DATES){
      const d=reviewDate(y,rv);
      if(inR(d))out.push({d,c:'amb',kind:'xet',t:'Ngày xét đợt '+shortReviewLabel(rv.name,d),key:String(defaultReviewDate(y,rv).getTime()),go:d>=today?"calOpenRound('"+defaultReviewDate(y,rv).getTime()+"')":'',w:1});
    }
  });
  for(let y=from.getFullYear();y<=to.getFullYear();y++)QUARTER_DEFS.forEach(q=>{
    const d=new Date(y,q.endMonth-1,lastDayOfMonth(y,q.endMonth));
    if(inR(d))out.push({d,c:'blu',kind:'quy',t:'Kết thúc Quý '+q.name+'/'+y,s:d<today?'Đã kết thúc':('Xếp loại '+active+' người'),go:'openGrades()',w:3});
  });
  return out.sort((a,b)=>(a.d-b.d)||(a.w-b.w)||a.t.localeCompare(b.t,'vi'));
}
// "2 năm 0 tháng 5 ngày" -> "2 năm 5 ngày" (tối đa max đơn vị khác 0)
function shortSpan(t,max){return (String(t||'').match(/\d+\s*(năm|tháng|ngày)/g)||[]).filter(x=>!/^0\s/.test(x)).slice(0,max||3).join(' ')||'0 ngày';}
// Số người đủ điều kiện của một đợt (chỉ tính cho đợt đang hiện trên màn hình)
function calRoundSub(ev,ps){
  const rd=upcomingReviews(profileToday(),6).find(r=>r.key===ev.key);
  if(!rd)return 'Đã qua';
  return ps.filter(p=>reviewStatus(p,rd).kind==='ok').length+' người đủ điều kiện';
}
function calOpenRound(k){rvRoundKey=k;openReview();}
function calGo(n){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+n,1);calDay=null;renderCal();}
function calToday(){const t=profileToday();calMonth=new Date(t.getFullYear(),t.getMonth(),1);calDay=null;renderCal();}
function calPick(d){calDay=calDay===d?null:d;renderCal();}
function renderCal(){
  const box=document.getElementById('calBody'), ps=refreshProfiles(), today=profileToday();
  const y=calMonth.getFullYear(), m=calMonth.getMonth(), last=new Date(y,m+1,0);
  const evs=calEvents(ps,calMonth,last), byDay={};
  evs.forEach(e=>{(byDay[e.d.getDate()]||(byDay[e.d.getDate()]=[])).push(e);});
  const pad=(calMonth.getDay()+6)%7;
  let cells=['T2','T3','T4','T5','T6','T7','CN'].map(w=>'<span class="wd" aria-hidden="true">'+w+'</span>').join('');
  for(let i=0;i<pad;i++)cells+='<span></span>';
  for(let d=1;d<=last.getDate();d++){
    const l=byDay[d]||[], cls=[...new Set(l.map(e=>e.c))], isT=sameDay(new Date(y,m,d),today);
    cells+='<button type="button" class="cal-d'+(l.length?' ev '+cls[0]:'')+(isT?' today':'')+(calDay===d?' sel':'')+'"'+(l.length?' onclick="calPick('+d+')" aria-pressed="'+(calDay===d)+'"':' tabindex="-1"')
      +' aria-label="Ngày '+d+' tháng '+(m+1)+(l.length?', '+l.length+' việc':'')+'">'+d+'<span class="dots">'+(l.length?l.slice(0,3).map(()=>'<i></i>').join(''):'')+'</span></button>';
  }
  const row=e=>'<button type="button" class="cal-r"'+(e.go?' onclick="'+e.go+'"':' disabled')+'><span class="cal-b '+e.c+'">'+pad2(e.d.getDate())+'<small>Th '+(e.d.getMonth()+1)+'</small></span>'
    +'<span class="act-t"><b>'+escHtml(e.t)+'</b><span>'+escHtml(e.kind==='xet'?calRoundSub(e,ps):e.s)+'</span></span>'+(e.go?icon('chev',16):'')+'</button>';
  const list=calDay?evs.filter(e=>e.d.getDate()===calDay):evs;
  // Các tháng sau: việc gần nhất sau tháng đang xem
  const later=calEvents(ps,new Date(y,m+1,1),new Date(y+3,m,0)).slice(0,CAL_AFTER);
  const curM=y===today.getFullYear()&&m===today.getMonth();
  box.innerHTML='<div class="cal-cols"><div class="cal-box">'
    +'<div class="cal-top"><button type="button" class="cal-ics" onclick="exportIcs()">'+icon('phone',19)+'Đưa vào lịch điện thoại</button></div>'
    +'<div class="cal-nav"><button type="button" onclick="calGo(-1)" aria-label="Tháng trước">'+icon('back',20)+'</button><b id="calTitle" aria-live="polite">Tháng '+(m+1)+'/'+y+'</b>'
    +'<button type="button" onclick="calGo(1)" aria-label="Tháng sau">'+icon('chev',20)+'</button></div>'
    +(curM?'':'<button type="button" class="cal-now" onclick="calToday()">Về tháng này</button>')
    +'<div class="cal-g">'+cells+'</div></div><div>'
    +'<div class="cal-h"><span>'+(calDay?'Ngày '+pad2(calDay)+'/'+pad2(m+1)+'/'+y:'Trong tháng')+'</span>'+(calDay?'<button type="button" onclick="calPick('+calDay+')">Xem cả tháng</button>':'')+'</div>'
    +'<div class="cal-l" id="calList">'+(list.length?list.map(row).join(''):'<div class="cal-none">Không có mốc nào trong tháng này.</div>')+'</div>'
    +(calDay?'':'<div class="cal-h"><span>Các tháng sau</span></div><div class="cal-l" id="calLater">'+(later.length?later.map(row).join(''):'<div class="cal-none">Chưa có mốc nào.</div>')+'</div>')
    +'</div></div>';
}

// ----- Đưa vào lịch điện thoại (.ics) -----
const CAL_ICS_MONTHS=12;
// Gộp theo ngày và loại, chỉ còn số người
function icsEvents(){
  const ps=refreshProfiles(), t=profileToday();
  const evs=calEvents(ps,t,new Date(t.getFullYear(),t.getMonth()+CAL_ICS_MONTHS,t.getDate())), g={};
  evs.forEach(e=>{
    const k=ymdKey(e.d)+'|'+e.kind;
    const o=g[k]||(g[k]={d:e.d,kind:e.kind,l:e.l,n:0,e});
    o.n++;
  });
  return Object.values(g).map(o=>({d:o.d,uid:ymdKey(o.d)+'-'+o.kind,
    t:o.kind==='het'?o.n+' phạm nhân hết án':(o.kind==='xet'?o.e.t+' ('+calRoundSub(o.e,ps)+')':(o.kind==='quy'?o.e.t+': xếp loại thi đua':o.n+' phạm nhân đạt mốc '+o.l+' mức án')),
    alarm:o.kind==='het'?7:(o.kind==='xet'?14:1)}));
}
// Dòng dài phải gập ở 75 byte theo chuẩn iCalendar (RFC 5545)
function icsFold(line){
  const enc=new TextEncoder();let out='',cur='',n=0;
  for(const ch of line){const b=enc.encode(ch).length;if(n+b>73){out+=cur+'\r\n ';cur='';n=1;}cur+=ch;n+=b;}
  return out+cur;
}
function icsText(list){
  const ymd=d=>d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate()), esc=s=>String(s).replace(/([\\;,])/g,'\\$1');
  const now=new Date(), stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tinh thoi han chap hanh an phat tu//VI','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Mốc chấp hành án của đội'];
  list.forEach(e=>{
    const end=new Date(e.d.getFullYear(),e.d.getMonth(),e.d.getDate()+1);
    L.push('BEGIN:VEVENT','UID:'+e.uid+'@tinhanphat','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+ymd(e.d),'DTEND;VALUE=DATE:'+ymd(end),'SUMMARY:'+esc(e.t),'TRANSP:TRANSPARENT',
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc(e.t),'TRIGGER:-P'+(e.alarm-1)+'DT15H','END:VALARM','END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n')+'\r\n';
}
function exportIcs(){
  const list=icsEvents();
  if(!list.length){showWarn('Chưa có mốc nào trong '+CAL_ICS_MONTHS+' tháng tới để đưa vào lịch.');return}
  askConfirm('Tạo tệp lịch gồm '+list.length+' mốc trong '+CAL_ICS_MONTHS+' tháng tới? Tệp chỉ ghi số người, không ghi tên phạm nhân.','Tạo tệp',()=>{
    saveBlob(new Blob([icsText(list)],{type:'text/calendar;charset=utf-8'}),'lich-moc-'+dateStamp()+'.ics');
    showWarn('Đã tạo tệp lịch. Mở tệp vừa tải về để thêm vào lịch điện thoại. Khi hồ sơ thay đổi, hãy tạo lại tệp.');
  });
}
