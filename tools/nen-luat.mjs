// Nén các văn bản luật trong src/luat/*.txt thành *.bin (deflate) để build.mjs nhúng vào index.html.
//   node tools/nen-luat.mjs
// Chạy lại mỗi khi sửa hoặc thêm văn bản, rồi commit cả .txt và .bin. (Tệp .bin được lưu sẵn vì mỗi phiên bản Node
// có thể nén ra khác nhau; build.mjs chỉ giải nén để kiểm tra .bin đúng bằng .txt.)
//
// Quy ước trong tệp .txt, mỗi đoạn một dòng:
//   ! dòng mở đầu, kết thúc văn bản      # Phần|TÊN      ## Chương|TÊN      ### Mục|TÊN      @ số điều|Tên điều
//   các dòng còn lại là nội dung của điều đứng trước
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/luat');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) {
  const txt = fs.readFileSync(path.join(dir, f)), out = path.join(dir, f.replace(/\.txt$/, '.bin'));
  if (fs.existsSync(out) && zlib.inflateRawSync(fs.readFileSync(out)).equals(txt)) { console.log('= ' + f + ' không đổi'); continue; }
  const bin = zlib.deflateRawSync(txt, {level: 9, memLevel: 9});
  fs.writeFileSync(out, bin);
  console.log('✓ ' + f + ': ' + txt.length + ' → ' + bin.length + ' byte');
}
