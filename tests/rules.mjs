// Kiểm thử quy tắc bảo mật Firestore của Tennis Vibe (nhiều hội). Chạy: npm run test:rules
import {initializeTestEnvironment, assertSucceeds as ok, assertFails as no} from "@firebase/rules-unit-testing";
import fs from "fs";
const env = await initializeTestEnvironment({projectId:"demo-tv", firestore:{rules:fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host:"127.0.0.1", port:8080}});
const as = u => u ? env.authenticatedContext(u).firestore() : env.unauthenticatedContext().firestore();
const anon = as(), plat = as("plat"), a = as("ownerA"), b = as("ownerB"), edA = as("edA"), st = as("stranger"), app = as("applicant");
const t = async (name, p) => { try{ await p; console.log("✓", name); }catch(e){ console.log("✗", name, e.message); process.exitCode = 1; } };

// --- Nền tảng ---
await t("người lạ KHÔNG nhận chủ nền tảng hộ người khác", no(st.doc("platform/owner").set({uid:"plat"})));
await t("chủ nền tảng nhận quyền", ok(plat.doc("platform/owner").set({uid:"plat"})));
await t("người lạ KHÔNG chiếm chủ nền tảng", no(st.doc("platform/owner").set({uid:"stranger"})));
await t("khách đọc cài đặt nền tảng", ok(anon.doc("platform/info").get()));
await t("người lạ KHÔNG sửa cài đặt nền tảng", no(st.doc("platform/info").set({freeMax:999})));
await t("chủ nền tảng sửa cài đặt", ok(plat.doc("platform/info").set({freeMax:20, price:"99.000đ/tháng"})));

// --- Đăng ký hội mới ---
await t("khách KHÔNG đăng ký hội (chưa đăng nhập)", no(anon.doc("clubReqs/x").set({name:"X", status:"pending"})));
await t("người dùng gửi yêu cầu tạo hội của mình", ok(a.doc("clubReqs/ownerA").set({name:"Hội A", plan:"free", status:"pending"})));
await t("người dùng KHÔNG tự duyệt yêu cầu", no(a.doc("clubReqs/ownerA").set({name:"Hội A", status:"approved", cid:"hoi-a"})));
await t("người dùng KHÔNG gửi yêu cầu hộ người khác", no(a.doc("clubReqs/ownerB").set({name:"X", status:"pending"})));
await t("người dùng KHÔNG xem yêu cầu của người khác", no(b.doc("clubReqs/ownerA").get()));
await t("người dùng KHÔNG xem danh sách yêu cầu", no(a.collection("clubReqs").get()));
await t("chủ nền tảng xem danh sách yêu cầu", ok(plat.collection("clubReqs").get()));
await t("người dùng KHÔNG tự tạo hội", no(a.doc("clubs/hoi-a").set({name:"Hội A", plan:"pro", status:"active"})));
await t("người dùng KHÔNG tự làm chủ hội", no(a.doc("clubs/hoi-a/club/owner").set({uid:"ownerA"})));
// chủ nền tảng duyệt: tạo hội + gán chủ hội + đánh dấu yêu cầu
const batch = plat.batch();
batch.set(plat.doc("clubs/hoi-a"), {name:"Hội A", plan:"free", status:"active", owner:"ownerA"});
batch.set(plat.doc("clubs/hoi-a/club/owner"), {uid:"ownerA"});
batch.set(plat.doc("clubReqs/ownerA"), {name:"Hội A", status:"approved", cid:"hoi-a"});
await t("chủ nền tảng duyệt hội A", ok(batch.commit()));
await t("chủ nền tảng tạo hội B", ok(Promise.all([plat.doc("clubs/hoi-b").set({name:"Hội B", plan:"pro", status:"active"}), plat.doc("clubs/hoi-b/club/owner").set({uid:"ownerB"})])));
await t("khách xem thông tin một hội", ok(anon.doc("clubs/hoi-a").get()));
await t("khách KHÔNG liệt kê các hội", no(anon.collection("clubs").get()));
await t("chủ hội KHÔNG tự đổi gói sang Trả phí", no(a.doc("clubs/hoi-a").set({name:"Hội A", plan:"pro", status:"active"})));

// --- Dữ liệu trong hội ---
await t("chủ hội A ghi thành viên hội A", ok(a.doc("clubs/hoi-a/members/m1").set({name:"An"})));
await t("chủ hội A ghi SĐT hội A", ok(a.doc("clubs/hoi-a/contacts/m1").set({phone:"0901"})));
await t("chủ hội B ghi thành viên hội B", ok(b.doc("clubs/hoi-b/members/m1").set({name:"Bình"})));
await t("chủ hội A KHÔNG ghi vào hội B", no(a.doc("clubs/hoi-b/members/m1").set({name:"Hack"})));
await t("chủ hội A KHÔNG đọc SĐT hội B", no(a.collection("clubs/hoi-b/contacts").get()));
await t("chủ hội B KHÔNG đọc SĐT hội A", no(b.doc("clubs/hoi-a/contacts/m1").get()));
await t("chủ hội A KHÔNG cấp quyền trong hội B", no(a.doc("clubs/hoi-b/editors/ownerA").set({x:1})));
await t("chủ hội A KHÔNG chiếm chủ hội B", no(a.doc("clubs/hoi-b/club/owner").set({uid:"ownerA"})));
await t("khách xem thành viên hội A (trang công khai)", ok(anon.collection("clubs/hoi-a/members").get()));
await t("khách KHÔNG xem SĐT", no(anon.collection("clubs/hoi-a/contacts").get()));
await t("khách KHÔNG ghi", no(anon.doc("clubs/hoi-a/members/m2").set({name:"x"})));
await t("người lạ KHÔNG ghi", no(st.doc("clubs/hoi-a/members/m2").set({name:"x"})));
await t("chủ nền tảng KHÔNG đọc SĐT của hội", no(plat.collection("clubs/hoi-a/contacts").get()));
await t("người lạ gửi yêu cầu quyền ghi", ok(st.doc("clubs/hoi-a/requests/stranger").set({name:"S"})));
await t("chủ hội A cấp quyền ghi", ok(a.doc("clubs/hoi-a/editors/edA").set({name:"E"})));
await t("thành viên được ghi của hội A ghi được hội A", ok(edA.doc("clubs/hoi-a/rsvp/x").set({s:1})));
await t("thành viên hội A KHÔNG ghi hội B", no(edA.doc("clubs/hoi-b/rsvp/x").set({s:1})));
await t("thành viên KHÔNG tự lên quản trị", no(edA.doc("clubs/hoi-a/admins/edA").set({x:1})));
await t("ứng viên gửi đơn gia nhập", ok(app.doc("clubs/hoi-a/joins/j1").set({name:"N", uid:"applicant"})));
await t("ứng viên KHÔNG đọc đơn", no(app.doc("clubs/hoi-a/joins/j1").get()));
await t("Chủ tịch (được ghi) cấp quyền kèm đơn", ok(edA.doc("clubs/hoi-a/editors/applicant").set({join:"j1"})));
await t("người mới được duyệt ghi được", ok(app.doc("clubs/hoi-a/rsvp/y").set({s:1})));
await t("ghi vào hội chưa tồn tại: KHÔNG được", no(a.doc("clubs/khong-co/members/m1").set({name:"x"})));

// --- Nâng cấp bản Trả phí ---
await t("chủ hội A gửi yêu cầu nâng cấp", ok(a.doc("upReqs/hoi-a").set({cid:"hoi-a", plan:"pro"})));
await t("chủ hội A KHÔNG gửi yêu cầu cho hội B", no(a.doc("upReqs/hoi-b").set({cid:"hoi-b", plan:"pro"})));
await t("thành viên thường KHÔNG gửi yêu cầu nâng cấp", no(edA.doc("upReqs/hoi-a").set({cid:"hoi-a", plan:"pro"})));
await t("chủ hội B KHÔNG xem yêu cầu của hội A", no(b.doc("upReqs/hoi-a").get()));
await t("chủ nền tảng nâng cấp hội A", ok(plat.doc("clubs/hoi-a").set({name:"Hội A", plan:"pro", status:"active", paidUntil:"2027-12-31"})));

// --- Khoá hội ---
await t("chủ nền tảng khoá hội A", ok(plat.doc("clubs/hoi-a").set({name:"Hội A", plan:"pro", status:"locked"})));
await t("hội bị khoá: chủ hội KHÔNG ghi được", no(a.doc("clubs/hoi-a/members/m3").set({name:"x"})));
await t("hội bị khoá: vẫn xem được", ok(anon.collection("clubs/hoi-a/members").get()));
await t("hội bị khoá: KHÔNG gửi đơn gia nhập", no(st.doc("clubs/hoi-a/joins/j9").set({name:"N", uid:"stranger"})));
await t("chủ nền tảng mở lại hội A", ok(plat.doc("clubs/hoi-a").set({name:"Hội A", plan:"pro", status:"active"})));
await t("mở lại: chủ hội ghi được", ok(a.doc("clubs/hoi-a/members/m3").set({name:"x"})));
await env.cleanup();
