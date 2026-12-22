// =====================================================================================
// TỔNG QUAN ĐỘI: SỐ LIỆU THEO NGÀY ĐANG XEM + DÒNG THỜI GIAN CỦA ĐỘI
// Ngày bắt, mốc 1/3, 1/2, ngày hết án lấy nguyên từ hồ sơ (refreshProfiles đã tính lại); ở đây chỉ so ngày,
// không có phép tính án nào riêng. "Còn ... năm ... tháng" lấy từ liveProfileValues() tại ngày đang xem.
// =====================================================================================
let tlAt=null;            // ngày đang xem (null = hôm nay); không lưu lại, mở trang là về hôm nay
let tlAll=false;          // hiện hết hay chỉ TL_SHOW người
let tlPeople=[];
const TL_DAYS=1096, TL_SHOW=8;

function teamDate(){const t=profileToday();return tlAt&&tlAt>t?tlAt:t;}
function teamPeople(ps){
  const today=profileToday();
  return ps.map((p,i)=>{
    const esc=p.data&&Array.isArray(p.data.escapes)?p.data.escapes.map(e=>({f:parseVnDate(e.from),t:parseVnDate(e.to)})).filter(e=>e.f&&e.t):[];
    return {p,i,a:parseVnDate(p.arrestDate),m33:parseVnDate(p.m33),m50:parseVnDate(p.m50),r:parseVnDate(p.release),esc};
  }).filter(o=>o.a&&o.r)
    // gần hết án nhất lên trên; người đã hết án (tính đến hôm nay) xuống cuối
    .sort((x,y)=>((x.r<today)-(y.r<today))||(x.r-y.r)||String(x.p.name).localeCompare(String(y.p.name),'vi'));
}
// Người hết án đúng ngày đang xem vẫn tính là đang chấp hành (còn phải làm thủ tục trong ngày)
function teamCounts(at){
  const on=tlPeople.filter(o=>o.r>=at);
  return {dang:on.length, sap:on.filter(o=>dayDiff(o.r,at)<=30).length,
    ba:on.filter(o=>o.m33&&o.m33<=at).length, hai:on.filter(o=>o.m50&&o.m50<=at).length};
}
function missingArrival(ps){
  const today=profileToday();
  return ps.map((p,i)=>({p,i})).filter(o=>{const r=parseVnDate(o.p.release);
    return !(r&&r<today)&&!(o.p.data&&parseStrictDateText(o.p.data.arrival));});
}

// ----- Dòng thời gian -----
function tlAxis(){
  const lo=new Date(Math.min(...tlPeople.map(o=>+o.a))), hi=new Date(Math.max(...tlPeople.map(o=>+o.r),+new Date(profileToday().getFullYear()+1,0,1)));
  const t0=+new Date(lo.getFullYear(),0,1), t1=+new Date(hi.getFullYear()+1,0,1);
  return {t0,t1,x:d=>Math.max(0,Math.min(100,(d-t0)/(t1-t0)*100)),y0:lo.getFullYear(),y1:hi.getFullYear()+1};
}
function tlStatus(o,at){
  const d=dayDiff(o.r,at);
  if(d<0)return ['done','đã hết án '+fmtDate(o.r)];
  if(d===0)return ['red','hết án đúng ngày này'];
  if(d<=60)return [d<=30?'red':'','còn '+d+' ngày'];
  const v=liveProfileValues(o.p,at);
  const parts=((v&&v.remaining||'').match(/\d+\s*(năm|tháng)/g)||[]).filter(x=>!/^0\s/.test(x));
  return ['', 'còn '+(parts.join(' ')||d+' ngày')];
}
function teamTimelineHTML(at){
  if(!tlPeople.length)return '';
  const ax=tlAxis(), shown=tlAll?tlPeople:tlPeople.slice(0,TL_SHOW), pc=v=>v.toFixed(2)+'%';
  const span=ax.y1-ax.y0, step=span<=6?1:(span<=12?2:(span<=20?3:5));
  let years='';
  for(let y=ax.y0+1;y<ax.y1;y+=step)years+='<span style="left:'+pc(ax.x(new Date(y,0,1)))+'">'+y+'</span>';
  return '<div class="tl-card" id="tlCard"><div class="card-title">Dòng thời gian của đội</div>'
    +'<div class="tl-lg"><span><i style="width:14px;height:8px;background:#d32f2f"></i>Đã chấp hành</span><span><i style="width:3px;height:12px;background:#e0a100"></i>1/3</span>'
    +'<span><i style="width:3px;height:12px;background:#1e4b8f"></i>1/2</span><span><i style="width:2px;height:14px;background:#3a0808"></i>Ngày đang xem</span>'
    +(shown.some(o=>o.esc.length)?'<span><i style="width:14px;height:8px;background:#e08a3c"></i>Trốn/tạm đình chỉ</span>':'')+'</div>'
    +'<div id="tlRows">'+shown.map((o,k)=>{
      const s=ax.x(o.a), e=ax.x(o.r);
      return '<button type="button" class="tl-p" data-k="'+k+'" onclick="openProfDetail('+o.i+')"><span class="tl-pt"><span class="tl-pn">'+escHtml(o.p.name)+'</span><span class="tl-ps"></span></span>'
        +'<span class="tl-tr"><i class="b0" style="left:'+pc(s)+';width:'+pc(e-s)+'"></i><i class="b1" style="left:'+pc(s)+'"></i>'
        +o.esc.map(x=>'<i class="be" style="left:'+pc(ax.x(x.f))+';width:'+pc(ax.x(x.t)-ax.x(x.f))+'"></i>').join('')
        +(o.m33?'<i class="m3" style="left:'+pc(ax.x(o.m33))+'"></i>':'')+(o.m50?'<i class="m2" style="left:'+pc(ax.x(o.m50))+'"></i>':'')+'<i class="at"></i></span></button>';
    }).join('')+'</div>'
    +'<div class="tl-ax" aria-hidden="true">'+years+'</div>'
    +(tlPeople.length>TL_SHOW?'<button type="button" class="tl-more" onclick="tlToggleAll()">'+(tlAll?'Thu gọn':'Xem tất cả '+tlPeople.length+' người')+'</button>':'')
    +'</div>';
}
function teamDateHTML(at){
  const today=profileToday(), d=dayDiff(at,today);
  const jumps=[{t:'Hôm nay',s:'',d:0}].concat(upcomingReviews(today,3).map(r=>({t:fmtDate(r.date).replace(/\/20(\d\d)$/,'/$1'),s:'xét '+r.label.replace(/^Tết Nguyên Đán/,'Tết').replace(/-1\/5\/\d+$/,'').replace(/\/20\d\d$/,'').replace(/ 20\d\d$/,''),d:dayDiff(r.date,today)})));
  return '<div class="tl-card" id="tlDateCard"><div class="tl-dh"><label for="tlRange">Xem đội vào ngày</label>'
    +'<button type="button" class="tl-date" id="tlDateBtn" onclick="openHalfDate()" aria-label="Nhập ngày cần xem">'+icon('cal',16)+'<span>'+fmtDate(at)+'</span></button></div>'
    +'<input type="range" class="tl-range" id="tlRange" min="0" max="'+TL_DAYS+'" step="1" value="'+Math.min(TL_DAYS,d)+'" oninput="tlSlide(+this.value)" aria-valuetext="'+fmtDate(at)+'">'
    +'<div class="tl-jump" role="group" aria-label="Chọn nhanh ngày">'+jumps.map(j=>'<button type="button" data-d="'+j.d+'" onclick="tlSlide('+j.d+')">'+j.t+(j.s?'<small>'+escHtml(j.s)+'</small>':'')+'</button>').join('')+'</div></div>';
}
// Cập nhật tại chỗ theo ngày đang xem (không dựng lại trang nên kéo mượt, không chớp)
function paintTeam(){
  const at=teamDate(), box=document.getElementById('teamBody');
  if(!box||!tlPeople.length)return;
  document.getElementById('teamDate').textContent='(ngày '+fmtDate(at)+')';
  const n=teamCounts(at);
  box.querySelectorAll('.tp-stat-v[data-n]').forEach(e=>{e.textContent=n[e.dataset.n];});
  const rows=document.querySelectorAll('#tlRows .tl-p');
  if(rows.length){
    const ax=tlAxis(), x=ax.x(at);
    rows.forEach(b=>{
      const o=tlPeople[+b.dataset.k]; if(!o)return;
      const [c,t]=tlStatus(o,at), st=b.querySelector('.tl-ps'), s=ax.x(o.a);
      st.className='tl-ps'+(c?' '+c:''); st.textContent=t;
      b.classList.toggle('out',o.r<at);
      b.querySelector('.b1').style.width=Math.max(0,ax.x(Math.min(+at,+o.r))-s).toFixed(2)+'%';
      b.querySelector('.at').style.left=x.toFixed(2)+'%';
    });
  }
  const d=dayDiff(at,profileToday()), rg=document.getElementById('tlRange'), db=document.getElementById('tlDateBtn');
  if(rg){if(+rg.value!==Math.min(TL_DAYS,d))rg.value=Math.min(TL_DAYS,d);rg.setAttribute('aria-valuetext',fmtDate(at));}
  if(db)db.querySelector('span').textContent=fmtDate(at);
  document.querySelectorAll('.tl-jump button').forEach(b=>{const on=+b.dataset.d===d;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  const hl=document.getElementById('tpHalfList');
  if(hl){hl.innerHTML=halfRows(teamHalfList(loadProfiles(),at),at);document.getElementById('tpHalfNote').textContent='Tính đến ngày '+fmtDate(at);}
}
let tlRaf=0;
function tlSlide(days){
  const t=profileToday();
  tlAt=days>0?new Date(t.getFullYear(),t.getMonth(),t.getDate()+days):null;
  if(!tlRaf)tlRaf=requestAnimationFrame(()=>{tlRaf=0;paintTeam();});
}
function setTeamDate(d){const t=profileToday();tlAt=d&&d>t?d:null;paintTeam();}
function tlToggleAll(){
  tlAll=!tlAll;
  const c=document.getElementById('tlCard');
  if(c)c.outerHTML=teamTimelineHTML(teamDate());
  paintTeam();
  if(!tlAll)document.getElementById('tlCard').scrollIntoView({block:'start',behavior:'smooth'});
}
