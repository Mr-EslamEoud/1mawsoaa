export const API_URL = "https://script.google.com/macros/s/AKfycbwL6SA5sYthH5TUsfwltQlpGnwNOB5rJ36EXDHjWywJSw8StqPk_MfC0IOicR2iz_49/exec";
export const SECRET_API_KEY = "Kanz_Secret_2026_Secure";

export interface StudentBase {
  role: string;
  name: string;
  passHash: string;
}

export const BASE_STUDENTS: Record<string, StudentBase> = {
  "01228466613": { role: "admin", name: "eslam", passHash: "343432303034" }, // 442004
  "01205058940": { role: "secretary", name: "mostafa", passHash: "30" } // 0
};

export const subjectName = "الدراسات الاجتماعية";
export const gradeName = "الصف الأول الإعدادي";
export const PAYMENT_INFO = { fee: "50 جنيهاً", vodafoneCash: "01228466613", instapay: "01228466613" };

export const simpleHash = (str: string): string => {
  if (!str) return '';
  let hex = '';
  for(let i = 0; i < str.length; i++) {
    hex += str.charCodeAt(i).toString(16);
  }
  return hex;
};

export const toEasternArabic = (num: string | number): string => {
  return String(num).split('').map(digit => {
    const arabDigits = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
    const idx = parseInt(digit, 10);
    return !isNaN(idx) ? arabDigits[idx] : digit;
  }).join('');
};

export const formatPhoneStr = (phone: string): string => {
  if (!phone) return "";
  let cleaned = String(phone).replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s\+\.]/g, "");
  if (cleaned.startsWith("20") && cleaned.length > 10) cleaned = cleaned.substring(2);
  if (cleaned.length === 10 && cleaned.startsWith("1")) cleaned = "0" + cleaned;
  return cleaned;
};

export const generateDeviceFingerprint = (): string => {
  try {
    const canvas = document.createElement('canvas'); 
    const ctx = canvas.getContext('2d');
    if (!ctx) return Math.random().toString(16).substring(2, 10);
    ctx.textBaseline = "top"; 
    ctx.font = "14px 'Arial'"; 
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f60"; 
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069"; 
    ctx.fillText("EdTech-Fingerprint", 2, 15);
    ctx.fillStyle = "rgba(102, 204, 0, 0.7)"; 
    ctx.fillText("EdTech-Fingerprint", 4, 17);
    const b64 = canvas.toDataURL().replace("data:image/png;base64,","");
    const bin = atob(b64);
    
    const crc32 = function(r: string): number {
      const o: number[] = [];
      for (let c = 0; c < 256; c++) {
        let a = c;
        for (let f = 0; f < 8; f++) {
          a = 1 & a ? 3988292384 ^ (a >>> 1) : a >>> 1;
        }
        o[c] = a;
      }
      let n = -1;
      for (let t = 0; t < r.length; t++) {
        n = (n >>> 8) ^ o[255 & (n ^ r.charCodeAt(t))];
      }
      return (-1 ^ n) >>> 0;
    };
    
    return crc32(bin).toString(16);
  } catch (e) {
    return Math.random().toString(16).substring(2, 10);
  }
};

export const getDirectAudioLink = (url: string): string => {
  if (!url) return '';
  // تحويل روابط جوجل درايف للبروكسي الخاص بنا لتخطي حظر الموبايل ودعم الاستكمال (Range Requests)
  if (url.includes('drive.google.com') || url.includes('docs.google.com')) {
    const match = url.match(/id=([a-zA-Z0-9_-]+)/) || url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    }
  }
  // بما أنك تستخدم Archive.org، نقوم بإرجاع الرابط كما هو ليعمل مباشرة داخل التطبيق
  // تحويل أي رابط http إلى https إجبارياً لأن تطبيقات PWA تمنع تشغيل المحتوى غير الآمن
  return url.replace('http://', 'https://');
};

export const getYoutubeEmbedLink = (url: string): string => {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) return `https://www.youtube.com/embed/${match[2]}?playsinline=1&rel=0`;
  return url;
};

// دوال مساعدة لأسئلة الاختيار المتعدد (multi / mcq2) بفاصل & (أو | كبديل)
export const isMultiSelectType = (type?: string): boolean => {
  const t = (type || '').toString().trim().toLowerCase();
  return t === 'multi' || t === 'mcq2';
};

export const cleanChoiceDisplay = (val?: string): string => {
  if (!val) return '';
  return String(val)
    .replace(/\u00A0/g, ' ')
    .replace(/\*+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export const normalizeChoiceForCompare = (val?: string): string => {
  return cleanChoiceDisplay(val)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
};

export const parseMultiCorrectAnswers = (correct?: string): string[] => {
  if (!correct) return [];
  const raw = String(correct).trim();
  const separator = raw.includes('&') ? '&' : (raw.includes('|') ? '|' : '&');
  return raw.split(separator).map(s => cleanChoiceDisplay(s)).filter(Boolean);
};

export const formatMultiAnswerDisplay = (correct?: string): string => {
  const list = parseMultiCorrectAnswers(correct);
  return list.length > 0 ? list.join('  ،  ') : cleanChoiceDisplay(correct);
};

export const getQuestionMaxPoints = (q: { type?: string; correct?: string }): number => {
  if (isMultiSelectType(q.type)) {
    const count = parseMultiCorrectAnswers(q.correct).length;
    return Math.max(2, count);
  }
  return 1;
};

export const getAnswerEarnedPoints = (
  ans: { isCorrect: boolean; pointsEarned?: number } | undefined,
  q: { type?: string; correct?: string }
): number => {
  if (!ans) return 0;
  const maxPts = getQuestionMaxPoints(q);
  if (typeof ans.pointsEarned === 'number') {
    return Math.max(0, Math.min(maxPts, ans.pointsEarned));
  }
  return ans.isCorrect ? maxPts : 0;
};

// دالة مخصصة لمعالجة الدرجات المحولة إلى أرقام عشرية بواسطة جوجل شيتس (مثل 0.98 أو 1)
export const normalizeScore = (scoreRaw: string | number): number => {
  if (scoreRaw === undefined || scoreRaw === null) return 0;
  if (typeof scoreRaw === 'number') {
    if (scoreRaw > 0 && scoreRaw <= 1) return Math.round(scoreRaw * 100);
    return Math.round(scoreRaw);
  }
  const str = String(scoreRaw).trim();
  if (str.includes('تصفير')) return 0;
  
  let val = parseFloat(str.replace(/%|٪/g, '').trim());
  if (isNaN(val)) return 0;
  
  if (!str.includes('%') && !str.includes('٪') && val > 0 && val <= 1) {
    return Math.round(val * 100);
  }
  return Math.round(val);
};

export const normalizeLessonName = (s: string) => {
    if (!s) return '';
    return s.replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\u0600-\u06FF0-9a-zA-Z]/g, '');
};

export const getCoreWords = (s: string) => s.split(/[\s:،-]+/).map(w => normalizeLessonName(w)).filter(w => w.length > 2 && !['درس', 'وحده', 'علي', 'الي', 'عن', 'مراجعة', 'مراجعه', 'عامة', 'عامه', 'شاملة', 'شامله', 'تدريبات', 'اختبار', 'امتحان'].includes(w));

export const matchQuizToCurrent = (q: string, validLessons: string[]) => {
    const normQ = normalizeLessonName(q);
    const exact = validLessons.find(t => normalizeLessonName(t) === normQ);
    if (exact) return exact;

    const reqKeywords = ['زراع', 'رع', 'تعدين', 'صناع', 'يولي', 'فلسطين', 'كتوبر', 'صراع', 'يناير'];

    const qWords = getCoreWords(q);
    let bestMatch = '';
    let maxScore = 0;
    
    for (const t of validLessons) {
        const tWords = getCoreWords(t);
        const overlap = qWords.filter(qw => tWords.includes(qw)).length;
        
        let score = overlap * 2;
        
        for (const kw of reqKeywords) {
            const normKw = normalizeLessonName(kw);
            if (normQ.includes(normKw) && normalizeLessonName(t).includes(normKw)) {
                score += 5;
            }
        }
        
        if (normalizeLessonName(t).includes(normQ) || normQ.includes(normalizeLessonName(t))) {
            score += 10;
        }

        if (score > maxScore && score >= 3) {
            maxScore = score;
            bestMatch = t;
        }
    }
    return bestMatch || null;
};

// دالة للتعرف على المسميات القديمة والعامة لتجاهلها وإجبار الطلاب على إعادة حلها بالمسمى الجديد
export const isAmbiguousOldQuiz = (qRaw: string | number): boolean => {
  if (!qRaw) return false;
  const q = normalizeLessonName(String(qRaw));
  const ambiguous = [
    'وحدة عامة',
    'درس عام',
    'المراجعة العامة للوحدة',
    'المراجعة العامة',
    'المراجعة العامة على الوحدة',
    'المراجعة العامة علي الوحدة',
    'المراجعة الشاملة',
    'المراجعة الشاملة للوحدة',
    'المراجعة الشاملة على الوحدة',
    'تدريبات علي الوحدة',
    'تدريبات على الوحدة',
    'تدريبات الوحدة',
    'مراجعة الوحدة',
    'اختبار الوحدة',
    'امتحان الوحدة',
    'امتحان شامل',
    'امتحان شامل على الوحدة',
    'امتحان شامل للوحدة'
  ].map(normalizeLessonName);
  return ambiguous.includes(q);
};

// دوال لخلط الأسئلة والإجابات بطريقة عشوائية
export const shuffleArray = <T,>(array: T[]): T[] => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

export const shuffleOptions = (options: string[]): string[] => {
  // تثبيت ترتيب أسئلة صح وخطأ دائماً: الصحيحة أولاً ثم الخطأ
  if (options.length === 2) {
    const norm = (s: string) =>
      String(s || '')
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .trim()
        .toLowerCase();
    const isTrueOpt = (s: string) => {
      const n = norm(s);
      return n === 'صح' || n === 'صواب' || n === 'صحيح' || n === 'صحيحه' || n === 'true' || (n.includes('العباره') && (n.includes('صحيح') || n.includes('صواب')));
    };
    const isFalseOpt = (s: string) => {
      const n = norm(s);
      return n === 'خطا' || n === 'غلط' || n === 'خاطئ' || n === 'خاطئه' || n === 'false' || (n.includes('العباره') && (n.includes('خطا') || n.includes('خاطئ') || n.includes('غلط')));
    };
    if (isTrueOpt(options[0]) && isFalseOpt(options[1])) return [options[0], options[1]];
    if (isFalseOpt(options[0]) && isTrueOpt(options[1])) return [options[1], options[0]];
  }

  const shuffled = shuffleArray(options);
  const keepAtEnd = ['كل ما سبق', 'جميع ما سبق', 'لا شيء مما سبق', 'أ و ب', 'ا و ب', 'أ و ج', 'ا و ج', 'ب و ج', 'الأولى والثانية', 'الاولى والثانية', 'الأولى والثالثة', 'الاولى والثالثة', 'الثانية والثالثة', 'مما سبق', 'معاً', 'معا'];
  return shuffled.sort((a, b) => {
    const aIsEnd = keepAtEnd.some(phrase => a.includes(phrase));
    const bIsEnd = keepAtEnd.some(phrase => b.includes(phrase));
    if (aIsEnd && !bIsEnd) return 1;
    if (!aIsEnd && bIsEnd) return -1;
    return 0;
  });
};
