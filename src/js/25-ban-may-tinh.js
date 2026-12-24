// ===== Giới thiệu bản dùng trên máy tính =====
// Popup tự hiện MỘT lần sau màn hình intro. Mỗi lần mở ứng dụng chỉ hiện một popup: máy mới thì lần đầu hiện
// "Chia sẻ ứng dụng" (cách cài đặt), lần mở sau mới tới popup này (xem maybeShowAppShare ở 24-chia-se-ung-dung.js).
// Xem lại bất cứ lúc nào bằng dải giới thiệu cuối trang Tính án.
const PC_AD_SEEN_KEY='prison_pc_ad_seen', PC_AD_EVERY=4000;
let pcAdIdx=0, pcAdTimer=null;

function pcAdSeen(){try{return localStorage.getItem(PC_AD_SEEN_KEY)==='1';}catch(e){return true;}}   // không ghi nhớ được thì không tự hiện
function pcAdOpen(){const o=document.getElementById('pcAdOverlay');return !!o&&o.style.display==='flex';}
function openPcAd(){
  try{localStorage.setItem(PC_AD_SEEN_KEY,'1');}catch(e){}
  const o=document.getElementById('pcAdOverlay');
  o.style.display='flex';
  const box=o.querySelector('.pc-box');box.scrollTop=0;
  pcAdGo(0,true);
  try{box.focus({preventScroll:true});}catch(e){}
  pcAdStop();
  if(!appShareReduced())pcAdTimer=setInterval(()=>{if(!document.hidden)pcAdGo((pcAdIdx+1)%4);},PC_AD_EVERY);
}
function closePcAd(){
  pcAdStop();
  const o=document.getElementById('pcAdOverlay');
  if(o)o.style.display='none';
}
// Người xem tự chuyển ảnh thì thôi tự chạy
function pcAdStop(){clearInterval(pcAdTimer);pcAdTimer=null;}
function pcAdStep(d){pcAdStop();pcAdGo((pcAdIdx+d+4)%4);}
function pcAdGo(i,instant){
  const t=document.getElementById('pcAdTrack');
  t.scrollTo({left:i*t.clientWidth,behavior:instant||appShareReduced()?'instant':'smooth'});
  pcAdMark(i);
}
function pcAdMark(i){
  pcAdIdx=i;
  document.getElementById('pcAdCap').textContent=document.querySelectorAll('#pcAdTrack img')[i].dataset.t;
  document.querySelectorAll('#pcAdDots i').forEach((d,k)=>d.classList.toggle('on',k===i));
}
(function(){
  const t=document.getElementById('pcAdTrack');
  if(!t)return;
  t.addEventListener('pointerdown',pcAdStop,{passive:true});
  t.addEventListener('wheel',pcAdStop,{passive:true});
  let w=null;                                          // vuốt tay: đổi tên ảnh và chấm khi trượt xong
  t.addEventListener('scroll',()=>{clearTimeout(w);w=setTimeout(()=>{if(pcAdOpen()&&t.clientWidth)pcAdMark(Math.max(0,Math.min(3,Math.round(t.scrollLeft/t.clientWidth))));},120);},{passive:true});
  window.addEventListener('resize',()=>{if(pcAdOpen())pcAdGo(pcAdIdx,true);});
  document.addEventListener('keydown',e=>{
    if(!pcAdOpen())return;
    if(e.key==='ArrowRight'){e.preventDefault();pcAdStep(1);}
    else if(e.key==='ArrowLeft'){e.preventDefault();pcAdStep(-1);}
  });
  // Ảnh nhỏ ở dải giới thiệu dùng lại ảnh đầu của popup (không nhúng thêm lần nữa)
  const b=document.getElementById('pcBannerImg'), f=t.querySelector('img');
  if(b&&f)b.src=f.src;
})();
