/* =====================================================================
 *  XIVA — اپ موبایل
 *  داده‌ها: محلی روی گوشی + همگام‌سازی با Google Sheets (بک‌اند Apps Script)
 *  Gemini فقط از سمت بک‌اند صدا زده می‌شود.
 * ===================================================================== */
'use strict';
(function () {
const VERSION = '2.3.0';

/* ---------------- ابزار عمومی ---------------- */
const FA = '۰۱۲۳۴۵۶۷۸۹';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isN = v => typeof v === 'number' && isFinite(v);
function num(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  const s = String(v).trim().replace(/[۰-۹]/g, d => FA.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g, '.').replace(/[٬\s]/g, '');
  if (s === '' || s === '.') return null;
  const n = Number(s);
  return isFinite(n) ? n : null;
}
const toFa = s => String(s).replace(/[0-9]/g, d => FA[d]).replace(/(\d|[۰-۹])\.(?=[0-9۰-۹])/g, '$1٫');
function fa(v, dg) {
  if (!isN(v)) return '—';
  const neg = v < 0; v = Math.abs(v);
  let s = dg ? v.toFixed(dg).replace(/\.?0+$/, '') : String(Math.round(v));
  const p = s.split('.');
  p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return (neg ? '−' : '') + toFa(p.join('٫'));
}
const r10 = v => isN(v) ? Math.round(v / 10) * 10 : null;
const r50 = v => isN(v) ? Math.round(v / 50) * 50 : null;
const r5 = v => isN(v) ? Math.round(v / 5) * 5 : null;
const mean = a => { const b = a.filter(isN); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : null; };
const uid = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => (n < 10 ? '0' : '') + n;

/* ---------------- تاریخ (کلید yyyy-MM-dd و تقویم جلالی دقیق) ---------------- */
const keyOf = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
const parseKey = k => { const p = k.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); };
const addDays = (k, n) => { const d = parseKey(k); d.setUTCDate(d.getUTCDate() + n); return keyOf(d); };
const diffDays = (a, b) => Math.round((parseKey(a) - parseKey(b)) / 864e5);
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const JBREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
const idiv = (a, b) => ~~(a / b), imod = (a, b) => a - ~~(a / b) * b;
function jalCal(jy, withoutLeap) {
  let gy = jy + 621, leapJ = -14, jp = JBREAKS[0], jm, jump = 0, leap, n, i;
  for (i = 1; i < JBREAKS.length; i += 1) { jm = JBREAKS[i]; jump = jm - jp; if (jy < jm) break; leapJ = leapJ + idiv(jump, 33) * 8 + idiv(imod(jump, 33), 4); jp = jm; }
  n = jy - jp;
  leapJ = leapJ + idiv(n, 33) * 8 + idiv(imod(n, 33) + 3, 4);
  if (imod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = idiv(gy, 4) - idiv((idiv(gy, 100) + 1) * 3, 4) - 150, march = 20 + leapJ - leapG;
  if (withoutLeap) return { gy, march };
  if (jump - n < 6) n = n - jump + idiv(jump + 4, 33) * 33;
  leap = imod(imod(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function g2d(gy, gm, gd) {
  const d = idiv((gy + idiv(gm - 8, 6) + 100100) * 1461, 4) + idiv(153 * imod(gm + 9, 12) + 2, 5) + gd - 34840408;
  return d - idiv(idiv(gy + 100100 + idiv(gm - 8, 6), 100) * 3, 4) + 752;
}
function d2g(jdn) {
  let j = 4 * jdn + 139361631; j = j + idiv(idiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = idiv(imod(j, 1461), 4) * 5 + 308, gd = idiv(imod(i, 153), 5) + 1, gm = imod(idiv(i, 153), 12) + 1;
  return [idiv(j, 1461) - 100100 + idiv(8 - gm, 6), gm, gd];
}
function g2j(gy, gm, gd) {
  const jdn = g2d(gy, gm, gd); let jy = d2g(jdn)[0] - 621; const r = jalCal(jy, false); let k = jdn - g2d(d2g(jdn)[0], 3, r.march);
  if (k >= 0) { if (k <= 185) return [jy, 1 + idiv(k, 31), imod(k, 31) + 1]; k -= 186; }
  else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  return [jy, 7 + idiv(k, 30), imod(k, 30) + 1];
}
function j2g(jy, jm, jd) { const r = jalCal(jy, true); return d2g(g2d(r.gy, 3, r.march) + (jm - 1) * 31 - idiv(jm, 7) * (jm - 7) + jd - 1); }
const JMONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const WEEK = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
const WEEK1 = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
const jal = k => { const d = parseKey(k); return g2j(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
const weekday = k => WEEK[parseKey(k).getUTCDay()];
const jalLong = k => { const j = jal(k); return weekday(k) + ' ' + toFa(j[2]) + ' ' + JMONTHS[j[1] - 1] + ' ' + toFa(j[0]); };
const jalShort = k => { const j = jal(k); return toFa(j[2]) + ' ' + JMONTHS[j[1] - 1]; };

/* ---------------- منطق محاسبات (خالص، قابل تست) ---------------- */
const ACT = { low: 1.3, mid: 1.45, high: 1.6 };
const WORKOUT_MET = { 'باشگاه': 5, 'دویدن': 9, 'پیاده‌روی': 3.8, 'تمرین خانگی': 4.5, 'سایر': 4 };
const L = {
  profile(p) {
    p = p || {};
    return {
      name: p.name || 'طاها', sex: p.sex === 'm' || p.sex === 'f' ? p.sex : '', age: num(p.age), height: num(p.height),
      startW: num(p.start_weight), goalW: num(p.goal_weight), activity: ACT[p.activity] ? p.activity : 'low',
      perKg: num(p.protein_per_kg) || 1.8, deficit: isN(num(p.deficit)) ? num(p.deficit) : 500,
      scoopG: num(p.creatine_scoop_g) || 5, creTarget: num(p.creatine_target_g) || 5,
      watchType: p.watch_kcal_type === 'total' ? 'total' : 'active', onboarded: p.onboarded === 'yes',
      stepsT: num(p.steps_target) || 7000, why: p.why || '', identity: p.identity || ''
    };
  },
  day(D, k) { return D.days.find(d => d.date === k) || {}; },
  weightOn(D, k) {
    let best = null, bk = '';
    D.days.forEach(d => { const w = num(d.weight); if (isN(w) && d.date <= k && d.date > bk) { best = w; bk = d.date; } });
    return best;
  },
  foods(D, k) { return D.foods.filter(f => f.date === k); },
  intake(D, k) {
    const fs = L.foods(D, k);
    if (!fs.length) return null;
    const sum = c => fs.reduce((s, f) => s + (num(f[c]) || 0), 0);
    return { kcal: sum('kcal'), protein: sum('protein'), carb: sum('carb'), fiber: sum('fiber'), fat: sum('fat'), n: fs.length };
  },
  bmr(p, w) {
    if (!isN(w) || !p.height || !p.age) return null;
    return 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : p.sex === 'f' ? -161 : -78);
  },
  weightRef(D, p, k) { return L.weightOn(D, k) || p.startW; },
  /** کالری مصرفی تخمینی یک روز؛ کالری ساعت جایگزین سطح فعالیت و تمرین می‌شود تا دوبار حساب نشود */
  expenditure(D, p, k) {
    const w = L.weightRef(D, p, k), B = L.bmr(p, w);
    if (!B) return null;
    const d = L.day(D, k), wk = num(d.kcal_watch);
    if (isN(wk) && wk > 0) {
      if (p.watchType === 'total') return { total: Math.max(B, wk * 0.9), method: 'watch' };
      return { total: B * 1.15 + wk * 0.85, method: 'watch' };
    }
    let ex = 0;
    const met = WORKOUT_MET[d.workout_type], min = num(d.workout_min);
    if (met && isN(min) && min > 0) ex = (met - 1) * w * min / 60;
    return { total: B * ACT[p.activity] + ex, method: 'estimate' };
  },
  targets(D, p, k) {
    const w = L.weightRef(D, p, k), B = L.bmr(p, w);
    const t = { weight: w, bmr: B };
    if (B) {
      t.maintenance = B * ACT[p.activity];
      const floor = p.sex === 'f' ? 1200 : 1500;
      t.kcal = Math.max(floor, r50(t.maintenance - p.deficit));
    }
    if (isN(w)) t.protein = r5(w * p.perKg);
    // کربوهیدرات = باقی کالری بعد از پروتئین و ۲۵٪ چربی؛ فیبر طبق توصیه رایج (مرد ۳۰، زن ۲۵ گرم)
    if (t.kcal && t.protein) t.carb = Math.max(50, r5((t.kcal - t.protein * 4 - t.kcal * 0.25) / 4));
    t.fiber = p.sex === 'f' ? 25 : 30;
    t.creatine = p.creTarget;
    return t;
  },
  deficit(D, p, k) {
    const e = L.expenditure(D, p, k), i = L.intake(D, k);
    if (!e || !i) return null;
    return e.total - i.kcal;
  },
  last7(D, p, k, n) {
    const out = [];
    for (let i = (n || 7) - 1; i >= 0; i--) {
      const key = addDays(k, -i), d = L.day(D, key), it = L.intake(D, key), e = L.expenditure(D, p, key);
      out.push({ date: key, kcal: it ? it.kcal : null, protein: it ? it.protein : null, carb: it ? it.carb : null, fiber: it ? it.fiber : null, weight: num(d.weight), out: e && it ? e.total : null,
        deficit: e && it ? e.total - it.kcal : null, steps: num(d.steps), sleep: num(d.sleep_h), creatine_g: isN(num(d.creatine_scoops)) ? num(d.creatine_scoops) * p.scoopG : null,
        workout: d.workout_type ? d.workout_type + (num(d.workout_min) ? ' ' + num(d.workout_min) + 'دقیقه' : '') : null,
        energy: num(d.energy), mood: num(d.mood), stress: num(d.stress), craving: num(d.craving), win: d.win || null, lesson: d.lesson || null,
        intention: d.intention || null, intention_done: d.intention_done === 'yes', urges: num(d.urges), urges_passed: num(d.urges_passed),
        wins: L.winCount(D, p, key) });
    }
    return out;
  },
  weightAnalysis(D, p, k) {
    const win = (a, b) => { const v = []; for (let i = a; i <= b; i++) { const w = num(L.day(D, addDays(k, -i)).weight); if (isN(w)) v.push(w); } return v; };
    const cur = win(0, 6), prev = win(7, 13), res = { lines: [], n: cur.length };
    const todayW = num(L.day(D, k).weight);
    if (cur.length < 3) {
      res.lines.push('برای تحلیل، حداقل ۳ وزن در ۷ روز اخیر لازم است (الان ' + toFa(cur.length) + ' روز). هر روز صبح وزن کن تا روند واقعی معلوم شود.');
      return res;
    }
    res.avg = mean(cur);
    res.lines.push('میانگین ۷ روز اخیر: ' + fa(res.avg, 1) + ' کیلو.');
    if (isN(todayW)) {
      const dlt = todayW - res.avg;
      if (Math.abs(dlt) >= 0.3) res.lines.push('وزن امروز ' + fa(Math.abs(dlt), 1) + ' کیلو ' + (dlt > 0 ? 'بالاتر' : 'پایین‌تر') + ' از میانگین است؛ نوسان یکی‌دو روزه طبیعی است (آب، نمک، غذای دیروز). به میانگین نگاه کن، نه به یک روز.');
    }
    if (prev.length >= 3) {
      res.weekly = res.avg - mean(prev);
      const pct = res.weekly / res.avg * 100;
      const ch = fa(Math.abs(res.weekly), 1);
      if (pct <= -1) res.lines.push('نسبت به هفته قبل ' + ch + ' کیلو کمتر شده؛ این بیشتر از ۱٪ وزن در هفته است و کمی تند است. اگر خستگی یا گرسنگی زیاد داری، کمی غذا اضافه کن تا عضله حفظ شود.');
      else if (pct <= -0.2) res.lines.push('نسبت به هفته قبل ' + ch + ' کیلو کمتر شده؛ روند کاهش خوب و پایدار است.');
      else if (pct < 0.2) res.lines.push('وزن نسبت به هفته قبل تقریباً ثابت مانده (' + fa(res.weekly, 1) + ' کیلو).');
      else res.lines.push('نسبت به هفته قبل ' + ch + ' کیلو بیشتر شده.');
      const defs = L.last7(D, p, k).filter(x => x.date < todayKey()).map(x => x.deficit).filter(isN);
      if (defs.length >= 4) {
        const avgDef = mean(defs);
        res.avgDeficit = avgDef;
        if (avgDef >= 300 && pct > -0.2) res.lines.push('طبق ثبت‌ها میانگین کسری حدود ' + fa(r50(avgDef)) + ' کالری بوده، ولی وزن کم نشده. یا بعضی خوراکی‌ها ثبت نشده، یا تخمین‌ها پایین بوده، یا بدن آب نگه داشته. یک هفته دقیق‌تر ثبت کن.');
      }
      if (p.goalW && res.weekly < -0.1 && res.avg > p.goalW) {
        const weeks = Math.ceil((res.avg - p.goalW) / -res.weekly);
        if (weeks < 200) res.lines.push('با همین سرعت، حدود ' + toFa(weeks) + ' هفته تا وزن هدف (' + fa(p.goalW, 1) + ') مانده.');
      }
    } else res.lines.push('برای مقایسه با هفته قبل، یک هفته دیگر وزن ثبت کن.');
    const creDays = D.days.filter(d => num(d.creatine_scoops) > 0).map(d => d.date).sort();
    if (creDays.length && diffDays(k, creDays[0]) <= 28) res.lines.push('کراتین را تازه شروع کرده‌ای؛ در چند هفته اول معمولاً بدن کمی آب بیشتری نگه می‌دارد و ممکن است وزن تا حدود ۱ تا ۲ کیلو بالاتر نشان دهد. این چربی نیست.');
    return res;
  },
  /** رده کالری روز به‌جای عدد دقیق */
  zone(kcal, tgt, isToday) {
    if (!tgt) return { id: 'na', text: '—' };
    const r = kcal / tgt;
    if (!kcal) return { id: 'under', text: 'هنوز چیزی ثبت نشده' };
    if (r < 0.8) return { id: 'under', text: isToday ? 'جا داری' : 'کم خوردی' };
    if (r <= 1.1) return { id: 'in', text: 'در محدوده' };
    if (r <= 1.25) return { id: 'over', text: 'کمی بالا' };
    return { id: 'high', text: 'بالاتر از برنامه' };
  },
  /** ۵ بُرد رفتاری روز */
  wins(D, p, k) {
    const d = L.day(D, k), t = L.targets(D, p, k), it = L.intake(D, k), isToday = k === todayKey();
    const steps = num(d.steps), sl = num(d.sleep_h), pr = it ? it.protein : 0, cg = (num(d.creatine_scoops) || 0) * p.scoopG;
    const z = L.zone(it ? it.kcal : 0, t.kcal, isToday);
    return [
      { id: 'sleep', label: 'خواب', done: isN(sl) && sl >= 7, has: isN(sl), status: isN(sl) ? fa(sl, 1) + ' ساعت' : 'ثبت نشده', go: 'watch' },
      { id: 'move', label: 'حرکت', done: (isN(steps) && steps >= p.stepsT) || !!d.workout_type, has: isN(steps) || !!d.workout_type,
        status: d.workout_type ? d.workout_type + (num(d.workout_min) ? ' · ' + fa(num(d.workout_min)) + ' دقیقه' : '') : isN(steps) ? fa(steps) + ' از ' + fa(p.stepsT) + ' قدم' : 'ثبت نشده', go: 'watch' },
      { id: 'protein', label: 'پروتئین', done: !!t.protein && pr >= t.protein * 0.8, has: !!it, status: fa(Math.round(pr)) + ' از ' + fa(t.protein) + ' گرم', go: 'food' },
      { id: 'fuel', label: 'سوخت', done: z.id === 'in', has: !!it, status: z.text, go: 'food' },
      { id: 'cre', label: 'کراتین', done: cg >= p.creTarget, has: cg > 0, status: cg ? fa(cg, 1) + ' گرم' : 'هنوز نه', go: 'cre' }
    ];
  },
  winCount(D, p, k) { const w = L.wins(D, p, k); return w.some(x => x.has) ? w.filter(x => x.done).length : null; },
  /** الگوهای ساده از ۲۸ روز اخیر؛ فقط وقتی داده کافی و اختلاف معنی‌دار است */
  patterns(D, p, k) {
    const rows = [];
    for (let i = 1; i <= 28; i++) {
      const key = addDays(k, -i), d = L.day(D, key), it = L.intake(D, key);
      rows.push({ kcal: it && it.kcal > 600 ? it.kcal : null, sleep: num(d.sleep_h), stress: num(d.stress), mood: num(d.mood), energy: num(d.energy), craving: num(d.craving), workout: !!d.workout_type, steps: num(d.steps) });
    }
    const cmp = (A, B, f) => { const a = A.map(f).filter(isN), b = B.map(f).filter(isN); return a.length >= 2 && b.length >= 2 ? mean(a) - mean(b) : null; };
    const short = rows.filter(r => isN(r.sleep) && r.sleep < 6.5), good = rows.filter(r => isN(r.sleep) && r.sleep >= 7);
    const out = [];
    let x = cmp(short, good, r => r.kcal);
    if (x !== null && x >= 150) out.push('روزهایی که کمتر از ۶٫۵ ساعت خوابیدی، حدود ' + fa(r50(x)) + ' کالری بیشتر خوردی. خواب برای تو اهرم غذاست.');
    x = cmp(short, good, r => r.craving);
    if (x !== null && x >= 0.8) out.push('بعد از شب‌های کم‌خوابی، هوست به‌طور میانگین ' + fa(x, 1) + ' نمره بالاتر بوده.');
    x = cmp(rows.filter(r => r.stress >= 4), rows.filter(r => isN(r.stress) && r.stress <= 2), r => r.kcal);
    if (x !== null && x >= 150) out.push('روزهای پراسترس حدود ' + fa(r50(x)) + ' کالری بیشتر خوردی. استرس برای تو محرک خوردن است.');
    x = cmp(rows.filter(r => r.workout), rows.filter(r => !r.workout), r => r.mood);
    if (x !== null && x >= 0.5) out.push('روزهایی که تمرین کردی، حالت ' + fa(x, 1) + ' نمره بهتر بوده.');
    x = cmp(rows.filter(r => r.workout), rows.filter(r => !r.workout), r => r.energy);
    if (x !== null && x >= 0.5) out.push('روزهای تمرین، انرژی‌ات ' + fa(x, 1) + ' نمره بالاتر بوده.');
    return out.slice(0, 3);
  },
  mentorContext(D, p, k) {
    const t = L.targets(D, p, k), it = L.intake(D, k), d = L.day(D, k), e = L.expenditure(D, p, k), wa = L.weightAnalysis(D, p, k);
    return {
      date: jalLong(k), time: new Date().toTimeString().slice(0, 5),
      targets: { kcal: t.kcal || null, protein_g: t.protein || null, carb_g: t.carb || null, fiber_g: t.fiber, deficit_goal: p.deficit, creatine_g: p.creTarget },
      today: { kcal_in: it ? Math.round(it.kcal) : null, protein_g: it ? Math.round(it.protein) : null, carb_g: it ? Math.round(it.carb) : null, fiber_g: it ? Math.round(it.fiber) : null, foods: L.foods(D, k).map(f => f.name + ' (' + f.amount + ')'),
        est_burn: e ? Math.round(e.total) : null, deficit_est: L.deficit(D, p, k) !== null ? Math.round(L.deficit(D, p, k)) : null, weight: num(d.weight),
        creatine_g: isN(num(d.creatine_scoops)) ? num(d.creatine_scoops) * p.scoopG : null, steps: num(d.steps), sleep_last_night_h: num(d.sleep_h), rhr: num(d.rhr),
        workout: d.workout_type || null, workout_min: num(d.workout_min), note: 'کالری و کسری امروز تا این لحظه است، نه کل روز',
        intention: d.intention || null, if_then_plan: d.plan_if || null, intention_done: d.intention_done === 'yes',
        wins: L.wins(D, p, k).map(w => w.label + ': ' + (w.done ? 'بله' : 'نه') + ' (' + w.status + ')'),
        checkin: { energy: num(d.energy), mood: num(d.mood), stress: num(d.stress), craving: num(d.craving), win: d.win || null, lesson: d.lesson || null },
        urges: num(d.urges), urges_passed: num(d.urges_passed) },
      patterns: L.patterns(D, p, k),
      last7: L.last7(D, p, k).map(x => ({ date: jalShort(x.date), kcal: x.kcal !== null ? Math.round(x.kcal) : null, protein: x.protein !== null ? Math.round(x.protein) : null, carb: x.carb !== null ? Math.round(x.carb) : null, fiber: x.fiber !== null ? Math.round(x.fiber) : null, weight: x.weight, deficit: x.deficit !== null ? Math.round(x.deficit) : null, steps: x.steps, sleep: x.sleep, workout: x.workout, wins: x.wins, energy: x.energy, mood: x.mood, stress: x.stress, craving: x.craving, win: x.win })),
      weight_analysis: wa.lines
    };
  }
};

/* ---------------- ذخیره محلی، اتصال، صف همگام‌سازی ---------------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* حافظه در دسترس نیست */ } }
};
const S = {
  conn: store.get('xiva_conn', null), D: store.get('xiva_data', null), q: store.get('xiva_q', []),
  tab: 'today', date: todayKey(), est: null, busy: false, online: true, ob: 0, obVals: {}, chatBusy: false, installEvt: null, tip: {}, dirty: {}
};
function emptyData() { return { profile: {}, days: [], foods: [], favorites: [], chat: [], memory: [], gemini: false }; }
function saveData() { store.set('xiva_data', S.D); }
function decodeConn(s) {
  s = String(s || '').trim();
  const m = s.match(/[#&?]c=([\w-]+)/); if (m) s = m[1];
  s = s.replace(/^XIVA-/, '');
  try {
    const b = s.replace(/-/g, '+').replace(/_/g, '/');
    const txt = decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4))));
    const o = JSON.parse(txt);
    if (o && /^https:\/\/script\.google\.com\/.+\/exec$/.test(o.u) && /^[a-f0-9]{32,}$/.test(o.k)) return o;
  } catch (e) { /* کد نامعتبر */ }
  return null;
}
async function api(op, ...args) {
  if (!S.conn) throw new Error('اتصال برقرار نیست.');
  let res;
  try {
    res = await fetch(S.conn.u, { method: 'POST', body: JSON.stringify({ k: S.conn.k, op, args }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
  } catch (e) { const er = new Error('اینترنت قطع است یا سرور در دسترس نیست.'); er.net = true; throw er; }
  let j;
  try { j = await res.json(); } catch (e) { const er = new Error('پاسخ سرور قابل خواندن نبود (کد ' + res.status + '). شاید انتشار Web app روی Anyone نیست.'); er.net = res.status >= 500; throw er; }
  if (!j.ok) throw new Error(j.error || 'خطای سرور');
  return j.data;
}
let qBusy = false, qTimer = null;
function enqueue(op, args) { S.q.push({ op, args }); store.set('xiva_q', S.q); flush(); }
async function flush() {
  if (qBusy || !S.conn) return; qBusy = true; drawDot();
  while (S.q.length) {
    const it = S.q[0];
    try { await api(it.op, ...it.args); S.q.shift(); store.set('xiva_q', S.q); S.online = true; }
    catch (e) {
      if (e.net) { S.online = false; clearTimeout(qTimer); qTimer = setTimeout(flush, 15000); break; }
      S.q.shift(); store.set('xiva_q', S.q); toast('ذخیره نشد: ' + e.message, 'err');
    }
  }
  qBusy = false; drawDot();
}
function drawDot() { const d = $('#dot'); if (d) d.className = 'dot ' + (S.q.length ? (S.online ? 'busy' : '') : (S.online ? 'ok' : '')); }

/* ---------------- رابط: پوسته ---------------- */
const P = () => L.profile(S.D.profile);
const ICON = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  trend: '<path d="M3 20h18"/><path d="m4 15 5-5 4 3 7-7"/>',
  mentor: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12Z"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  send: '<path d="m4 12 16-8-6 16-2-7-8-1Z"/>'
};
const svg = (n, s) => `<svg viewBox="0 0 24 24" width="${s || 24}" height="${s || 24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
function toast(m, kind) { const el = document.createElement('div'); el.className = kind || ''; el.textContent = m; $('#toast').appendChild(el); setTimeout(() => el.remove(), kind === 'err' ? 6000 : 2600); }
function top(withDate) {
  const k = S.date, today = todayKey();
  return `<header class="top"><div class="logo">XIVA<i></i></div><div class="spacer"></div><span id="dot" class="dot"></span></header>
  ${withDate ? `<div class="date">
    <button class="arrow" data-a="day" data-v="-1" aria-label="روز قبل"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button>
    <div style="text-align:center"><h1>${k === today ? 'امروز' : k === addDays(today, -1) ? 'دیروز' : esc(weekday(k))}</h1><div class="sub">${esc(jalLong(k))}</div></div>
    <button class="arrow" data-a="day" data-v="1" aria-label="روز بعد" ${k >= today ? 'disabled' : ''}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button></div>` : ''}`;
}
function render() {
  const app = $('#app'), nav = $('#nav'), comp = $('#composer');
  if (!S.conn) { nav.classList.add('hidden'); comp.classList.add('hidden'); app.innerHTML = viewConnect(); return; }
  if (!S.D) { nav.classList.add('hidden'); comp.classList.add('hidden'); app.innerHTML = `<div class="ob"><div class="logo" style="font-size:40px">XIVA<i></i></div><p class="muted" style="margin-top:24px">در حال دریافت اطلاعات…</p></div>`; return; }
  if (!P().onboarded) { nav.classList.add('hidden'); comp.classList.add('hidden'); app.innerHTML = viewOnboarding(); const f = $('.ob input'); if (f && !('ontouchstart' in window)) f.focus(); return; }
  if (S.urge) { nav.classList.add('hidden'); comp.classList.add('hidden'); app.innerHTML = viewUrge(); urgeTick(); return; }
  stopUrgeTimer();
  nav.classList.remove('hidden');
  nav.innerHTML = [['today', 'امروز'], ['trend', 'مسیر'], ['mentor', 'منتور'], ['me', 'من']].map(([id, t]) =>
    `<button data-a="tab" data-v="${id}" class="${S.tab === id ? 'on' : ''}" aria-label="${t}">${svg(id)}${t}</button>`).join('');
  comp.classList.toggle('hidden', S.tab !== 'mentor');
  app.innerHTML = ({ today: viewToday, trend: viewTrend, mentor: viewMentor, me: viewMe })[S.tab]();
  if (S.tab === 'mentor') { drawComposer(); requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight)); }
  drawDot();
}

/* ---------------- اتصال ---------------- */
function viewConnect() {
  return `<div class="ob">
    <div class="logo" style="font-size:44px">XIVA<i></i></div>
    <p class="q">وصل شو</p>
    <p class="h">در فایل Google Sheets از منوی XIVA گزینه «اتصال گوشی» را بزن و کد QR را با دوربین گوشی اسکن کن. اگر اسکن نشد، کد اتصال را اینجا بچسبان.</p>
    <textarea class="in" id="code" placeholder="کد اتصال" style="direction:ltr;font-size:15px"></textarea>
    <div class="grow"></div>
    <button class="btn y" data-a="connect" id="cbtn">اتصال</button>
  </div>`;
}
async function connect(conn) {
  S.conn = conn;
  try { await api('ping'); }
  catch (e) { S.conn = null; toast(e.message, 'err'); render(); return false; }
  store.set('xiva_conn', conn);
  await loadAll(true);
  return true;
}
async function loadAll(first) {
  if (S.q.length) await flush();
  try {
    const d = await api('bootstrap');
    S.D = Object.assign(emptyData(), d); S.online = true; saveData();
  } catch (e) {
    S.online = false;
    if (!S.D) { if (first) toast(e.message, 'err'); S.D = S.D || null; }
    else toast('آفلاین هستی؛ ثبت‌ها ذخیره می‌شوند و بعداً همگام می‌شوند.');
  }
  if (S.D) S.obVals = Object.assign({ name: S.D.profile.name || 'طاها' }, S.D.profile);
  render();
}

/* ---------------- آنبوردینگ ---------------- */
const OB = [
  { key: 'name', q: 'اسمت چیه؟', h: 'منتور با همین اسم صدات می‌کنه.', type: 'text' },
  { key: 'sex', q: 'جنسیت', h: 'برای تخمین دقیق‌تر کالری.', type: 'choice', opts: [['m', 'مرد'], ['f', 'زن']] },
  { key: 'age', q: 'چند سالته؟', type: 'num', unit: 'سال', min: 12, max: 95 },
  { key: 'height', q: 'قدت چقدره؟', type: 'num', unit: 'سانتی‌متر', min: 120, max: 230 },
  { key: 'weight', q: 'وزنت امروز صبح؟', h: 'ترجیحاً ناشتا و بعد از دستشویی.', type: 'num', unit: 'کیلو', min: 30, max: 300, dec: true },
  { key: 'goal_weight', q: 'وزن هدفت؟', h: 'اگر هنوز نمی‌دانی، خالی بگذار.', type: 'num', unit: 'کیلو', min: 30, max: 300, dec: true, optional: true },
  { key: 'activity', q: 'روزهات بدون ورزش چقدر تحرک داره؟', type: 'choice', opts: [['low', 'کم‌تحرک', 'بیشتر پشت میز یا نشسته'], ['mid', 'متوسط', 'ترکیبی از نشسته و راه رفتن'], ['high', 'زیاد', 'بیشتر روز سرپا یا در حرکت']] },
  { key: 'creatine_scoop_g', q: 'هر پیمانه کراتینت چند گرمه؟', h: 'روی قوطی نوشته شده. اگر نمی‌دانی، ۵ بماند.', type: 'num', unit: 'گرم', min: 1, max: 20, dec: true, def: 5 },
  { key: 'why', q: 'چرا این تغییر برات مهمه؟', h: 'دلیل واقعی، نه کتابی. روزهای سخت همین جمله نگهت می‌داره.', type: 'text', optional: true, ph: 'مثلاً: انرژی بیشتر برای کار و خانواده' },
  { key: 'identity', q: 'می‌خوای چه آدمی باشی؟', h: 'یک جمله که با «من کسی هستم که…» شروع شود. رفتارها به هویت وصل شوند، می‌مانند.', type: 'text', optional: true, ph: 'من کسی هستم که به بدنش مثل کسب‌وکارش اهمیت می‌دهد' },
  { key: 'summary' }
];
function viewOnboarding() {
  const st = OB[S.ob], v = S.obVals;
  const prog = `<div class="prog">${OB.map((_, i) => `<i class="${i <= S.ob ? 'on' : ''}"></i>`).join('')}</div>`;
  const back = S.ob ? `<button class="btn g sm" data-a="ob-back" style="margin-top:10px">قبلی</button>` : '';
  if (st.key === 'summary') {
    const p = L.profile(Object.assign({}, v, { start_weight: v.weight }));
    const D = { days: [{ date: todayKey(), weight: num(v.weight) }], foods: [] };
    const t = L.targets(D, p, todayKey());
    return `<div class="ob">${prog}<p class="q">برنامه تو، ${esc(p.name)}</p><p class="h">همه این عددها بعداً از تب «من» قابل تغییرند.</p>
      <div class="card"><div class="kv" style="margin:0"><span>کالری روزانه</span><b>${fa(t.kcal)}</b></div><div class="note">با کسری حدود ${fa(p.deficit)} کالری برای کاهش وزن</div></div>
      <div class="card"><div class="kv" style="margin:0"><span>پروتئین روزانه</span><b>${fa(t.protein)} گرم</b></div><div class="note">${fa(p.perKg, 1)} گرم به ازای هر کیلو وزن</div></div>
      <div class="card"><div class="kv" style="margin:0"><span>کراتین روزانه</span><b>${fa(p.creTarget)} گرم</b></div><div class="note">حدود ${fa(p.creTarget / p.scoopG, 1)} پیمانه</div></div>
      <div class="grow"></div><button class="btn y" data-a="ob-finish" style="margin-top:20px">شروع</button>${back}</div>`;
  }
  let body = '';
  if (st.type === 'text') body = `<input class="in" id="obv" value="${esc(v[st.key] || '')}" placeholder="${esc(st.ph || '')}" autocomplete="off">`;
  if (st.type === 'num') body = `<div class="unit"><input class="in numin" id="obv" inputmode="decimal" value="${esc(v[st.key] != null && v[st.key] !== '' ? toFa(v[st.key]) : (st.def ? toFa(st.def) : ''))}"><span>${st.unit}</span></div>`;
  if (st.type === 'choice') body = `<div class="choice">${st.opts.map(o => `<button data-a="ob-pick" data-v="${o[0]}" class="${v[st.key] === o[0] ? 'on' : ''}">${o[1]}${o[2] ? `<small>${o[2]}</small>` : ''}</button>`).join('')}</div>`;
  return `<div class="ob">${prog}<p class="q">${st.q}</p><p class="h">${st.h || ''}</p>${body}<div class="grow"></div>
    ${st.type === 'choice' ? '' : `<button class="btn y" data-a="ob-next" style="margin-top:20px">${st.optional ? 'بعدی (یا رد کن)' : 'بعدی'}</button>`}${back}</div>`;
}
function obNext(val) {
  const st = OB[S.ob];
  if (val === undefined) {
    const raw = $('#obv') ? $('#obv').value : '';
    if (st.type === 'num') {
      const n = num(raw);
      if (n === null && st.optional) val = '';
      else if (n === null || n < st.min || n > st.max) { toast('عدد بین ' + toFa(st.min) + ' و ' + toFa(st.max) + ' وارد کن', 'err'); return; }
      else val = st.dec ? Math.round(n * 10) / 10 : Math.round(n);
    } else { val = raw.trim(); if (!val && !st.optional) { toast('این را وارد کن', 'err'); return; } }
  }
  S.obVals[st.key] = val;
  S.ob = Math.min(OB.length - 1, S.ob + 1);
  render();
}
function obFinish() {
  const v = S.obVals, k = todayKey();
  const prof = { name: v.name, sex: v.sex, age: v.age, height: v.height, start_weight: v.weight, goal_weight: v.goal_weight || '', activity: v.activity,
    creatine_scoop_g: v.creatine_scoop_g || 5, creatine_target_g: S.D.profile.creatine_target_g || 5, protein_per_kg: S.D.profile.protein_per_kg || 1.8,
    deficit: S.D.profile.deficit || 500, watch_kcal_type: S.D.profile.watch_kcal_type || 'active', why: v.why || '', identity: v.identity || '', onboarded: 'yes' };
  Object.keys(prof).forEach(x => { prof[x] = prof[x] === undefined || prof[x] === null ? '' : String(prof[x]); });
  Object.assign(S.D.profile, prof); saveData();
  enqueue('saveProfile', [prof]);
  setDay(k, 'weight', num(v.weight), true);
  S.tab = 'today'; S.date = k; render();
  toast('خوش اومدی ' + v.name);
}

/* ---------------- امروز ---------------- */
const dayTimers = {}, pending = {};
function setDay(k, f, v, now) {
  let d = S.D.days.find(x => x.date === k);
  if (!d) { d = { date: k }; S.D.days.push(d); }
  d[f] = v === null || v === undefined ? '' : v;
  saveData();
  pending[k] = Object.assign(pending[k] || {}, { [f]: v === '' ? null : v });
  clearTimeout(dayTimers[k]);
  const go = () => { const x = pending[k]; delete pending[k]; enqueue('saveDay', [k, x]); };
  if (now) go(); else dayTimers[k] = setTimeout(go, 700);
}
function ringSVG(wins) {
  const r = 54, C = 2 * Math.PI * r, n = wins.length, gap = 7, seg = C / n - gap;
  return `<svg viewBox="0 0 140 140" class="ring" aria-hidden="true"><g transform="rotate(-90 70 70)">${wins.map((w, i) =>
    `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${w.done ? '#FFD400' : '#262626'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${seg} ${C - seg}" stroke-dashoffset="${-(i * C / n) - gap / 2}"/>`).join('')}</g></svg>`;
}
function heroHTML() {
  const D = S.D, p = P(), k = S.date, isToday = k === todayKey(), wins = L.wins(D, p, k), n = wins.filter(w => w.done).length;
  // «هیچ‌وقت دو بار پشت سر هم نه»
  const yk = addDays(k, -1), yc = L.winCount(D, p, yk);
  let week = 0, weekHas = 0;
  for (let i = 0; i < 7; i++) { const c = L.winCount(D, p, addDays(k, -i)); if (c !== null) { weekHas++; if (c >= 3) week++; } }
  const banner = isToday && yc !== null && yc < 3 && n < 3
    ? `<div class="banner">دیروز روز سختی بود؛ عیبی ندارد. قانون ما: <b>دو بار پشت سر هم نه.</b> امروز فقط ۳ بُرد کافی است.</div>` : '';
  return `<section class="card ringcard" id="hero">
    <div class="ringrow">
      <div class="ringwrap">${ringSVG(wins)}<div class="ringc"><b>${toFa(n)}</b><span>از ۵ بُرد</span></div></div>
      <div class="wins">${wins.map(w => `<button class="win ${w.done ? 'on' : ''}" data-a="goto" data-v="${w.go}"><i></i><b>${w.label}</b><span>${esc(w.status)}</span></button>`).join('')}</div>
    </div>
    ${banner}
    ${weekHas ? `<div class="streak"><span>این هفته</span><b>${toFa(week)} روز روی مسیر</b><span class="faint">(روزی با ۳ بُرد یا بیشتر)</span></div>` : ''}
  </section>`;
}
function updateHero() { const h = $('#hero'); if (h) h.outerHTML = heroHTML(); const f = $('#fuel'); if (f) f.outerHTML = fuelHTML(); }
const saveBtn = (card, filled) => { const ok = !S.dirty[card] && filled; return `<button class="btn ${ok ? 'g' : 'y'} sm save" data-a="save-card" data-v="${card}">${ok ? '✓ ثبت شد' : 'ثبت'}</button>`; };
function identityHTML(p) {
  if (p.identity) return `<button class="identity" data-a="tab" data-v="me"><span>«${esc(p.identity)}»</span></button>`;
  if (store.get('xiva_id_off', false)) return '';
  return `<section class="card idcard"><h2>یک جمله برای خودت</h2>
    <p class="note" style="margin-top:0">آدم‌ها وقتی رفتار را به هویتشان وصل کنند، بیشتر ادامه می‌دهند.</p>
    <input class="in" id="id-identity" placeholder="من کسی هستم که…" style="margin-top:8px">
    <input class="in" id="id-why" placeholder="چرا این تغییر برایم مهم است؟" style="margin-top:10px">
    <div class="row" style="margin-top:12px"><button class="btn y" data-a="id-save">ثبت</button><button class="btn g sm" data-a="id-off">بعداً</button></div></section>`;
}
function focusHTML(d, isToday) {
  if (S.editFocus || !d.intention) {
    return `<section class="card focus" id="focus"><h2>${isToday ? 'تمرکز امروز' : 'تمرکز این روز'}</h2>
      <label class="lbl">مهم‌ترین کاری که ${isToday ? 'امروز' : 'آن روز'} انجام می‌دهی (کار، بدن، زندگی)</label>
      <input class="in" id="f-int" value="${esc(d.intention || '')}" placeholder="مثلاً: نوشتن سناریوی ویدیوی جدید">
      <label class="lbl">سخت‌ترین لحظه احتمالی و برنامه‌ات برایش</label>
      <textarea class="in" id="f-if" rows="2" placeholder="اگر ساعت ۵ عصر هوس شیرینی کردم، آنگاه یک ماست و چای می‌خورم.">${esc(d.plan_if || '')}</textarea>
      <button class="btn y" data-a="focus-save" style="margin-top:12px">ثبت</button></section>`;
  }
  const done = d.intention_done === 'yes';
  return `<section class="card focus ${done ? 'done' : ''}" id="focus"><div class="row"><h2 style="margin:0;flex:1">تمرکز ${isToday ? 'امروز' : 'این روز'}</h2><button class="link" data-a="focus-edit">ویرایش</button></div>
    <button class="task ${done ? 'on' : ''}" data-a="focus-done" aria-pressed="${done}"><i>${done ? '✓' : ''}</i><b>${esc(d.intention)}</b></button>
    ${d.plan_if ? `<div class="ifthen"><span>برنامه لحظه سخت</span>${esc(d.plan_if)}</div>` : ''}</section>`;
}
function fuelHTML() {
  const D = S.D, p = P(), k = S.date, t = L.targets(D, p, k), it = L.intake(D, k) || { kcal: 0, protein: 0, carb: 0, fiber: 0 };
  const z = L.zone(it.kcal, t.kcal, k === todayKey()), max = (t.kcal || 2000) * 1.3;
  const m = (l, v, tg) => `<span>${l} <b>${fa(Math.round(v))}</b>${tg ? '<i>/' + fa(tg) + '</i>' : ''}</span>`;
  return `<div class="fuel" id="fuel">
    <div class="row" style="align-items:baseline"><b class="num" style="font-size:30px">${fa(r10(it.kcal))}</b><span class="muted sm" style="flex:1">از حدود ${t.kcal ? fa(t.kcal) : '—'} کالری</span><span class="tag z-${z.id}">${z.text}</span></div>
    <div class="zbar"><span class="zone" style="right:${0.8 * (t.kcal || 0) / max * 100}%;width:${0.3 * (t.kcal || 0) / max * 100}%"></span><i style="width:${Math.min(100, it.kcal / max * 100)}%"></i></div>
    <div class="macs">${m('پروتئین', it.protein, t.protein)}${m('فیبر', it.fiber, t.fiber)}${m('کربو', it.carb, t.carb)}</div>
  </div>`;
}
const SCALES = [['energy', 'انرژی', 'کم', 'زیاد'], ['mood', 'حال', 'بد', 'عالی'], ['stress', 'استرس', 'کم', 'زیاد'], ['craving', 'هوس خوراکی', 'کم', 'زیاد']];
function checkinHTML(d, isToday) {
  const done = isN(num(d.energy)) && !!d.win;
  if (done && !S.editCheck) return `<section class="card checkin" id="checkin"><div class="row"><h2 style="margin:0;flex:1">مرور شب ✓</h2><button class="link" data-a="check-edit">ویرایش</button></div>
    <div class="cksum">${SCALES.map(([f, l]) => `<span>${l} <b>${isN(num(d[f])) ? toFa(num(d[f])) : '—'}</b></span>`).join('')}</div>
    <p class="sm" style="margin:10px 0 0"><span class="y">بُرد:</span> ${esc(d.win)}</p>${d.lesson ? `<p class="sm muted" style="margin:6px 0 0">فردا: ${esc(d.lesson)}</p>` : ''}</section>`;
  const hot = isToday && new Date().getHours() >= 19;
  return `<section class="card checkin ${hot ? 'hot' : ''}" id="checkin"><h2>مرور شب</h2>
    <p class="note" style="margin-top:-6px">یک دقیقه؛ تا منتور الگوهایت را ببیند.</p>
    ${SCALES.map(([f, l, lo, hi]) => `<div class="scale"><div class="sl"><b>${l}</b><span>۱ = ${lo} · ۵ = ${hi}</span></div><div class="dots5">${[1, 2, 3, 4, 5].map(n =>
      `<button class="${num(d[f]) === n ? 'on' : ''}" data-a="scale" data-k="${f}" data-v="${n}" aria-label="${l} ${n}">${toFa(n)}</button>`).join('')}</div></div>`).join('')}
    <label class="lbl">بُرد امروز (هر چقدر کوچک)</label><input class="in" id="c-win" value="${esc(d.win || '')}" placeholder="مثلاً: شب شیرینی نخوردم">
    <label class="lbl">فردا چه چیزی را متفاوت انجام می‌دهی؟</label><input class="in" id="c-lesson" value="${esc(d.lesson || '')}" placeholder="مثلاً: شام را قبل از ۹ بخورم">
    <button class="btn y" data-a="checkin-save" style="margin-top:14px">ثبت${isToday ? ' و بازخورد منتور' : ''}</button></section>`;
}
function viewToday() {
  const D = S.D, p = P(), k = S.date, d = L.day(D, k), isToday = k === todayKey();
  const w = num(d.weight), scoops = num(d.creatine_scoops) || 0, creG = scoops * p.scoopG;
  const installCard = S.installEvt && !store.get('xiva_install_off', false) ? `<div class="card row"><div style="flex:1"><b>XIVA را نصب کن</b><div class="note" style="margin:0">آیکون روی صفحه اصلی، باز شدن سریع و تمام‌صفحه</div></div><button class="btn y sm" data-a="install">نصب</button><button class="icon" data-a="install-off" aria-label="بستن">✕</button></div>` : '';
  const weight = `<section class="card" data-card="weight" id="weight"><h2>وزن ${isToday ? 'امروز صبح' : 'این روز'}</h2>
    <div class="row"><input class="in numin" style="flex:1" inputmode="decimal" data-f="weight" value="${isN(w) ? toFa(w) : ''}" placeholder="${isN(L.weightOn(D, addDays(k, -1))) ? toFa(L.weightOn(D, addDays(k, -1))) : 'کیلو'}" aria-label="وزن به کیلو"><span class="muted">کیلو</span>${saveBtn('weight', isN(w))}</div>
    ${isN(w) ? weightHint(D, p, k, w) : ''}</section>`;
  const favs = D.favorites.length ? `<div class="favs">${D.favorites.map(f => `<button class="fav" data-a="fav-add" data-id="${esc(f.id)}"><b>+ ${esc(f.name)}</b><span>${fa(num(f.kcal))} کالری · ${fa(num(f.protein))} پروتئین</span></button>`).join('')}</div>` : '';
  const est = S.est ? `<div class="est">${S.est.items.map((x, i) => `<div class="erow"><div class="eh"><div class="t"><b>${esc(x.name)}</b><span>${esc(x.amount)}</span></div>
      <button class="icon" data-a="est-del" data-v="${i}" aria-label="حذف">✕</button></div>
      <div class="ein"><label>کالری<input inputmode="numeric" data-e="${i}.kcal" value="${toFa(Math.round(x.kcal))}"></label>
      <label>پروتئین<input inputmode="decimal" data-e="${i}.protein" value="${toFa(x.protein)}"></label>
      <label>کربوهیدرات<input inputmode="decimal" data-e="${i}.carb" value="${toFa(x.carb || 0)}"></label>
      <label>فیبر<input inputmode="decimal" data-e="${i}.fiber" value="${toFa(x.fiber || 0)}"></label></div></div>`).join('') || '<p class="muted">چیزی تشخیص داده نشد.</p>'}
      ${S.est.note ? `<div class="note">${esc(S.est.note)}</div>` : ''}
      <div class="row" style="margin:12px 0 8px"><button class="btn y" data-a="est-save" ${S.est.items.length ? '' : 'disabled'}>ثبت ${S.est.items.length ? '(' + fa(r10(S.est.items.reduce((s, x) => s + (num(x.kcal) || 0), 0))) + ' کالری)' : ''}</button><button class="btn g sm" data-a="est-cancel">لغو</button></div></div>` : '';
  const foods = L.foods(D, k), favNames = new Set(D.favorites.map(f => f.name));
  const list = foods.map(f => `<div class="food"><div class="t"><b>${esc(f.name)}</b><span>${esc(f.amount)}${f.time ? ' · ' + toFa(f.time) : ''}</span>
      <span class="mac">پروتئین ${fa(num(f.protein))} · کربو ${fa(num(f.carb))} · فیبر ${fa(num(f.fiber), 1)}</span></div>
      <div class="k">${fa(num(f.kcal))}<div class="xs muted" style="font-weight:400;text-align:left">کالری</div></div>
      <button class="icon ${favNames.has(f.name) ? 'on' : ''}" data-a="fav-toggle" data-id="${esc(f.id)}" aria-label="همیشگی">★</button>
      <button class="icon" data-a="food-del" data-id="${esc(f.id)}" aria-label="حذف">✕</button></div>`).join('');
  const food = `<section class="card" id="food"><h2>${isToday ? 'امروز چی خوردی؟' : 'این روز چی خوردی؟'}</h2>${fuelHTML()}${favs}
    <textarea class="in" id="foodtext" placeholder="مثلاً: یک لته با سیروپ کارامل، یک شیرینی دانمارکی، سه قاشق لبنه کاله">${esc(S.foodDraft || '')}</textarea>
    <div class="row" style="margin-top:10px"><button class="btn y" data-a="estimate" ${S.busy ? 'disabled' : ''}>${S.busy ? '<span class="spin"></span> در حال محاسبه…' : 'محاسبه با Gemini'}</button>
    ${isToday ? '<button class="btn line sm" data-a="urge-open">هوس دارم</button>' : ''}</div>
    ${est}${list ? `<div style="margin-top:8px">${list}</div>` : ''}</section>`;
  const cre = `<section class="card" id="cre"><h2>کراتین</h2><div class="row">
    <div class="step"><button data-a="cre" data-v="-1" aria-label="کم">−</button><span class="v num">${toFa(scoops)}</span><button data-a="cre" data-v="1" aria-label="زیاد">+</button></div>
    <div style="flex:1;text-align:left"><b class="num" style="font-size:24px">${fa(creG, 1)} گرم</b><div class="sm ${creG >= p.creTarget ? 'y' : 'muted'}">${creG >= p.creTarget ? 'کامل شد ✓' : 'هدف ' + fa(p.creTarget) + ' گرم'}</div></div></div>
    <div class="note">هر پیمانه ${fa(p.scoopG, 1)} گرم</div></section>`;
  const wf = ['steps', 'kcal_watch', 'sleep_h', 'rhr'].some(f => isN(num(d[f])));
  const watch = `<section class="card" data-card="watch" id="watch"><h2>از ساعت</h2><div class="grid2">
    ${[['steps', 'قدم', 'numeric'], ['kcal_watch', p.watchType === 'total' ? 'کالری کل' : 'کالری فعالیت', 'numeric'], ['sleep_h', 'خواب دیشب (ساعت)', 'decimal'], ['rhr', 'ضربان استراحت', 'numeric']].map(([f, l, m]) =>
      `<div class="field"><label>${l}</label><input class="in numin" style="font-size:22px" inputmode="${m}" data-f="${f}" value="${isN(num(d[f])) ? toFa(num(d[f])) : ''}" placeholder="—"></div>`).join('')}</div>
    <div style="margin-top:12px">${saveBtn('watch', wf).replace('btn ', 'btn full ')}</div></section>`;
  const wt = d.workout_type || '';
  const work = `<section class="card" data-card="work" id="work"><h2>تمرین</h2><div class="chips">${['باشگاه', 'دویدن', 'پیاده‌روی', 'تمرین خانگی', 'سایر'].map(x => `<button class="chip ${wt === x ? 'on' : ''}" data-a="wt" data-v="${x}">${x}</button>`).join('')}</div>
    ${wt ? `<div class="row" style="margin-top:12px"><input class="in numin" style="flex:1" inputmode="numeric" data-f="workout_min" value="${isN(num(d.workout_min)) ? toFa(num(d.workout_min)) : ''}" placeholder="چند دقیقه؟"><span class="muted">دقیقه</span>${saveBtn('work', isN(num(d.workout_min)))}</div>` : '<div class="note">تمرین نکردی؟ اشکال ندارد؛ چیزی انتخاب نکن.</div>'}</section>`;
  const morning = isToday && new Date().getHours() < 14;
  return top(true) + identityHTML(p) + installCard + heroHTML() + (morning ? focusHTML(d, isToday) + weight : weight + focusHTML(d, isToday)) + food + cre + watch + work + checkinHTML(d, isToday);
}
function weightHint(D, p, k, w) {
  const prev = L.weightOn(D, addDays(k, -1));
  const wa = L.weightAnalysis(D, p, k);
  let s = '';
  if (isN(prev)) { const d = w - prev; s = Math.abs(d) < 0.05 ? 'مثل آخرین وزن' : (d > 0 ? '+' : '−') + fa(Math.abs(d), 1) + ' نسبت به آخرین وزن'; }
  if (isN(wa.avg)) s += (s ? ' · ' : '') + 'میانگین ۷ روز: ' + fa(wa.avg, 1);
  return s ? `<div class="note">${s}</div>` : '';
}

/* ---------------- روند ---------------- */
function viewTrend() {
  const D = S.D, p = P(), k = todayKey(), t = L.targets(D, p, k), l7 = L.last7(D, p, k), wa = L.weightAnalysis(D, p, k);
  const labels = l7.map(x => WEEK1[parseKey(x.date).getUTCDay()]);
  const kc = l7.map(x => x.kcal), pr = l7.map(x => x.protein), ws = l7.map(x => x.weight), cb = l7.map(x => x.carb), fb = l7.map(x => x.fiber), wn = l7.map(x => x.wins);
  const full = l7.filter(x => x.date < k && isN(x.deficit)), avgDef = full.length >= 3 ? mean(full.map(x => x.deficit)) : null;
  let ck = 0; for (let i = 0; i < 28; i++) { const dd = L.day(D, addDays(k, -i)); if (isN(num(dd.energy))) ck++; }
  const pats = L.patterns(D, p, k), onT = wn.filter(v => v !== null && v >= 3).length;
  const gChart = (title, vals, tgt, id, unit, note) => `<section class="card chart"><div class="cap"><h2>${title}</h2><b>${vals.some(isN) ? fa(Math.round(mean(vals.filter(isN)))) + (unit ? ' ' + unit : '') : '—'}</b></div>
    ${vals.some(isN) ? barChart(vals, labels, tgt, l7, id, unit || '') : '<p class="muted">هنوز داده‌ای نیست.</p>'}<div class="tip" id="tip-${id}"></div>
    <div class="note">${note || 'خط سفید: هدف ' + fa(tgt) + (unit ? ' ' + unit : '')}</div></section>`;
  return top(false) + `<div class="date"><div><h1>مسیر</h1><div class="sub">${esc(jalShort(addDays(k, -6)))} تا ${esc(jalShort(k))}</div></div></div>
  <section class="card"><div class="cap"><h2 style="margin:0">این هفته</h2><b>${toFa(onT)} از ۷ روز روی مسیر</b></div>
    <div class="week">${l7.map((x, i) => `<div class="wd ${x.wins === null ? 'nd' : x.wins >= 3 ? 'on' : ''}"><i>${x.wins === null ? '' : toFa(x.wins)}</i><span>${labels[i]}</span></div>`).join('')}</div>
    <div class="note">روی مسیر یعنی دست‌کم ۳ بُرد از ۵ (خواب، حرکت، پروتئین، سوخت، کراتین). هفت از هفت لازم نیست؛ پنج از هفت عالی است.</div></section>
  <section class="card analysis"><h2>الگوهای تو</h2>${pats.length ? pats.map(x => `<p>${esc(x)}</p>`).join('') : `<p class="muted">هنوز الگوی مطمئنی پیدا نشده. هر «مرور شب» یک داده تازه است؛ معمولاً بعد از حدود ۷ تا ۱۰ مرور، اولین الگوها پیدا می‌شوند.</p>
      <div class="bar w" style="margin:4px 0 6px"><i style="width:${Math.min(100, ck / 10 * 100)}%"></i></div><p class="sm">${toFa(ck)} مرور شب در ۲۸ روز اخیر</p>`}
    <button class="btn line sm" data-a="mentor-mode" data-v="weekly" style="margin-top:6px">مرور هفتگی با منتور</button></section>
  <section class="card analysis"><h2>تحلیل وزن</h2>${wa.lines.map(x => `<p>${esc(x)}</p>`).join('')}</section>
  <section class="card analysis"><h2>تعادل انرژی هفته</h2>${isN(avgDef)
    ? `<p>میانگین ${avgDef >= 0 ? 'کسری' : 'مازاد'} روزهای کامل: حدود <b class="y">${fa(Math.abs(r50(avgDef)))}</b> کالری در روز (${toFa(full.length)} روز).</p><p>${avgDef > 0 ? 'اگر درست باشد، یعنی حدود ' + fa(avgDef * 7 / 7700, 1) + ' کیلو چربی در هفته.' : 'یعنی این هفته بیشتر از مصرف خورده‌ای.'} ولی تخمین غذا و ساعت هر کدام حدود ۲۰ تا ۳۰ درصد خطا دارند؛ داور نهایی روند وزن است، نه این عدد.</p>`
    : '<p class="muted">بعد از ۳ روز کامل ثبت (غذا و ساعت)، اینجا میانگین هفته را می‌بینی. کسری یک روز به‌تنهایی معنی زیادی ندارد.</p>'}</section>
  ${gChart('بُردهای روز', wn, 3, 'n', '', 'خط سفید: ۳ بُرد = روز روی مسیر')}
  <section class="card chart"><div class="cap"><h2>وزن</h2><b>${isN(wa.avg) ? fa(wa.avg, 1) : '—'}</b></div>
    ${ws.some(isN) ? lineChart(ws, labels, l7, 'w') : '<p class="muted">هنوز وزنی ثبت نشده.</p>'}<div class="tip" id="tip-w"></div></section>
  ${gChart('کالری', kc, t.kcal, 'k', '', 'خط سفید: حدود هدف روزانه ' + fa(t.kcal) + '؛ ±۱۰٪ یعنی در محدوده')}
  ${gChart('پروتئین', pr, t.protein, 'p', 'گرم')}${gChart('فیبر', fb, t.fiber, 'f', 'گرم')}${gChart('کربوهیدرات', cb, t.carb, 'c', 'گرم')}`;
}
const CW = 340, CH = 170, PL = 34, PR = 6, PT = 14, PB = 26;
function nice(min, max) {
  const span = max - min || Math.abs(max) || 1, raw = span / 3, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
  const st = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  return { min: Math.floor(min / st) * st, max: Math.ceil(max / st) * st, step: st };
}
function axes(lo, hi, step, labels, fmt) {
  let g = '';
  const Y = v => PT + (CH - PT - PB) * (1 - (v - lo) / (hi - lo));
  for (let v = lo; v <= hi + step / 2; v += step) g += `<line x1="${PL}" x2="${CW - PR}" y1="${Y(v)}" y2="${Y(v)}" stroke="#262626"/><text x="${PL - 6}" y="${Y(v) + 4}" font-size="11" fill="#7A7A7A" text-anchor="end">${fmt(v)}</text>`;
  const bw = (CW - PL - PR) / labels.length;
  labels.forEach((l, i) => { g += `<text x="${PL + bw * (i + 0.5)}" y="${CH - 6}" font-size="12" fill="${i === labels.length - 1 ? '#FFD400' : '#A3A3A3'}" text-anchor="middle" font-family="Yekan">${l}</text>`; });
  return { g, Y, bw };
}
function barChart(vals, labels, target, l7, id, unit) {
  const all = vals.filter(isN).concat(isN(target) ? [target] : []);
  const nr = nice(0, Math.max(...all) * 1.08);
  const a = axes(0, nr.max, nr.step, labels, v => v >= 1000 ? toFa(Math.round(v / 100) / 10) + 'k' : toFa(Math.round(v)));
  let g = a.g;
  vals.forEach((v, i) => {
    const x = PL + a.bw * i + a.bw * 0.22, w = a.bw * 0.56;
    if (isN(v)) {
      const y = a.Y(v), h = CH - PB - y, r = Math.min(4, w / 2, h);
      g += `<path d="M${x},${CH - PB} V${y + r} q0,-${r} ${r},-${r} h${w - 2 * r} q${r},0 ${r},${r} V${CH - PB} Z" fill="${i === vals.length - 1 ? '#FFD400' : '#8A7300'}"/>`;
    }
    g += `<rect x="${PL + a.bw * i}" y="${PT}" width="${a.bw}" height="${CH - PT - PB}" fill="transparent" data-a="tip" data-c="${id}" data-v="${esc(jalShort(l7[i].date) + ': ' + (isN(v) ? fa(Math.round(v)) + ' ' + unit : 'ثبت نشده'))}"/>`;
  });
  if (isN(target)) g += `<line x1="${PL}" x2="${CW - PR}" y1="${a.Y(target)}" y2="${a.Y(target)}" stroke="#FFFFFF" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  return `<svg viewBox="0 0 ${CW} ${CH}" role="img" aria-label="نمودار ۷ روز">${g}</svg>`;
}
function lineChart(vals, labels, l7, id) {
  const v = vals.filter(isN), pad = Math.max(0.5, (Math.max(...v) - Math.min(...v)) * 0.2);
  const nr = nice(Math.min(...v) - pad, Math.max(...v) + pad);
  const a = axes(nr.min, nr.max, nr.step, labels, x => fa(x, nr.step < 1 ? 1 : 0));
  let g = a.g, d = '', pen = false;
  vals.forEach((y, i) => { const x = PL + a.bw * (i + 0.5); if (isN(y)) { d += (pen ? 'L' : 'M') + x + ',' + a.Y(y); pen = true; } });
  g += `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>`;
  vals.forEach((y, i) => {
    const x = PL + a.bw * (i + 0.5);
    if (isN(y)) g += `<circle cx="${x}" cy="${a.Y(y)}" r="5" fill="${i === vals.length - 1 ? '#FFD400' : '#FFFFFF'}" stroke="#111" stroke-width="2"/>`;
    g += `<rect x="${PL + a.bw * i}" y="${PT}" width="${a.bw}" height="${CH - PT - PB}" fill="transparent" data-a="tip" data-c="${id}" data-v="${esc(jalShort(l7[i].date) + ': ' + (isN(y) ? fa(y, 1) + ' کیلو' : 'ثبت نشده'))}"/>`;
  });
  return `<svg viewBox="0 0 ${CW} ${CH}" role="img" aria-label="نمودار وزن ۷ روز">${g}</svg>`;
}

/* ---------------- منتور ---------------- */
const QA = [['morning', 'شروع روز'], ['evening', 'مرور شب'], ['weekly', 'مرور هفتگی'], ['urge', 'هوس دارم'], ['slip', 'لغزش داشتم'], ['low', 'حالم خوب نیست']];
const QA_TEXT = { morning: 'برای امروز کمکم کن تمرکز و برنامه «اگر… آنگاه…»ام را مشخص کنم.', evening: 'مرور شب امروزم را با هم ببینیم.', weekly: 'مرور هفتگی‌ام را انجام بده.',
  slip: 'امروز بیشتر از برنامه خوردم و حس خوبی ندارم.', low: 'حالم خوب نیست.' };
function viewMentor() {
  const p = P(), chat = S.D.chat || [];
  const greet = `سلام ${p.name}. من منتور و مربی‌ات هستم، فقط برای غذا نیستم. از کار و حالت بگو، از روزت، از چیزی که ذهنت را درگیر کرده. ثبت‌های امروز و این هفته‌ات را هم می‌بینم.`;
  const msgs = chat.slice(-60).map(m => `<div class="msg ${m.role === 'assistant' ? 'a' : 'u'}">${esc(m.text)}${m.mem ? `<span class="mem">یادم ماند: ${esc(m.mem)}</span>` : ''}</div>`).join('');
  return top(false) + `<div class="qa">${QA.map(([m, l]) => `<button class="chip" data-a="mentor-mode" data-v="${m}">${l}</button>`).join('')}</div>
    <div class="chat">${chat.length ? '' : `<div class="msg a">${esc(greet)}</div>`}${msgs}${S.chatBusy ? '<div class="typing">XIVA در حال نوشتن…</div>' : ''}</div>
    <div style="height:110px"></div>`;
}
function drawComposer() {
  const c = $('#composer');
  if (c.dataset.ready) return;
  c.dataset.ready = '1';
  c.innerHTML = `<div class="in2"><textarea id="msg" rows="1" placeholder="هر چی تو ذهنته…" aria-label="پیام"></textarea><button data-a="send" aria-label="ارسال">${svg('send', 24)}</button></div>`;
  const ta = $('#msg');
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; });
}
async function sendChat(text, mode) {
  text = (text || '').trim();
  if (!text || S.chatBusy) return;
  const p = P(), k = todayKey();
  S.tab = 'mentor';
  S.D.chat.push({ role: 'user', text, ts: '' }); S.chatBusy = true; render();
  try {
    const ctx = L.mentorContext(S.D, p, k);
    if (mode) ctx.mode = mode;
    if (mode === 'weekly') ctx.last14 = L.last7(S.D, p, k, 14).map(x => ({ date: jalShort(x.date), wins: x.wins, kcal: isN(x.kcal) ? Math.round(x.kcal) : null, protein: isN(x.protein) ? Math.round(x.protein) : null,
      weight: x.weight, sleep: x.sleep, steps: x.steps, workout: x.workout, energy: x.energy, mood: x.mood, stress: x.stress, craving: x.craving, win: x.win, lesson: x.lesson, intention: x.intention, intention_done: x.intention_done, urges: x.urges, urges_passed: x.urges_passed }));
    const r = await api('chat', text, ctx);
    S.D.chat.push({ role: 'assistant', text: r.reply, ts: r.ts, mem: (r.remembered || []).join('، ') });
    (r.remembered || []).forEach(f => S.D.memory.push({ ts: r.ts, fact: f }));
    saveData();
  } catch (e) {
    S.D.chat.pop();
    const ta = $('#msg'); if (ta) ta.value = text;
    toast(e.net ? 'برای منتور اینترنت لازم است.' : e.message, 'err');
  }
  S.chatBusy = false; render();
}

/* ---------------- حالت هوس (موج‌سواری هوس) ---------------- */
const URGE_TIPS = ['هوس مثل موج است: بالا می‌رود، اوج می‌گیرد و پایین می‌آید. لازم نیست کاری بکنی؛ فقط تماشایش کن.',
  'یک لیوان آب بخور. گاهی تشنگی و خستگی خودشان را شبیه گرسنگی نشان می‌دهند.', 'هوس را در بدنت پیدا کن: دهان؟ معده؟ سینه؟ فقط ببین کجاست.',
  'به خودت بگو: «این یک هوس است، نه دستور.»', 'اگر جایت را عوض کنی یا چند قدم راه بروی، موج زودتر می‌خوابد.',
  'شدت الان را با دو دقیقه پیش مقایسه کن. معمولاً کمتر شده.', 'هر بار که موج را رد می‌کنی، مغزت یاد می‌گیرد هوس رئیس نیست.',
  'اگر بعد از ۱۰ دقیقه هنوز می‌خواهی‌اش، می‌توانی آگاهانه و با سهم مشخص بخوری. انتخاب با توست.'];
let urgeTimer = null;
function stopUrgeTimer() { if (urgeTimer) { clearInterval(urgeTimer); urgeTimer = null; } }
function viewUrge() {
  const u = S.urge, feels = ['گرسنه‌ام', 'خسته‌ام', 'استرس دارم', 'حوصله‌ام سر رفته', 'فقط هوس'];
  if (u.step === 1) return `<div class="urge"><button class="icon close" data-a="urge-close" aria-label="بستن">✕</button>
    <p class="q">هوس آمده. اشکال ندارد.</p>
    <p class="h">هوس مثل موج است: بالا می‌رود، اوج می‌گیرد و پایین می‌آید؛ معمولاً کمتر از ۱۵ دقیقه. بیا با هم از رویش رد شویم.</p>
    <label class="lbl">الان بیشتر کدام است؟</label>
    <div class="chips">${feels.map(f => `<button class="chip ${u.feel === f ? 'on' : ''}" data-a="urge-feel" data-v="${f}">${f}</button>`).join('')}</div>
    ${u.feel === 'گرسنه‌ام' ? '<div class="note">اگر واقعاً گرسنه‌ای، این هوس نیست؛ یک وعده واقعی و پروتئین‌دار بخور و ثبتش کن.</div>' : ''}
    <label class="lbl">شدتش؟</label>
    <div class="dots5">${[1, 2, 3, 4, 5].map(n => `<button class="${u.level === n ? 'on' : ''}" data-a="urge-level" data-v="${n}">${toFa(n)}</button>`).join('')}</div>
    <div class="grow"></div>
    <button class="btn y" data-a="urge-start" style="margin-top:24px">۱۰ دقیقه با هم</button>
    ${u.feel === 'گرسنه‌ام' ? '<button class="btn g" data-a="urge-eat" style="margin-top:10px">می‌روم یک وعده درست بخورم</button>' : ''}</div>`;
  return `<div class="urge"><button class="icon close" data-a="urge-close" aria-label="بستن">✕</button>
    <div class="breath"><i></i><span id="ucue">دم</span></div>
    <div class="utimer num" id="ut">۱۰:۰۰</div>
    <p class="h" id="utip" style="text-align:center;min-height:84px">${URGE_TIPS[0]}</p>
    <div class="grow"></div>
    <div style="display:grid;gap:10px"><button class="btn y" data-a="urge-pass">موج رد شد ✓</button>
    <button class="btn g" data-a="urge-eat">آگاهانه می‌خورم، با سهم مشخص</button>
    <button class="btn line" data-a="urge-talk">با منتور حرف بزنم</button></div></div>`;
}
function urgeTick() {
  stopUrgeTimer();
  const u = S.urge; if (!u || u.step !== 2) return;
  const tick = () => {
    const el = $('#ut'); if (!el || !S.urge) { stopUrgeTimer(); return; }
    const sec = Math.floor((Date.now() - u.start) / 1000), left = Math.max(0, 600 - sec);
    el.textContent = left ? toFa(Math.floor(left / 60)) + ':' + toFa(pad(left % 60)) : 'تمام';
    $('#ucue').textContent = left ? (sec % 10 < 4 ? 'دم' : 'بازدم') : '';
    const tip = URGE_TIPS[Math.min(URGE_TIPS.length - 1, Math.floor(sec / 75))];
    if (!left) $('#utip').textContent = '۱۰ دقیقه گذشت. شدت هوس الان چقدر است؟ هر تصمیمی بگیری، آگاهانه است.';
    else if ($('#utip').textContent !== tip) $('#utip').textContent = tip;
  };
  tick(); urgeTimer = setInterval(tick, 1000);
}
/* ---------------- من (تنظیمات) ---------------- */
function viewMe() {
  const v = S.D.profile, p = P(), t = L.targets(S.D, p, todayKey());
  const f = (key, label, mode, unit) => `<div class="field"><label>${label}</label><div class="row"><input class="in" inputmode="${mode || 'decimal'}" data-p="${key}" value="${esc(v[key] != null && v[key] !== '' ? (mode === 'text' ? v[key] : toFa(v[key])) : '')}" ${mode === 'text' ? '' : 'style="direction:ltr;text-align:center;font-weight:700"'}>${unit ? `<span class="muted sm">${unit}</span>` : ''}</div></div>`;
  const ch = (key, opts) => `<div class="chips">${opts.map(o => `<button class="chip ${String(v[key] || '') === o[0] ? 'on' : ''}" data-a="pset" data-k="${key}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  const standalone = matchMedia('(display-mode: standalone)').matches;
  return top(false) + `<div class="date"><h1>${esc(p.name)}</h1></div>
  <section class="card"><h2>اهداف (خودکار)</h2>
    <div class="kv" style="margin-top:0"><span>کالری روزانه</span><b>${fa(t.kcal)}</b></div>
    <div class="kv"><span>پروتئین</span><b>${fa(t.protein)} گرم</b></div>
    <div class="kv"><span>نگهداری تخمینی</span><b>${fa(r50(t.maintenance))}</b></div></section>
  <section class="card" style="display:grid;gap:14px"><h2 style="margin:0">پروفایل</h2>
    ${f('name', 'اسم', 'text')}
    ${f('identity', 'هویت: من کسی هستم که…', 'text')}
    ${f('why', 'چرای من', 'text')}
    <div class="field"><label>جنسیت</label>${ch('sex', [['m', 'مرد'], ['f', 'زن']])}</div>
    <div class="grid2">${f('age', 'سن', 'numeric', 'سال')}${f('height', 'قد', 'numeric', 'سانت')}</div>
    <div class="grid2">${f('goal_weight', 'وزن هدف', 'decimal', 'کیلو')}${f('start_weight', 'وزن شروع', 'decimal', 'کیلو')}</div>
    <div class="field"><label>تحرک روزانه بدون ورزش</label>${ch('activity', [['low', 'کم'], ['mid', 'متوسط'], ['high', 'زیاد']])}</div></section>
  <section class="card" style="display:grid;gap:14px"><h2 style="margin:0">تنظیمات محاسبه</h2>
    <div class="grid2">${f('protein_per_kg', 'پروتئین به ازای هر کیلو', 'decimal', 'گرم')}${f('deficit', 'کسری کالری هدف', 'numeric', 'کالری')}</div>
    <div class="grid2">${f('steps_target', 'هدف قدم روزانه', 'numeric', 'قدم')}<div></div></div>
    <div class="grid2">${f('creatine_scoop_g', 'هر پیمانه کراتین', 'decimal', 'گرم')}${f('creatine_target_g', 'کراتین روزانه', 'decimal', 'گرم')}</div>
    <div class="field"><label>عدد کالری ساعت</label>${ch('watch_kcal_type', [['active', 'کالری فعالیت'], ['total', 'کل کالری روز']])}
      <div class="note">در اپ ساعتت ببین عددی که وارد می‌کنی فقط کالری فعالیت است یا کل کالری روز.</div></div></section>
  <section class="card"><h2>حافظه منتور</h2>${(S.D.memory || []).length ? S.D.memory.slice(-30).reverse().map(m => `<p class="sm" style="margin:0 0 8px">• ${esc(m.fact)}</p>`).join('') : '<p class="muted sm" style="margin:0">هنوز چیزی ثبت نشده. منتور نکته‌های مهمی را که می‌گویی خودش به خاطر می‌سپارد.</p>'}
    <div class="note">برای پاک کردن، ردیف مربوط را در برگه XIVA_Memory فایل Sheets حذف کن.</div></section>
  <section class="card" style="display:grid;gap:10px"><h2 style="margin:0">برنامه</h2>
    ${S.installEvt && !standalone ? '<button class="btn y" data-a="install">نصب XIVA روی گوشی</button>' : ''}
    ${standalone ? '' : '<div class="note" style="margin:0">برای نصب: منوی Chrome ← «نصب برنامه» یا «افزودن به صفحه اصلی».</div>'}
    <div class="kv" style="margin:0"><span class="muted">اتصال</span><span class="sm">${S.online ? 'وصل ✓' : 'آفلاین'}${S.q.length ? ' · ' + toFa(S.q.length) + ' مورد در صف' : ''}</span></div>
    <div class="kv" style="margin:0"><span class="muted">یادآور منتور</span><span class="sm">${S.D.notify ? 'روشن ✓ (تلگرام/بله)' : 'خاموش؛ منوی XIVA ← یادآور منتور'}</span></div>
    <div class="kv" style="margin:0"><span class="muted">Gemini</span><span class="sm">${S.D.gemini ? 'کلید ثبت شده' : 'کلید ثبت نشده (منوی XIVA در Sheets)'}</span></div>
    <button class="btn g" data-a="refresh">همگام‌سازی دوباره</button>
    <button class="btn line" data-a="disconnect">قطع اتصال این گوشی</button>
    <p class="xs faint" style="text-align:center;margin:6px 0 0">XIVA ${VERSION} · اعداد کالری تخمینی‌اند و جایگزین پزشک یا متخصص تغذیه نیستند.</p></section>`;
}

/* ---------------- رویدادها ---------------- */
function saveProfileField(k, v) {
  S.D.profile[k] = v === null || v === undefined ? '' : String(v); saveData();
  enqueue('saveProfile', [{ [k]: S.D.profile[k] }]);
}
const A = {
  tab(el, v) { S.tab = v; render(); window.scrollTo(0, 0); },
  day(el, v) { const n = +v; const t = todayKey(); S.date = addDays(S.date, n); if (S.date > t) S.date = t; S.est = null; S.dirty = {}; S.editFocus = false; S.editCheck = false; render(); },
  async connect() {
    const c = decodeConn($('#code').value);
    if (!c) { toast('کد اتصال درست نیست؛ دوباره از Sheets کپی کن.', 'err'); return; }
    const b = $('#cbtn'); b.disabled = true; b.innerHTML = '<span class="spin"></span> در حال اتصال…';
    await connect(c);
  },
  'ob-pick'(el, v) { obNext(v); },
  'ob-next'() { obNext(); },
  'ob-back'() { S.ob = Math.max(0, S.ob - 1); render(); },
  'ob-finish'() { obFinish(); },
  async estimate() {
    const text = $('#foodtext').value.trim();
    if (!text) { toast('بنویس چی خوردی', 'err'); return; }
    S.foodDraft = text; S.busy = true; render();
    try { const r = await api('estimateFood', text); S.est = { text, items: r.items, note: r.note }; }
    catch (e) { toast(e.net ? 'برای محاسبه با Gemini اینترنت لازم است.' : e.message, 'err'); }
    S.busy = false; render();
  },
  'est-del'(el, v) { S.est.items.splice(+v, 1); render(); },
  'est-cancel'() { S.est = null; render(); },
  'est-save'() {
    const now = new Date(), time = pad(now.getHours()) + ':' + pad(now.getMinutes());
    const items = S.est.items.map(x => ({ id: uid('F'), date: S.date, time: S.date === todayKey() ? time : '', text: S.est.text, name: x.name, amount: x.amount,
      kcal: Math.round(num(x.kcal) || 0), protein: num(x.protein) || 0, carb: num(x.carb) || 0, fat: num(x.fat) || 0, fiber: num(x.fiber) || 0, source: 'gemini' }));
    S.D.foods.push(...items); saveData(); enqueue('addFoods', [items]);
    S.est = null; S.foodDraft = ''; render();
    toast('ثبت شد');
  },
  'fav-add'(el, v, id) {
    const f = S.D.favorites.find(x => x.id === id); if (!f) return;
    const now = new Date();
    const it = { id: uid('F'), date: S.date, time: S.date === todayKey() ? pad(now.getHours()) + ':' + pad(now.getMinutes()) : '', text: '', name: f.name, amount: f.amount,
      kcal: num(f.kcal) || 0, protein: num(f.protein) || 0, carb: num(f.carb) || 0, fat: num(f.fat) || 0, fiber: num(f.fiber) || 0, source: 'fav' };
    S.D.foods.push(it); saveData(); enqueue('addFoods', [[it]]); render(); toast(f.name + ' اضافه شد');
  },
  'fav-toggle'(el, v, id) {
    const f = S.D.foods.find(x => x.id === id); if (!f) return;
    const ex = S.D.favorites.find(x => x.name === f.name);
    if (ex) { S.D.favorites = S.D.favorites.filter(x => x !== ex); enqueue('deleteFavorite', [ex.id]); toast('از همیشگی‌ها برداشته شد'); }
    else { const fv = { id: uid('V'), name: f.name, amount: f.amount, kcal: f.kcal, protein: f.protein, carb: f.carb, fat: f.fat, fiber: f.fiber }; S.D.favorites.push(fv); enqueue('addFavorite', [fv]); toast('به همیشگی‌ها اضافه شد؛ دفعه بعد با یک لمس'); }
    saveData(); render();
  },
  'food-del'(el, v, id) { S.D.foods = S.D.foods.filter(x => x.id !== id); saveData(); enqueue('deleteFood', [id]); render(); },
  cre(el, v) { const d = L.day(S.D, S.date); setDay(S.date, 'creatine_scoops', Math.max(0, (num(d.creatine_scoops) || 0) + +v)); render(); },
  wt(el, v) { const d = L.day(S.D, S.date); setDay(S.date, 'workout_type', d.workout_type === v ? '' : v); if (d.workout_type === '') setDay(S.date, 'workout_min', null); render(); },
  'save-card'(el, card) {
    const sec = el.closest('[data-card]'); let ok = true;
    $$('[data-f]', sec).forEach(i => { if (!saveField(i)) ok = false; });
    flushDay(S.date);
    if (!ok) return;
    S.dirty[card] = false; render(); toast('ثبت شد ✓');
  },
  goto(el, v) { const t = $('#' + v); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); const f = $('input,textarea', t); if (f && v !== 'cre') setTimeout(() => f.focus({ preventScroll: true }), 400); } },
  'id-save'() {
    const idt = $('#id-identity').value.trim(), why = $('#id-why').value.trim();
    if (!idt && !why) { toast('حداقل یکی را بنویس', 'err'); return; }
    if (idt) saveProfileField('identity', idt); if (why) saveProfileField('why', why);
    render(); toast('ثبت شد. منتور هم این را می‌داند.');
  },
  'id-off'() { store.set('xiva_id_off', true); render(); },
  'focus-save'() {
    const i = $('#f-int').value.trim(), f = $('#f-if').value.trim();
    if (!i) { toast('مهم‌ترین کار را بنویس', 'err'); return; }
    setDay(S.date, 'intention', i); setDay(S.date, 'plan_if', f, true);
    S.editFocus = false; render(); toast('ثبت شد. امروز همین یکی مهم است.');
  },
  'focus-edit'() { S.editFocus = true; render(); const f = $('#f-int'); if (f) f.focus(); },
  'focus-done'() {
    const d = L.day(S.D, S.date), done = d.intention_done !== 'yes';
    setDay(S.date, 'intention_done', done ? 'yes' : '', true); render();
    if (done) toast('انجام شد ✓ این همان بُردی است که حساب می‌شود.');
  },
  scale(el, v) {
    setDay(S.date, el.dataset.k, +v);
    $$('button', el.parentNode).forEach(b => b.classList.toggle('on', b === el));
  },
  'check-edit'() { S.editCheck = true; render(); $('#checkin').scrollIntoView({ block: 'start' }); },
  'checkin-save'() {
    const win = $('#c-win').value.trim(), lesson = $('#c-lesson').value.trim(), d = L.day(S.D, S.date);
    if (!isN(num(d.energy)) || !win) { toast('حداقل انرژی و بُرد امروز را بنویس', 'err'); return; }
    setDay(S.date, 'win', win); setDay(S.date, 'lesson', lesson, true);
    S.editCheck = false;
    if (S.date === todayKey()) {
      const msg = 'مرور شب: انرژی ' + toFa(num(d.energy) || '—') + '، حال ' + toFa(num(d.mood) || '—') + '، استرس ' + toFa(num(d.stress) || '—') + '، هوس ' + toFa(num(d.craving) || '—') +
        '.\nبُرد امروز: ' + win + (lesson ? '\nفردا: ' + lesson : '');
      sendChat(msg, 'evening');
    } else { render(); toast('ثبت شد'); }
  },
  'mentor-mode'(el, m) {
    if (m === 'urge') { A['urge-open'](); return; }
    if (m === 'evening') {
      const d = L.day(S.D, todayKey());
      if (!(isN(num(d.energy)) && d.win)) { S.tab = 'today'; S.date = todayKey(); render(); setTimeout(() => { const c = $('#checkin'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); toast('اول مرور شب را پر کن؛ یک دقیقه است.'); return; }
    }
    sendChat(QA_TEXT[m], m);
  },
  'urge-open'() { S.urge = { step: 1, feel: '', level: null }; render(); window.scrollTo(0, 0); },
  'urge-feel'(el, v) { S.urge.feel = v; render(); },
  'urge-level'(el, v) { S.urge.level = +v; render(); },
  'urge-start'() {
    const k = todayKey(), d = L.day(S.D, k);
    setDay(k, 'urges', (num(d.urges) || 0) + 1, true);
    Object.assign(S.urge, { step: 2, start: Date.now() }); render();
  },
  'urge-pass'() {
    const k = todayKey(), d = L.day(S.D, k);
    setDay(k, 'urges_passed', (num(d.urges_passed) || 0) + 1, true);
    S.urge = null; S.tab = 'today'; render(); toast('موج رد شد. این را مغزت یادش می‌ماند.');
  },
  'urge-eat'() { S.urge = null; S.tab = 'today'; S.date = todayKey(); render(); setTimeout(() => A.goto(null, 'food'), 50); toast('اشکال ندارد. سهم مشخص، آرام بخور و ثبتش کن؛ بعد ادامه بده.'); },
  'urge-talk'() { const u = S.urge; S.urge = null; sendChat('هوس دارم' + (u.feel ? ' (' + u.feel + (u.level ? '، شدت ' + toFa(u.level) + ' از ۵' : '') + ')' : '') + '.', 'urge'); },
  'urge-close'() { S.urge = null; render(); },
  tip(el) { const t = $('#tip-' + el.dataset.c); if (t) t.textContent = el.dataset.v; },
  sugg(el, v) { sendChat(v); },
  send() { const ta = $('#msg'); const t = ta.value; ta.value = ''; ta.style.height = 'auto'; sendChat(t); },
  pset(el, v) { saveProfileField(el.dataset.k, v); render(); },
  async install() { if (!S.installEvt) return; S.installEvt.prompt(); try { await S.installEvt.userChoice; } catch (e) { /* لغو */ } S.installEvt = null; render(); },
  'install-off'() { store.set('xiva_install_off', true); render(); },
  async refresh(el) { el.disabled = true; el.innerHTML = '<span class="spin"></span>'; await loadAll(); toast(S.online ? 'به‌روز شد' : 'آفلاین'); },
  disconnect() {
    if (!confirm('اتصال این گوشی قطع شود؟ داده‌ها در Google Sheets می‌مانند.')) return;
    S.conn = null; S.D = null; S.q = []; ['xiva_conn', 'xiva_data', 'xiva_q'].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* */ } }); render();
  }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const fn = A[el.dataset.a]; if (fn) { e.preventDefault(); fn(el, el.dataset.v, el.dataset.id); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.f) {
    // ذخیره خودکار بدون رندر کامل (تا لمس دکمه «ثبت» از دست نرود)
    if (saveField(el)) {
      updateHero();
      const sec = el.closest('[data-card]');
      if (sec && !$$('[data-f]', sec).some(i => i !== el && i.dataset.changed)) { S.dirty[sec.dataset.card] = false; const b = $('.save', sec); if (b) { b.className = b.className.replace(' y ', ' g '); b.textContent = '✓ ثبت شد'; } }
    }
    return;
  }
  if (el.dataset.e) { const [i, k] = el.dataset.e.split('.'); S.est.items[+i][k] = num(el.value) || 0; render(); return; }
  if (el.dataset.p) { const k = el.dataset.p; saveProfileField(k, ['name', 'identity', 'why'].includes(k) ? el.value.trim() : (num(el.value) === null ? '' : num(el.value))); render(); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'foodtext') S.foodDraft = el.value;
  if (el.dataset.f) {
    el.dataset.changed = '1';
    const sec = el.closest('[data-card]');
    if (sec) { S.dirty[sec.dataset.card] = true; const b = $('.save', sec); if (b) { b.className = b.className.replace(' g ', ' y '); b.textContent = 'ثبت'; } }
  }
});
const LIMITS = { weight: [25, 350], steps: [0, 150000], kcal_watch: [0, 8000], sleep_h: [0, 24], rhr: [25, 220], workout_min: [0, 600] };
/** مقدار یک فیلد روز را بررسی و ذخیره می‌کند؛ false یعنی نامعتبر */
function saveField(el) {
  const f = el.dataset.f, v = num(el.value), lim = LIMITS[f];
  if (v !== null && lim && (v < lim[0] || v > lim[1])) { toast('عدد ' + (el.closest('.field') ? $('label', el.closest('.field')).textContent : '') + ' نامعتبر است', 'err'); el.focus(); return false; }
  const val = v === null ? null : (f === 'weight' || f === 'sleep_h' ? Math.round(v * 10) / 10 : Math.round(v));
  const cur = num(L.day(S.D, S.date)[f]);
  delete el.dataset.changed;
  if (cur === val) return true;
  setDay(S.date, f, val);
  return true;
}
function flushDay(k) { if (pending[k]) { clearTimeout(dayTimers[k]); const x = pending[k]; delete pending[k]; enqueue('saveDay', [k, x]); } }
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'obv') { e.preventDefault(); obNext(); }
  if (e.key === 'Enter' && e.target.id === 'msg' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); A.send(); }
});
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; if (S.D && P().onboarded) render(); });
window.addEventListener('online', () => { S.online = true; flush(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.date < todayKey() && !S.est) { S.date = todayKey(); render(); } });

/* ---------------- شروع ---------------- */
/** اگر لینک اتصال (#c=…) باز شده، به آن وصل شو؛ کد از نوار آدرس پاک می‌شود */
async function fromHash() {
  if (!location.hash) return false;
  const go = (location.hash.match(/go=(\w+)/) || [])[1];
  const hc = decodeConn(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  if (go) { if (S.D) goTo(go); else S.goAfter = go; return false; }
  if (!hc || (S.conn && S.conn.k === hc.k && S.conn.u === hc.u)) return false;
  S.D = null; S.q = []; store.set('xiva_q', []); render();
  if (await connect(hc)) toast('وصل شد ✓');
  return true;
}
window.addEventListener('hashchange', fromHash);
async function init() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    // نسخه تازه همیشه گرفته شود؛ وقتی سرویس‌ورکر جدید فعال شد، یک بار صفحه تازه می‌شود
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { /* بدون حالت آفلاین */ });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !S.reloaded) { S.reloaded = true; location.reload(); } });
  }
  if (await fromHash()) return;
  render();
  if (S.conn) await loadAll(!S.D);
  goTo(S.goAfter); S.goAfter = null;
}
/** باز شدن از لینک یادآور تلگرام: #go=focus | checkin | trend */
function goTo(g) {
  if (!g || !S.D || !P().onboarded) return;
  if (g === 'trend' || g === 'mentor') { S.tab = g; render(); return; }
  S.tab = 'today'; S.date = todayKey(); render();
  setTimeout(() => { const el = $('#' + g); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
}

window.XL = { L, jal, jalLong, g2j, j2g, decodeConn, fa, num };
init();
})();
