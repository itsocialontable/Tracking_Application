const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
dayjs.extend(utc);

// MongoDB me DB har jagah UTC me hi Date store karta hai — ye standard
// practice hai aur isko badalna nahi chahiye (isse timezone bugs bachte
// hain). Lekin India ke users ko response me IST (India time) dikhana
// hai, isliye response bhejte waqt hi UTC ko IST me convert kar dete
// hain — DB me kuch nahi badalta, sirf jo client ko dikhta hai wo IST
// hota hai.
//
// IST = UTC + 5:30 (330 minutes) — .utcOffset() dayjs ka built-in
// method hai, extra plugin install karne ki zaroorat nahi hai.
function toIST(date) {
  if (!date) return null;
  return dayjs(date).utcOffset(330).format("DD-MM-YYYY hh:mm:ss A");
}

// Ek Attendance document (ya uska plain object) leta hai aur usme
// har relevant Date field ke saath uska "...IST" wala human-readable
// version bhi add kar deta hai. Original UTC fields (checkInAt,
// checkOutAt, etc.) waise hi rehte hain — taaki frontend agar unko
// khud bhi use kar raha ho to kuch break na ho, bas ab ek IST wala
// extra field bhi milega dikhane ke liye.
function attachISTTimes(attendanceDoc) {
  if (!attendanceDoc) return attendanceDoc;

  const obj = attendanceDoc.toObject ? attendanceDoc.toObject() : { ...attendanceDoc };

  obj.checkInAtIST = toIST(obj.checkInAt);
  obj.checkOutAtIST = toIST(obj.checkOutAt);
  obj.createdAtIST = toIST(obj.createdAt);
  obj.updatedAtIST = toIST(obj.updatedAt);

  if (Array.isArray(obj.breaks)) {
    obj.breaks = obj.breaks.map((b) => ({
      ...b,
      startedAtIST: toIST(b.startedAt),
      endedAtIST: toIST(b.endedAt),
    }));
  }

  if (Array.isArray(obj.screenshots)) {
    obj.screenshots = obj.screenshots.map((s) => ({
      ...s,
      takenAtIST: toIST(s.takenAt),
    }));
  }

  return obj;
}

module.exports = { toIST, attachISTTimes };
