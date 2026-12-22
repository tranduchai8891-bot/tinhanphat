// =====================================================================================
// GIẢ ĐỊNH GIẢM ÁN: nếu được giảm thêm 3, 6, 9, 12 tháng... ở đợt tới thì hết án ngày nào
// Mỗi dòng là một lần gọi computeSentence() với tổng thời gian giảm cộng thêm mức giả định, cùng chế độ tính ngày lẻ
// của hồ sơ. Không ghi gì vào hồ sơ, lịch sử.
// =====================================================================================
const SIM_STEPS=[3,6,9,12], SIM_MAX=60;
let simSt={who:null,round:null,k:9,custom:0};     // who: khóa hồ sơ, hoặc 'calc' = kết quả đang xem
let simCalc=null;                                  // kết quả tính án đang xem (khi mở từ màn hình Kết quả)

function openSim(who){
  if(needUnlock(()=>openSim(who)))return;
  if(who)simSt.who=who;
  const desk=isDesk();
  if(desk){closeProfDetail();closeModal();closeTeamPages('sim');}
  renderSim();
  document.getElementById('simOverlay').style.display='flex';
  document.getElementById('simScroll').scrollTop=0;
  if(desk)setNav('sim');
}
function closeSim(){document.getElementById('simOverlay').style.display='none';if(isDesk())setNav(null);}
function openSimFromResult(){
  if(!lastCalcRaw)return;
  simCalc=lastCalcRaw;openSim('calc');
}
function openSimFromDetail(){
  const p=profDetailIdx!=null?loadProfiles()[profDetailIdx]:null;
  if(p)openSim(profKey(p));
}
// Người đang chấp hành án có thể đem giả định: {key, name, res}
function simPeople(){
  const t=profileToday();
  return refreshProfiles().map(p=>({p,key:profKey(p),name:p.name,r:parseVnDate(p.release)})).filter(o=>o.r&&o.r>t)
    .sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi',{sensitivity:'base'}));
}
function simBase(people){
  if(simSt.who==='calc'&&simCalc)return {name:simCalc.inp.name||'Phạm nhân đang tính',res:simCalc,p:null};
  const o=people.find(x=>x.key===simSt.who)||people[0];
  if(!o){if(simCalc&&simCalc.left>0){simSt.who='calc';return simBase(people);}return null;}
  simSt.who=o.key;
  const res=liveProfileCompute(o.p,profileToday());
  return res?{name:o.name,res,p:o.p}:null;
}
// Kết quả khi được giảm thêm k tháng
function simRun(res,k){
  if(!k)return res;
  const inp=Object.assign({},res.inp,{remMonths:res.inp.remMonths+k,remissionsSnapshot:(res.inp.remissionsSnapshot||[]).concat([{months:k}])});
  return computeSentence(inp,res.today,res.mode);
}
// rdDate: ngày xét của đợt. over = mức giảm lớn hơn thời hạn còn lại tính đến ngày xét: chỉ được giảm hết phần còn lại,
// nên thực chấp hành là thời gian đã chấp hành đến ngày xét.
function simRows(res,ks,rdDate){
  const atRd=computeSentence(res.inp,rdDate,res.mode).servedDiff;
  return ks.map(k=>{
    const r=simRun(res,k), tot=res.sentMonths+res.sD/30, rem=res.remMonths+k, over=k>0&&r.releaseDate<=rdDate;
    // Thực chấp hành = mức án trừ tổng thời gian được giảm (tạm giam được tính là đã chấp hành)
    const real=Math.max(0,res.sentMonths-rem), mon=over?atRd.years*12+atRd.months+atRd.days/30:real+res.sD/30;
    return {k,r,rem,over,realTxt:over?shortSpan(fmtDaysFull(atRd)):fmtDays(real,res.sD),half:tot/2,halfOk:mon>=tot/2-1e-9,
      endTxt:over?'Ngay khi được giảm':fmtDate(r.releaseDate), leftTxt:over?'0 ngày':fmtDaysFull(r.remainingDiff)};
  });
}
const simK=k=>k%12===0?(k/12)+' năm':(k>12?Math.floor(k/12)+' năm '+(k%12)+' tháng':k+' tháng');
function simPick(k){simSt.k=k;simSt.custom=SIM_STEPS.includes(k)?0:k;renderSim();}
function simCustomOpen(){simSt.custom=simSt.custom||15;simSt.k=simSt.custom;renderSim();const i=document.getElementById('simCus');if(i){i.focus();i.select();}}
function simCustomInput(el){
  const v=Math.max(1,Math.min(SIM_MAX,parseInt(el.value.replace(/\D/g,''))||0));
  if(!el.value.trim())return;
  simSt.custom=v;simSt.k=v;if(String(v)!==el.value)el.value=v;
  renderSim(true);
}
function renderSim(keepCtl){
  const box=document.getElementById('simBody'), people=simPeople(), base=simBase(people);
  const pr=document.getElementById('simPrint'), sub=document.getElementById('simSub');
  if(!base){
    sub.textContent='';pr.hidden=true;
    box.innerHTML='<div class="w-card tp-empty"><b>Chưa có ai để giả định.</b><br>Tính án rồi lưu hồ sơ, hoặc mở từ màn hình Kết quả.</div>';return;
  }
  const res=base.res, t=res.today, desk=isDesk();
  sub.textContent=desk?'Xem trước ngày hết án nếu được giảm thêm ở đợt tới. Không làm thay đổi hồ sơ.':base.name+' · '+fmtDays(res.sentMonths,res.sD)+' tù';
  const rounds=upcomingReviews(t,3), rd=rounds.find(r=>r.key===simSt.round)||rounds[0];simSt.round=rd.key;
  const ks=[0].concat(SIM_STEPS.concat(simSt.custom&&!SIM_STEPS.includes(simSt.custom)?[simSt.custom]:[]).sort((a,b)=>a-b));
  const rows=simRows(res,ks,rd.date), cur=rows.find(r=>r.k===simSt.k)||rows[rows.length-1], now=rows[0];
  const ctl='<div class="w-card sim-ctl" id="simCtl">'
    +'<div class="sim-f"><label for="simWho">Phạm nhân</label><select id="simWho" onchange="simSt.who=this.value;renderSim()">'
      +(simCalc&&simCalc.left>0?'<option value="calc"'+(simSt.who==='calc'?' selected':'')+'>'+escHtml(simCalc.inp.name||'Phạm nhân đang tính')+' (kết quả đang xem)</option>':'')
      +people.map(o=>'<option value="'+escHtml(o.key)+'"'+(o.key===simSt.who?' selected':'')+'>'+escHtml(o.name)+'</option>').join('')+'</select></div>'
    +'<div class="sim-f"><label for="simRound">Đợt xét</label><select id="simRound" onchange="simSt.round=this.value;renderSim()">'
      +rounds.map(r=>'<option value="'+r.key+'"'+(r.key===rd.key?' selected':'')+'>'+escHtml(r.label)+' (xét '+fmtDate(r.date)+')</option>').join('')+'</select></div>'
    +'<div class="sim-f"><span id="simKL">Nếu được giảm thêm</span><div class="sim-k" role="group" aria-labelledby="simKL">'
      +SIM_STEPS.map(k=>'<button type="button" class="'+(simSt.k===k&&!simSt.custom?'on':'')+'" aria-pressed="'+(simSt.k===k)+'" onclick="simPick('+k+')">'+k+' tháng</button>').join('')
      +'<button type="button" class="'+(simSt.custom?'on':'')+'" aria-pressed="'+!!simSt.custom+'" onclick="simCustomOpen()">Khác</button></div>'
      +(simSt.custom?'<div class="sim-cus"><input type="text" id="simCus" inputmode="numeric" maxlength="2" value="'+simSt.custom+'" oninput="simCustomInput(this)" aria-label="Số tháng được giảm thêm (1 đến '+SIM_MAX+')"></div>':'')+'</div></div>';
  // Lưu ý: hết án trước ngày xét; mức giảm vượt thời hạn còn lại
  let warn='';
  pr.hidden=res.releaseDate<=rd.date;
  const out=res.releaseDate<=rd.date;
  if(out)warn='Hết án ngày '+fmtDate(res.releaseDate)+', '+(sameDay(res.releaseDate,rd.date)?'đúng':'trước')+' ngày xét '+fmtDate(rd.date)+' nên không còn trong diện xét của đợt này.';
  else if(cur.over)warn='Mức giảm này lớn hơn thời hạn còn lại tính đến ngày xét '+fmtDate(rd.date)+'. Khi đó chỉ được giảm hết thời hạn còn lại.';
  const chk='<div class="sim-chk '+(cur.halfOk?'ok':'bad')+'"><span class="act-ic">'+icon(cur.halfOk?'tick':'x',20)+'</span><span>Thực chấp hành '+cur.realTxt+', '+(cur.halfOk?'':'chưa ')+'đủ 1/2 mức án'
    +(cur.halfOk?'':' (cần ít nhất '+fmtDays(Math.floor(cur.half),Math.round((cur.half%1)*30))+')')+'</span></div>';
  const hero='<section class="hero sim-hero"><div class="hero-l">Hết án</div><div class="hero-d'+(cur.over?' txt':'')+'" id="simDate">'+(out?fmtDate(res.releaseDate):cur.endTxt)+'</div>'
    +(out?'<div class="hero-s">Còn '+shortSpan(fmtDaysFull(res.remainingDiff))+'</div></section>'
      :'<div class="hero-s">'+(cur.over?'Giảm hết thời hạn còn lại':'Sớm hơn '+simK(cur.k)+' so với hiện nay')+'</div>'
    +'<div class="sim-two"><span>Còn lại<b>'+shortSpan(cur.leftTxt)+'</b></span><span>Tổng được giảm<b>'+(cur.over?'–':fmtDays(cur.rem,0))+'</b></span></div></section>');
  // Thanh so sánh: từ ngày bắt đến ngày hết án hiện nay
  const t0=+res.arrestDate, t1=+res.releaseDate, X=d=>Math.max(0,Math.min(100,(d-t0)/(t1-t0)*100)), nowX=X(+t);
  const bars=rows.map(o=>{const e=X(+o.r.releaseDate), a=Math.min(nowX,e);
    return '<button type="button" class="sim-r'+(o===cur?' on':'')+'"'+(o.k?' onclick="simPick('+o.k+')" aria-pressed="'+(o===cur)+'"':' disabled')+'><span class="n">'+(o.k?'Giảm '+simK(o.k):'Hiện nay')+'</span><span class="d">'+o.endTxt+'</span>'
      +'<span class="bar"><i class="p0" style="left:0;width:'+a.toFixed(2)+'%"></i><i class="p1" style="left:'+a.toFixed(2)+'%;width:'+Math.max(0,e-a).toFixed(2)+'%"></i>'+(o.k?'<i class="p2" style="left:'+e.toFixed(2)+'%;width:'+(100-e).toFixed(2)+'%"></i>':'')+'</span></button>';}).join('');
  const y0=res.arrestDate.getFullYear(), y1=res.releaseDate.getFullYear(), st=Math.max(1,Math.ceil((y1-y0)/7));let yrs='';
  for(let y=y0+1;y<=y1;y+=st)yrs+='<span style="left:'+X(+new Date(y,0,1)).toFixed(2)+'%">'+y+'</span>';
  const cmp='<section class="w-card"><div class="sim-hh"><h2 class="sim-h">So sánh</h2><div class="sim-lg"><span><i style="background:#5c0d0d"></i>Đã qua</span><span><i style="background:#c96a5f"></i>Còn lại</span><span><i style="background:#d8ad55"></i>Được giảm thêm</span></div></div>'
    +bars+'<div class="sim-ax" aria-hidden="true">'+yrs+'</div></section>';
  const tbl='<div class="w-card sim-tbl"><table><thead><tr><th scope="col">Giả định</th><th scope="col">Hết án</th><th scope="col">Còn lại</th><th scope="col">Tổng được giảm</th><th scope="col">Thực chấp hành so với 1/2 mức án</th></tr></thead><tbody>'
    +rows.map(o=>'<tr'+(o===cur?' class="on"':'')+'><th scope="row">'+(o.k?'Giảm '+simK(o.k):'Không giảm thêm')+'</th><td class="b">'+o.endTxt+'</td><td>'+shortSpan(o.leftTxt)+'</td><td>'+(o.over?'–':fmtDays(o.rem,0))+'</td>'
      +'<td><span class="'+(o.halfOk?'yes':'no')+'">'+icon(o.halfOk?'tick':'x',16)+o.realTxt+', '+(o.halfOk?'đủ 1/2':'chưa đủ 1/2')+'</span></td></tr>').join('')+'</tbody></table></div>';
  const rest=hero+(warn?'<div class="sim-chk note"><span class="act-ic">'+icon('flag',19)+'</span><span>'+warn+'</span></div>':'')+(out?'':chk+cmp+tbl)
    +'<p class="sim-note">Chỉ để tham khảo, không ghi vào hồ sơ. Mức giảm do cơ quan có thẩm quyền quyết định.</p>';
  if(keepCtl&&document.getElementById('simRest'))document.getElementById('simRest').innerHTML=rest;   // đang gõ số tháng: giữ nguyên ô nhập
  else box.innerHTML=ctl+'<div class="sim-in" id="simRest">'+rest+'</div>';
}
function printSim(){
  const base=simBase(simPeople());if(!base)return;
  const res=base.res, ks=[0].concat(SIM_STEPS.concat(simSt.custom&&!SIM_STEPS.includes(simSt.custom)?[simSt.custom]:[]).sort((a,b)=>a-b)), 
    rd=upcomingReviews(res.today,3).find(r=>r.key===simSt.round)||upcomingReviews(res.today,1)[0], rows=simRows(res,ks,rd.date);
  openPrintInfo(()=>{
    const e=escHtml;
    const body='<p class="pr-p">Họ và tên: <b>'+e(base.name)+'</b>. Ngày bắt: '+fmtDate(res.arrestDate)+'. Mức án: '+e(fmtDays(res.sentMonths,res.sD))+'. Tạm giam: '+e(fmtDays(res.preDetMonths,res.pdD))+'. Đã được giảm: '+e(fmtDays(res.remMonths,0))+'.</p>'
      +'<table class="pr-table"><thead><tr><th>Giả định</th><th>Ngày hết án</th><th>Thời hạn còn lại</th><th>Tổng được giảm</th><th>Thực chấp hành so với 1/2 mức án</th></tr></thead><tbody>'
      +rows.map(o=>'<tr><td>'+(o.k?'Giảm thêm '+simK(o.k):'Không giảm thêm')+'</td><td class="c"><b>'+o.endTxt+'</b></td><td>'+e(shortSpan(o.leftTxt))+'</td><td>'+(o.over?'–':e(fmtDays(o.rem,0)))+'</td><td>'+e(o.realTxt)+', '+(o.halfOk?'đủ 1/2':'chưa đủ 1/2')+'</td></tr>').join('')
      +'</tbody></table><p class="pr-p pr-note">Ghi chú: Số liệu giả định, chỉ mang tính tham khảo. Mức giảm do cơ quan có thẩm quyền quyết định.</p>';
    printDoc('BẢNG SO SÁNH NGÀY HẾT ÁN KHI ĐƯỢC GIẢM THÊM','Tính đến ngày '+fmtDate(res.today)+' · đợt '+rd.label+' (ngày xét '+fmtDate(rd.date)+') · '+CALC_MODE_NAME[res.mode],body,false);
  });
}
