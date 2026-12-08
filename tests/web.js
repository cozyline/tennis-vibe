// Kiểm thử Tennis Vibe trên trình duyệt với máy giả lập Firestore + Auth: đăng ký hội, duyệt, dùng app, giới hạn bản Free, nâng cấp, khoá hội.
// Chạy: npm run test:web  (tự bật máy giả lập; cần Java)
const {chromium} = require("playwright");
const path = require("path");
const FB = path.join(__dirname, "../node_modules/firebase");
const PROJ = "demo-tv", APP = "http://127.0.0.1:5555/index.html";
require("./serve.js"); // phục vụ app tại http://127.0.0.1:5555
let fails = 0; const ok = (c, m) => { console.log((c ? "✓ " : "✗ ") + m); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(url, body, method = "POST"){ const r = await fetch(url, {method, headers:{"content-type":"application/json", authorization:"Bearer owner"}, body: body && JSON.stringify(body)}); return r.json().catch(() => ({})); }
async function seed(){
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJ}/databases/(default)/documents`, {method:"DELETE"});
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJ}/accounts`, {method:"DELETE"});
  for(const [e, n] of [["plat@test.vn","Chủ Vibe"],["chua@test.vn","Chủ Hội A"],["chub@test.vn","Chủ Hội B"],["kien@test.vn","Member 1"],["moi@test.vn","Người Mới"]])
    await api(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, {email:e, password:"secret12", displayName:n});
}
let browser;
async function page(q = ""){
  const ctx = await browser.newContext({viewport:{width:390, height:844}});
  const p = await ctx.newPage(); p.errors = [];
  p.on("pageerror", e => p.errors.push(e.message + " @ " + (e.stack || "").split("\n").slice(1, 3).join(" ")));
  await ctx.route("https://www.gstatic.com/firebasejs/**", r => r.fulfill({path: path.join(FB, path.basename(new URL(r.request().url()).pathname)), contentType:"text/javascript"}));
  await ctx.route("http://127.0.0.1:5555/firebase-config.js", r => r.fulfill({body:`window.FIREBASE_CONFIG={apiKey:"demo",authDomain:"${PROJ}.firebaseapp.com",projectId:"${PROJ}",emulator:true}`, contentType:"text/javascript"}));
  await p.goto(APP + q); await sleep(1500);
  return p;
}
const login = (p, e) => p.evaluate(e => fbAuth.signInWithEmailAndPassword(e, "secret12"), e);
const status = p => p.textContent("#status");
const view = p => p.textContent("#view");
const closeDlg = p => p.evaluate(() => { dlg.open && dlg.close(); cf.open && cf.close(); });
async function requestClub(p, email, plan, name, phone){
  await p.click(`button:has-text('${plan === "pro" ? "Đăng ký bản Trả phí" : "Bắt đầu bản Free"}')`); await sleep(300);
  ok(/Đăng nhập để đăng ký hội/.test(await p.textContent("#dlg")), `${name}: chưa đăng nhập → được mời đăng nhập`);
  await login(p, email); await sleep(1500);
  ok(/Đăng ký hội mới/.test(await p.textContent("#dlg")), `${name}: đăng nhập xong tự mở form đăng ký`);
  ok(await p.isChecked(`#dlg input[name=plan][value=${plan}]`), `${name}: gói ${plan} đã được chọn sẵn`);
  await p.fill("#dlg [name=name]", name); await p.fill("#dlg [name=phone]", phone); await p.fill("#dlg [name=size]", "14");
  await p.click("#dlg button[value=ok]"); await sleep(1200);
  ok(/Đang chờ duyệt/.test(await view(p)), `${name}: đang chờ duyệt`);
}
(async () => {
  await seed();
  browser = await chromium.launch({args:["--no-proxy-server"]});

  // 1) Trang Tennis Vibe (không có mã hội)
  const guest = await page();
  ok(await guest.textContent("#clubName") === "Tennis Vibe", "trang chủ: tiêu đề Tennis Vibe");
  ok(/BẢN FREE/.test(await view(guest)) && /BẢN TRẢ PHÍ/.test(await view(guest)), "trang chủ: có bản Free và bản Trả phí");
  ok(await guest.isVisible("button:has-text('Bắt đầu bản Free')") && await guest.isVisible("button:has-text('Đăng ký bản Trả phí')"), "trang chủ: có 2 nút Free / Trả phí");
  ok(!(await guest.isVisible("#nav")) && !(await guest.isVisible("#btnSettings")), "trang chủ: ẩn thanh tab của hội và ⚙︎");

  // 2) Chủ nền tảng nhận quyền
  const plat = await page();
  await login(plat, "plat@test.vn"); await sleep(1200);
  ok(await plat.isVisible("text=Nhận quyền chủ Tennis Vibe"), "chủ nền tảng: thấy nút nhận quyền");
  await plat.click("text=Nhận quyền chủ Tennis Vibe"); await plat.click("#cf button[value=yes]"); await sleep(1200);
  ok(/Quản lý Tennis Vibe/.test(await view(plat)), "chủ nền tảng: thấy trang Quản lý");
  await plat.evaluate(() => FS.doc("platform/info").set({freeMax:4, price:"99.000đ/tháng", bank:"VCB 0123456789", bankOwner:"Tennis Vibe", zalo:"0909000000"})); await sleep(600);
  ok(/99\.000đ\/tháng/.test(await view(guest)), "khách: thấy giá bản Trả phí cập nhật");
  ok(!(await guest.isVisible("text=Nhận quyền chủ Tennis Vibe")), "khách: KHÔNG thấy nút nhận quyền");

  // 3) Hai người đăng ký hai hội
  const ua = await page(), ub = await page();
  await requestClub(ua, "chua@test.vn", "free", "Hội tennis Phú Mỹ Hưng", "0901111111");
  await requestClub(ub, "chub@test.vn", "pro", "CLB Tennis Quận 7", "0902222222");
  await sleep(500);
  ok(/Yêu cầu \(2\)/.test(await view(plat)), "chủ nền tảng: thấy 2 yêu cầu");

  // 4) Duyệt
  const approve = async (name, cidExpect) => {
    await plat.evaluate(n => approveClubDlg(Object.values(PLAT.reqs).find(r => r.name === n).id), name); await sleep(300);
    ok(await plat.inputValue("#dlg [name=cid]") === cidExpect, `duyệt: gợi ý mã hội "${cidExpect}"`);
    await plat.click("#dlg button[value=ok]"); await sleep(1200);
    ok(/Đã tạo hội/.test(await plat.textContent("#dlg")) && (await plat.inputValue("#okTxt")).includes("?hoi=" + cidExpect), `duyệt: tạo hội ${name}, có tin Zalo kèm link`);
    await closeDlg(plat);
  };
  await approve("Hội tennis Phú Mỹ Hưng", "phu-my-hung");
  await approve("CLB Tennis Quận 7", "quan-7");
  await sleep(600);
  ok(/Các hội \(2\)/.test(await view(plat)), "chủ nền tảng: 2 hội");
  ok(/đã được tạo/.test(await view(ua)) && await ua.isVisible("a:has-text('Mở Hội tennis Phú Mỹ Hưng')"), "người đăng ký A: thấy hội đã được tạo + nút mở");

  // 5) Chủ hội A mở hội, nhập dữ liệu
  const A = await page("?hoi=phu-my-hung");
  ok(/Hội tennis Phú Mỹ Hưng/.test(await A.textContent("#clubName")), "hội A: tên hội lấy từ đăng ký");
  await login(A, "chua@test.vn"); await sleep(1800);
  ok(/Đã đồng bộ/.test(await status(A)), "chủ hội A: ghi được – " + await status(A));
  await A.click("#btnAcc"); await sleep(300);
  ok(/Chủ hội/.test(await A.textContent("#dlg")), "chủ hội A: vai trò Chủ hội");
  await closeDlg(A);
  const dump = {format:"tennis-group-dump", v:1, at:new Date().toISOString(), name:"Tennis Group", docs:{
    "club/info":{name:"Hội tennis Phú Mỹ Hưng", fee:1200000, guestFee:150000, cap:16, courts:2, hotline:"0901234567"},
    "members/m1":{no:1, name:"Member 1", role:"Chủ tịch", type:"cd", active:true, level:"600"},
    "members/m2":{no:2, name:"Member 2", role:"Phó chủ tịch – Tài chính", type:"cd", active:true, level:"600"},
    "members/m3":{no:3, name:"Member 3", role:"Ủy viên – Tổ chức", type:"cd", active:true, level:"600"},
    "contacts/m1":{phone:"0901111111"}, "club/owner":{uid:"hack"}}};
  await A.evaluate(d => importText(JSON.stringify(d)), dump); await sleep(300);
  await A.click("#cf button[value=yes]"); await sleep(2500);
  ok(await A.evaluate(() => Object.keys(C.members).length) === 3, "chủ hội A: nhập 3 thành viên từ Tennis Group");
  ok(await A.evaluate(() => acc.owner) !== "hack", "nhập dữ liệu không ghi đè chủ hội");

  // 6) Hai hội tách biệt
  const B = await page("?hoi=quan-7");
  await login(B, "chub@test.vn"); await sleep(1800);
  ok(await B.evaluate(() => Object.keys(C.members).length) === 0, "hội B: KHÔNG thấy thành viên của hội A");
  ok(/Trả phí/.test(await B.evaluate(() => planName(planOf()))), "hội B: gói Trả phí");
  const bOnA = await page("?hoi=phu-my-hung");
  await login(bOnA, "chub@test.vn"); await sleep(1800);
  ok(/Chỉ xem/.test(await status(bOnA)), "chủ hội B mở hội A: chỉ xem");
  ok(await bOnA.evaluate(() => Object.keys(C.contacts).length) === 0, "chủ hội B: KHÔNG thấy SĐT hội A");
  ok(await bOnA.evaluate(() => W("members/m1", {...C.members.m1, name:"Hack"})) === false, "chủ hội B: KHÔNG sửa được hội A");
  const g = await page("?hoi=phu-my-hung");
  ok(await g.evaluate(() => Object.keys(C.members).length) === 3 && await g.evaluate(() => Object.keys(C.contacts).length) === 0, "khách hội A: thấy 3 thành viên, KHÔNG thấy SĐT");
  ok(await g.isVisible("#nav") && await g.isVisible("#btnInstall"), "khách hội A: có thanh tab và nút Cài app");

  // 7) Bản Free giới hạn 4 người → thêm 2 suất bị chặn, mời nâng cấp
  await A.evaluate(() => addSlots(2)); await sleep(800);
  ok(/Nâng cấp bản Trả phí/.test(await A.textContent("#dlg")), "bản Free: vượt giới hạn → mời nâng cấp");
  ok(await A.evaluate(() => Object.keys(C.members).length) === 3, "bản Free: không tạo thêm suất khi vượt giới hạn");
  ok(/TENNISVIBE PHU-MY-HUNG/.test(await A.textContent("#dlg")), "nâng cấp: có nội dung chuyển khoản theo mã hội");
  await A.fill("#dlg [name=note]", "đã chuyển 1 tháng"); await A.click("#dlg button[value=ok]"); await sleep(1200);
  ok(/Yêu cầu \(1\)/.test(await view(plat)) && /đã chuyển 1 tháng/.test(await view(plat)), "chủ nền tảng: thấy yêu cầu nâng cấp");
  await plat.evaluate(() => clubEditDlg("phu-my-hung", true)); await sleep(300);
  ok(await plat.inputValue("#dlg [name=plan]") === "pro" && !!(await plat.inputValue("#dlg [name=until]")), "nâng cấp: chọn sẵn Trả phí + hạn 1 tháng");
  await plat.click("#dlg button[value=ok]"); await sleep(1500);
  ok(await A.evaluate(() => isPro()), "hội A: đã lên bản Trả phí");
  ok(/Yêu cầu \(0\)/.test(await view(plat)), "chủ nền tảng: yêu cầu nâng cấp đã xử lý");
  await closeDlg(A); await A.evaluate(() => addSlots(2)); await sleep(1200);
  ok(await A.evaluate(() => Object.keys(C.members).length) === 5, "bản Trả phí: thêm được 2 suất (5 người)");

  // 8) Chủ tịch xin quyền, người mới gửi đơn, Chủ tịch duyệt
  const kien = await page("?hoi=phu-my-hung");
  await login(kien, "kien@test.vn"); await sleep(1500);
  await kien.click("#btnAcc"); await sleep(300);
  await kien.selectOption("#dlg select[name=m]", "m1"); await kien.click("#dlg button[value=ok]"); await sleep(1200);
  await closeDlg(A); await A.click("#btnAcc"); await sleep(500);
  await A.click("#dlg button:has-text('Cấp')"); await sleep(1500);
  ok(/Đã đồng bộ/.test(await status(kien)), "Chủ tịch hội A: được cấp quyền ghi");
  await closeDlg(kien);
  const moi = await page("?hoi=phu-my-hung");
  await moi.evaluate(() => joinSignIn({name:"Người Mới", phone:"0907777777", type:"cd", gender:"Nam", age:"25–34", exp:"1–2 năm", skills:{fh:3}, level:"600", note:"", at:today()}));
  await login(moi, "moi@test.vn"); await sleep(2000);
  const jid = await kien.evaluate(() => Object.keys(C.joins)[0]);
  await kien.evaluate(id => approveJoin(id, true), jid); await sleep(200);
  await kien.click("#cf button[value=yes]"); await sleep(2500);
  ok(await kien.evaluate(id => !!C.members[id], jid) && /Đã đồng bộ/.test(await status(moi)), "người mới: được duyệt và tự có quyền ghi");
  ok(await B.evaluate(id => !C.members[id], jid), "hội B: không thấy người mới của hội A");

  // 9) Khoá hội A
  await plat.evaluate(() => clubEditDlg("phu-my-hung")); await sleep(300);
  await plat.selectOption("#dlg [name=status]", "locked"); await plat.click("#dlg button[value=ok]"); await sleep(1500);
  ok(/tạm khoá/i.test(await status(A)), "khoá: chủ hội A thấy Hội đang tạm khoá – " + await status(A));
  ok(await A.evaluate(() => W("members/m2", {...C.members.m2, name:"X"})) === false, "khoá: chủ hội A KHÔNG ghi được");
  ok(/Đã đồng bộ/.test(await status(B)), "khoá hội A: hội B vẫn bình thường");
  await plat.evaluate(() => clubEditDlg("phu-my-hung")); await sleep(300);
  await plat.selectOption("#dlg [name=status]", "active"); await plat.click("#dlg button[value=ok]"); await sleep(1500);
  ok(/Đã đồng bộ/.test(await status(A)), "mở khoá: chủ hội A ghi lại được");

  // 10) Link sai, nhớ hội đã mở, giao diện
  const nf = await page("?hoi=khong-co"); await sleep(800);
  ok(/Không tìm thấy hội/.test(await view(nf)), "link sai: Không tìm thấy hội");
  await A.goto(APP + "?home=1"); await sleep(1800);
  ok(await A.isVisible("text=Hội của bạn") && /Phú Mỹ Hưng/.test(await view(A)), "trang chủ: nhớ hội đã mở (Hội của bạn)");
  for(const [n, p] of [["khách", g], ["chủ hội B", B]]){
    for(const t of ["home","members","sessions","pair","matches","fund","charter","intro"]){ await p.evaluate(t => go(t), t); await sleep(120);
      const w = await p.evaluate(() => document.documentElement.scrollWidth); if(w > 391) ok(false, `${n}: tab ${t} tràn ngang ${w}px`); }
  }
  for(const p of [guest, plat]){ const w = await p.evaluate(() => document.documentElement.scrollWidth); if(w > 391) ok(false, `trang chủ tràn ngang ${w}px`); }
  ok(true, "không tràn ngang ở 390px");
  await guest.screenshot({path: path.join(__dirname, "../shot-trang-chu.png"), fullPage:true});
  await plat.evaluate(() => { platTab = "clubs"; render(); }); await plat.screenshot({path: path.join(__dirname, "../shot-quan-ly.png")});
  await g.evaluate(() => go("home")); await g.screenshot({path: path.join(__dirname, "../shot-hoi.png")});
  for(const [n, p] of [["khách",guest],["chủ nền tảng",plat],["đăng ký A",ua],["đăng ký B",ub],["hội A",A],["hội B",B],["B xem A",bOnA],["khách A",g],["Chủ tịch",kien],["người mới",moi],["link sai",nf]]) ok(!p.errors.length, `${n}: không lỗi JS ${p.errors.join(" | ")}`);
  await browser.close();
  console.log(fails ? `\n${fails} lỗi` : "\nTất cả đều đạt"); process.exit(fails ? 1 : 0);
})();
