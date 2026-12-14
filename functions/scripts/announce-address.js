// One-off announcement: "The RCMI website has a new address: resincarmodel.com" (English + Bahasa Indonesia).
// MODE=count → only counts recipients (prints numbers, no names/emails)
// MODE=test  → sends one copy to the admin address (NOTIFY_TO, or GMAIL_USER)
// MODE=send  → sends to every active account with an email, once each (marks users/{id}.addrMailAt)
import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import nodemailer from "nodemailer";
const MODE = process.env.MODE || "count";
initializeApp({ credential: cert(JSON.parse(readFileSync(process.env.SA_JSON_PATH, "utf8"))) });
const db = getFirestore();
const SITE = "https://resincarmodel.com";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function html(name) {
  const first = esc(String(name || "").trim().split(/\s+/)[0] || "");
  const btn = (t) => `<a href="${SITE}" style="display:inline-block;background:#D6102B;color:#fff;font-weight:bold;text-decoration:none;padding:12px 22px;border-radius:999px">${t}</a>`;
  const li = (a) => `<ol style="margin:0;padding-left:20px;line-height:1.6">${a.map(x => `<li style="margin:0 0 6px">${x}</li>`).join("")}</ol>`;
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#12141C;font-size:15px">
  <div style="background:#080808;padding:18px 24px;border-radius:10px 10px 0 0"><img src="${SITE}/img/logo-white.png" alt="RCMI" width="150" style="display:block"></div>
  <div style="border:1px solid #E3E4E8;border-top:none;border-radius:0 0 10px 10px;padding:24px">
  <h2 style="margin:0 0 10px;font-size:22px">Our website has a new address 🏁</h2>
  <p style="line-height:1.55">Hi${first ? " " + first : ""}, the RCMI website now lives at <b><a href="${SITE}" style="color:#D6102B">resincarmodel.com</a></b> — faster, with a brand-new look.</p>
  <p style="margin:0 0 8px;font-weight:bold">What to do (1 minute):</p>
  ${li([
    `Open <b>resincarmodel.com</b> and <b>sign in with Google</b> again, using the same account. Your collection, member card, dues, listings and contest entries are all still there.`,
    `Added RCMI to your phone's home screen? Remove the old icon and add it again from resincarmodel.com.`,
    `Using notifications on your phone? Turn them on again under <i>Members area › My card</i>.`
  ])}
  <p style="line-height:1.55">Old links (rcmi-website.web.app) and the QR codes on our posters still work — they forward to the new address automatically.</p>
  <p style="margin:22px 0">${btn("Open resincarmodel.com →")}</p>
  <hr style="border:none;border-top:1px solid #E3E4E8;margin:26px 0">
  <h2 style="margin:0 0 10px;font-size:20px">🇮🇩 Alamat baru situs RCMI</h2>
  <p style="line-height:1.55">Halo${first ? " " + first : ""}, situs RCMI sekarang pindah ke <b><a href="${SITE}" style="color:#D6102B">resincarmodel.com</a></b> — lebih cepat, dengan tampilan baru.</p>
  <p style="margin:0 0 8px;font-weight:bold">Yang perlu dilakukan (1 menit):</p>
  ${li([
    `Buka <b>resincarmodel.com</b> lalu <b>masuk lagi dengan Google</b> memakai akun yang sama. Koleksi, kartu anggota, iuran, postingan pasar dan entri lomba kamu tetap ada.`,
    `Pernah menambahkan RCMI ke layar utama HP? Hapus ikon lama lalu tambahkan lagi dari resincarmodel.com.`,
    `Pakai notifikasi di HP? Aktifkan lagi di <i>Area anggota › Kartu saya</i>.`
  ])}
  <p style="line-height:1.55">Link lama (rcmi-website.web.app) dan QR code di poster tetap berfungsi — otomatis diarahkan ke alamat baru.</p>
  <p style="margin:22px 0 0">${btn("Buka resincarmodel.com →")}</p>
  <hr style="border:none;border-top:1px solid #E3E4E8;margin:26px 0 12px">
  <p style="margin:0;color:#888;font-size:12px">RCMI — Resin Car Model Indonesia · Instagram & TikTok @resincarmodelindonesia</p>
  </div></div>`;
}
const SUBJECT = "RCMI has a new address: resincarmodel.com · Alamat baru situs RCMI";

const snap = await db.collection("users").get();
const seen = new Set(), list = []; let assoc = 0, excl = 0, already = 0, inactive = 0, noEmail = 0;
for (const d of snap.docs) {
  const u = d.data();
  if (u.status !== "approved") { inactive++; continue; }
  const em = String(u.email || "").trim().toLowerCase();
  if (!em) { noEmail++; continue; }
  if (seen.has(em)) continue; seen.add(em);
  if (u.addrMailAt) { already++; continue; }
  u.accountType === "general" ? assoc++ : excl++;
  list.push({ id: d.id, email: em, name: u.displayName });
}
console.log(`Recipients: ${list.length} (Exclusive ${excl}, Associate ${assoc}) · already sent ${already} · not active ${inactive} · no email ${noEmail}`);
if (MODE === "count") process.exit(0);

const mail = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "") } });
const from = `"RCMI" <${process.env.GMAIL_USER}>`;
if (MODE === "test") {
  const to = (process.env.NOTIFY_TO || process.env.GMAIL_USER).split(",")[0].trim();
  await mail.sendMail({ from, to, subject: "[TEST] " + SUBJECT, html: html("Toffano") });
  console.log("Test sent to the admin address."); process.exit(0);
}
if (MODE !== "send") { console.log("Unknown MODE"); process.exit(1); }
let ok = 0, fail = 0;
for (const r of list) {
  try {
    await mail.sendMail({ from, to: r.email, subject: SUBJECT, html: html(r.name) });
    await db.doc(`users/${r.id}`).update({ addrMailAt: new Date() });
    ok++;
  } catch (e) { fail++; console.log("failed:", String(e.code || e.message).slice(0, 80)); }
  await new Promise(res => setTimeout(res, 1200));
}
console.log(`Sent ${ok}, failed ${fail}.`);
