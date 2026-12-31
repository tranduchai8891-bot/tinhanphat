
// ===== Header mừng Tết Đinh Mùi 2027 =====
// Mùng 1 là 06/02/2027. Bật từ bản v114, hết mùng 10 (15/02/2027) tự trở về header cũ, không cần cập nhật.
const TET_MUNG1='2027-02-06', TET_HET='2027-02-15';
const TET_SUB=document.getElementById('headerSub').textContent;      // dòng giới thiệu thường ngày
const tetChuc=ngay=>ngay>TET_HET?'':ngay<TET_MUNG1?'Mừng xuân Đinh Mùi 2027':'Chúc mừng năm mới Đinh Mùi 2027';
function tetHeader(){
  const chuc=tetChuc(libToday()), sub=document.getElementById('headerSub'), chu=chuc||TET_SUB;
  if(sub.textContent!==chu)sub.textContent=chu;
  document.getElementById('appHeader').classList.toggle('tet-on',!!chuc);
  document.getElementById('tetDeco').hidden=!chuc;
}
tetHeader();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tetHeader();});   // mở lại từ nền, hoặc để qua đêm
setInterval(tetHeader,60000);
