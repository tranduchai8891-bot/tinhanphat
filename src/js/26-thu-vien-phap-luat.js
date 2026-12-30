// ===== Thư viện pháp luật =====
// Chỉ để tra cứu văn bản, KHÔNG tham gia tính án. Văn bản nằm ở src/luat (xem tools/nen-luat.mjs), nhúng sẵn dạng nén
// nên dùng được khi không có mạng; chỉ giải nén khi mở thư viện lần đầu.
// Ngày hiệu lực lấy từ chính văn bản: BLHS Điều 414; BLTTHS Điều 526 (có điều hiệu lực riêng).
const LIB_DOCS=[
  {id:'blhs',ten:'Bộ luật Hình sự 2026',so:'36/2026/QH16',goi:'Bộ luật Hình sự số 36/2026/QH16',ghi:'417 điều, thay Bộ luật Hình sự 2015',hl:'2027-03-01',ds:/^(blhs|bo luat hinh su|hinh su)$/},
  {id:'bltths',ten:'Bộ luật Tố tụng hình sự 2026',so:'50/2026/QH16',goi:'Bộ luật Tố tụng hình sự số 50/2026/QH16',ghi:'527 điều, thay Bộ luật Tố tụng hình sự 2015',hl:'2027-03-01',ds:/^(bltths|tths|bo luat to tung hinh su|to tung hinh su|to tung)$/,
    rieng:{134:'2028-01-01',112:'2026-12-03',113:'2026-12-03',114:'2026-12-03',115:'2026-12-03',116:'2026-12-03',117:'2026-12-03'},
    luuy:{111:'Riêng điểm đ khoản 3 có hiệu lực từ 03/12/2026.'}},
  {id:'nd170',ten:'Nghị định 170, Mục 4',so:'170/2026/NĐ-CP',goi:'Nghị định số 170/2026/NĐ-CP',ghi:'Điều 21–29, xếp loại chấp hành án phạt tù',hl:'2026-07-01',ds:/^(nd ?170|nghi dinh 170|nghi dinh)$/},
  {id:'phuluc',ten:'Phụ lục điều kiện xét giảm',ghi:'Theo Nghị quyết 03/2024/NQ-HĐTP và Điều 123 Luật Tư pháp người chưa thành niên',html:'annexContent'}
];
const LIB_PIN_KEY='prison_lib_pins', LIB_FS_KEY='prison_lib_fs', LIB_FS=[14,15.5,17,19], LIB_MAX=40;
const libData={};                       // id -> {info,heads,arts}
let libDoc=null;                        // văn bản đang duyệt ở danh mục (null: trang đầu thư viện)
let libRd=null;                         // điều đang đọc: {id,n}; n=0 là phần mở đầu văn bản
let libHits=[], libShown=LIB_MAX, libTimer=null, libMark='', libReady=null, libListTop={};

// ---- Giải nén và đọc văn bản ----
// Bộ giải nén deflate tối giản, dùng khi trình duyệt chưa có DecompressionStream (iPhone dưới iOS 16.4)
function inflateRaw(src){
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  let out=new Uint8Array(src.length*8), n=0, p=0, buf=0, cnt=0;
  const bits=k=>{while(cnt<k){if(p>=src.length)throw new Error('dữ liệu cụt');buf|=src[p++]<<cnt;cnt+=8;}const v=buf&((1<<k)-1);buf>>>=k;cnt-=k;return v;};
  const need=k=>{if(n+k>out.length){const o=new Uint8Array(Math.max(out.length*2,n+k));o.set(out);out=o;}};
  const table=lens=>{const c=new Uint16Array(16),o=new Uint16Array(16),s=new Uint16Array(lens.length);lens.forEach(l=>c[l]++);c[0]=0;for(let i=1;i<15;i++)o[i+1]=o[i]+c[i];lens.forEach((l,i)=>{if(l)s[o[l]++]=i;});return {c,s};};
  const sym=t=>{let code=0,first=0,idx=0;for(let l=1;l<16;l++){code|=bits(1);const c=t.c[l];if(code-c<first)return t.s[idx+code-first];idx+=c;first=(first+c)<<1;code<<=1;}throw new Error('mã hỏng');};
  let last=0;
  while(!last){
    last=bits(1);const type=bits(2);
    if(type===0){buf=cnt=0;const len=src[p]|src[p+1]<<8;p+=4;need(len);out.set(src.subarray(p,p+len),n);n+=len;p+=len;continue;}
    if(type===3)throw new Error('khối hỏng');
    let lt,dt;
    if(type===1){lt=table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dt=table(Array(30).fill(5));}
    else{
      const hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,cl=Array(19).fill(0);
      for(let i=0;i<hc;i++)cl[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3);
      const ct=table(cl),ls=[];
      while(ls.length<hl+hd){const s=sym(ct);if(s<16)ls.push(s);else{const v=s===16?ls[ls.length-1]:0;let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(r--)ls.push(v);}}
      lt=table(ls.slice(0,hl));dt=table(ls.slice(hl));
    }
    for(;;){
      const s=sym(lt);
      if(s===256)break;
      if(s<256){need(1);out[n++]=s;continue;}
      const len=LB[s-257]+bits(LE[s-257]),d=sym(dt),dist=DB[d]+bits(DE[d]);
      need(len);for(let i=0;i<len;i++,n++)out[n]=out[n-dist];
    }
  }
  return out.subarray(0,n);
}
async function libText(id){
  const bin=atob(document.getElementById('luat-'+id).textContent.trim()), u8=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  let raw=null;
  try{if(typeof DecompressionStream!=='undefined')raw=new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}catch(e){raw=null;}
  return new TextDecoder('utf-8').decode(raw||inflateRaw(u8));
}
function libParse(txt){
  const d={info:[],heads:[],arts:[],at:{}};
  let cur=null, cap=[null,null,null];
  txt.split('\n').forEach(l=>{
    if(!l)return;
    let m;
    if(l.startsWith('! '))d.info.push(l.slice(2));
    else if((m=/^(#{1,3}) ([^|]+)\|(.*)$/.exec(l))){
      const lv=m[1].length-1, h={lv,so:m[2],ten:m[3],arts:[]};
      d.heads.push(h);cap[lv]=h;for(let i=lv+1;i<3;i++)cap[i]=null;
    }else if((m=/^@ (\d+)\|(.*)$/.exec(l))){
      cur={n:+m[1],t:m[2],p:[],cap:cap.filter(Boolean)};
      if(cur.cap.length)cur.cap[cur.cap.length-1].arts.push(cur);
      d.at[cur.n]=d.arts.length;d.arts.push(cur);
    }else if(cur)cur.p.push(l);
  });
  return d;
}
function libLoad(){
  if(!libReady)libReady=Promise.all(LIB_DOCS.filter(d=>!d.html).map(async d=>{libData[d.id]=libParse(await libText(d.id));})).catch(e=>{libReady=null;throw e;});
  return libReady;
}

// ---- Tiện ích ----
const libMeta=id=>LIB_DOCS.find(d=>d.id===id);
const libEsc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const libFold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');   // bỏ dấu, giữ nguyên độ dài chuỗi
const libDate=iso=>{const [y,m,d]=iso.split('-');return d+'/'+(+m>2?+m:m)+'/'+y;};                       // cách ghi trong văn bản: 01/3/2027
const libToday=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');};
function libStatus(id,no){
  const m=libMeta(id);if(!m.hl)return null;
  const from=(no&&m.rieng&&m.rieng[no])||m.hl, on=libToday()>=from;
  return {on,txt:on?'Đang có hiệu lực':'Hiệu lực từ '+libDate(from),from};
}
const libBadge=s=>s?'<span class="lib-st'+(s.on?' on':'')+'">'+s.txt+'</span>':'';
function libPins(){try{const a=JSON.parse(localStorage.getItem(LIB_PIN_KEY)||'[]');return Array.isArray(a)?a.filter(p=>p&&libMeta(p.d)&&Number.isInteger(p.n)):[];}catch(e){return [];}}
const libSame=(id,no)=>p=>p.d===id&&p.n===no;

// ---- Mở, đóng, quay lại ----
function libIsOpen(){const o=document.getElementById('libOverlay');return !!o&&o.style.display==='flex';}
function openLib(id,no){
  document.getElementById('libOverlay').style.display='flex';
  let fs=1;try{const v=localStorage.getItem(LIB_FS_KEY);if(v!==null&&LIB_FS[+v])fs=+v;}catch(e){}
  libSetFs(fs,true);
  if(id)libOpenDoc(id,no);else{libDoc=null;libRd=null;libResetQ();libRenderArt();libRenderList();}
  try{(isDesk()?document.getElementById('libQ'):document.getElementById('lib')).focus({preventScroll:true});}catch(e){}
  libLoad().then(()=>{if(libIsOpen()){libRenderList();if(id)libRenderArt();}},()=>{
    document.getElementById('libList').innerHTML='<p class="lib-none">Không mở được văn bản. Hãy tải lại ứng dụng rồi thử lại.</p>';});
}
function closeLib(){clearTimeout(libTimer);document.getElementById('libOverlay').style.display='none';}
function libReading(){return document.getElementById('lib').classList.contains('reading');}
function libBack(){
  if(libReading()&&!isDesk()){                      // điện thoại: từ điều luật về danh sách, giữ chỗ đang xem
    libRd=null;libRenderArt();
    const box=document.getElementById('libList');
    if(libDoc&&box.dataset.key===libKey()){box.scrollTop=libListTop[libKey()]||0;libHead();}   // danh mục còn nguyên, chỉ hiện lại
    else libRenderList(true);
    return;
  }
  if(document.getElementById('libQ').value){libClear();return;}
  libDoc=null;libRenderList(true);
}
function libEscKey(){if(document.getElementById('libBackBtn').hidden)closeLib();else libBack();}
function libOpenDoc(id,no){
  if(!libReading())libKeepTop();
  libMark='';
  if(libMeta(id).html)libRd={id,n:0};                 // phụ lục: đọc ngay, không có danh mục điều
  else{libDoc=id;libRd=no==null?(isDesk()?libRd:null):{id,n:no};libResetQ();}
  libRenderArt();libRenderList(libMeta(id).html);
}
function libOpenArt(id,no,mark){
  if(!libReading())libKeepTop();
  libRd={id,n:no};libMark=mark||'';
  libRenderArt();
  libMarkRow();
}
// Danh mục giữ nguyên các chương đang mở; chỉ tô lại dòng đang đọc, chương chứa điều đó đang gập thì mở ra
function libMarkRow(){
  const box=document.getElementById('libList');
  box.querySelectorAll('.lib-row.on').forEach(r=>r.classList.remove('on'));
  if(!libRd)return;
  const tim=()=>box.querySelector('[data-k="'+libRd.id+'-'+libRd.n+'"]');
  if(!tim()&&libDoc===libRd.id)box.querySelectorAll('.lib-ch:not(.open)').forEach(c=>{if(libRd.n>=+c.dataset.a&&libRd.n<=+c.dataset.b)c.querySelector('.lib-chb').click();});
  const r=tim();
  if(r&&isDesk()){r.classList.add('on');
    const a=r.getBoundingClientRect(),b=box.getBoundingClientRect();
    if(a.top<b.top)box.scrollTop-=b.top-a.top+40;else if(a.bottom>b.bottom)box.scrollTop+=a.bottom-b.bottom+40;}
}
function libStep(d){
  const D=libData[libRd.id], i=D.at[libRd.n]+d;
  if(D.arts[i])libOpenArt(libRd.id,D.arts[i].n);
}

// ---- Danh mục ----
const libKey=()=>(libDoc||'')+'|'+document.getElementById('libQ').value;
function libKeepTop(){libListTop[libKey()]=document.getElementById('libList').scrollTop;}
function libRenderList(keep){
  const box=document.getElementById('libList'), q=document.getElementById('libQ').value.trim(), m=libDoc?libMeta(libDoc):null;
  document.getElementById('libQ').placeholder=m?(m.id==='nd170'?'Tìm trong nghị định này':'Tìm trong bộ luật này'):'Số điều hoặc từ khóa';
  document.getElementById('libClr').hidden=!q;
  if(q)libRenderHits();
  else if(m)libRenderToc(m);
  else libRenderHome();
  box.dataset.key=libKey();
  box.scrollTop=keep?(libListTop[libKey()]||0):0;
  if(!keep&&libRd)libMarkRow();
  libHead();
}
function libHead(){
  const read=libRd&&!isDesk(), m=read?libMeta(libRd.id):libDoc?libMeta(libDoc):null;
  document.getElementById('libTitle').textContent=!m?'Thư viện pháp luật':read&&m.html?'Phụ lục':read&&libRd.n?'Điều '+libRd.n:m.ten;
  document.getElementById('libBackBtn').hidden=!(read||libDoc||document.getElementById('libQ').value);
}
function libRenderHome(){
  let h='<div class="lib-cards">'+LIB_DOCS.map(d=>'<button type="button" class="lib-card" onclick="libOpenDoc(\''+d.id+'\')"><b>'+d.ten+'</b>'+(d.so?'<span>Số '+d.so+'</span>':'')+'<span>'+d.ghi+'</span>'+libBadge(libStatus(d.id))+'</button>').join('')+'</div>';
  const pins=libPins();
  if(pins.length)h+='<h3 class="lib-sub">Đã ghim</h3>'+pins.map(p=>{const D=libData[p.d], a=D&&D.arts[D.at[p.n]];return a?libRow(p.d,a,'<small>'+libMeta(p.d).ten+'</small>'):'';}).join('');
  document.getElementById('libList').innerHTML=h;
}
const libOn=(id,n)=>isDesk()&&!!libRd&&libRd.id===id&&libRd.n===n;
const libRow=(id,a,sub)=>'<button type="button" class="lib-row'+(libOn(id,a.n)?' on':'')+'" data-k="'+id+'-'+a.n+'" onclick="libOpenArt(\''+id+'\','+a.n+')"><b>Điều '+a.n+'</b><span>'+libEsc(a.t)+(sub||'')+'</span></button>';
function libRenderToc(m){
  const box=document.getElementById('libList'), D=libData[m.id];
  if(!D){box.innerHTML='<p class="lib-none">Đang mở văn bản…</p>';return;}
  const s=libStatus(m.id);
  let h='<div class="lib-info">Số '+m.so+libBadge(s)+'</div>';
  if(m.rieng&&!s.on)h+='<p class="lib-note">Có điều hiệu lực riêng: Điều 111 (điểm đ khoản 3), 112–117 từ 03/12/2026; Điều 134 từ 01/01/2028.</p>';
  const nho=D.heads.length<3;                        // văn bản ngắn: hiện sẵn các điều
  D.heads.forEach((c,i)=>{
    if(c.lv===0){h+='<h3 class="lib-part">'+libEsc(c.so)+'. '+libEsc(c.ten)+'</h3>';
      if(c.arts.length)h+=c.arts.map(a=>libRow(m.id,a)).join('');
      return;}
    if(c.lv===2&&!nho)return;                         // mục nằm trong chương
    const all=[c];if(c.lv===1)for(let j=i+1;j<D.heads.length&&D.heads[j].lv===2;j++)all.push(D.heads[j]);
    const arts=all.flatMap(x=>x.arts), has=!!libRd&&libRd.id===m.id&&arts.some(a=>a.n===libRd.n);
    const open=nho||has;
    h+='<div class="lib-ch'+(open?' open':'')+'" data-a="'+arts[0].n+'" data-b="'+arts[arts.length-1].n+'"><button type="button" class="lib-chb" aria-expanded="'+open+'" onclick="libToggle(this,\''+m.id+'\','+i+')"><span><b>'+libEsc(c.so)+'</b>'+libEsc(c.ten)+'</span><small>'+(arts.length>1?'Điều '+arts[0].n+'–'+arts[arts.length-1].n:'Điều '+arts[0].n)+'</small></button><div class="lib-chl">'+(open?libChapter(m.id,i):'')+'</div></div>';
  });
  h+='<button type="button" class="lib-row lib-pre" onclick="libOpenArt(\''+m.id+'\',0)"><span>Phần mở đầu, ngày thông qua, người ký</span></button>';
  box.innerHTML=h;
}
function libChapter(id,i){
  const H=libData[id].heads;
  let h=H[i].arts.map(a=>libRow(id,a)).join('');
  if(H[i].lv===1)for(let j=i+1;j<H.length&&H[j].lv===2;j++)h+='<h4 class="lib-muc">'+libEsc(H[j].so)+'. '+libEsc(H[j].ten)+'</h4>'+H[j].arts.map(a=>libRow(id,a)).join('');
  return h;
}
function libToggle(btn,id,i){
  const w=btn.parentElement, on=w.classList.toggle('open'), l=w.querySelector('.lib-chl');
  btn.setAttribute('aria-expanded',on);
  if(on&&!l.firstChild)l.innerHTML=libChapter(id,i);
}

// ---- Tìm kiếm: gõ số điều, gõ có dấu hoặc không dấu ----
function libResetQ(){clearTimeout(libTimer);document.getElementById('libQ').value='';}
function libClear(){libResetQ();libRenderList(true);if(isDesk())document.getElementById('libQ').focus();}
function libTyping(){clearTimeout(libTimer);libTimer=setTimeout(()=>{libShown=LIB_MAX;libLoad().then(()=>libRenderList());},160);}
const libIsW=c=>!!c&&/[\p{L}\d]/u.test(c);
function libFind(hay,needle,from){                    // chỉ tính khi bắt đầu ở đầu một từ
  for(let i=hay.indexOf(needle,from||0);i>=0;i=hay.indexOf(needle,i+1))if(!libIsW(hay[i-1]))return i;
  return -1;
}
function libSearch(raw,scope){
  const q=raw.trim().replace(/\s+/g,' ').normalize('NFC').toLowerCase(), fq=libFold(q), marks=fq!==q;
  const num=/^(?:dieu|d\.?)? ?(\d{1,3})(?: (?:cua )?(.+))?$/.exec(fq), ids=LIB_DOCS.filter(d=>!d.html&&(!scope||d.id===scope)).map(d=>d.id);
  if(num){
    const doc=num[2]&&LIB_DOCS.find(d=>d.ds&&d.ds.test(num[2]));
    if(!num[2]||doc){
      const r=(doc?[doc.id]:ids).filter(id=>num[1] in libData[id].at).map(id=>({id,a:libData[id].arts[libData[id].at[num[1]]],s:100}));
      if(r.length||/^d/.test(fq))return r;
    }
  }
  if(fq.length<2)return [];
  const ws=(marks?q:fq).split(' ').filter(w=>w.length>1||/\d/.test(w)), nd=marks?q:fq, out=[];
  ids.forEach(id=>libData[id].arts.forEach(a=>{
    if(!a.low){a.full=a.t+'\n'+a.p.join('\n');a.low=a.full.toLowerCase();a.fold=libFold(a.full);}
    const h=marks?a.low:a.fold, tl=a.t.length, i=libFind(h,nd);
    let s=0,at=i;
    if(i>=0)s=i<tl?(i===0||/^toi $/.test(a.fold.slice(0,i))?90:80):50+Math.min(9,h.split(nd).length-1);
    else if(ws.length>1){
      const pos=ws.map(w=>libFind(h,w));
      if(pos.every(x=>x>=0)){at=Math.min(...pos);s=pos.every(x=>x<tl)?40:10;}
    }
    if(s)out.push({id,a,s,at,w:i>=0?[nd]:ws});
  }));
  return out.sort((x,y)=>y.s-x.s);
}
function libHl(txt,words,marks){                      // tô các từ khớp; vị trí tính trên chuỗi đã bỏ dấu, độ dài như nhau
  const h=marks?txt.toLowerCase():libFold(txt), hit=[];
  words.forEach(w=>{for(let i=libFind(h,w);i>=0;i=libFind(h,w,i+w.length))hit.push([i,i+w.length]);});
  hit.sort((a,b)=>a[0]-b[0]);
  let o='',p=0;
  hit.forEach(([a,b])=>{if(a<p)return;o+=libEsc(txt.slice(p,a))+'<mark>'+libEsc(txt.slice(a,b))+'</mark>';p=b;});
  return o+libEsc(txt.slice(p));
}
function libRenderHits(){
  const raw=document.getElementById('libQ').value, box=document.getElementById('libList'), scope=libDoc;
  if(LIB_DOCS.some(d=>!d.html&&!libData[d.id])){box.innerHTML='<p class="lib-none">Đang mở văn bản…</p>';return;}
  libHits=libSearch(raw,scope);
  const marks=libFold(raw)!==raw.toLowerCase();
  let h='<p class="lib-count" role="status">'+(libHits.length?libHits.length+' điều':'Không thấy điều nào khớp')+(scope?' trong '+libMeta(scope).ten:'')+'</p>';
  if(scope&&libHits.length<3)h+='<button type="button" class="lib-wide" onclick="libWide()">Tìm trong mọi văn bản</button>';
  const loose=libHits.findIndex(r=>r.w&&r.w.length>1);
  h+=libHits.slice(0,libShown).map((r,i)=>{
    const t=r.w?libHl(r.a.t,r.w,marks):libEsc(r.a.t);
    let sub='';
    if(r.w&&r.at>=r.a.t.length){
      let s=Math.max(r.a.full.lastIndexOf('\n',r.at)+1,r.at-46), e=r.a.full.indexOf('\n',r.at);e=e<0?r.a.full.length:e;if(e>r.at+92)e=r.a.full.lastIndexOf(' ',r.at+92);
      if(s>0&&r.a.full[s-1]!=='\n')s=r.a.full.indexOf(' ',s)+1;
      const c=r.a.full.slice(s,e);sub='<em>'+(s&&r.a.full[s-1]!=='\n'?'… ':'')+libHl(c,r.w,marks)+(e<r.a.full.length&&r.a.full[e]!=='\n'?'…':'')+'</em>';
    }
    return (i===loose?'<p class="lib-sub">'+(i?'Có đủ các từ, không liền nhau':'Không có cụm từ liền nhau; các điều sau có đủ các từ')+'</p>':'')+'<button type="button" class="lib-row'+(libOn(r.id,r.a.n)?' on':'')+'" data-k="'+r.id+'-'+r.a.n+'" onclick="libOpenHit('+i+')"><b>Điều '+r.a.n+'</b><span>'+t+sub+(scope?'':'<small>'+libMeta(r.id).ten+'</small>')+'</span></button>';
  }).join('');
  if(libHits.length>libShown)h+='<button type="button" class="lib-wide" onclick="libMore()">Xem thêm '+Math.min(LIB_MAX,libHits.length-libShown)+' điều</button>';
  box.innerHTML=h;
}
function libMore(){libKeepTop();libShown+=LIB_MAX;libRenderList(true);}
function libWide(){libDoc=null;libRenderList();}
function libOpenHit(i){
  const r=libHits[i];
  libOpenArt(r.id,r.a.n,r.w?r.w.join('\u0001'):'');
}

// ---- Đọc điều luật ----
function libRenderArt(){
  const L=document.getElementById('lib'), box=document.getElementById('libArt'), pn=document.getElementById('libPn'), m=libRd?libMeta(libRd.id):null;
  L.classList.toggle('reading',!!m);
  pn.hidden=true;
  if(!m){box.innerHTML='<p class="lib-empty">Chọn một văn bản hoặc gõ từ khóa để tra cứu.</p>';libHead();return;}
  if(m.html){box.innerHTML='<div class="lib-html">'+document.getElementById(m.html).innerHTML+'</div>';box.scrollTop=0;libHead();return;}
  const D=libData[m.id];
  if(!D){box.innerHTML='<p class="lib-empty">Đang mở văn bản…</p>';libHead();return;}
  if(!libRd.n){box.innerHTML='<h3>'+m.ten+'</h3>'+D.info.map(x=>'<p>'+libEsc(x)+'</p>').join('');box.scrollTop=0;libHead();return;}
  const i=D.at[libRd.n], a=D.arts[i], ws=libMark?libMark.split('\u0001'):[], marks=ws.some(w=>libFold(w)!==w);
  const hl=t=>ws.length?libHl(t,ws,marks):libEsc(t), pin=libPins().some(libSame(m.id,a.n)), note=m.luuy&&m.luuy[a.n]&&!libStatus(m.id).on?m.luuy[a.n]:'';
  box.innerHTML='<p class="lib-crumb"><span class="lib-src"><b>'+m.ten+'</b>'+libBadge(libStatus(m.id,a.n))+'</span>'+a.cap.map(c=>libEsc(c.so+'. '+c.ten)).join('<br>')+'</p><h3><span>Điều '+a.n+'.</span> '+hl(a.t)+'</h3>'
    +'<div class="lib-tools"><button type="button" id="libPinBtn" aria-pressed="'+pin+'" onclick="libTogglePin()">'+(pin?'Đã ghim':'Ghim')+'</button><button type="button" id="libCopyBtn" onclick="libCopy()">Sao chép</button>'
    +'<span class="lib-fs"><button type="button" onclick="libFs(-1)" aria-label="Chữ nhỏ hơn">A−</button><button type="button" onclick="libFs(1)" aria-label="Chữ to hơn">A+</button></span></div>'
    +(note?'<p class="lib-note">'+note+'</p>':'')
    +a.p.map(t=>{const k=/^(\d+[a-zđ]?\.|[a-zđ]\d?\)) /.exec(t);return '<p class="'+(k?(/\.$/.test(k[1])?'k':'d'):t[0]==='“'?'q':'')+'">'+(k?'<b>'+k[1]+'</b> '+hl(t.slice(k[0].length)):hl(t))+'</p>';}).join('');
  box.scrollTop=0;
  const f=box.querySelector('p mark');if(f&&!box.querySelector('h3 mark'))box.scrollTop=Math.max(0,f.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight*.3);
  pn.hidden=false;
  [['libPrev',-1,'‹ Điều '],['libNext',1,'Điều ']].forEach(([id,d,t])=>{const b=document.getElementById(id), x=D.arts[i+d];b.style.visibility=x?'':'hidden';b.textContent=x?t+x.n+(d>0?' ›':''):'';if(x)b.setAttribute('aria-label',(d>0?'Điều sau: ':'Điều trước: ')+'Điều '+x.n+'. '+x.t);});
  libHead();
}
function libTogglePin(){
  const ps=libPins(), i=ps.findIndex(libSame(libRd.id,libRd.n)), b=document.getElementById('libPinBtn');
  if(i>=0)ps.splice(i,1);else ps.unshift({d:libRd.id,n:libRd.n});
  try{localStorage.setItem(LIB_PIN_KEY,JSON.stringify(ps.slice(0,100)));}catch(e){}
  b.textContent=i>=0?'Ghim':'Đã ghim';b.setAttribute('aria-pressed',i<0);
  if(isDesk()&&!libDoc)libRenderList(true);
}
function libCopyText(){
  const m=libMeta(libRd.id), a=libData[m.id].arts[libData[m.id].at[libRd.n]], s=libStatus(m.id,a.n);
  return 'Điều '+a.n+'. '+a.t+'\n'+a.p.join('\n')+'\n\n('+m.goi+', hiệu lực từ '+libDate(s.from)+')';
}
function libCopy(){
  const b=document.getElementById('libCopyBtn'), done=()=>{b.textContent='Đã sao chép';setTimeout(()=>{b.textContent='Sao chép';},1600);}, t=libCopyText();
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done).catch(()=>fallbackCopy(t,done));else fallbackCopy(t,done);
}
function libSetFs(i,quiet){
  const L=document.getElementById('lib');L.dataset.fs=i;L.style.setProperty('--lib-fs',LIB_FS[i]+'px');
  if(!quiet)try{localStorage.setItem(LIB_FS_KEY,String(i));}catch(e){}
}
function libFs(d){libSetFs(Math.max(0,Math.min(LIB_FS.length-1,+document.getElementById('lib').dataset.fs+d)));}
