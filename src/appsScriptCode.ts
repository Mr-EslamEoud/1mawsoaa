// تم فصله من App.tsx لتقليل حجم الملف وتسهيل الصيانة والرفع على GitHub
export const APPS_SCRIPT_OPTIMIZED_CODE = `/**
 * =========================================================================
 * موسوعة الكنز التعليمي - Google Apps Script (النسخة الكاملة والمتكاملة)
 * رؤية وإعداد: أ/ إسلام سعود
 * =========================================================================
 * المميزات:
 * 1) حماية كاملة بمفتاح API في doGet و doPost + حماية الطابور LockService
 * 2) مزامنة يومية تلقائية للطلاب وأكوادهم ومدفوعاتهم من ملف JSON على Google Drive
 * 3) التحقق من "كود الطالب" على السيرفر فقط (بدون كشف الأكواد للمتصفح)
 * 4) دعم الإخوة والتوائم بنفس رقم الهاتف (تمييز بالاسم في كل العمليات)
 * 5) ربط وبصمة الجهاز الصارمة + فك الارتباط من الإدارة
 * 6) الحظر الفردي والجماعي وفك الحظر
 * 7) كاش سريع للأسئلة (CacheService) + فصل الخرائط التفاعلية والفيديو
 * 8) حفظ وقراءة الإشعارات وإعدادات المؤقت وقيمة الاشتراك
 * =========================================================================
 */

// ==================== الإعدادات الأساسية ====================
var SECRET_API_KEY = "Kanz_Secret_2026_Secure";

// الصف المستهدف لهذا التطبيق (حسب ملف backup JSON)
// p1 = 1 إعدادي | p2 = 2 إعدادي | p3 = 3 إعدادي | s1 = 1 ثانوي | s2 = 2 ثانوي
var TARGET_STAGE_ID = "p1";

// اختر طريقة واحدة فقط لمزامنة نسخة JSON من Google Drive:
// 1) إذا كنت تحدّث نفس الملف يومياً، ضع File ID هنا:
var DRIVE_BACKUP_FILE_ID = "";
// 2) إذا كنت ترفع ملفاً جديداً يومياً داخل مجلد (مثل backup_2026-09-26.json)، ضع Folder ID هنا:
var DRIVE_BACKUP_FOLDER_ID = "1n9QFJDsCz-I4UIynls0aqQM_7ULxGJVM";

// اسم ملف الشهور الافتراضية في حالة إنشاء شيت جديد بدون JSON
var DEFAULT_MONTHS = ["أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر", "يناير"];

// أعمدة ليست أشهراً (تُستثنى تلقائياً من حساب الشهور غير المدفوعة)
var NON_MONTH_HEADERS = [
  "الاسم", "اسم الطالب",
  "الحالة",
  "رقم الهاتف", "الهاتف",
  "كود الطالب", "الكود", "code", "studentCode",
  "محظور", "الحظر",
  "ID", "المعرف", "id",
  "المجموعة", "المرحلة",
  "النوع", "الجنس", "gender"
];

// ==================== دوال مساعدة ====================
function respondJSON(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function toEnglishDigits(str) {
  if (str === null || str === undefined) return "";
  return String(str).replace(/[٠-٩]/g, function(d) {
    return String("٠١٢٣٤٥٦٧٨٩".indexOf(d));
  });
}

function cleanPhone(phone) {
  if (!phone) return "";
  var phoneStr = String(phone);
  if (phoneStr.toUpperCase().indexOf('E') > -1 && !isNaN(Number(phone))) {
    phoneStr = Number(phone).toLocaleString('fullwide', { useGrouping: false });
  }
  var cleaned = toEnglishDigits(phoneStr).replace(/[\\s\\+\\-\\.\\(\\)]/g, "");
  if (cleaned.indexOf("20") === 0 && cleaned.length > 10) {
    cleaned = cleaned.substring(2);
  }
  if (cleaned.length === 10 && cleaned.indexOf("1") === 0) {
    cleaned = "0" + cleaned;
  }
  return cleaned;
}

function normalizeCode(code) {
  if (code === null || code === undefined) return "";
  return toEnglishDigits(String(code)).replace(/\\s+/g, "").toUpperCase();
}

function findHeaderIndex(headers, candidates) {
  for (var h = 0; h < headers.length; h++) {
    var hStr = String(headers[h] || "").trim().toLowerCase();
    for (var c = 0; c < candidates.length; c++) {
      if (hStr === String(candidates[c]).trim().toLowerCase()) {
        return h;
      }
    }
  }
  return -1;
}

function isNonMonthHeader(header) {
  var hStr = String(header || "").trim().toLowerCase();
  if (!hStr) return true;
  for (var i = 0; i < NON_MONTH_HEADERS.length; i++) {
    if (hStr === NON_MONTH_HEADERS[i].toLowerCase()) return true;
  }
  return false;
}

function normalizeMonthName(str) {
  if (!str) return "";
  return String(str)
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\\s+/g, "");
}

function getMonthNumberFromHeader(header) {
  var norm = normalizeMonthName(header);
  var map = {
    "يناير": 1, "فبراير": 2, "مارس": 3, "ابريل": 4,
    "مايو": 5, "يونيو": 6, "يوليو": 7, "اغسطس": 8,
    "سبتمبر": 9, "اكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12
  };
  return map[norm] || 0;
}

function getCairoToday() {
  var tz = "Africa/Cairo";
  var now = new Date();
  return {
    year: Number(Utilities.formatDate(now, tz, "yyyy")),
    month: Number(Utilities.formatDate(now, tz, "M")),
    day: Number(Utilities.formatDate(now, tz, "d"))
  };
}

function dateKey(year, month, day) {
  return year * 10000 + month * 100 + day;
}

function getNextYearMonth(year, month) {
  if (month === 12) return { year: year + 1, month: 1 };
  return { year: year, month: month + 1 };
}

function getPrevYearMonth(year, month) {
  if (month === 1) return { year: year - 1, month: 12 };
  return { year: year, month: month - 1 };
}

function getBillingConfig(ss) {
  var graceDay = 5;
  var prepaidMonthsRaw = "يناير، مايو";
  var prepaidStartDay = 1;
  var billingStartMonth = "نوفمبر";

  var settingsSheet = ss.getSheetByName("الإعدادات");
  if (settingsSheet) {
    var settingsData = settingsSheet.getDataRange().getValues();
    if (settingsData.length > 1) {
      var row = settingsData[1];
      if (row.length > 5 && row[5] !== "" && !isNaN(Number(row[5]))) {
        graceDay = Math.max(1, Math.min(28, Number(row[5])));
      }
      if (row.length > 6 && row[6] !== undefined && row[6] !== null && String(row[6]).trim() !== "") {
        prepaidMonthsRaw = String(row[6]);
      }
      if (row.length > 7 && row[7] !== "" && !isNaN(Number(row[7]))) {
        prepaidStartDay = Math.max(1, Math.min(28, Number(row[7])));
      }
      if (row.length > 8 && row[8] !== undefined && row[8] !== null) {
        billingStartMonth = String(row[8]).trim();
      }
    }
  }

  var prepaidNormList = prepaidMonthsRaw
    .split(/[,،;|/]+/)
    .map(function(m) { return normalizeMonthName(m); })
    .filter(function(m) { return m !== ""; });

  return {
    graceDay: graceDay,
    prepaidMonthsRaw: prepaidMonthsRaw,
    prepaidNormList: prepaidNormList,
    prepaidStartDay: prepaidStartDay,
    billingStartMonth: billingStartMonth,
    billingStartMonthNorm: normalizeMonthName(billingStartMonth)
  };
}

function getAcademicTermAndOrder(mNum) {
  var term1 = [8, 9, 10, 11, 12, 1];
  var t1Idx = term1.indexOf(mNum);
  if (t1Idx > -1) return { term: 1, order: t1Idx };
  var term2 = [2, 3, 4, 5, 6, 7];
  var t2Idx = term2.indexOf(mNum);
  if (t2Idx > -1) return { term: 2, order: t2Idx };
  return null;
}

/**
 * تحديد ما إذا كان الشهر مستحق السداد اليوم أم لا:
 * - أي شهر قبل billingStartMonth (الافتراضي: نوفمبر) يتم تجاهله تماماً للطلاب الجدد.
 * - الشهور العادية (مؤخر): آخر مهلة لها يوم graceDay (الافتراضي 5) من الشهر التالي.
 * - الشهور المقدمة (prepaidNormList مثل يناير، مايو): تُطلب من يوم prepaidStartDay في الشهر السابق.
 * - الشهر الذي يسبق شهراً مقدماً (مثل ديسمبر قبل يناير، أو أبريل قبل مايو): يُطلب معه في نفس التوقيت!
 */
function isMonthDueNow(monthHeader, today, billingConfig) {
  var mNum = getMonthNumberFromHeader(monthHeader);
  if (!mNum) {
    // إذا كان العمود اسماً غير قياسي لشهر، اعتبره مطلوباً بالطريقة القديمة
    return true;
  }

  // تجاهل الشهور السابقة لشهر بداية المحاسبة (مثلاً قبل نوفمبر: أغسطس، سبتمبر، أكتوبر)
  if (billingConfig.billingStartMonthNorm) {
    var startNum = getMonthNumberFromHeader(billingConfig.billingStartMonthNorm);
    if (startNum) {
      var mPos = getAcademicTermAndOrder(mNum);
      var startPos = getAcademicTermAndOrder(startNum);
      if (mPos && startPos && mPos.term === startPos.term && mPos.order < startPos.order) {
        return false;
      }
    }
  }

  var mNorm = normalizeMonthName(monthHeader);
  var isPrepaid = billingConfig.prepaidNormList.indexOf(mNorm) > -1;

  // تحديد السنة الأكاديمية للشهر بحيث لا يحدث خطأ بين ديسمبر ويناير
  var year;
  if (mNum >= 8 || mNum === 1) {
    // شهور الترم الأول: أغسطس..ديسمبر، يناير
    var term1StartYear = (today.month >= 8) ? today.year : (today.year - 1);
    year = (mNum === 1) ? (term1StartYear + 1) : term1StartYear;
  } else {
    // شهور الترم الثاني: فبراير..يوليو
    var term2Year = (today.month >= 8) ? (today.year + 1) : today.year;
    year = term2Year;
  }

  var todayKey = dateKey(today.year, today.month, today.day);

  // هل الشهر التالي لهذا الشهر مُعرّف كشهر مقدم؟
  var nextYM = getNextYearMonth(year, mNum);
  var monthNamesByNum = {
    1: "يناير", 2: "فبراير", 3: "مارس", 4: "ابريل",
    5: "مايو", 6: "يونيو", 7: "يوليو", 8: "اغسطس",
    9: "سبتمبر", 10: "اكتوبر", 11: "نوفمبر", 12: "ديسمبر"
  };
  var nextMonthNorm = monthNamesByNum[nextYM.month];
  var nextIsPrepaid = billingConfig.prepaidNormList.indexOf(nextMonthNorm) > -1;

  if (isPrepaid) {
    // الشهر المقدم: يبدأ تحصيله من يوم prepaidStartDay في الشهر السابق له
    var prevYM = getPrevYearMonth(year, mNum);
    var dueKeyPrepaid = dateKey(prevYM.year, prevYM.month, billingConfig.prepaidStartDay);
    return todayKey >= dueKeyPrepaid;
  }

  if (nextIsPrepaid) {
    // الشهر الذي يسبق شهراً مقدماً (مثل ديسمبر قبل يناير): يُطلب معه من بداية تحصيل المقدم
    var dueKeyPaired = dateKey(year, mNum, billingConfig.prepaidStartDay);
    return todayKey >= dueKeyPaired;
  }

  // الشهر المؤخر العادي: مهلة حتى نهاية يوم graceDay (مثلاً 5) من الشهر التالي
  var dueKeyDeferred = dateKey(nextYM.year, nextYM.month, billingConfig.graceDay);
  return todayKey > dueKeyDeferred;
}

function parseStudentRow(row, headers, codeColIndex, blockColIndex, today, billingConfig, genderColIndex) {
  var name = String(row[0] || "").trim();
  var status = row[1];
  var statusStr = String(status || "").trim().toLowerCase();
  var phone = cleanPhone(row[2]);
  var isExemptAll = (statusStr.indexOf("معفي") > -1 || statusStr.indexOf("معفى") > -1);
  var isRegular = (statusStr.indexOf("منتظم") > -1);

  var missingMonths = [];
  var allMonthsPaid = true;

  for (var j = 3; j < headers.length; j++) {
    if (j === codeColIndex || j === blockColIndex || j === genderColIndex || isNonMonthHeader(headers[j])) continue;
    var headerTitle = String(headers[j]).trim();
    var cellValue = String(row[j] === null || row[j] === undefined ? "" : row[j]).trim();

    // تخطي الشهر إذا لم يحِن موعد استحقاقه بعد (مؤخر ضمن المهلة أو شهر قادم)
    if (today && billingConfig && !isMonthDueNow(headerTitle, today, billingConfig)) {
      continue;
    }

    if (!isExemptAll && (cellValue === "" || cellValue === "-" || cellValue === "لا")) {
      missingMonths.push(headerTitle);
      allMonthsPaid = false;
    }
  }

  var isPaid = false;
  if (isExemptAll) {
    isPaid = true;
    missingMonths = [];
  } else if (isRegular) {
    isPaid = (missingMonths.length === 0);
  } else if (allMonthsPaid) {
    isPaid = true;
    missingMonths = [];
  }

  var isBlocked = false;
  if (statusStr.indexOf("منقطع") > -1 || statusStr.indexOf("موقوف") > -1) {
    isBlocked = true;
  }
  if (blockColIndex > -1) {
    var blockVal = String(row[blockColIndex] || "").trim().toLowerCase();
    if (blockVal === "نعم" || blockVal === "true" || blockVal === "1") {
      isBlocked = true;
    }
  }

  var hasCode = false;
  if (codeColIndex > -1) {
    hasCode = normalizeCode(row[codeColIndex]) !== "";
  }

  var gender = "";
  if (genderColIndex !== undefined && genderColIndex > -1) {
    var rawG = String(row[genderColIndex] || "").trim().toLowerCase();
    if (rawG === "boys" || rawG === "boy" || rawG === "male" || rawG === "بنين" || rawG === "ولد" || rawG === "ذكر") {
      gender = "boys";
    } else if (rawG === "girls" || rawG === "girl" || rawG === "female" || rawG === "بنات" || rawG === "بنت" || rawG === "أنثى" || rawG === "انثى") {
      gender = "girls";
    }
  }

  // ملاحظة أمنية مهمة: لا نُرجع قيمة studentCode للمتصفح إطلاقاً!
  return {
    name: name,
    phone: phone,
    isPaid: isPaid,
    missingMonths: missingMonths,
    originalStatus: status,
    isBlocked: isBlocked,
    hasCode: hasCode,
    gender: gender
  };
}

function getStudentsSheetMeta(ss) {
  var studentsSheet = ss.getSheetByName("الطلاب");
  if (!studentsSheet) return null;
  var data = studentsSheet.getDataRange().getValues();
  if (data.length === 0) return null;
  var headers = data[0];
  var codeColIndex = findHeaderIndex(headers, ["كود الطالب", "الكود", "code", "studentCode"]);
  var blockColIndex = findHeaderIndex(headers, ["محظور", "الحظر", "blocked"]);
  var genderColIndex = findHeaderIndex(headers, ["النوع", "الجنس", "gender"]);
  return {
    sheet: studentsSheet,
    data: data,
    headers: headers,
    codeColIndex: codeColIndex,
    blockColIndex: blockColIndex,
    genderColIndex: genderColIndex
  };
}

// ==================== قائمة سريعة داخل جوجل شيت ====================
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("موسوعة الكنز")
    .addItem("إنشاء وتنسيق كل جداول الشيت", "setupAllSheets")
    .addItem("مزامنة الطلاب من Drive JSON الآن", "syncStudentsFromDriveJson")
    .addItem("تجهيز كل الجداول + استيراد الطلاب دفعة واحدة", "initializeAndSyncAll")
    .addItem("مسح كاش الأسئلة", "clearQuestionsCache")
    .addToUi();
}

function clearQuestionsCache() {
  var cache = CacheService.getScriptCache();
  cache.remove("questionsData");
  cache.remove("questionsRawBundle_v2");
  cache.remove("questionsRawBundle_v3");
  cache.remove("questionsRawBundle_v4");
  cache.remove("publishSchedulesMap_v2");
  cache.remove("publishSchedulesMap_v3");
}

// مشغّل تلقائي يمسح كاش السيرفر فور أي تعديل يدوي على الشيت
function onEdit(e) {
  try {
    if (!e || !e.source) return;
    var sheet = e.source.getActiveSheet();
    if (!sheet) return;
    var sheetName = String(sheet.getName() || "").trim();
    var cache = CacheService.getScriptCache();
    if (sheetName === "الأسئلة" || sheetName === "الخرائط") {
      cache.remove("questionsData");
      cache.remove("questionsRawBundle_v2");
      cache.remove("questionsRawBundle_v3");
      cache.remove("questionsRawBundle_v4");
    } else if (sheetName === "جدولة الاختبارات") {
      cache.remove("publishSchedulesMap_v2");
      cache.remove("publishSchedulesMap_v3");
    }
  } catch (err) {}
}

// ==================== دوال رفع وحفظ صور وخرائط الأسئلة على Google Drive ====================
var MAPS_IMAGES_FOLDER_NAME = "موسوعة الكنز - صور وخرائط أولى إعدادي";

function getOrCreateMapsFolder() {
  var folders = DriveApp.getFoldersByName(MAPS_IMAGES_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(MAPS_IMAGES_FOLDER_NAME);
}

function ensureQuestionImageColumn(qSheet) {
  var headers = qSheet.getLastRow() > 0
    ? qSheet.getRange(1, 1, 1, Math.max(15, qSheet.getLastColumn())).getValues()[0]
    : [];
  if (!headers[14] || String(headers[14]).trim() === "") {
    qSheet.getRange(1, 15).setValue("رابط الصورة / الخريطة");
    qSheet.getRange(1, 15)
      .setBackground("#0F2E22")
      .setFontColor("#FFFFFF")
      .setFontWeight("bold")
      .setHorizontalAlignment("center")
      .setVerticalAlignment("middle");
  }
}

function isMapRelatedQuestion(qItem) {
  var t = String(qItem.type || "").trim().toLowerCase();
  var qText = String(qItem.q || "");
  var hasImage = String(qItem.image || "").trim() !== "";
  return (
    hasImage ||
    t === "map" ||
    t === "خريطة" ||
    qText.indexOf("خريطة") > -1 ||
    qText.indexOf("خرائط") > -1 ||
    qText.indexOf("الخريطة") > -1
  );
}

// ==================== دوال جدولة الاختبارات واعتماد النشر ====================
function getCairoNowDateTimeStr() {
  return Utilities.formatDate(new Date(), "Africa/Cairo", "yyyy-MM-dd'T'HH:mm");
}

function normalizeScheduleKey(unit, section) {
  return String(unit || "وحدة عامة").trim() + "|||" + String(section || "درس عام").trim();
}

function normalizeScheduleDateTime(val) {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, "Africa/Cairo", "yyyy-MM-dd'T'HH:mm");
  }
  var s = String(val).trim().replace(" ", "T");
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return s + "T00:00";
  if (/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}/.test(s)) return s.substring(0, 16);
  return "";
}

function ensureScheduleSheet(ss) {
  return ensureSheetWithHeaders(ss, "جدولة الاختبارات", [
    "الوحدة",
    "الدرس",
    "حالة النشر",
    "تاريخ البداية",
    "تاريخ النهاية",
    "آخر تحديث",
    "ترتيب الأسئلة"
  ], [4, 5]);
}

function getPublishSchedulesMap(ss, forceRefresh) {
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    var cached = cache.get("publishSchedulesMap_v3");
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
  }

  var map = {};
  var sheet = ss.getSheetByName("جدولة الاختبارات");
  if (sheet && sheet.getLastRow() > 1) {
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      var unit = String(rows[i][0] || "").trim();
      var section = String(rows[i][1] || "").trim();
      if (!unit && !section) continue;
      var key = normalizeScheduleKey(unit, section);
      var rawStatus = String(rows[i][2] || "pending").trim().toLowerCase();
      if (rawStatus !== "published" && rawStatus !== "hidden" && rawStatus !== "scheduled" && rawStatus !== "pending") {
        rawStatus = "pending";
      }
      var rawOrder = String(rows[i][6] || "random").trim().toLowerCase();
      var questionOrder = (rawOrder === "ordered") ? "ordered" : "random";
      map[key] = {
        unit: unit || "وحدة عامة",
        section: section || "درس عام",
        status: rawStatus,
        startAt: normalizeScheduleDateTime(rows[i][3]),
        endAt: normalizeScheduleDateTime(rows[i][4]),
        updatedAt: String(rows[i][5] || ""),
        questionOrder: questionOrder
      };
    }
  }

  try {
    cache.put("publishSchedulesMap_v3", JSON.stringify(map), 600);
  } catch (e) {}
  return map;
}

function getEffectiveScheduleStatus(schedule, cairoNow) {
  if (!schedule || !schedule.status || schedule.status === "pending") return "pending";
  if (schedule.status === "hidden") return "hidden";
  if (schedule.status === "published") return "published";
  if (schedule.status === "scheduled") {
    var startAt = normalizeScheduleDateTime(schedule.startAt);
    var endAt = normalizeScheduleDateTime(schedule.endAt);
    if (!startAt && !endAt) return "pending";
    if (startAt && cairoNow < startAt) return "scheduled_upcoming";
    if (endAt && cairoNow > endAt) return "scheduled_expired";
    return "scheduled_active";
  }
  return "pending";
}

function isLessonVisibleToStudents(schedule, cairoNow) {
  var eff = getEffectiveScheduleStatus(schedule, cairoNow);
  return eff === "published" || eff === "scheduled_active";
}

function getRawQuestionsBundle(ss, forceRefresh) {
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    var cached = cache.get("questionsRawBundle_v4");
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
  }

  var qSheet = ss.getSheetByName("الأسئلة");
  if (!qSheet) {
    return { error: 'شيت "الأسئلة" غير موجود في ملف الإكسيل.' };
  }

  var qData = qSheet.getDataRange().getValues();
  var questions = [];
  for (var qi = 1; qi < qData.length; qi++) {
    var uRaw = String(qData[qi][0] || "").trim();
    var sRaw = String(qData[qi][1] || "").trim();
    var qRaw = String(qData[qi][3] || "").trim();
    if (!uRaw || !qRaw) continue;
    // تجاهل أي صف عناوين مكرر داخل شيت الأسئلة تلقائياً
    if (
      (uRaw === "الوحدة" && (sRaw === "الدرس" || sRaw === "القسم" || sRaw === "")) ||
      qRaw === "السؤال" ||
      qRaw === "نص السؤال"
    ) {
      continue;
    }
    questions.push({
      rowIndex: qi + 1,
      unit: uRaw,
      section: String(qData[qi][1] || ""),
      type: String(qData[qi][2] || "mcq"),
      q: String(qData[qi][3]),
      opt1: String(qData[qi][4] || ""),
      opt2: String(qData[qi][5] || ""),
      opt3: String(qData[qi][6] || ""),
      opt4: String(qData[qi][7] || ""),
      correct: String(qData[qi][8] || ""),
      reason: String(qData[qi][9] || ""),
      concept: String(qData[qi][10] || ""),
      paragraph: String(qData[qi][11] || ""),
      audio: String(qData[qi][12] || ""),
      video: String(qData[qi][13] || ""),
      image: String(qData[qi][14] || "")
    });
  }

  var mapsData = [];
  var mapsSheet = ss.getSheetByName("الخرائط");
  if (mapsSheet) {
    var mData = mapsSheet.getDataRange().getValues();
    for (var mi = 1; mi < mData.length; mi++) {
      if (mData[mi][0] && mData[mi][1]) {
        mapsData.push({
          id: "map_" + mi,
          title: String(mData[mi][0]),
          url: String(mData[mi][1])
        });
      }
    }
  }

  var bundle = { questions: questions, maps: mapsData };
  try {
    cache.put("questionsRawBundle_v4", JSON.stringify(bundle), 600);
  } catch (cacheErr) {}
  return bundle;
}

// ==================== إنشاء وتنسيق جميع جداول الشيت تلقائياً ====================
function ensureSheetWithHeaders(ss, sheetName, headers, textColumns) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }

  // لا نحذف أي بيانات موجودة؛ نكتب العناوين فقط إذا كان الصف الأول فارغاً
  var firstRow = sheet.getLastRow() === 0
    ? []
    : sheet.getRange(1, 1, 1, Math.max(headers.length, sheet.getLastColumn())).getValues()[0];
  var isEmptyHeader = firstRow.every(function(cell) { return String(cell || "").trim() === ""; });

  if (isEmptyHeader) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    // إضافة أي أعمدة ناقصة في نهاية صف العناوين دون المساس بالبيانات القديمة
    var currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    for (var i = 0; i < headers.length; i++) {
      var exists = findHeaderIndex(currentHeaders, [headers[i]]) > -1;
      if (!exists) {
        var nextCol = currentHeaders.length + 1;
        sheet.getRange(1, nextCol).setValue(headers[i]);
        currentHeaders.push(headers[i]);
      }
    }
  }

  // تنسيق احترافي متطابق مع هوية موسوعة الكنز (أخضر غابات + خط أبيض + RTL)
  var headerColCount = Math.max(headers.length, sheet.getLastColumn());
  var headerRange = sheet.getRange(1, 1, 1, headerColCount);
  headerRange
    .setBackground("#0F2E22")
    .setFontColor("#FFFFFF")
    .setFontWeight("bold")
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 34);
  sheet.setFrozenRows(1);
  try { sheet.setRightToLeft(true); } catch (e) {}

  // تعيين أعمدة النص (مثل الهاتف والكود) للحفاظ على الصفر البادئ
  if (Array.isArray(textColumns)) {
    var maxRows = Math.max(sheet.getMaxRows(), 2);
    for (var tc = 0; tc < textColumns.length; tc++) {
      sheet.getRange(2, textColumns[tc], maxRows - 1, 1).setNumberFormat("@");
    }
  }

  return sheet;
}

/**
 * شغّل هذه الدالة لإنشاء/تحديث جميع أوراق الشيت السبعة وعناوينها وتنسيقها
 * بدون حذف أي بيانات سابقة.
 */
function setupAllSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1) شيت الطلاب
  var studentHeaders = ["الاسم", "الحالة", "رقم الهاتف", "كود الطالب", "محظور", "النوع"].concat(DEFAULT_MONTHS);
  ensureSheetWithHeaders(ss, "الطلاب", studentHeaders, [3, 4]);

  // 2) شيت الأسئلة (يطابق الأعمدة 0..14 في getQuestions)
  ensureSheetWithHeaders(ss, "الأسئلة", [
    "الوحدة",
    "الدرس",
    "النوع (mcq/essay)",
    "نص السؤال",
    "اختيار 1",
    "اختيار 2",
    "اختيار 3",
    "اختيار 4",
    "الإجابة الصحيحة",
    "التعليل / الإجابة النموذجية",
    "المفهوم",
    "الفقرة",
    "رابط الصوت",
    "رابط الفيديو",
    "رابط الصورة / الخريطة"
  ], []);

  // 3) شيت الخرائط التفاعلية
  ensureSheetWithHeaders(ss, "الخرائط", ["عنوان الخريطة", "رابط الخريطة"], []);

  // 4) شيت النتائج
  ensureSheetWithHeaders(ss, "النتائج", ["التاريخ والوقت", "اسم الطالب", "رقم الهاتف", "الاختبار / الدرس", "النتيجة"], [3]);

  // 5) شيت طلبات التسجيل
  ensureSheetWithHeaders(ss, "طلبات التسجيل", ["التاريخ", "الاسم", "رقم الهاتف", "طريقة الدفع"], [3]);

  // 6) شيت الأجهزة (بصمة الجهاز)
  ensureSheetWithHeaders(ss, "الأجهزة", ["رقم الهاتف والاسم", "بصمة المتصفح (Fingerprint)", "تاريخ أول تسجيل دخول"], [1]);

  // 7) شيت الإعدادات + قيم افتراضية في الصف 2 إن كان فارغاً
  var settingsSheet = ensureSheetWithHeaders(ss, "الإعدادات", [
    "قيمة الاشتراك",
    "الإشعار",
    "إعدادات العداد",
    "الوحدة المستهدفة",
    "وقت السؤال",
    "مهلة السداد (يوم)",
    "الشهور المقدمة",
    "بداية تحصيل المقدم (يوم)",
    "بداية المحاسبة (شهر)",
    "نوع العداد",
    "مدة الامتحان (دقيقة)",
    "إظهار زر التصفير",
    "سلوك الأخطاء عند التصفير",
    "إظهار بنك الخرائط",
    "ظهور بنك الخرائط",
    "إصدار الترم"
  ], []);
  if (settingsSheet.getLastRow() < 2) {
    settingsSheet.getRange(2, 1, 1, 16).setValues([["50 جنيهاً", "", "custom_units", "[]", 60, 5, "يناير، مايو", 1, "نوفمبر", "exam", 15, "show", "bank_only", "show", "after_lesson", ""]]);
  }

  // 8) شيت جدولة الاختبارات واعتماد النشر من الإدارة
  ensureScheduleSheet(ss);

  // حذف الورقة الافتراضية الفارغة "Sheet1" أو "ورقة1" فقط إن كانت فارغة تماماً
  var defaultNames = ["Sheet1", "ورقة1", "الورقة1"];
  for (var d = 0; d < defaultNames.length; d++) {
    var defSheet = ss.getSheetByName(defaultNames[d]);
    if (defSheet && defSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(defSheet);
    }
  }

  Logger.log("تم إنشاء وتنسيق جميع جداول الشيت بنجاح (8 أوراق).");
  return { status: "success", message: "تم إنشاء وتنسيق جميع جداول الشيت بنجاح." };
}

/**
 * تشغيل شامل بضغطة واحدة:
 * ينشئ جميع الجداول + يستورد طلاب الصف الأول الإعدادي من Drive JSON
 */
function initializeAndSyncAll() {
  setupAllSheets();
  return syncStudentsFromDriveJson();
}

// ==================== المزامنة اليومية التلقائية من Google Drive JSON ====================
function getLatestBackupFileFromDrive() {
  if (DRIVE_BACKUP_FILE_ID && DRIVE_BACKUP_FILE_ID.trim() !== "") {
    return DriveApp.getFileById(DRIVE_BACKUP_FILE_ID.trim());
  }
  if (DRIVE_BACKUP_FOLDER_ID && DRIVE_BACKUP_FOLDER_ID.trim() !== "") {
    var folder = DriveApp.getFolderById(DRIVE_BACKUP_FOLDER_ID.trim());
    var files = folder.getFiles();
    var latestFile = null;
    var latestTime = 0;
    while (files.hasNext()) {
      var file = files.next();
      var name = file.getName();
      if (name.toLowerCase().indexOf(".json") === -1) continue;
      var updated = file.getLastUpdated().getTime();
      if (updated > latestTime) {
        latestTime = updated;
        latestFile = file;
      }
    }
    return latestFile;
  }
  throw new Error("يرجى تحديد DRIVE_BACKUP_FILE_ID أو DRIVE_BACKUP_FOLDER_ID أعلى السكريبت.");
}

/**
 * شغّل هذه الدالة يدوياً أو عبر Time-Driven Trigger يومياً
 * تقوم بتحديث شيت "الطلاب" بالطلاب والأكواد والمدفوعات والإعفاءات
 * دون المساس بعمود "محظور" أو التفعيلات اليدوية الموجودة مسبقاً.
 */
function syncStudentsFromDriveJson() {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var file = getLatestBackupFileFromDrive();
    if (!file) throw new Error("لم يتم العثور على ملف JSON في Google Drive.");

    var rawText = file.getBlob().getDataAsString("UTF-8");
    var backup = JSON.parse(rawText);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var months = (backup.settings && Array.isArray(backup.settings.months) && backup.settings.months.length > 0)
      ? backup.settings.months
      : DEFAULT_MONTHS;

    // تجميع مدفوعات الحصص (tuition) لكل طالب حسب sid + month
    var paidByStudent = {};
    if (Array.isArray(backup.transactions)) {
      for (var t = 0; t < backup.transactions.length; t++) {
        var tx = backup.transactions[t];
        if (!tx || tx.type !== "income") continue;
        if (tx.category && tx.category !== "tuition") continue;
        if (!tx.sid || !tx.month) continue;
        var sid = String(tx.sid);
        if (!paidByStudent[sid]) paidByStudent[sid] = {};
        paidByStudent[sid][String(tx.month).trim()] = tx.date ? ("سداد " + tx.date) : "تم السداد";
      }
    }

    // تصفية طلاب الصف المستهدف (p1 = الصف الأول الإعدادي)
    var sourceStudents = Array.isArray(backup.students) ? backup.students : [];
    var filtered = [];
    for (var s = 0; s < sourceStudents.length; s++) {
      var st = sourceStudents[s];
      if (!st || !st.name) continue;
      if (TARGET_STAGE_ID && String(st.stage) !== TARGET_STAGE_ID) continue;
      var phone = cleanPhone(st.phone);
      if (!phone) continue;
      filtered.push(st);
    }

    var sheet = ss.getSheetByName("الطلاب");
    if (!sheet) {
      sheet = ss.insertSheet("الطلاب");
    }

    var existingValues = sheet.getDataRange().getValues();
    var headers = (existingValues.length > 0 && existingValues[0].length >= 3)
      ? existingValues[0].slice()
      : ["الاسم", "الحالة", "رقم الهاتف"];

    // ضمان وجود أعمدة: كود الطالب، محظور، وجميع شهور النسخة الاحتياطية
    var codeColIndex = findHeaderIndex(headers, ["كود الطالب", "الكود", "code", "studentCode"]);
    if (codeColIndex === -1) {
      codeColIndex = headers.length;
      headers.push("كود الطالب");
    }
    var blockColIndex = findHeaderIndex(headers, ["محظور", "الحظر", "blocked"]);
    if (blockColIndex === -1) {
      blockColIndex = headers.length;
      headers.push("محظور");
    }
    var genderColIndex = findHeaderIndex(headers, ["النوع", "الجنس", "gender"]);
    if (genderColIndex === -1) {
      genderColIndex = headers.length;
      headers.push("النوع");
    }

    var monthColMap = {};
    for (var m = 0; m < months.length; m++) {
      var mName = String(months[m]).trim();
      var mIdx = findHeaderIndex(headers, [mName]);
      if (mIdx === -1) {
        mIdx = headers.length;
        headers.push(mName);
      }
      monthColMap[mName] = mIdx;
    }

    // فهرسة الصفوف الموجودة مسبقاً حسب phone__name للحفاظ على التعديلات اليدوية
    var existingRowIndexByKey = {};
    var rows = [];
    for (var r = 1; r < existingValues.length; r++) {
      var exRow = existingValues[r].slice();
      while (exRow.length < headers.length) exRow.push("");
      var exKey = cleanPhone(exRow[2]) + "__" + String(exRow[0] || "").trim();
      existingRowIndexByKey[exKey] = rows.length;
      rows.push(exRow);
    }

    var addedCount = 0;
    var updatedCount = 0;
    var markedDroppedCount = 0;
    var activeKeysInJson = {};
    var initialRowCount = rows.length;

    for (var k = 0; k < filtered.length; k++) {
      var stObj = filtered[k];
      var stName = String(stObj.name).trim();
      var stPhone = cleanPhone(stObj.phone);
      var stCode = normalizeCode(stObj.studentCode);
      var stId = String(stObj.id || "");
      var key = stPhone + "__" + stName;
      activeKeysInJson[key] = true;

      var isFullyExempt = (stObj.isFullyExempt === true);
      var stPayments = paidByStudent[stId] || {};

      var targetRow;
      if (existingRowIndexByKey[key] !== undefined) {
        targetRow = rows[existingRowIndexByKey[key]];
        updatedCount++;
      } else {
        targetRow = new Array(headers.length).fill("");
        addedCount++;
      }

      targetRow[0] = stName;
      targetRow[1] = isFullyExempt ? "معفي" : "منتظم";
      targetRow[2] = stPhone;
      if (stCode) {
        targetRow[codeColIndex] = stCode;
      }
      var rawGender = String(stObj.gender || "").trim().toLowerCase();
      if (rawGender === "boys" || rawGender === "boy" || rawGender === "male" || rawGender === "بنين") {
        targetRow[genderColIndex] = "بنين";
      } else if (rawGender === "girls" || rawGender === "girl" || rawGender === "female" || rawGender === "بنات") {
        targetRow[genderColIndex] = "بنات";
      }
      // عمود "محظور" لا نمسّه حتى لا نلغي حظراً يدوياً من الإدارة

      for (var mi = 0; mi < months.length; mi++) {
        var monthTitle = String(months[mi]).trim();
        var col = monthColMap[monthTitle];
        var existingCell = String(targetRow[col] || "").trim();
        var isManualKeep = (existingCell.indexOf("تم التفعيل") > -1 || existingCell === "تم السداد");

        if (isFullyExempt) {
          targetRow[col] = "معفي";
        } else if (stPayments[monthTitle]) {
          targetRow[col] = stPayments[monthTitle];
        } else if (isManualKeep) {
          // نحتفظ بالتفعيل اليدوي من لوحة الإدارة أو قبول الاشتراك من التطبيق فقط
          targetRow[col] = existingCell;
        } else {
          // مسح أي "معفي" قديمة أو "سداد ..." محذوفة من ملف JSON تلقائياً
          targetRow[col] = "";
        }
      }

      if (existingRowIndexByKey[key] === undefined) {
        existingRowIndexByKey[key] = rows.length;
        rows.push(targetRow);
      }
    }

    // تحويل الطلاب غير الموجودين في ملف JSON إلى "منقطع" (بشرط أمان ضد الملفات الفارغة/الناقصة)
    var canMarkDropped = (filtered.length > 0 && (initialRowCount === 0 || filtered.length >= Math.floor(initialRowCount * 0.5)));
    if (canMarkDropped) {
      for (var dr = 0; dr < rows.length; dr++) {
        var dRow = rows[dr];
        var dPhone = cleanPhone(dRow[2]);
        var dName = String(dRow[0] || "").trim();
        if (!dPhone && !dName) continue;
        var dKey = dPhone + "__" + dName;
        if (activeKeysInJson[dKey]) continue;
        var dStatus = String(dRow[1] || "").trim();
        // حماية الطلاب المضافين يدوياً من طلبات التطبيق، وعدم الكتابة فوق "منقطع" أو "موقوف"
        if (dStatus.indexOf("تطبيق") > -1 || dStatus.indexOf("منقطع") > -1 || dStatus.indexOf("موقوف") > -1) continue;
        dRow[1] = "منقطع";
        markedDroppedCount++;
      }
    }

    var finalTable = [headers].concat(rows);
    sheet.clearContents();
    sheet.getRange(1, 1, finalTable.length, headers.length).setValues(finalTable);
    sheet.getRange(1, 3, finalTable.length, 1).setNumberFormat("@"); // رقم الهاتف كنص للحفاظ على الصفر

    // تمييز صفوف الطلاب المعفيين تلقائياً بلون أصفر خفيف لسهولة المتابعة (وإعادة باقي الصفوف للأبيض)
    if (rows.length > 0) {
      var bgColors = [];
      for (var bi = 0; bi < rows.length; bi++) {
        var rowStatus = String(rows[bi][1] || "").trim();
        var isExemptRow = (rowStatus.indexOf("معفي") > -1 || rowStatus.indexOf("معفى") > -1);
        var rowBg = isExemptRow ? "#FEF9C3" : "#FFFFFF";
        var colorRow = [];
        for (var ci = 0; ci < headers.length; ci++) colorRow.push(rowBg);
        bgColors.push(colorRow);
      }
      sheet.getRange(2, 1, rows.length, headers.length).setBackgrounds(bgColors);
    }

    Logger.log(
      "تمت المزامنة بنجاح من الملف: " + file.getName() +
      " | صف: " + TARGET_STAGE_ID +
      " | مضاف: " + addedCount +
      " | محدث: " + updatedCount +
      " | منقطع: " + markedDroppedCount
    );
    return { status: "success", file: file.getName(), added: addedCount, updated: updatedCount, dropped: markedDroppedCount };
  } finally {
    lock.releaseLock();
  }
}

// ==================== قراءة البيانات (doGet) ====================
function doGet(e) {
  try {
    // حارس الأمان: التحقق من مفتاح API
    if (!e || !e.parameter || e.parameter.apiKey !== SECRET_API_KEY) {
      return respondJSON({ status: "error", message: "Unauthorized Access" });
    }

    var action = e.parameter.action;
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. جلب كل الطلاب (بدون كشف أكواد الطلاب!) + الإعدادات
    if (action === "getAllStudents") {
      var todayAll = getCairoToday();
      var billingAll = getBillingConfig(ss);
      var meta = getStudentsSheetMeta(ss);
      var studentsMap = {};

      if (meta) {
        for (var i = 1; i < meta.data.length; i++) {
          var parsed = parseStudentRow(meta.data[i], meta.headers, meta.codeColIndex, meta.blockColIndex, todayAll, billingAll, meta.genderColIndex);
          if (!parsed.phone) continue;
          if (!studentsMap[parsed.phone]) studentsMap[parsed.phone] = [];
          studentsMap[parsed.phone].push(parsed);
        }
      }

      var settingsSheet = ss.getSheetByName("الإعدادات");
      var fee = "50 جنيهاً";
      var announcement = "";
      var timerMode, timerUnitTarget, timerSecondsPerQ;
      var timerCalcType = "exam";
      var timerExamMinutes = 15;
      var showResetButton = "show";
      var resetMistakesBehavior = "bank_only";
      var showMapsBank = "show";
      var mapsBankUnlockMode = "after_lesson";
      var termVersion = "";

      if (settingsSheet) {
        var settingsData = settingsSheet.getDataRange().getValues();
        if (settingsData.length > 1) {
          if (settingsData[1][0]) fee = settingsData[1][0];
          if (settingsData[1].length > 1 && settingsData[1][1]) announcement = settingsData[1][1];
          if (settingsData[1].length > 2 && settingsData[1][2]) timerMode = settingsData[1][2];
          if (settingsData[1].length > 3 && settingsData[1][3] !== undefined) timerUnitTarget = settingsData[1][3];
          if (settingsData[1].length > 4 && settingsData[1][4] !== undefined) timerSecondsPerQ = settingsData[1][4];
          if (settingsData[1].length > 9 && settingsData[1][9]) timerCalcType = String(settingsData[1][9]).trim();
          if (settingsData[1].length > 10 && settingsData[1][10] !== "" && settingsData[1][10] !== undefined) timerExamMinutes = Number(settingsData[1][10]) || 15;
          if (settingsData[1].length > 11 && settingsData[1][11]) showResetButton = String(settingsData[1][11]).trim();
          if (settingsData[1].length > 12 && settingsData[1][12]) resetMistakesBehavior = String(settingsData[1][12]).trim();
          if (settingsData[1].length > 13 && settingsData[1][13]) showMapsBank = String(settingsData[1][13]).trim();
          if (settingsData[1].length > 14 && settingsData[1][14]) {
            var rawUnlock = String(settingsData[1][14]).trim();
            if (rawUnlock === "immediate" || rawUnlock === "after_lesson" || rawUnlock === "after_unit") {
              mapsBankUnlockMode = rawUnlock;
            }
          }
          if (settingsData[1].length > 15 && settingsData[1][15]) termVersion = String(settingsData[1][15]).trim();
        }
      }

      return respondJSON({
        status: "success",
        data: studentsMap,
        fee: fee,
        announcement: announcement,
        timerMode: timerMode,
        timerUnitTarget: timerUnitTarget,
        timerSecondsPerQ: timerSecondsPerQ,
        timerCalcType: timerCalcType,
        timerExamMinutes: timerExamMinutes,
        showResetButton: showResetButton,
        resetMistakesBehavior: resetMistakesBehavior,
        showMapsBank: showMapsBank,
        mapsBankUnlockMode: mapsBankUnlockMode,
        termVersion: termVersion,
        graceDay: billingAll.graceDay,
        prepaidMonths: billingAll.prepaidMonthsRaw,
        prepaidStartDay: billingAll.prepaidStartDay,
        billingStartMonth: billingAll.billingStartMonth
      });
    }

    // 2. البحث برقم الهاتف (لا يُرجع الكود، بل يُرجع الاسم والحالة لتأكيد الحساب)
    else if (action === "login") {
      var todayLogin = getCairoToday();
      var billingLogin = getBillingConfig(ss);
      var searchPhone = cleanPhone(e.parameter.phone);
      var metaLogin = getStudentsSheetMeta(ss);
      if (!metaLogin) {
        return respondJSON({ status: "unregistered", message: "الرقم غير مسجل لدينا." });
      }

      var foundStudents = [];
      for (var li = 1; li < metaLogin.data.length; li++) {
        var rowPhone = cleanPhone(metaLogin.data[li][2]);
        if (rowPhone === searchPhone) {
          foundStudents.push(parseStudentRow(metaLogin.data[li], metaLogin.headers, metaLogin.codeColIndex, metaLogin.blockColIndex, todayLogin, billingLogin, metaLogin.genderColIndex));
        }
      }

      if (foundStudents.length > 0) {
        return respondJSON({ status: "success", student: foundStudents });
      }
      return respondJSON({ status: "unregistered", message: "الرقم غير مسجل لدينا." });
    }

    // 3. جلب النتائج
    else if (action === "getResults") {
      var resultsSheet = ss.getSheetByName("النتائج");
      if (!resultsSheet) return respondJSON({ status: "success", data: [] });

      var rData = resultsSheet.getDataRange().getValues();
      var results = [];
      for (var ri = 1; ri < rData.length; ri++) {
        if (rData[ri][0] && rData[ri][1]) {
          results.push({
            date: rData[ri][0],
            name: rData[ri][1],
            phone: rData[ri][2],
            quiz: rData[ri][3],
            score: rData[ri][4]
          });
        }
      }
      return respondJSON({ status: "success", data: results.reverse() });
    }

    // 4. جلب طلبات الاشتراك المعلقة
    else if (action === "getPendingRequests") {
      var reqSheet = ss.getSheetByName("طلبات التسجيل");
      if (!reqSheet) return respondJSON({ status: "success", data: [] });

      var reqData = reqSheet.getDataRange().getValues();
      var reqs = [];
      for (var p = 1; p < reqData.length; p++) {
        if (reqData[p][0]) {
          reqs.push({
            date: reqData[p][0],
            name: reqData[p][1],
            phone: reqData[p][2],
            method: reqData[p][3]
          });
        }
      }
      return respondJSON({ status: "success", data: reqs });
    }

    // 5. جلب الأسئلة والخرائط مع نظام الكاش السريع (10 دقائق) — يدعم force=1 لتحديث فوري من الشيت
    else if (action === "getQuestions") {
      var forceQ = (String(e.parameter.force || "") === "1");
      var bundle = getRawQuestionsBundle(ss, forceQ);
      if (bundle.error) {
        return respondJSON({ status: "error", message: bundle.error });
      }

      var cairoNow = getCairoNowDateTimeStr();
      var schedulesMap = getPublishSchedulesMap(ss, forceQ);

      // لا يظهر للطلاب أي درس إلا بعد اعتماده أو أثناء فترة جدولته بتوقيت القاهرة
      var visibleQuestions = [];
      var lessonOrders = {};
      for (var vq = 0; vq < bundle.questions.length; vq++) {
        var qItem = bundle.questions[vq];
        var sKey = normalizeScheduleKey(qItem.unit, qItem.section);
        var sched = schedulesMap[sKey] || null;
        if (isLessonVisibleToStudents(sched, cairoNow)) {
          visibleQuestions.push(qItem);
          if (!lessonOrders[sKey]) {
            lessonOrders[sKey] = (sched && sched.questionOrder === "ordered") ? "ordered" : "random";
          }
        }
      }

      return respondJSON({
        status: "success",
        data: visibleQuestions,
        maps: bundle.maps,
        lessonOrders: lessonOrders,
        serverTime: cairoNow
      });
    }

    // 6. جلب كل الدروس وحالة النشر والجدولة للإدارة فقط
    else if (action === "getPublishSchedules") {
      var forceSched = (String(e.parameter.force || "") === "1");
      var adminBundle = getRawQuestionsBundle(ss, forceSched);
      if (adminBundle.error) {
        return respondJSON({ status: "error", message: adminBundle.error });
      }

      var nowAdmin = getCairoNowDateTimeStr();
      var schedMapAdmin = getPublishSchedulesMap(ss, forceSched);
      var lessonIndexMap = {};
      var lessonsList = [];

      for (var aq = 0; aq < adminBundle.questions.length; aq++) {
        var aItem = adminBundle.questions[aq];
        var uTitle = String(aItem.unit || "وحدة عامة").trim();
        var sTitle = String(aItem.section || "درس عام").trim();
        var lKey = normalizeScheduleKey(uTitle, sTitle);

        if (!lessonIndexMap[lKey]) {
          var existingSched = schedMapAdmin[lKey] || { status: "pending", startAt: "", endAt: "", updatedAt: "", questionOrder: "random" };
          lessonIndexMap[lKey] = {
            key: lKey,
            unit: uTitle,
            section: sTitle,
            questionCount: 0,
            status: existingSched.status || "pending",
            startAt: existingSched.startAt || "",
            endAt: existingSched.endAt || "",
            updatedAt: existingSched.updatedAt || "",
            questionOrder: existingSched.questionOrder === "ordered" ? "ordered" : "random",
            effectiveStatus: getEffectiveScheduleStatus(existingSched, nowAdmin)
          };
          lessonsList.push(lessonIndexMap[lKey]);
        }
        lessonIndexMap[lKey].questionCount += 1;
      }

      return respondJSON({
        status: "success",
        serverTime: nowAdmin,
        lessons: lessonsList
      });
    }

    // 7. جلب الأسئلة التي تحتوي على خرائط أو صور للإدارة
    else if (action === "getMapQuestions") {
      var forceMaps = (String(e.parameter.force || "") === "1");
      var mapBundle = getRawQuestionsBundle(ss, forceMaps);
      if (mapBundle.error) {
        return respondJSON({ status: "error", message: mapBundle.error });
      }
      var mapQuestions = [];
      for (var mqi = 0; mqi < mapBundle.questions.length; mqi++) {
        var mqItem = mapBundle.questions[mqi];
        if (isMapRelatedQuestion(mqItem)) {
          mapQuestions.push({
            rowIndex: mqItem.rowIndex,
            unit: mqItem.unit,
            section: mqItem.section,
            type: mqItem.type,
            q: mqItem.q,
            image: mqItem.image || ""
          });
        }
      }
      return respondJSON({ status: "success", data: mapQuestions });
    }

    return respondJSON({ status: "error", message: "Unknown action" });
  } catch (err) {
    return respondJSON({ status: "error", message: err.message });
  }
}

// ==================== حفظ وتعديل البيانات والتحقق السري (doPost) ====================
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    var payload = JSON.parse(e.postData.contents);
    if (!payload || payload.apiKey !== SECRET_API_KEY) {
      return respondJSON({ status: "error", message: "Unauthorized Access" });
    }

    var action = payload.action;
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. التحقق السري من كود الطالب على السيرفر (بدون كشفه للمتصفح)
    if (action === "verifyStudentCode") {
      var targetPhone = cleanPhone(payload.phone);
      var targetName = String(payload.name || "").trim();
      var inputCode = normalizeCode(payload.code);

      if (!inputCode) {
        return respondJSON({ status: "wrong_code", message: "يرجى إدخال كود الطالب." });
      }

      var meta = getStudentsSheetMeta(ss);
      if (!meta) {
        return respondJSON({ status: "error", message: "شيت الطلاب غير موجود." });
      }

      for (var vi = 1; vi < meta.data.length; vi++) {
        var rowPhone = cleanPhone(meta.data[vi][2]);
        var rowName = String(meta.data[vi][0] || "").trim();
        if (rowPhone === targetPhone && (!targetName || rowName === targetName)) {
          var parsed = parseStudentRow(meta.data[vi], meta.headers, meta.codeColIndex, meta.blockColIndex, getCairoToday(), getBillingConfig(ss), meta.genderColIndex);

          if (parsed.isBlocked) {
            return respondJSON({ status: "blocked_account", message: "تم حظر هذا الحساب، برجاء التواصل مع الإدارة." });
          }

          if (meta.codeColIndex === -1) {
            return respondJSON({ status: "error", message: 'عمود "كود الطالب" غير موجود في شيت الطلاب.' });
          }

          var storedCode = normalizeCode(meta.data[vi][meta.codeColIndex]);
          if (!storedCode) {
            return respondJSON({ status: "no_code", message: "لم يتم تعيين كود لهذا الحساب بعد، تواصل مع الإدارة." });
          }

          if (inputCode === storedCode) {
            return respondJSON({ status: "success", student: parsed });
          } else {
            return respondJSON({ status: "wrong_code", message: "كود الطالب غير صحيح." });
          }
        }
      }

      return respondJSON({ status: "error", message: "لم يتم العثور على بيانات الطالب." });
    }

    // 2. حفظ نتيجة اختبار أو سجل تصفير
    else if (action === "saveResult") {
      var resultsSheet = ss.getSheetByName("النتائج");
      if (!resultsSheet) {
        resultsSheet = ss.insertSheet("النتائج");
        resultsSheet.appendRow(["التاريخ والوقت", "اسم الطالب", "رقم الهاتف", "الاختبار / الدرس", "النتيجة"]);
      }
      resultsSheet.appendRow([payload.date, payload.name, cleanPhone(payload.phone) || payload.phone, payload.quiz, payload.score]);
      return respondJSON({ status: "success" });
    }

    // 3. حفظ وفحص بصمة الجهاز الصارمة
    else if (action === "saveDeviceFingerprint") {
      var devicesSheet = ss.getSheetByName("الأجهزة");
      if (!devicesSheet) {
        devicesSheet = ss.insertSheet("الأجهزة");
        devicesSheet.appendRow(["رقم الهاتف والاسم", "بصمة المتصفح (Fingerprint)", "تاريخ أول تسجيل دخول"]);
      }
      var dData = devicesSheet.getDataRange().getValues();
      var devKey = String(payload.phone || "").trim();
      var fp = String(payload.fingerprint || "").trim();

      for (var di = 1; di < dData.length; di++) {
        if (String(dData[di][0]).trim() === devKey) {
          if (String(dData[di][1]).trim() !== fp) {
            return respondJSON({ status: "blocked", message: "لقد سبق واستخدم هذا الحساب في متصفح أو جهاز آخر." });
          }
          return respondJSON({ status: "success" });
        }
      }

      var now = new Date().toLocaleString("ar-EG", { timeZone: "Africa/Cairo" });
      devicesSheet.appendRow([devKey, fp, now]);
      return respondJSON({ status: "success" });
    }

    // 4. فك ارتباط جهاز الطالب
    else if (action === "resetDevice") {
      var devSheet = ss.getSheetByName("الأجهزة");
      if (!devSheet) {
        return respondJSON({ status: "error", message: "شيت الأجهزة غير موجود." });
      }
      var devData = devSheet.getDataRange().getValues();
      var targetKey = String(payload.phone || "").trim();
      var deleted = false;
      for (var rd = devData.length - 1; rd > 0; rd--) {
        if (String(devData[rd][0]).trim() === targetKey) {
          devSheet.deleteRow(rd + 1);
          deleted = true;
        }
      }
      if (deleted) return respondJSON({ status: "success" });
      return respondJSON({ status: "error", message: "لا يوجد جهاز مرتبط بهذا الطالب." });
    }

    // 5. حظر أو فك حظر طالب واحد
    else if (action === "blockStudent" || action === "unblockStudent") {
      var metaB = getStudentsSheetMeta(ss);
      if (!metaB) return respondJSON({ status: "error", message: "شيت الطلاب غير موجود." });

      var bCol = metaB.blockColIndex;
      if (bCol === -1) {
        bCol = metaB.headers.length;
        metaB.sheet.getRange(1, bCol + 1).setValue("محظور");
      }

      var bPhone = cleanPhone(payload.phone);
      var bName = String(payload.name || "").trim();

      for (var bi = 1; bi < metaB.data.length; bi++) {
        if (cleanPhone(metaB.data[bi][2]) === bPhone && String(metaB.data[bi][0] || "").trim() === bName) {
          metaB.sheet.getRange(bi + 1, bCol + 1).setValue(action === "blockStudent" ? "نعم" : "");
          return respondJSON({ status: "success" });
        }
      }
      return respondJSON({ status: "error", message: "لم يتم العثور على الطالب." });
    }

    // 6. الحظر الجماعي للطلاب غير المتفاعلين
    else if (action === "blockMultipleStudents") {
      var metaMB = getStudentsSheetMeta(ss);
      if (!metaMB) return respondJSON({ status: "error", message: "شيت الطلاب غير موجود." });

      var mbCol = metaMB.blockColIndex;
      if (mbCol === -1) {
        mbCol = metaMB.headers.length;
        metaMB.sheet.getRange(1, mbCol + 1).setValue("محظور");
      }

      var targetList = Array.isArray(payload.students) ? payload.students : [];
      for (var mbi = 1; mbi < metaMB.data.length; mbi++) {
        var rPhone = cleanPhone(metaMB.data[mbi][2]);
        var rName = String(metaMB.data[mbi][0] || "").trim();
        for (var j = 0; j < targetList.length; j++) {
          if (rPhone === cleanPhone(targetList[j].phone) && rName === String(targetList[j].name || "").trim()) {
            metaMB.sheet.getRange(mbi + 1, mbCol + 1).setValue("نعم");
            break;
          }
        }
      }
      return respondJSON({ status: "success" });
    }

    // 7. تسجيل طلب اشتراك جديد
    else if (action === "requestSubscription") {
      var reqSheet = ss.getSheetByName("طلبات التسجيل");
      if (!reqSheet) {
        reqSheet = ss.insertSheet("طلبات التسجيل");
        reqSheet.appendRow(["التاريخ", "الاسم", "رقم الهاتف", "طريقة الدفع"]);
      }
      reqSheet.appendRow([payload.date, payload.name, cleanPhone(payload.phone) || payload.phone, payload.method]);
      return respondJSON({ status: "success" });
    }

    // 8. قبول طلب اشتراك
    else if (action === "approveSubscription") {
      var appReqSheet = ss.getSheetByName("طلبات التسجيل");
      if (!appReqSheet) return respondJSON({ status: "error", message: "شيت طلبات التسجيل غير موجود." });
      var appReqData = appReqSheet.getDataRange().getValues();
      var reqRowIdx = -1;
      for (var ai = 1; ai < appReqData.length; ai++) {
        if (cleanPhone(appReqData[ai][2]) === cleanPhone(payload.phone) && String(appReqData[ai][1] || "").trim() === String(payload.name || "").trim()) {
          reqRowIdx = ai + 1;
          break;
        }
      }
      if (reqRowIdx > -1) {
        var stSheet = ss.getSheetByName("الطلاب");
        var stHeaders = stSheet.getDataRange().getValues()[0];
        var newRow = new Array(stHeaders.length).fill("");
        var cIdx = findHeaderIndex(stHeaders, ["كود الطالب", "الكود", "code", "studentCode"]);
        var blIdx = findHeaderIndex(stHeaders, ["محظور", "الحظر", "blocked"]);
        for (var hi = 3; hi < stHeaders.length; hi++) {
          if (hi === cIdx || hi === blIdx || isNonMonthHeader(stHeaders[hi])) continue;
          newRow[hi] = "تم السداد";
        }
        newRow[0] = payload.name;
        newRow[1] = "منتظم (تطبيق)";
        newRow[2] = cleanPhone(payload.phone) || payload.phone;
        if (cIdx > -1 && payload.studentCode) {
          newRow[cIdx] = normalizeCode(payload.studentCode);
        }
        stSheet.appendRow(newRow);
        appReqSheet.deleteRow(reqRowIdx);
        return respondJSON({ status: "success" });
      }
      return respondJSON({ status: "error", message: "الطلب غير موجود." });
    }

    // 9. رفض طلب اشتراك
    else if (action === "rejectSubscription") {
      var rejSheet = ss.getSheetByName("طلبات التسجيل");
      if (!rejSheet) return respondJSON({ status: "error" });
      var rejData = rejSheet.getDataRange().getValues();
      for (var rji = 1; rji < rejData.length; rji++) {
        if (cleanPhone(rejData[rji][2]) === cleanPhone(payload.phone) && String(rejData[rji][1] || "").trim() === String(payload.name || "").trim()) {
          rejSheet.deleteRow(rji + 1);
          return respondJSON({ status: "success" });
        }
      }
      return respondJSON({ status: "error" });
    }

    // 10. تفعيل شهر معين (مُصلح ليدعم التوائم بالاسم والهاتف معاً!)
    else if (action === "activateSpecificMonth") {
      var actSheet = ss.getSheetByName("الطلاب");
      if (!actSheet) return respondJSON({ status: "error" });
      var actData = actSheet.getDataRange().getValues();
      var actHeaders = actData[0];
      var actPhone = cleanPhone(payload.phone);
      var actName = String(payload.name || "").trim();
      var monthIndex = findHeaderIndex(actHeaders, [payload.month]);

      if (monthIndex > -1) {
        var paymentDateString = "تم التفعيل " + new Date().toLocaleDateString("ar-EG", { timeZone: "Africa/Cairo" });
        for (var aci = 1; aci < actData.length; aci++) {
          var matchesPhone = cleanPhone(actData[aci][2]) === actPhone;
          var matchesName = (!actName || String(actData[aci][0] || "").trim() === actName);
          if (matchesPhone && matchesName) {
            actSheet.getRange(aci + 1, monthIndex + 1).setValue(paymentDateString);
            return respondJSON({ status: "success" });
          }
        }
      }
      return respondJSON({ status: "error", message: "لم يتم العثور على الطالب أو الشهر." });
    }

    // 11. تحديث الإعدادات (الاشتراك + الإشعار + المؤقت + تحصيل الشهور مؤخر/مقدم)
    else if (action === "updateSettings") {
      var settingsSheet = ss.getSheetByName("الإعدادات");
      if (!settingsSheet) {
        settingsSheet = ss.insertSheet("الإعدادات");
        settingsSheet.appendRow([
          "قيمة الاشتراك", "الإشعار", "إعدادات العداد", "الوحدة المستهدفة",
          "وقت السؤال", "مهلة السداد (يوم)", "الشهور المقدمة", "بداية تحصيل المقدم (يوم)", "بداية المحاسبة (شهر)",
          "نوع العداد", "مدة الامتحان (دقيقة)", "إظهار زر التصفير", "سلوك الأخطاء عند التصفير", "إظهار بنك الخرائط", "ظهور بنك الخرائط"
        ]);
      }
      settingsSheet.getRange(1, 1).setValue("قيمة الاشتراك");
      settingsSheet.getRange(1, 2).setValue("الإشعار");
      settingsSheet.getRange(1, 3).setValue("إعدادات العداد");
      settingsSheet.getRange(1, 4).setValue("الوحدة المستهدفة");
      settingsSheet.getRange(1, 5).setValue("وقت السؤال");
      settingsSheet.getRange(1, 6).setValue("مهلة السداد (يوم)");
      settingsSheet.getRange(1, 7).setValue("الشهور المقدمة");
      settingsSheet.getRange(1, 8).setValue("بداية تحصيل المقدم (يوم)");
      settingsSheet.getRange(1, 9).setValue("بداية المحاسبة (شهر)");
      settingsSheet.getRange(1, 10).setValue("نوع العداد");
      settingsSheet.getRange(1, 11).setValue("مدة الامتحان (دقيقة)");
      settingsSheet.getRange(1, 12).setValue("إظهار زر التصفير");
      settingsSheet.getRange(1, 13).setValue("سلوك الأخطاء عند التصفير");
      settingsSheet.getRange(1, 14).setValue("إظهار بنك الخرائط");
      settingsSheet.getRange(1, 15).setValue("ظهور بنك الخرائط");
      settingsSheet.getRange(1, 16).setValue("إصدار الترم");

      settingsSheet.getRange(2, 1).setValue(payload.fee);
      settingsSheet.getRange(2, 2).setValue(payload.announcement || "");
      if (payload.timerMode !== undefined) settingsSheet.getRange(2, 3).setValue(payload.timerMode);
      if (payload.timerUnitTarget !== undefined) settingsSheet.getRange(2, 4).setValue(payload.timerUnitTarget);
      if (payload.timerSecondsPerQ !== undefined) settingsSheet.getRange(2, 5).setValue(payload.timerSecondsPerQ);
      if (payload.graceDay !== undefined) settingsSheet.getRange(2, 6).setValue(Number(payload.graceDay) || 5);
      if (payload.prepaidMonths !== undefined) settingsSheet.getRange(2, 7).setValue(String(payload.prepaidMonths || ""));
      if (payload.prepaidStartDay !== undefined) settingsSheet.getRange(2, 8).setValue(Number(payload.prepaidStartDay) || 1);
      if (payload.billingStartMonth !== undefined) settingsSheet.getRange(2, 9).setValue(String(payload.billingStartMonth || ""));
      if (payload.timerCalcType !== undefined) settingsSheet.getRange(2, 10).setValue(String(payload.timerCalcType || "exam"));
      if (payload.timerExamMinutes !== undefined) settingsSheet.getRange(2, 11).setValue(Number(payload.timerExamMinutes) || 15);
      if (payload.showResetButton !== undefined) settingsSheet.getRange(2, 12).setValue(String(payload.showResetButton || "show"));
      if (payload.resetMistakesBehavior !== undefined) settingsSheet.getRange(2, 13).setValue(String(payload.resetMistakesBehavior || "bank_only"));
      if (payload.showMapsBank !== undefined) settingsSheet.getRange(2, 14).setValue(String(payload.showMapsBank || "show"));
      if (payload.mapsBankUnlockMode !== undefined) {
        var nextUnlock = String(payload.mapsBankUnlockMode || "after_lesson").trim();
        if (nextUnlock !== "immediate" && nextUnlock !== "after_lesson" && nextUnlock !== "after_unit") nextUnlock = "after_lesson";
        settingsSheet.getRange(2, 15).setValue(nextUnlock);
      }

      return respondJSON({ status: "success" });
    }

    // 12. حفظ حالة نشر أو جدولة أو ترتيب أسئلة درس واحد
    else if (action === "saveLessonSchedule") {
      var schedSheet = ensureScheduleSheet(ss);
      var sUnit = String(payload.unit || "وحدة عامة").trim();
      var sSection = String(payload.section || "درس عام").trim();
      var sStatus = String(payload.status || "pending").trim().toLowerCase();
      if (sStatus !== "published" && sStatus !== "hidden" && sStatus !== "scheduled" && sStatus !== "pending") {
        return respondJSON({ status: "error", message: "حالة نشر غير صالحة." });
      }
      var sStart = sStatus === "scheduled" ? normalizeScheduleDateTime(payload.startAt) : "";
      var sEnd = sStatus === "scheduled" ? normalizeScheduleDateTime(payload.endAt) : "";
      if (sStatus === "scheduled" && !sStart && !sEnd) {
        return respondJSON({ status: "error", message: "حدد تاريخ بداية أو نهاية للجدولة." });
      }
      if (sStatus === "scheduled" && sStart && sEnd && sEnd < sStart) {
        return respondJSON({ status: "error", message: "تاريخ النهاية يجب أن يكون بعد تاريخ البداية." });
      }

      var nowSave = getCairoNowDateTimeStr();
      var sKeyTarget = normalizeScheduleKey(sUnit, sSection);
      var sRows = schedSheet.getDataRange().getValues();
      var targetRowIdx = -1;
      var existingOrder = "random";
      for (var sr = 1; sr < sRows.length; sr++) {
        if (normalizeScheduleKey(sRows[sr][0], sRows[sr][1]) === sKeyTarget) {
          targetRowIdx = sr + 1;
          if (String(sRows[sr][6] || "").trim().toLowerCase() === "ordered") {
            existingOrder = "ordered";
          }
          break;
        }
      }

      var sOrder = payload.questionOrder !== undefined
        ? (String(payload.questionOrder).trim().toLowerCase() === "ordered" ? "ordered" : "random")
        : existingOrder;

      var rowValues = [sUnit, sSection, sStatus, sStart, sEnd, nowSave, sOrder];
      if (targetRowIdx > -1) {
        schedSheet.getRange(targetRowIdx, 4, 1, 2).setNumberFormat("@");
        schedSheet.getRange(targetRowIdx, 1, 1, 7).setValues([rowValues]);
      } else {
        var newRowIdx = schedSheet.getLastRow() + 1;
        schedSheet.getRange(newRowIdx, 4, 1, 2).setNumberFormat("@");
        schedSheet.getRange(newRowIdx, 1, 1, 7).setValues([rowValues]);
      }

      CacheService.getScriptCache().remove("publishSchedulesMap_v3");
      CacheService.getScriptCache().remove("publishSchedulesMap_v2");
      return respondJSON({
        status: "success",
        serverTime: nowSave,
        updatedAt: nowSave,
        startAt: sStart,
        endAt: sEnd,
        questionOrder: sOrder,
        effectiveStatus: getEffectiveScheduleStatus({ status: sStatus, startAt: sStart, endAt: sEnd }, nowSave)
      });
    }

    // 13. تحديث جماعي لحالة نشر عدة دروس (نشر الكل / إخفاء الكل)
    else if (action === "bulkUpdateSchedules") {
      var bulkItems = Array.isArray(payload.items) ? payload.items : [];
      if (bulkItems.length === 0) {
        return respondJSON({ status: "error", message: "لا توجد دروس لتحديثها." });
      }
      var bulkSheet = ensureScheduleSheet(ss);
      var nowBulk = getCairoNowDateTimeStr();
      var bulkRows = bulkSheet.getDataRange().getValues();
      var rowByKey = {};
      var orderByKey = {};
      for (var br = 1; br < bulkRows.length; br++) {
        var bk = normalizeScheduleKey(bulkRows[br][0], bulkRows[br][1]);
        rowByKey[bk] = br + 1;
        orderByKey[bk] = String(bulkRows[br][6] || "").trim().toLowerCase() === "ordered" ? "ordered" : "random";
      }

      var toAppend = [];
      for (var bi = 0; bi < bulkItems.length; bi++) {
        var it = bulkItems[bi] || {};
        var bUnit = String(it.unit || "وحدة عامة").trim();
        var bSec = String(it.section || "درس عام").trim();
        var bStatus = String(it.status || "pending").trim().toLowerCase();
        if (bStatus !== "published" && bStatus !== "hidden" && bStatus !== "scheduled" && bStatus !== "pending") continue;
        var bStart = bStatus === "scheduled" ? normalizeScheduleDateTime(it.startAt) : "";
        var bEnd = bStatus === "scheduled" ? normalizeScheduleDateTime(it.endAt) : "";
        var bKey = normalizeScheduleKey(bUnit, bSec);
        var bOrder = it.questionOrder !== undefined
          ? (String(it.questionOrder).trim().toLowerCase() === "ordered" ? "ordered" : "random")
          : (orderByKey[bKey] || "random");
        var vals = [bUnit, bSec, bStatus, bStart, bEnd, nowBulk, bOrder];
        if (rowByKey[bKey]) {
          bulkSheet.getRange(rowByKey[bKey], 4, 1, 2).setNumberFormat("@");
          bulkSheet.getRange(rowByKey[bKey], 1, 1, 7).setValues([vals]);
        } else {
          toAppend.push(vals);
        }
      }

      if (toAppend.length > 0) {
        var appendStart = bulkSheet.getLastRow() + 1;
        bulkSheet.getRange(appendStart, 4, toAppend.length, 2).setNumberFormat("@");
        bulkSheet.getRange(appendStart, 1, toAppend.length, 7).setValues(toAppend);
      }

      CacheService.getScriptCache().remove("publishSchedulesMap_v3");
      CacheService.getScriptCache().remove("publishSchedulesMap_v2");
      return respondJSON({ status: "success", count: bulkItems.length, serverTime: nowBulk });
    }

    // 14. رفع صورة خريطة إلى Google Drive وربطها بصف واحد أو عدة صفوف (درس كامل بضغطة واحدة)
    else if (action === "uploadQuestionMapImage" || action === "uploadLessonMapImage") {
      var targetRows = Array.isArray(payload.rowIndices)
        ? payload.rowIndices.map(function(n) { return Number(n); }).filter(function(n) { return n >= 2; })
        : (Number(payload.rowIndex) >= 2 ? [Number(payload.rowIndex)] : []);
      if (targetRows.length === 0) {
        return respondJSON({ status: "error", message: "رقم صف السؤال غير صالح." });
      }
      var base64Str = String(payload.base64Data || "").trim();
      if (!base64Str) {
        return respondJSON({ status: "error", message: "بيانات الصورة فارغة." });
      }
      var qSheetUpload = ss.getSheetByName("الأسئلة");
      if (!qSheetUpload) {
        return respondJSON({ status: "error", message: 'شيت "الأسئلة" غير موجود.' });
      }
      ensureQuestionImageColumn(qSheetUpload);

      var mimeType = String(payload.mimeType || "image/jpeg").trim();
      var rawFileName = String(payload.fileName || ("map_" + targetRows[0] + ".jpg")).trim();
      var decodedBytes = Utilities.base64Decode(base64Str);
      var blob = Utilities.newBlob(decodedBytes, mimeType, rawFileName);
      var folder = getOrCreateMapsFolder();
      var file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      var imageUrl = "https://lh3.googleusercontent.com/d/" + file.getId() + "=w1600";

      for (var tr = 0; tr < targetRows.length; tr++) {
        qSheetUpload.getRange(targetRows[tr], 15).setValue(imageUrl);
      }
      CacheService.getScriptCache().remove("questionsRawBundle_v4");
      CacheService.getScriptCache().remove("questionsRawBundle_v3");
      return respondJSON({ status: "success", imageUrl: imageUrl, rowIndices: targetRows, rowIndex: targetRows[0] });
    }

    // 15. إزالة صورة خريطة من صف السؤال في شيت الأسئلة
    else if (action === "clearQuestionMapImage") {
      var delRow = Number(payload.rowIndex);
      if (!delRow || delRow < 2) {
        return respondJSON({ status: "error", message: "رقم صف السؤال غير صالح." });
      }
      var qSheetClear = ss.getSheetByName("الأسئلة");
      if (!qSheetClear) {
        return respondJSON({ status: "error", message: 'شيت "الأسئلة" غير موجود.' });
      }
      ensureQuestionImageColumn(qSheetClear);
      qSheetClear.getRange(delRow, 15).setValue("");
      CacheService.getScriptCache().remove("questionsRawBundle_v4");
      CacheService.getScriptCache().remove("questionsRawBundle_v3");
      return respondJSON({ status: "success", rowIndex: delRow });
    }

    // 16. ربط رابط صورة مباشر (لإعادة استخدام نفس الخريطة على سؤال آخر)
    else if (action === "setQuestionMapImageUrl") {
      var setRow = Number(payload.rowIndex);
      var imgUrl = String(payload.imageUrl || "").trim();
      if (!setRow || setRow < 2 || !imgUrl) {
        return respondJSON({ status: "error", message: "بيانات الربط غير مكتملة." });
      }
      var qSheetSet = ss.getSheetByName("الأسئلة");
      if (!qSheetSet) {
        return respondJSON({ status: "error", message: 'شيت "الأسئلة" غير موجود.' });
      }
      ensureQuestionImageColumn(qSheetSet);
      qSheetSet.getRange(setRow, 15).setValue(imgUrl);
      CacheService.getScriptCache().remove("questionsRawBundle_v4");
      CacheService.getScriptCache().remove("questionsRawBundle_v3");
      return respondJSON({ status: "success", imageUrl: imgUrl, rowIndex: setRow });
    }

    // 17. تشغيل مزامنة Drive يدوياً من أي طلب إداري مستقبلاً
    else if (action === "syncFromDrive") {
      var syncRes = syncStudentsFromDriveJson();
      return respondJSON(syncRes);
    }

    // 18. تهيئة كاملة لبداية ترم جديد (نسخة أرشيفية تلقائية + مسح الجداول + مسح الكاشات + استيراد طلاب وشهور الترم الجديد تلقائياً من JSON)
    else if (action === "resetForNewTerm") {
      var stamp = Utilities.formatDate(new Date(), "Africa/Cairo", "yyyy-MM-dd_HH-mm");
      var backupName = "أرشيف موسوعة الكنز - قبل التهيئة (" + stamp + ")";
      var backupFile = DriveApp.getFileById(ss.getId()).makeCopy(backupName);
      var backupUrl = "";
      try { backupUrl = backupFile.getUrl(); } catch (eUrl) {}

      var clearDataKeepHeaders = function(sheetName) {
        var sh = ss.getSheetByName(sheetName);
        if (!sh) return;
        var lRow = sh.getLastRow();
        var lCol = Math.max(sh.getLastColumn(), 1);
        if (lRow > 1) {
          var rng = sh.getRange(2, 1, lRow - 1, lCol);
          rng.clearContent();
          rng.setBackground("#FFFFFF");
        }
      };

      // تفريغ جداول الترم السابق مع الحفاظ على عناوين الأعمدة وتنسيقها
      clearDataKeepHeaders("الأسئلة");
      clearDataKeepHeaders("الخرائط");
      clearDataKeepHeaders("النتائج");
      clearDataKeepHeaders("طلبات التسجيل");
      clearDataKeepHeaders("جدولة الاختبارات");
      if (payload.clearDevices !== false) {
        clearDataKeepHeaders("الأجهزة");
      }

      // تصفير شيت الطلاب وإزالة أعمدة شهور الترم السابق ليتم جلب شهور الترم الجديد تلقائياً من ملف JSON
      var stResetSheet = ss.getSheetByName("الطلاب");
      if (!stResetSheet) {
        stResetSheet = ss.insertSheet("الطلاب");
      } else {
        stResetSheet.clearContents();
        var stMaxRows = Math.max(stResetSheet.getLastRow(), stResetSheet.getMaxRows(), 2);
        var stMaxCols = Math.max(stResetSheet.getLastColumn(), stResetSheet.getMaxColumns(), 6);
        try {
          stResetSheet.getRange(2, 1, stMaxRows - 1, stMaxCols).setBackground("#FFFFFF");
        } catch (bgErr) {}
      }
      var cleanStudentHeaders = ["الاسم", "الحالة", "رقم الهاتف", "كود الطالب", "محظور", "النوع"];
      stResetSheet.getRange(1, 1, 1, cleanStudentHeaders.length).setValues([cleanStudentHeaders]);

      // تحديث الإعدادات: إصدار الترم (لمسح الكاش تلقائياً على أجهزة الطلاب) + الإشعار + بداية المحاسبة
      var setSheet = ss.getSheetByName("الإعدادات");
      if (!setSheet) {
        setupAllSheets();
        setSheet = ss.getSheetByName("الإعدادات");
      }
      var newTermVersion = String(Date.now());
      setSheet.getRange(1, 16).setValue("إصدار الترم");
      setSheet.getRange(2, 16).setValue(newTermVersion);
      if (payload.clearAnnouncement !== false) {
        setSheet.getRange(2, 2).setValue("");
      }

      // مسح كل كاشات السيرفر
      clearQuestionsCache();

      // قراءة أول شهر من ملف JSON تلقائياً إذا اختار المشرف "تلقائي"
      var resolvedBillingStart = "";
      var syncResult = null;
      var reqBillingStart = String(payload.billingStartMonth || "__AUTO__").trim();

      if (payload.syncStudentsNow !== false) {
        try {
          var latestDriveFile = getLatestBackupFileFromDrive();
          if (latestDriveFile) {
            var bJson = JSON.parse(latestDriveFile.getBlob().getDataAsString("UTF-8"));
            if (reqBillingStart === "__AUTO__" && bJson && bJson.settings && Array.isArray(bJson.settings.months) && bJson.settings.months.length > 0) {
              resolvedBillingStart = String(bJson.settings.months[0]).trim();
              setSheet.getRange(2, 9).setValue(resolvedBillingStart);
            } else if (reqBillingStart && reqBillingStart !== "__AUTO__") {
              resolvedBillingStart = reqBillingStart;
              setSheet.getRange(2, 9).setValue(resolvedBillingStart);
            }
          }
        } catch (mErr) {}

        // استيراد طلاب وشهور الترم الجديد مباشرة من Drive JSON
        try {
          syncResult = syncStudentsFromDriveJson();
        } catch (syErr) {
          syncResult = { status: "error", message: syErr.message };
        }
      } else if (reqBillingStart && reqBillingStart !== "__AUTO__") {
        resolvedBillingStart = reqBillingStart;
        setSheet.getRange(2, 9).setValue(resolvedBillingStart);
      }

      return respondJSON({
        status: "success",
        termVersion: newTermVersion,
        backupName: backupName,
        backupUrl: backupUrl,
        billingStartMonth: resolvedBillingStart,
        sync: syncResult
      });
    }

    return respondJSON({ status: "error", message: "Unknown action: " + action });
  } catch (error) {
    return respondJSON({ status: "error", message: error.message });
  } finally {
    lock.releaseLock();
  }
}
`;
