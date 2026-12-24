// ===== Popup "Chia sẻ ứng dụng" =====
// Hiện ngay sau màn hình intro (gọi từ 11-man-hinh-khoi-dong.js), trừ khi người dùng chọn "Không hiện lại".
// 3 trang trượt ngang: Giới thiệu | 1. Cài đặt trên iPhone | 2. Cài đặt trên Android (nội dung nằm sẵn trong
// 11b-chia-se-ung-dung.html; lần mở đầu chỉ thêm các nút: sao chép/gửi đường dẫn, Tiếp, Cài đặt ngay).
const APP_SHARE_HIDE_KEY='prison_share_hide', APP_SHARE_SEEN_KEY='prison_share_seen';
const APP_SHARE_URL='https://tranduchai8891-bot.github.io/tinhanphat/';
let appShareBuilt=false, appShareIdx=-1, appShareInstallEvt=null;

// Chrome/Edge (Android, máy tính) cho phép cài trực tiếp: giữ sự kiện để nút "Cài đặt ngay" gọi lại.
// Không chặn (preventDefault) để Chrome vẫn tự hiện thanh gợi ý cài đặt như trước.
window.addEventListener('beforeinstallprompt',e=>{appShareInstallEvt=e;appShareUpdateInstall();});
window.addEventListener('appinstalled',()=>{appShareInstallEvt=null;appShareUpdateInstall(true);});

function appShareHidden(){try{return localStorage.getItem(APP_SHARE_HIDE_KEY)==='1';}catch(e){return false;}}
function appShareSetHide(on){try{if(on)localStorage.setItem(APP_SHARE_HIDE_KEY,'1');else localStorage.removeItem(APP_SHARE_HIDE_KEY);}catch(e){}}
function appShareStandalone(){
  let s=navigator.standalone===true;
  try{s=s||window.matchMedia('(display-mode: standalone)').matches;}catch(e){}
  return s;
}
// Đường dẫn để chia sẻ: địa chỉ đang mở nếu chạy trên web, còn mở từ file (USB) thì dùng địa chỉ chính thức
function appShareLink(){
  try{
    if(/^https?:$/.test(location.protocol)&&!/^(localhost|127\.|\[::1\])/.test(location.hostname))
      return location.origin+location.pathname.replace(/index\.html$/,'');
  }catch(e){}
  return APP_SHARE_URL;
}
const AS_CHEV='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function buildAppShare(){
  if(appShareBuilt)return;
  appShareBuilt=true;
  const titles=['Giới thiệu','1. Cài đặt trên iPhone','2. Cài đặt trên Android'];
  document.querySelectorAll('#appShareTrack .as-page').forEach((pg,i)=>{
    if(i===0){
      if(appShareStandalone())pg.insertAdjacentHTML('afterbegin','<div class="as-note ok">✓ Bạn đang dùng ứng dụng đã cài trên màn hình chính.</div>');
      pg.insertAdjacentHTML('beforeend','<div class="as-actions">'
        +'<button type="button" class="as-act" id="appShareCopy" onclick="appShareCopyLink()"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>Sao chép đường dẫn</button>'
        +(navigator.share?'<button type="button" class="as-act primary" id="appShareNative" onclick="appShareNative()"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Gửi cho đồng nghiệp</button>':'')
        +'</div><div class="as-msg" id="appShareMsg" role="status" aria-live="polite"></div>');
    }
    if(i===2)pg.insertAdjacentHTML('afterbegin','<div class="as-install" id="appShareInstall" hidden>'
      +'<div class="as-install-t">Trình duyệt này cho phép cài trực tiếp</div>'
      +'<button type="button" class="modal-btn close" onclick="appShareInstall()">Cài đặt ngay</button></div>');
    if(i<2)pg.insertAdjacentHTML('beforeend','<button type="button" class="as-next" onclick="appShareGo('+(i+1)+')">Tiếp: '+titles[i+1]+AS_CHEV+'</button>');
  });
  const t=document.getElementById('appShareTrack');
  t.addEventListener('scroll',appShareOnScroll,{passive:true});
  window.addEventListener('resize',()=>{if(appShareOpen())appShareGo(appShareIdx,true);});
  appShareUpdateInstall();
}
function appShareOpen(){const o=document.getElementById('appShareOverlay');return !!o&&o.style.display==='flex';}
function openAppShare(){
  buildAppShare();
  document.getElementById('appShareHide').checked=appShareHidden();
  const o=document.getElementById('appShareOverlay');
  o.style.display='flex';
  document.querySelectorAll('#appShareTrack .as-page').forEach(p=>{p.scrollTop=0;});
  const m=document.getElementById('appShareMsg');if(m)m.textContent='';
  appShareIdx=-1;appShareGo(0,true);
  const box=o.querySelector('.as-box');
  try{box.focus({preventScroll:true});}catch(e){}
}
function closeAppShare(){
  const o=document.getElementById('appShareOverlay');
  if(o)o.style.display='none';
}
// Gọi khi màn hình intro kết thúc. Mỗi lần mở ứng dụng chỉ hiện một popup.
function maybeShowAppShare(){
  if(location.hash==='#kiemthu')return;              // trang tự kiểm tra
  if(typeof anyOverlayOpen==='function'&&anyOverlayOpen())return;
  let seen=false;                                    // popup này đã hiện ở lần mở trước chưa
  try{seen=localStorage.getItem(APP_SHARE_SEEN_KEY)==='1';}catch(e){}
  // Giới thiệu bản máy tính (25-ban-may-tinh.js): hiện một lần, sau khi người dùng đã qua popup cách cài đặt
  if((seen||appShareHidden())&&!pcAdSeen()){openPcAd();return;}
  if(appShareHidden())return;
  try{localStorage.setItem(APP_SHARE_SEEN_KEY,'1');}catch(e){}
  openAppShare();
}
function appShareReduced(){try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
function appShareGo(i,instant){
  const t=document.getElementById('appShareTrack');
  if(!t)return;
  i=Math.max(0,Math.min(2,i|0));
  const left=i*t.clientWidth;
  if(instant||appShareReduced())t.scrollLeft=left;
  else t.scrollTo({left,behavior:'smooth'});
  appShareOnScroll();
}
// Viên chỉ dưới tab chạy theo vị trí trượt; tab/chấm đổi khi qua nửa trang
function appShareOnScroll(){
  const t=document.getElementById('appShareTrack');
  if(!t)return;
  const w=t.clientWidth||1, x=Math.max(0,Math.min(2,t.scrollLeft/w));
  const ind=document.getElementById('appShareInd');
  if(ind)ind.style.transform='translateX('+(x*100)+'%)';
  const i=Math.round(x);
  if(i===appShareIdx)return;
  appShareIdx=i;
  document.querySelectorAll('#appShareOverlay .as-tab').forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i?'true':'false');b.tabIndex=k===i?0:-1;});
  document.querySelectorAll('#appShareOverlay .as-dots i').forEach((d,k)=>d.classList.toggle('on',k===i));
  document.querySelectorAll('#appShareTrack .as-page').forEach((p,k)=>{if(k===i)p.removeAttribute('aria-hidden');else p.setAttribute('aria-hidden','true');});
}
async function appShareCopyLink(){
  const ok=await copyText(appShareLink());
  const m=document.getElementById('appShareMsg');
  if(m){m.textContent=ok?'Đã sao chép đường dẫn: '+appShareLink():'Không sao chép tự động được — đường dẫn: '+appShareLink();m.classList.toggle('ok',ok);}
}
async function appShareNative(){
  try{await navigator.share({title:'Tính thời hạn chấp hành án phạt tù',text:'Phần mềm tính thời hạn chấp hành án phạt tù — mở bằng Safari (iPhone) hoặc Chrome (Android) rồi cài vào màn hình chính:',url:appShareLink()});}
  catch(e){if(e&&e.name!=='AbortError')appShareCopyLink();}
}
function appShareUpdateInstall(installed){
  const box=document.getElementById('appShareInstall');
  if(!box)return;
  if(installed){
    box.hidden=false;
    box.innerHTML='<div class="as-install-t">✓ Đã cài ứng dụng vào máy</div>';
    return;
  }
  box.hidden=!appShareInstallEvt;
}
async function appShareInstall(){
  const e=appShareInstallEvt;
  if(!e)return;
  appShareInstallEvt=null;
  try{e.prompt();const r=await e.userChoice;if(r&&r.outcome==='accepted'){appShareUpdateInstall(true);return;}}catch(err){}
  appShareUpdateInstall();
}
// Phím ← → để chuyển trang khi popup đang mở (Esc đóng: xem 22-tien-ich-giao-dien.js)
document.addEventListener('keydown',e=>{
  if(!appShareOpen())return;
  const tag=(e.target&&e.target.tagName)||'';
  if(tag==='INPUT'||tag==='TEXTAREA')return;
  if(e.key==='ArrowRight'){e.preventDefault();appShareGo(appShareIdx+1);}
  else if(e.key==='ArrowLeft'){e.preventDefault();appShareGo(appShareIdx-1);}
});

// Logo ở chân trang dùng lại ảnh logo đầu trang (không nhúng ảnh thêm lần nữa)
(function(){
  const f=document.querySelector('.ff-logo'), h=document.querySelector('.logo-img');
  if(f&&h&&h.src)f.src=h.src;
})();
