// ===== CÁC ĐỢT XÉT GIẢM ÁN TRONG NĂM (xem QUY_DINH.dotXet) =====
const REVIEW_DATES=QUY_DINH.dotXet;

// ----- NGÀY XÉT THỰC TẾ CỦA TỪNG ĐỢT -----
// Mặc định mỗi đợt xét vào ngày cố định ở QUY_DINH.dotXet (15/3, 15/7, 15/12). Ở trang "Đề nghị xét giảm",
// giữ 2 giây vào một đợt để đổi ngày xét của RIÊNG đợt đó (VD đợt 2/9/2027 xét ngày 20/07/2027).
// Bộ ngày xét = {"ngày xét mặc định yyyy-mm-dd": "ngày xét thực tế yyyy-mm-dd"}; {} = toàn bộ ngày mặc định.
//  - savedReviewDates: bộ ngày xét HIỆN HÀNH (đã sửa ở trang Đề nghị), lưu trên máy (không phải dữ liệu phạm nhân).
//    Dùng cho danh sách Đề nghị xét giảm, Tổng quan và các lần tính án MỚI.
//  - Hồ sơ và lịch sử GIỮ bộ ngày xét lúc lưu (data.reviewDates / _prof.reviewDates); bản ghi lưu trước khi có
//    tính năng này = ngày mặc định. Mở lại hồ sơ, xem lại lịch sử thì dùng đúng bộ ngày xét đó.
//  - reviewOverrides: bộ ngày xét ĐANG DÙNG cho phép tính hiện tại (reviewDate() đọc biến này).
// Chưa đổi đợt nào thì mọi kết quả giữ nguyên như trước.
const REVIEW_DATES_KEY='prison_review_dates';
let savedReviewDates=loadReviewOverrides();
let reviewOverrides=Object.assign({},savedReviewDates);
function cleanReviewDates(o){
  const out={};
  if(o&&typeof o==='object'&&!Array.isArray(o))
    Object.keys(o).slice(0,60).forEach(k=>{
      const v=o[k];
      if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v))out[k]=v;
    });
  return out;
}
function loadReviewOverrides(){
  try{return cleanReviewDates(JSON.parse(localStorage.getItem(REVIEW_DATES_KEY)||'{}'));}
  catch(e){return {};}
}
// Dùng bộ ngày xét o cho các phép tính từ đây (tính án, xem lại lịch sử...)
function useReviewDates(o){reviewOverrides=cleanReviewDates(o);}
// Tạm dùng bộ ngày xét o trong fn rồi trả lại bộ đang dùng (trang Đề nghị, Tổng quan dùng bộ hiện hành)
function withReviewDates(o,fn){
  const prev=reviewOverrides;
  reviewOverrides=cleanReviewDates(o);
  try{return fn();}finally{reviewOverrides=prev;}
}
// Bản sao bộ ngày xét đang dùng (ghi vào lịch sử / hồ sơ)
function currentReviewDates(){return Object.assign({},reviewOverrides);}
const ymdKey=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
// Đợt (theo tháng, xem tuThang) mà một ngày rơi vào: {r: đợt trong QUY_DINH.dotXet, y: năm của ngày xét mặc định}
function reviewSlotOf(d){
  const m=d.getMonth()+1, list=REVIEW_DATES.slice().sort((a,b)=>a.tuThang-b.tuThang);
  let r=null, y=d.getFullYear();
  for(const x of list)if(m>=x.tuThang)r=x;
  if(!r){r=list[list.length-1];y--;}          // đầu năm (trước tuThang nhỏ nhất): thuộc đợt cuối của năm trước (Tết)
  return {r,y};
}
function defaultReviewDate(y,r){return new Date(y,r.reviewMonth-1,r.reviewDay);}
// Ngày xét của đợt r năm y: ngày đã đổi (nếu có và hợp lệ) hoặc ngày mặc định
function reviewDate(y,r){
  const def=defaultReviewDate(y,r), v=reviewOverrides[ymdKey(def)];
  const m=typeof v==='string'&&/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if(m){
    const d=new Date(+m[1],+m[2]-1,+m[3]);
    if(d.getDate()===+m[3]){const s=reviewSlotOf(d);if(s.r===r&&s.y===y)return d;}  // chỉ nhận ngày nằm trong khoảng của đúng đợt đó
  }
  return def;
}
// Khoảng ngày được phép đặt ngày xét cho đợt r năm y (các tháng thuộc đợt đó, xem tuThang)
function reviewWindow(y,r){
  const list=REVIEW_DATES.slice().sort((a,b)=>a.tuThang-b.tuThang), i=list.indexOf(r);
  const from=new Date(y,r.tuThang-1,1);
  const nx=list[(i+1)%list.length], toY=i+1<list.length?y:y+1;
  return {from, to:new Date(toY,nx.tuThang-1,0)};
}
// Đổi ngày xét HIỆN HÀNH của đợt có ngày xét mặc định def; d = null hoặc trùng ngày mặc định -> về mặc định.
// Không đụng tới hồ sơ, lịch sử đã lưu (chúng giữ bộ ngày xét lúc lưu).
function setReviewOverride(def,d){
  const k=ymdKey(def);
  if(!d||ymdKey(d)===k)delete savedReviewDates[k];
  else savedReviewDates[k]=ymdKey(d);
  try{
    if(Object.keys(savedReviewDates).length)localStorage.setItem(REVIEW_DATES_KEY,JSON.stringify(savedReviewDates));
    else localStorage.removeItem(REVIEW_DATES_KEY);
  }catch(e){}
}

// Quy một ngày bất kỳ (ngày xét thực tế, ngày quyết định giảm...) về ĐỢT xét giảm tương ứng (xem tuThang ở QUY_DINH).
// Trả về {name, date}: date = ngày xét của đợt đó. Ví dụ: 20/07/2025 -> Quốc khánh 2/9, ngày xét 15/07/2025;
// 10/02/2026 -> Tết Nguyên Đán (Tết 2026), ngày xét 15/12/2025.
function reviewRoundOf(d){
  const s=reviewSlotOf(d);
  return {name:s.r.name,date:reviewDate(s.y,s.r)};
}
// Khoản 7 — Điều 12 Thông tư liên tịch 02/2021/TTLT-TANDTC-VKSNDTC-BCA-BQP: mỗi năm chỉ được xét giảm tối đa 01 lần.
// Đã được giảm ở đợt nào thì đợt SỚM NHẤT được xét tiếp là cùng đợt đó của năm sau (khi đủ điều kiện xếp loại,
// chấp hành kỷ luật theo Điều 5 Nghị quyết 03/2024/NQ-HĐTP), không cần đủ tròn 12 tháng giữa 2 ngày xét.
// Ví dụ: giảm đợt 2/9/2025 (ngày xét thực tế 20/07/2025) -> sớm nhất đợt 2/9/2026 (ngày xét 15/07/2026).
function k7EarliestNext(lastRed){
  const s=reviewSlotOf(lastRed);
  return reviewDate(s.y+QUY_DINH.khoan7.cachNam,s.r);
}

// Mốc theo tỉ lệ bất kỳ num/den của mức án (VD 1/2, 2/3 mức hình phạt chung - Khoản 9, 10),
// có trừ tạm giam; quy ước 1 tháng = 30 ngày, phần ngày làm tròn LÊN.
function calcFractionMilestone(arrestDate,totalMonths,extraDays,num,den,preDetMonths,preDetExtraDays){
  const totalDays=totalMonths*30+(extraDays||0);
  const portion=Math.ceil(totalDays*num/den);
  let monthsResult=Math.floor(portion/30), daysResult=portion%30;
  const pdM=preDetMonths||0, pdDraw=preDetExtraDays||0;
  if(pdM>0||pdDraw>0){
    monthsResult-=(pdM+Math.floor(pdDraw/30));
    daysResult-=(pdDraw%30);
    while(daysResult<0){daysResult+=30;monthsResult-=1;}
    if(monthsResult<0){monthsResult=0;daysResult=0;}
  }
  let r=addMonthsClamped(arrestDate,monthsResult);
  r=addExtraDaysFixed30(r,daysResult);
  return r;
}

// Mốc 1/3 (mặc định) hoặc 1/divisor mức án, có trừ tạm giam
function calcOneThirdDate(arrestDate,sentMonths,sentExtraDays,preDetMonths,preDetExtraDays,divisor){
  const div=divisor||QUY_DINH.mocThuong;
  // Tạm giam được trừ ngay trong calcMilestoneDate (đơn vị tháng/ngày, quy ước 30 ngày)
  return calcMilestoneDate(arrestDate,sentMonths,sentExtraDays,div,preDetMonths,preDetExtraDays);
}

// Dòng thông báo phía trên nút "Tra cứu giảm án"
function setEligibleText(oneThirdDate,eligibleReview,today){
  const el=document.getElementById('eligibleText');
  if(!el)return;
  if(pickedReduction&&pickedReduction.value){
    const lastRed=new Date(parseInt(pickedReduction.value));
    el.innerHTML='Đã được giảm án <b>đợt '+escHtml(pickedReduction.label.replace(/\s*\(ngày xét.*\)$/,''))
      +'</b> (ngày xét '+fmtDate(lastRed)+').';
    return;
  }
  if(eligibleReview){
    el.innerHTML='Đạt mốc 1/3 vào <b>'+fmtDate(oneThirdDate)+'</b>. Thời gian chấp hành đủ điều kiện xét giảm án <b>đợt '
      +eligibleReview.name+'</b> (ngày xét '+fmtDate(eligibleReview.date)+').';
  }else{
    el.innerHTML='Chưa xác định được đợt giảm án phù hợp.';
  }
}

// Đợt xét đầu tiên có ngày xét ĐÚNG hoặc SAU ngày đạt mốc
function findEligibleReview(oneThirdDate){
  // Duyệt từ năm trước năm của oneThirdDate (đợt Tết có thể đổi ngày xét sang tháng 1-2 năm sau),
  // tìm ngày xét đầu tiên >= oneThirdDate
  const startYear=oneThirdDate.getFullYear();
  for(let y=startYear-1;y<=startYear+2;y++){
    for(const r of REVIEW_DATES){
      const rd=reviewDate(y,r);
      if(rd>=oneThirdDate){
        return {name:r.name, date:rd, year:y};
      }
    }
  }
  return null;
}

// Định dạng số tháng -> "X năm Y tháng"
function formatYearMonth(months){
  const y=Math.floor(months/12), m=months%12;
  let p=[];
  if(y)p.push(y+' năm');
  if(m)p.push(m+' tháng');
  return p.length?p.join(' '):'0 tháng';
}
