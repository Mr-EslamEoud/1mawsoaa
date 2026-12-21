import React, { useState, useEffect, useRef, useMemo } from 'react';
import { APPS_SCRIPT_OPTIMIZED_CODE } from './appsScriptCode';
import QuizScreen from './components/QuizScreen';
import Modals from './components/Modals';
const AdminPanel = React.lazy(() => import('./components/AdminPanel'));
import { motion, AnimatePresence } from 'motion/react';
import { 
  Unit, 
  Lesson, 
  Question, 
  Student, 
  UserAnswer, 
  PendingRequest, 
  GroupedResult, 
  InteractiveMap,
  TestResult
} from './types';
import { 
  API_URL, 
  SECRET_API_KEY, 
  BASE_STUDENTS, 
  PAYMENT_INFO,
  subjectName, 
  gradeName, 
  simpleHash, 
  toEasternArabic, 
  formatPhoneStr, 
  generateDeviceFingerprint, 
  getDirectAudioLink, 
  getYoutubeEmbedLink,
  isMultiSelectType,
  normalizeChoiceForCompare,
  parseMultiCorrectAnswers,
  formatMultiAnswerDisplay,
  normalizeScore,
  normalizeLessonName,
  matchQuizToCurrent,
  isAmbiguousOldQuiz,
  shuffleArray,
  shuffleOptions,
  getQuestionMaxPoints,
  getAnswerEarnedPoints
} from './utils';
import { buildCourseData, FlatQuestionRow } from './courseBuilder';
import { HighlightText } from './components/HighlightText';
import { FormatQuestionText } from './components/FormatQuestionText';
import { DrawingCanvas } from './components/DrawingCanvas';
import { usePWA } from './usePWA';

export default function App() {
  const [screen, setScreen] = useState<string>('home');
  const [studentName, setStudentName] = useState<string>('');
  const [inputPhone, setInputPhone] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [timerMode, setTimerMode] = useState<string>(() => localStorage.getItem('timerMode') || 'custom_units');
  const [timerUnitTargets, setTimerUnitTargets] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('timerUnitTargets');
      if (saved) return JSON.parse(saved);
      const oldSaved = localStorage.getItem('timerUnitTarget');
      if (oldSaved) return [oldSaved];
    } catch(e) {}
    return [];
  });
  const [timerSecondsPerQ, setTimerSecondsPerQ] = useState<number>(() => {
    const saved = localStorage.getItem('timerSecondsPerQ');
    return saved ? Number(saved) : 60;
  });
  const [timerCalcType, setTimerCalcType] = useState<'exam' | 'question'>(() => {
    const saved = localStorage.getItem('timerCalcType');
    return saved === 'question' ? 'question' : 'exam';
  });
  const [timerExamMinutes, setTimerExamMinutes] = useState<number>(() => {
    const saved = localStorage.getItem('timerExamMinutes');
    return saved ? Math.max(1, Number(saved) || 15) : 15;
  });
  const [showResetButton, setShowResetButton] = useState<'show' | 'hide'>(() => {
    const saved = localStorage.getItem('showResetButton');
    return saved === 'hide' ? 'hide' : 'show';
  });
  const [resetMistakesBehavior, setResetMistakesBehavior] = useState<'bank_only' | 'all' | 'keep'>(() => {
    const saved = localStorage.getItem('resetMistakesBehavior');
    if (saved === 'all' || saved === 'keep' || saved === 'bank_only') return saved;
    return 'bank_only';
  });
  const [showMapsBank, setShowMapsBank] = useState<'show' | 'hide'>(() => {
    const saved = localStorage.getItem('showMapsBank');
    return saved === 'hide' ? 'hide' : 'show';
  });
  const [mapsBankUnlockMode, setMapsBankUnlockMode] = useState<'immediate' | 'after_lesson' | 'after_unit'>(() => {
    const saved = localStorage.getItem('mapsBankUnlockMode');
    if (saved === 'immediate' || saved === 'after_lesson' || saved === 'after_unit') return saved;
    return 'after_lesson';
  });
  const [showMapsBankDropdown, setShowMapsBankDropdown] = useState<boolean>(false);
  const [expandedMapsBankUnits, setExpandedMapsBankUnits] = useState<string[]>([]);
  const [showPasswordInput, setShowPasswordInput] = useState<boolean>(false);
  const [inputPassword, setInputPassword] = useState<string>('');
  const [isPasswordVisible, setIsPasswordVisible] = useState<boolean>(false);
  const [showStudentCodeInput, setShowStudentCodeInput] = useState<boolean>(false);
  const [inputStudentCode, setInputStudentCode] = useState<string>('');
  const [selectedTwin, setSelectedTwin] = useState<Student | null>(null);
  
  const [showRegisterModal, setShowRegisterModal] = useState<boolean>(false);
  const [showWelcomeSubscribeModal, setShowWelcomeSubscribeModal] = useState<boolean>(false);
  const [registerName, setRegisterName] = useState<string>('');
  const [registerMethod, setRegisterNameMethod] = useState<string>('');
  
  const [platformFee, setPlatformFee] = useState<string>(PAYMENT_INFO.fee);
  const [newFeeInput, setNewFeeInput] = useState<string>('');
  const [graceDayInput, setGraceDayInput] = useState<number>(5);
  const [prepaidMonthsInput, setPrepaidMonthsInput] = useState<string>('يناير، مايو');
  const [prepaidStartDayInput, setPrepaidStartDayInput] = useState<number>(1);
  const [billingStartMonthInput, setBillingStartMonthInput] = useState<string>('نوفمبر');
  const [openSettingSection, setOpenSettingSection] = useState<'general' | 'billing' | 'timer' | 'reset' | 'maps' | 'newterm' | null>(null);
  const [showNewTermModal, setShowNewTermModal] = useState<boolean>(false);
  const [newTermSyncStudents, setNewTermSyncStudents] = useState<boolean>(true);
  const [newTermClearDevices, setNewTermClearDevices] = useState<boolean>(true);
  const [newTermClearAnnouncement, setNewTermClearAnnouncement] = useState<boolean>(true);
  const [newTermBillingStart, setNewTermBillingStart] = useState<string>('__AUTO__');
  const [newTermConfirmText, setNewTermConfirmText] = useState<string>('');
  const [newTermPassword, setNewTermPassword] = useState<string>('');
  const [newTermPasswordVisible, setNewTermPasswordVisible] = useState<boolean>(false);
  const [isResettingNewTerm, setIsResettingNewTerm] = useState<boolean>(false);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [mapQuestionsAdmin, setMapQuestionsAdmin] = useState<Array<{
    rowIndex: number;
    unit: string;
    section: string;
    type: string;
    q: string;
    image: string;
  }>>([]);
  const [mapQuestionsLoading, setMapQuestionsLoading] = useState<boolean>(false);
  const [mapUploadingRow, setMapUploadingRow] = useState<number | null>(null);
  const [mapQuestionsFilter, setMapQuestionsFilter] = useState<'missing' | 'linked' | 'all'>('missing');
  const [lastUploadedMapUrl, setLastUploadedMapUrl] = useState<string>('');
  const [showMapsManagerModal, setShowMapsManagerModal] = useState<boolean>(false);
  const [mapsManagerTab, setMapsManagerTab] = useState<'upload' | 'edit'>('upload');
  const [expandedMapManagerUnits, setExpandedMapManagerUnits] = useState<string[]>([]);
  const [lessonMapMode, setLessonMapMode] = useState<Record<string, 'whole' | 'per_question'>>({});

  const filterMonthsFromBillingStart = (months?: string[]): string[] => {
    if (!months || months.length === 0) return [];
    if (!billingStartMonthInput || !billingStartMonthInput.trim()) return months;
    const norm = (s: string) => String(s || '').trim().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, '');
    const monthNumMap: Record<string, number> = {
      'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4,
      'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'اغسطس': 8,
      'سبتمبر': 9, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12
    };
    const term1 = [8, 9, 10, 11, 12, 1];
    const term2 = [2, 3, 4, 5, 6, 7];
    const getPos = (mNum: number) => {
      const i1 = term1.indexOf(mNum);
      if (i1 > -1) return { term: 1, order: i1 };
      const i2 = term2.indexOf(mNum);
      if (i2 > -1) return { term: 2, order: i2 };
      return null;
    };
    const startNum = monthNumMap[norm(billingStartMonthInput)];
    if (!startNum) return months;
    const startPos = getPos(startNum);
    if (!startPos) return months;
    return months.filter(m => {
      const mNum = monthNumMap[norm(m)];
      if (!mNum) return true;
      const mPos = getPos(mNum);
      if (mPos && mPos.term === startPos.term && mPos.order < startPos.order) return false;
      return true;
    });
  };
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>('');
  const [studentData, setStudentData] = useState<Student | null>(null);
  
  const [showUnpaidModal, setShowUnpaidModal] = useState<boolean>(false);
  const [unpaidPaymentMethod, setUnpaidPaymentMethod] = useState<string>('');
  
  const [adminResults, setAdminResults] = useState<GroupedResult[]>([]);
  const [adminPendingReqs, setAdminPendingReqs] = useState<PendingRequest[]>([]);
  const [adminActiveTab, setAdminActiveTab] = useState<string>('results');
  const [honorSubTab, setHonorSubTab] = useState<'leaderboard' | 'certificates'>('leaderboard');
  const [adminSchedules, setAdminSchedules] = useState<Array<{
    key: string;
    unit: string;
    section: string;
    questionCount: number;
    status: 'pending' | 'published' | 'hidden' | 'scheduled';
    startAt: string;
    endAt: string;
    updatedAt?: string;
    questionOrder?: 'random' | 'ordered';
    effectiveStatus: 'pending' | 'published' | 'hidden' | 'scheduled_upcoming' | 'scheduled_active' | 'scheduled_expired';
  }>>([]);
  const [lessonOrders, setLessonOrders] = useState<Record<string, 'random' | 'ordered'>>(() => {
    try {
      const saved = localStorage.getItem('lessonOrders');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const syncLessonOrders = (orders?: Record<string, 'random' | 'ordered'>) => {
    if (orders && typeof orders === 'object') {
      setLessonOrders(orders);
      try { localStorage.setItem('lessonOrders', JSON.stringify(orders)); } catch {}
    }
  };
  const [scheduleServerTime, setScheduleServerTime] = useState<string>('');
  const [scheduleLoading, setScheduleLoading] = useState<boolean>(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState<boolean>(false);
  const [scheduleSavingKey, setScheduleSavingKey] = useState<string | null>(null);
  const [expandedScheduleUnits, setExpandedScheduleUnits] = useState<string[]>([]);
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'pending' | 'published' | 'scheduled' | 'hidden'>('all');
  const [schedulingModalItem, setSchedulingModalItem] = useState<{
    key: string;
    unit: string;
    section: string;
    startAt: string;
    endAt: string;
  } | null>(null);
  const [adminSort, setAdminSort] = useState<'alpha' | 'most' | 'least' | 'none' | 'blocked'>('alpha');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [subscriptionGenderFilter, setSubscriptionGenderFilter] = useState<'all' | 'boys' | 'girls'>('all');
  const [selectedSubStudent, setSelectedSubStudent] = useState<{ phone: string; name: string } | null>(null);
  const [resultsSearchQuery, setResultsSearchQuery] = useState<string>('');
  const [resultsGenderFilter, setResultsGenderFilter] = useState<'all' | 'boys' | 'girls'>('all');
  const [selectedResultStudent, setSelectedResultStudent] = useState<{ name: string; phone: string } | null>(null);
  const [expandedAdminStudent, setExpandedAdminStudent] = useState<string | null>(null);
  const [adminSelectedUnit, setAdminSelectedUnit] = useState<string>('');
  const [showAdminScrollTop, setShowAdminScrollTop] = useState<boolean>(false);
  const adminScrollRef = useRef<HTMLDivElement>(null);
  const adminTabsRef = useRef<HTMLDivElement>(null);
  const adminTabsDragRef = useRef<{ isDown: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [data, setData] = useState<Unit[]>([]); 
  const [currentQIndex, setCurrentQIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [pendingMultiSelections, setPendingMultiSelections] = useState<string[]>([]);
  const [isDrawingMode, setIsDrawingMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [feedbackToast, setFeedbackToast] = useState<{ isCorrect: boolean; message: string } | null>(null);
  const [skippedQuestions, setSkippedQuestions] = useState<number[]>([]);
  const [showSkippedModal, setShowSkippedModal] = useState<boolean>(false);
  const [showQuizMapModal, setShowQuizMapModal] = useState<boolean>(false);
  const [expandedUnits, setExpandedUnits] = useState<string[]>([]);
  const [studentsList, setStudentsList] = useState<Record<string, Student | Student[]>>({});
  
  const [revealedBlockStudents, setRevealedBlockStudents] = useState<string[]>([]);
  const studentClickData = useRef<Record<string, { count: number, time: number }>>({});

  const [isDesktop, setIsDesktop] = useState<boolean>(window.innerWidth >= 768);
  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  const [lessonModalOptions, setLessonModalOptions] = useState<Lesson | null>(null);
  
  const shouldApplyTimerForLesson = (lessonTitle: string, lessonId: string) => {
    if (timerMode === 'disabled') return false;
    if (timerMode === 'all') return true;
    if (timerMode === 'custom_units' || timerMode === 'unit') {
      return data.some(u => timerUnitTargets.includes(u.id) && u.lessons.some(l => l.id === lessonId));
    }
    if (timerMode === 'custom_lessons') {
      return timerUnitTargets.includes(lessonId);
    }
    if (timerMode === 'comprehensive') {
      return lessonTitle.includes('شامل') || lessonTitle.includes('امتحان') || lessonTitle.includes('نهائية');
    }
    return false;
  };

  const getInitialTimeLeft = (lessonTitle: string, lessonId: string, _questionsCount: number) => {
    if (!shouldApplyTimerForLesson(lessonTitle, lessonId)) return null;
    if (timerCalcType === 'question') {
      return Math.max(5, Number(timerSecondsPerQ) || 60);
    }
    return Math.max(1, Number(timerExamMinutes) || 15) * 60;
  };

  // Gamification XP & Levels State
  const [lessonScores, setLessonScores] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('lessonScores');
      return saved ? JSON.parse(saved) : {};
    } catch(e) { return {}; }
  });
  const totalXP = useMemo(() => Object.values(lessonScores).reduce((acc, curr) => acc + (curr * 10), 0), [lessonScores]);
  const getUserLevel = (xp: number) => {
    if (xp < 100) return { title: 'طالب مبتدئ', icon: '🥉' };
    if (xp < 300) return { title: 'باحث طموح', icon: '🥈' };
    if (xp < 600) return { title: 'بطل الدراسات', icon: '🥇' };
    if (xp < 1000) return { title: 'عبقري التاريخ والجغرافيا', icon: '🏅' };
    return { title: 'أسطورة الكنز', icon: '👑' };
  };
  const levelInfo = getUserLevel(totalXP);

  // Daily Streak State
  const [streak, setStreak] = useState<{count: number, lastDate: string}>(() => {
    try {
      const saved = localStorage.getItem('userStreak');
      if (saved) {
        const parsed = JSON.parse(saved);
        const today = new Date().toDateString();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (parsed.lastDate !== today && parsed.lastDate !== yesterday.toDateString()) {
          return { count: 0, lastDate: parsed.lastDate };
        }
        return parsed;
      }
    } catch(e) {}
    return { count: 0, lastDate: '' };
  });

  // Badges System State
  const [badges, setBadges] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('userBadges') || '[]'); } catch(e) { return []; }
  });

  // Global Audio Player states
  const [globalAudio, setGlobalAudio] = useState<{ url: string; title: string } | null>(null);
  const [isGlobalAudioPlaying, setIsGlobalAudioPlaying] = useState<boolean>(false);
  const [globalAudioTime, setGlobalAudioTime] = useState<number>(0);
  const [globalAudioDuration, setGlobalAudioDuration] = useState<number>(0);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const globalAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingAudioTimeRef = useRef<number | null>(null);
  const lastSavedAudioTimeRef = useRef<number>(0);

  const formatAudioTime = (secs: number) => {
    if (isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const toggleGlobalAudio = () => {
    if (!globalAudioRef.current) return;
    if (isGlobalAudioPlaying) {
      globalAudioRef.current.pause();
    } else {
      // في حال وجود خطأ سابق (كانقطاع الإنترنت)، نعيد تحميل الاتصال ونستأنف من نفس النقطة
      if (globalAudioRef.current.error && globalAudio) {
        globalAudioRef.current.load();
        globalAudioRef.current.currentTime = globalAudioTime;
      }
      globalAudioRef.current.play().catch(err => console.log('Playback error:', err));
    }
  };

  const togglePlaybackRate = () => {
    const nextRate = playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    setPlaybackRate(nextRate);
    if (globalAudioRef.current) {
      globalAudioRef.current.playbackRate = nextRate;
    }
  };

  const handleGlobalAudioTimeUpdate = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const currentTime = e.currentTarget.currentTime;
    setGlobalAudioTime(currentTime);
    
    // حفظ التقدم كل 5 ثوانٍ لتجنب الضغط على الذاكرة المحلية
    if (globalAudio && Math.abs(currentTime - lastSavedAudioTimeRef.current) > 5) {
      localStorage.setItem(`audioProgress_${simpleHash(globalAudio.url)}`, currentTime.toString());
      lastSavedAudioTimeRef.current = currentTime;
    }
  };

  const handleGlobalAudioLoadedMetadata = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const duration = e.currentTarget.duration;
    setGlobalAudioDuration(duration);
    
    // استعادة التقدم المحفوظ بمجرد تحميل بيانات الملف الصوتي
    if (pendingAudioTimeRef.current !== null) {
      if (pendingAudioTimeRef.current < duration - 5) {
        e.currentTarget.currentTime = pendingAudioTimeRef.current;
        setGlobalAudioTime(pendingAudioTimeRef.current);
      }
      pendingAudioTimeRef.current = null;
    }
  };

  const handleGlobalAudioSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (globalAudioRef.current) {
      globalAudioRef.current.currentTime = val;
      setGlobalAudioTime(val);
    }
  };

  const playLessonAudio = (url: string, title: string) => {
    if (globalAudio?.url === url) {
      toggleGlobalAudio();
    } else {
      // جلب التقدم المحفوظ إن وجد
      const savedTime = localStorage.getItem(`audioProgress_${simpleHash(url)}`);
      if (savedTime) {
        pendingAudioTimeRef.current = parseFloat(savedTime);
      } else {
        pendingAudioTimeRef.current = null;
      }
      lastSavedAudioTimeRef.current = pendingAudioTimeRef.current || 0;

      setIsAudioLoading(true);
      // تشغيل الصوت مباشرة داخل الحدث (Click) لتخطي حظر متصفحات الموبايل (Chrome/Safari)
      if (globalAudioRef.current) {
        globalAudioRef.current.src = getDirectAudioLink(url);
        globalAudioRef.current.playbackRate = playbackRate;
        globalAudioRef.current.load();
        const playPromise = globalAudioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            setIsAudioLoading(false);
            // تفعيل التحكم في الصوت من شاشة القفل الخاصة بالموبايل واستمرار التشغيل في الخلفية
            if ('mediaSession' in navigator && (window as any).MediaMetadata) {
              try {
                navigator.mediaSession.metadata = new (window as any).MediaMetadata({
                  title: title,
                  artist: 'أ/ إسلام سعود',
                  album: 'موسوعة الكنز التعليمي',
                  // استخدام رابط كامل للصورة لمنع أخطاء الهواتف القديمة
                  artwork: [{ src: './icon-512x512.png', sizes: '512x512', type: 'image/png' }]
                });
              } catch(e) {}
            }
          }).catch(err => {
            console.log('Playback error on user click:', err);
            if (err.name === 'AbortError' || err.message.includes('abort')) return;
            setIsAudioLoading(false);
            // إعادة المحاولة مرة أخرى لاحتمالية تأخر جلب البيانات من السيرفر أو تقييد المتصفح
            setTimeout(() => {
              if (globalAudioRef.current) {
                globalAudioRef.current.play().catch(e => {
                  if (e.name === 'AbortError' || e.message.includes('abort')) return;
                  setIsGlobalAudioPlaying(false);
                });
              }
            }, 800);
          });
        }
      }
      setGlobalAudio({ url, title });
      setGlobalAudioTime(0);
      setGlobalAudioDuration(0);
      setIsGlobalAudioPlaying(true);
    }
  };

  useEffect(() => {
    // إيقاف وتفريغ المشغل فقط عند إغلاق الصوت، أما التشغيل فيتم في دالة playLessonAudio
    if (!globalAudio && globalAudioRef.current) {
      globalAudioRef.current.pause();
      globalAudioRef.current.removeAttribute('src');
      globalAudioRef.current.load();
      setIsGlobalAudioPlaying(false);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = null;
      }
    }
  }, [globalAudio?.url]);
  
  // تفعيل أزرار التشغيل والإيقاف من شاشة قفل الموبايل أو شريط الإشعارات
  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => {
        if (globalAudioRef.current) {
          globalAudioRef.current.play();
          setIsGlobalAudioPlaying(true);
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (globalAudioRef.current) {
          globalAudioRef.current.pause();
          setIsGlobalAudioPlaying(false);
        }
      });
    }
  }, []);

  // خدعة برمجية لفتح قفل الصوت (Unlock Audio) في نظام iOS وأندرويد عند أول لمسة للشاشة
  useEffect(() => {
    const unlockAudio = () => {
      if (globalAudioRef.current && !globalAudioRef.current.src) {
         // تحميل مقطع صامت قصير جداً لتصريح المشغل من قبل النظام
         globalAudioRef.current.src = "data:audio/mp3;base64,//OExAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq";
         globalAudioRef.current.load();
      }
      document.removeEventListener('touchstart', unlockAudio);
      document.removeEventListener('click', unlockAudio);
    };
    document.addEventListener('touchstart', unlockAudio, { once: true });
    document.addEventListener('click', unlockAudio, { once: true });
    return () => {
      document.removeEventListener('touchstart', unlockAudio);
      document.removeEventListener('click', unlockAudio);
    };
  }, []);

  const [announcement, setAnnouncement] = useState<string>('');
  const [announcementInput, setAnnouncementInput] = useState<string>('');
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState<string>(() => {
    try {
      return localStorage.getItem('dismissedAnnouncement') || '';
    } catch(e) { return ''; }
  });
  const [showCertModal, setShowCertModal] = useState<boolean>(false);
  
  // Leaderboard State
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [leaderboardData, setLeaderboardData] = useState<{name: string, score: number, testsCount: number, avg?: number, tier?: string, trend?: string}[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState<boolean>(false);
  const [currentUserStats, setCurrentUserStats] = useState<{
    testsCount: number;
    avg: number;
    passedUnit1: boolean;
    passedUnit3: boolean;
    passedEnough: boolean;
    tier: string;
    quizzes: Record<string, number>;
    globalRank?: number;
    missingRequired?: string[];
    completedRequired?: { name: string; score: number }[];
    unitRanks?: Record<string, { rank: number; totalStudents: number; avg: number; title: string }>;
  } | null>(null);
  const [showWhyModal, setShowWhyModal] = useState<boolean>(false);
  const [showMistakesNotebook, setShowMistakesNotebook] = useState<boolean>(false);
  const [showMistakesBankDropdown, setShowMistakesBankDropdown] = useState<boolean>(false);
  const [expandedNotebookUnits, setExpandedNotebookUnits] = useState<string[]>([]);
  const [expandedNotebookLessons, setExpandedNotebookLessons] = useState<string[]>([]);
  
  const [activeMapUrl, setActiveMapUrl] = useState<string | null>(null);
  const [mapsList, setMapsList] = useState<InteractiveMap[]>([]);
  
  const [mistakesBank, setMistakesBank] = useState<Question[]>(() => {
    try {
      const saved = localStorage.getItem('mistakesBank');
      return saved ? JSON.parse(saved) : [];
    } catch(e) { return []; }
  });

  const [mistakesNotebookHistory, setMistakesNotebookHistory] = useState<Question[]>(() => {
    try {
      const savedHistory = localStorage.getItem('mistakesNotebookHistory');
      if (savedHistory) return JSON.parse(savedHistory);
      const savedBank = localStorage.getItem('mistakesBank');
      return savedBank ? JSON.parse(savedBank) : [];
    } catch(e) { return []; }
  });

  const addToMistakesNotebookHistory = (questionsToAdd: Question[]) => {
    if (!questionsToAdd || questionsToAdd.length === 0) return;
    setMistakesNotebookHistory(prev => {
      const next = [...prev];
      questionsToAdd.forEach(q => {
        const qHash = simpleHash(q.q);
        if (!next.some(item => simpleHash(item.q) === qHash)) {
          next.push(q);
        }
      });
      localStorage.setItem('mistakesNotebookHistory', JSON.stringify(next));
      return next;
    });
  };

  const groupQuestionsByUnitAndLesson = (questionsList: Question[]) => {
    const unitMap = new Map<string, { unitTitle: string; lessons: Map<string, Question[]> }>();
    questionsList.forEach((q) => {
      const lessonTitle = (q.section || 'درس عام').trim();
      const matchedUnit = data.find(u => u.lessons.some(l => l.title.trim() === lessonTitle));
      const unitTitle = matchedUnit ? matchedUnit.title : 'مراجعة عامة';
      if (!unitMap.has(unitTitle)) {
        unitMap.set(unitTitle, { unitTitle, lessons: new Map<string, Question[]>() });
      }
      const unitEntry = unitMap.get(unitTitle)!;
      if (!unitEntry.lessons.has(lessonTitle)) {
        unitEntry.lessons.set(lessonTitle, []);
      }
      unitEntry.lessons.get(lessonTitle)!.push(q);
    });
    return Array.from(unitMap.values()).map(u => ({
      unitTitle: u.unitTitle,
      lessons: Array.from(u.lessons.entries()).map(([lessonTitle, questions]) => ({ lessonTitle, questions })),
      total: Array.from(u.lessons.values()).reduce((sum, arr) => sum + arr.length, 0),
    }));
  };

  const groupedMistakes = useMemo(
    () => groupQuestionsByUnitAndLesson(mistakesBank),
    [mistakesBank, data]
  );

  const groupedNotebookHistory = useMemo(
    () => groupQuestionsByUnitAndLesson(mistakesNotebookHistory),
    [mistakesNotebookHistory, data]
  );
  
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  
  // PWA states and instructions
  const {
    deferredPrompt, setDeferredPrompt,
    showInstallBtn, setShowInstallBtn,
    isIOS,
    showIOSInstallGuide, setShowIOSInstallGuide,
    installTab, setInstallTab
  } = usePWA();

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSInstallGuide(true);
      return;
    }
    
    const promptEvent = deferredPrompt || (window as any).deferredPrompt;
    if (!promptEvent) {
      setShowIOSInstallGuide(true);
      return;
    }
    
    try {
      promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        (window as any).deferredPrompt = null;
        setDeferredPrompt(null);
        setShowInstallBtn(false);
      }
    } catch (err) {
      console.error('PWA installation prompt failed:', err);
      setShowIOSInstallGuide(true);
    }
  };

  interface DialogState {
    isOpen: boolean;
    message: string;
    type: 'alert' | 'confirm';
    onConfirm: (() => void) | null;
  }
  
  const [dialog, setDialog] = useState<DialogState>({ 
    isOpen: false, 
    message: '', 
    type: 'alert', 
    onConfirm: null 
  });
  
  const showAlert = (message: string) => setDialog({ isOpen: true, message, type: 'alert', onConfirm: null });
  const showConfirm = (message: string, onConfirm: () => void) => setDialog({ isOpen: true, message, type: 'confirm', onConfirm });
  const closeDialog = () => setDialog({ isOpen: false, message: '', type: 'alert', onConfirm: null });
  const [resetConfirmState, setResetConfirmState] = useState<{
    step: 1 | 2;
    type: 'all' | 'unit';
    unitId?: string;
    unitTitle?: string;
  } | null>(null);
  
  // Refs لمنع التداخل والأخطاء الزمنية وقراءة أحدث حالة دائماً داخل العداد
  const timerDeadlineRef = useRef<number | null>(null);
  const timeUpHandledRef = useRef<string | null>(null);
  const feedbackToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestUserAnswersRef = useRef<UserAnswer[]>([]);
  const latestActiveLessonRef = useRef<Lesson | null>(null);
  const latestCurrentQIndexRef = useRef<number>(0);

  latestUserAnswersRef.current = userAnswers;
  latestActiveLessonRef.current = activeLesson;
  latestCurrentQIndexRef.current = currentQIndex;

  const clearFeedbackToastLater = () => {
    if (feedbackToastTimerRef.current) clearTimeout(feedbackToastTimerRef.current);
    feedbackToastTimerRef.current = setTimeout(() => setFeedbackToast(null), 1100);
  };

  // إعادة ضبط عداد السؤال عند الانتقال لسؤال جديد غير محلول (في وضع "عداد السؤال")
  useEffect(() => {
    setPendingMultiSelections([]);
    if (screen !== 'quiz' || !activeLesson) {
      timerDeadlineRef.current = null;
      return;
    }
    if (timerCalcType === 'question' && shouldApplyTimerForLesson(activeLesson.title, activeLesson.id)) {
      const alreadyAnswered = userAnswers[currentQIndex] !== undefined;
      if (alreadyAnswered) {
        timerDeadlineRef.current = null;
        setTimeLeft(null);
      } else {
        const secs = Math.max(5, Number(timerSecondsPerQ) || 60);
        timerDeadlineRef.current = Date.now() + secs * 1000;
        timeUpHandledRef.current = null;
        setTimeLeft(secs);
      }
    }
  }, [currentQIndex, activeLesson?.id, screen, timerCalcType]);

  // تأثير العداد الزمني (مبني على وقت انتهاء ثابت Deadline لمنع التأخر والتداخل)
  const isCurrentQuestionAnswered = screen === 'quiz' && activeLesson ? userAnswers[currentQIndex] !== undefined : false;
  const shouldTickTimer = screen === 'quiz' && timeLeft !== null && timeLeft > 0 && !(timerCalcType === 'question' && isCurrentQuestionAnswered);

  useEffect(() => {
    if (!shouldTickTimer) return;

    if (timerDeadlineRef.current === null && timeLeft !== null && timeLeft > 0) {
      timerDeadlineRef.current = Date.now() + timeLeft * 1000;
    }

    const tick = () => {
      if (timerDeadlineRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000));
      setTimeLeft(prev => (prev === remaining ? prev : remaining));
    };

    const timerId = setInterval(tick, 500);
    return () => clearInterval(timerId);
  }, [shouldTickTimer, activeLesson?.id, currentQIndex, timerCalcType]);

  // معالجة انتهاء الوقت بدون تكرار وبأحدث حالة للإجابات
  useEffect(() => {
    if (screen !== 'quiz' || timeLeft !== 0 || !activeLesson) return;

    const handleKey = timerCalcType === 'question'
      ? `q:${activeLesson.id}:${currentQIndex}`
      : `exam:${activeLesson.id}`;
    if (timeUpHandledRef.current === handleKey) return;
    if (timerCalcType === 'question' && latestUserAnswersRef.current[currentQIndex] !== undefined) return;

    const timeoutId = setTimeout(() => {
      if (timeUpHandledRef.current === handleKey) return;
      timeUpHandledRef.current = handleKey;
      timerDeadlineRef.current = null;

      if (timerCalcType === 'question') {
        handleQuestionTimeUp();
      } else {
        showAlert('انتهى الوقت المخصص للاختبار! ⏰ تم تسجيل باقي الأسئلة كأخطاء، يمكنك الآن مراجعة الإجابات الصحيحة قبل إنهاء الاختبار.');
        handleTimeUpReview();
      }
    }, 200);

    return () => clearTimeout(timeoutId);
  }, [timeLeft, screen, activeLesson?.id, currentQIndex, timerCalcType]);

  useEffect(() => {
    return () => {
      if (feedbackToastTimerRef.current) clearTimeout(feedbackToastTimerRef.current);
    };
  }, []);

  const prevSkippedCount = useRef<number>(0);
  useEffect(() => {
    if (screen === 'quiz') {
      if (prevSkippedCount.current > 0 && skippedQuestions.length === 0) {
        setTimeout(() => showAlert('لقد تم اكتمال حل الأسئلة التي تم تخطيها بنجاح! 🎉'), 500);
      }
      prevSkippedCount.current = skippedQuestions.length;
    } else {
      prevSkippedCount.current = 0;
    }
  }, [skippedQuestions.length, screen]);

  useEffect(() => {
    window.history.pushState({ screen: 'home' }, '');
    const handlePopState = () => {
      if (screen === 'quiz') {
        showConfirm('هل أنت متأكد من مغادرة الاختبار؟\nسيتم حفظ تقدمك الحالي.', () => setScreen('index'));
        window.history.pushState({ screen: 'quiz' }, ''); 
      }
      else if (screen === 'index') {
        window.history.pushState({ screen: 'index' }, ''); 
      }
      else if (screen === 'result') setScreen('index');
      else if (screen === 'admin') setScreen('home');
      else window.history.pushState(null, ''); 
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [screen]);
  
  useEffect(() => {
    if (screen === 'quiz' && activeLesson && activeLesson.id !== 'mistakes_bank' && activeLesson.id !== 'maps_bank_practice') {
      const sessionData = { 
        lessonId: activeLesson.id, 
        unitId: data.find(u => u.lessons.some(l => l.id === activeLesson.id))?.id, 
        answers: userAnswers, 
        currentIndex: currentQIndex,
        questions: activeLesson.questions,
        timeLeft: timeLeft,
        skippedQuestions: skippedQuestions
      };
      localStorage.setItem('savedSession', JSON.stringify(sessionData));
    } else if (screen === 'result') {
      localStorage.removeItem('savedSession');
    }
  }, [screen, activeLesson, userAnswers, currentQIndex, data, timeLeft, skippedQuestions]);
  
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const response = await fetch(`${API_URL}?action=getAllStudents&apiKey=${SECRET_API_KEY}`);
        const result = await response.json();
        if(result.status === 'success') {
          if(result.data) {
            setStudentsList(result.data);
            const savedPhone = localStorage.getItem('loggedInPhone');
            const savedUserStr = localStorage.getItem('loggedInUser');
            if (savedPhone && savedUserStr) {
        let savedUser: Student | null = null;
        try { savedUser = JSON.parse(savedUserStr); } catch(e) {}
        if (savedUser) {
          let liveStudents = result.data[savedPhone];
          if (liveStudents) {
            if (!Array.isArray(liveStudents)) liveStudents = [liveStudents];
            const liveSt = (liveStudents as Student[]).find(s => s.name === savedUser?.name);
                  if (liveSt && ((liveSt as any).isBlocked || liveSt.isPaid === false || (liveSt.missingMonths && liveSt.missingMonths.length > 0))) {
              localStorage.removeItem('loggedInUser');
              localStorage.removeItem('loggedInPhone');
              setStudentData(null);
              setStudentName('');
              setScreen('home');
            } else if (!liveSt) {
              // إذا كان المستخدم المحفوظ في الذاكرة لا ينتمي لقائمة طلاب هذه المرحلة (مثلاً أخ في مرحلة أخرى)،
              // يتم تسجيل خروجه إجبارياً لمنع تسجيل النتائج باسم خاطئ.
              localStorage.removeItem('loggedInUser');
              localStorage.removeItem('loggedInPhone');
              setStudentData(null);
              setStudentName('');
              setScreen('home');
            }
          }
              }
            }
          }
          if(result.fee) setPlatformFee(result.fee);
          if(result.announcement !== undefined) setAnnouncement(result.announcement); 
          if(result.graceDay !== undefined) setGraceDayInput(Number(result.graceDay) || 5);
          if(result.prepaidMonths !== undefined) setPrepaidMonthsInput(String(result.prepaidMonths || ''));
          if(result.prepaidStartDay !== undefined) setPrepaidStartDayInput(Number(result.prepaidStartDay) || 1);
          if(result.billingStartMonth !== undefined) setBillingStartMonthInput(String(result.billingStartMonth || ''));
          if(result.timerMode) { 
            setTimerMode(result.timerMode); 
            localStorage.setItem('timerMode', result.timerMode); 
          }
          if(result.timerUnitTarget) { 
            let parsed = [];
            try { parsed = JSON.parse(result.timerUnitTarget); if(!Array.isArray(parsed)) parsed = [result.timerUnitTarget]; } catch { parsed = [result.timerUnitTarget]; }
            setTimerUnitTargets(parsed); 
            localStorage.setItem('timerUnitTargets', JSON.stringify(parsed)); 
          }
          if(result.timerSecondsPerQ !== undefined) { 
            setTimerSecondsPerQ(Number(result.timerSecondsPerQ)); 
            localStorage.setItem('timerSecondsPerQ', result.timerSecondsPerQ.toString()); 
          }
          if(result.timerCalcType === 'question' || result.timerCalcType === 'exam') {
            setTimerCalcType(result.timerCalcType);
            localStorage.setItem('timerCalcType', result.timerCalcType);
          }
          if(result.timerExamMinutes !== undefined && Number(result.timerExamMinutes) > 0) {
            const mins = Number(result.timerExamMinutes);
            setTimerExamMinutes(mins);
            localStorage.setItem('timerExamMinutes', mins.toString());
          }
          if(result.showResetButton === 'show' || result.showResetButton === 'hide') {
            setShowResetButton(result.showResetButton);
            localStorage.setItem('showResetButton', result.showResetButton);
          }
          if(result.resetMistakesBehavior === 'bank_only' || result.resetMistakesBehavior === 'all' || result.resetMistakesBehavior === 'keep') {
            setResetMistakesBehavior(result.resetMistakesBehavior);
            localStorage.setItem('resetMistakesBehavior', result.resetMistakesBehavior);
          }
          if(result.showMapsBank === 'show' || result.showMapsBank === 'hide') {
            setShowMapsBank(result.showMapsBank);
            localStorage.setItem('showMapsBank', result.showMapsBank);
          }
          if(result.mapsBankUnlockMode === 'immediate' || result.mapsBankUnlockMode === 'after_lesson' || result.mapsBankUnlockMode === 'after_unit') {
            setMapsBankUnlockMode(result.mapsBankUnlockMode);
            localStorage.setItem('mapsBankUnlockMode', result.mapsBankUnlockMode);
          }
          if (result.termVersion) {
            checkAndSyncTermVersion(String(result.termVersion));
          }
        }
      } catch(e) {}
    };
    loadStudents();
  }, []);
  
  useEffect(() => {
    const savedUser = localStorage.getItem('loggedInUser');
    const savedPhone = localStorage.getItem('loggedInPhone');
    if (savedUser && savedPhone) {
      try {
        const st: Student | null = JSON.parse(savedUser);
        // Safety check to ensure the parsed user is not null before using it
        if (st) {
          setStudentData(st);
          setStudentName(st.name);
          setInputPhone(savedPhone);
          if (st.isPaid || !st.missingMonths || st.missingMonths.length === 0) {
            setScreen('returning_welcome');
          }
        }
      } catch(e) {}
      
      const saveQuestionsCache = (qData: any) => {
        try {
          if (qData && qData.status === 'success' && Array.isArray(qData.data)) {
            localStorage.setItem('cachedQuestionsBundle', JSON.stringify({
              data: qData.data,
              maps: Array.isArray(qData.maps) ? qData.maps : [],
              lessonOrders: qData.lessonOrders || {},
              savedAt: Date.now()
            }));
          }
        } catch {}
      };

      // عرض آخر نسخة محفوظة محلياً فوراً ثم تحديثها صامتاً في الخلفية
      try {
        const cachedRaw = localStorage.getItem('cachedQuestionsBundle');
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && Array.isArray(cached.data) && cached.data.length > 0) {
            syncLessonOrders(cached.lessonOrders);
            const instantData = buildCourseData(cached.data as FlatQuestionRow[]);
            setData(instantData);
            if (Array.isArray(cached.maps)) setMapsList(cached.maps as InteractiveMap[]);
          }
        }
      } catch {}

      // Pre-fetch questions data to ensure stats.total is populated and ready immediately
      const prefetchCourseData = async () => {
        try {
          const noCache = new Date().getTime();
          const qRes = await fetch(`${API_URL}?action=getQuestions&apiKey=${SECRET_API_KEY}&t=${noCache}`);
          const qData = await qRes.json();
          if (qData.status === 'success') {
            saveQuestionsCache(qData);
            syncLessonOrders(qData.lessonOrders);
            const builtData = buildCourseData(qData.data as FlatQuestionRow[]);
            
            let localCompleted: string[] = [];
            try { localCompleted = JSON.parse(localStorage.getItem('completedLessons') || '[]'); } catch {}
            builtData.forEach(u => {
              u.lessons.forEach(l => {
                if (localCompleted.includes(l.id)) l.completed = true;
              });
            });

            setData(builtData);
            setExpandedUnits([]);
            if (qData.maps) setMapsList(qData.maps as InteractiveMap[]);
          }
        } catch (e) {
          console.error("Course prefetch error:", e);
        }
      };
      prefetchCourseData();
    }
  }, []);

  useEffect(() => {
    setAnnouncementInput(announcement);
  }, [announcement]);
  
  const toggleUnit = (unitId: string) => setExpandedUnits(prev => prev.includes(unitId) ? prev.filter(id => id !== unitId) : [...prev, unitId]);
  
  const toggleFullscreen = () => { 
    if (!document.fullscreenElement) { 
      document.documentElement.requestFullscreen().catch(e => console.log(e)); 
      setIsFullscreen(true); 
    } else { 
      document.exitFullscreen(); 
      setIsFullscreen(false); 
    } 
  };
  
  const stats = useMemo(() => {
    let total = 0, completed = 0;
    data.forEach(unit => { 
      unit.lessons.forEach(l => { 
        total++; 
        if (l.completed) completed++; 
      }); 
    });
    return { 
      total, 
      completed, 
      remaining: total - completed, 
      progress: total ? Math.round((completed/total)*100) : 0 
    };
  }, [data]);
  
  useEffect(() => {
    if (stats.total > 0) {
      localStorage.setItem('userStats', JSON.stringify(stats));
    }
  }, [stats]);
  
  const persistQuestionsBundle = (qData: any) => {
    try {
      if (qData && qData.status === 'success' && Array.isArray(qData.data)) {
        localStorage.setItem('cachedQuestionsBundle', JSON.stringify({
          data: qData.data,
          maps: Array.isArray(qData.maps) ? qData.maps : [],
          lessonOrders: qData.lessonOrders || {},
          savedAt: Date.now()
        }));
      }
    } catch {}
  };

  const handleResume = async () => {
    setIsLoading(true);
    try {
      const noCache = new Date().getTime();
      const shouldSyncResults = Boolean(studentName && inputPhone);
      const [qData, resData] = await Promise.all([
        fetch(`${API_URL}?action=getQuestions&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()),
        shouldSyncResults
          ? fetch(`${API_URL}?action=getResults&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()).catch(() => null)
          : Promise.resolve(null)
      ]);
      if (qData.status === 'success') {
        persistQuestionsBundle(qData);
        syncLessonOrders(qData.lessonOrders);
        const builtData = buildCourseData(qData.data as FlatQuestionRow[]);
        
        // --- START: Force server sync on resume ---
        if (shouldSyncResults && resData) {
          try {
            if (resData.status === 'success') {
              const chronologicalData = [...resData.data].reverse() as TestResult[];
              const formattedPhone = formatPhoneStr(inputPhone);
              
              const myResults = chronologicalData.filter(r => {
                let correctName = r.name;
                const fPhone = formatPhoneStr(r.phone);
                if (fPhone !== formattedPhone) return false;

                const stRecord = studentsList[fPhone];
                if (stRecord) {
                  const stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
                  const matchedStudent = stArr.find(s => s.name.trim() === r.name.trim());
                  if (matchedStudent) correctName = matchedStudent.name;
                  else if (stArr.length === 1) correctName = stArr[0].name;
                }
                return correctName.trim() === studentName.trim();
              });

              const restoredScores: Record<string, number> = {};
              const completedIds: Set<string> = new Set();
              const currentValidLessons = builtData.flatMap(u => u.lessons.map(l => l.title));
              
              let fullResetHit = false;
              const resetLessonIds: Set<string> = new Set();
              
              myResults.forEach(r => {
                if (isAmbiguousOldQuiz(r.quiz)) return;
                if (fullResetHit) return;
                
                if (r.quiz.includes('تصفير') || String(r.score).includes('تصفير')) {
                  if (r.quiz.includes('تصفير الوحدة')) {
                    const unitTitleToReset = r.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                    const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                    if (unitToReset) unitToReset.lessons.forEach(l => resetLessonIds.add(l.id));
                  } else {
                    fullResetHit = true;
                  }
                  return;
                }
                const scoreNum = normalizeScore(r.score);
                let foundLessonId = '', totalQs = 0;
                const mappedTitle = matchQuizToCurrent(r.quiz, currentValidLessons);
                for (const u of builtData) { const l = u.lessons.find(ls => ls.title === (mappedTitle || r.quiz)); if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; } }
                if (foundLessonId && !resetLessonIds.has(foundLessonId) && restoredScores[foundLessonId] === undefined) { restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs); completedIds.add(foundLessonId); }
              });

              // دمج الدرجات التي لم ترفع للسيرفر بعد (أوفلاين)
              const offlineResults = JSON.parse(localStorage.getItem('offlineResults') || '[]');
              [...offlineResults].reverse().forEach((offlineRes: any) => {
                  if (isAmbiguousOldQuiz(offlineRes.quiz)) return;
                  if (fullResetHit) return;
                  
                  if (offlineRes.quiz.includes('تصفير') || String(offlineRes.score).includes('تصفير')) {
                    if (offlineRes.quiz.includes('تصفير الوحدة')) {
                      const unitTitleToReset = offlineRes.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                      const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                      if (unitToReset) {
                        unitToReset.lessons.forEach(l => resetLessonIds.add(l.id));
                      }
                    } else {
                      fullResetHit = true;
                    }
                    return;
                  }

                  const mappedTitle = matchQuizToCurrent(offlineRes.quiz, currentValidLessons);
                  let foundLessonId = '', totalQs = 0;
                  for (const u of builtData) {
                    const l = u.lessons.find(ls => ls.title === (mappedTitle || offlineRes.quiz));
                    if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; }
                  }
                  if (foundLessonId && !resetLessonIds.has(foundLessonId) && restoredScores[foundLessonId] === undefined) {
                    const scoreNum = normalizeScore(offlineRes.score);
                    restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs);
                    completedIds.add(foundLessonId);
                  }
              });

              localStorage.setItem('lessonScores', JSON.stringify(restoredScores));
              localStorage.setItem('completedLessons', JSON.stringify(Array.from(completedIds)));
              setLessonScores(restoredScores);
            }
          } catch(e) { console.error(e); }
        }
        // --- END: Force server sync on resume ---
        
        const localCompleted = JSON.parse(localStorage.getItem('completedLessons') || '[]');
        builtData.forEach(u => {
          u.lessons.forEach(l => {
            if (localCompleted.includes(l.id)) l.completed = true;
          });
        });

        setData(builtData);
        setExpandedUnits([]);
        if (qData.maps) setMapsList(qData.maps as InteractiveMap[]); else setMapsList([]); 
        const session = localStorage.getItem('savedSession');
        if (session) {
          let parsedSession: any = null;
          try { parsedSession = JSON.parse(session); } catch(e) {}
          if (parsedSession) {
            let foundLesson: Lesson | null = null;
            for (const u of builtData) {
              const l = u.lessons.find(ls => ls.id === parsedSession.lessonId);
              if (l) { foundLesson = l; break; }
            }
            if (foundLesson) {
              const latestImagesByHash = new Map<string, string>();
              foundLesson.questions.forEach(lq => {
                if (lq.image) latestImagesByHash.set(simpleHash(lq.q), lq.image);
              });
              const mergedQuestions = (parsedSession.questions || foundLesson.questions).map((pq: Question) => {
                const freshImg = latestImagesByHash.get(simpleHash(pq.q));
                return freshImg ? { ...pq, image: freshImg } : pq;
              });
              const restoredLesson = { 
                ...foundLesson, 
                questions: mergedQuestions 
              };
              setActiveLesson(restoredLesson); 
              setUserAnswers(parsedSession.answers || []); 
              setCurrentQIndex(parsedSession.currentIndex || 0); 
              setTimeLeft(parsedSession.timeLeft !== undefined ? parsedSession.timeLeft : null);
              setSkippedQuestions(parsedSession.skippedQuestions || []);
              setScreen('quiz');
            } else {
              setScreen('index');
            }
          } else {
            setScreen('index');
          }
        } else {
          setScreen('index');
        }
      } else { 
        setLoginError("فشل تحميل الأسئلة من السيرفر."); 
        setScreen('home'); 
      }
    } catch(e) { 
      setLoginError("حدث خطأ أثناء جلب الأسئلة."); 
      setScreen('home'); 
    }
    setIsLoading(false);
  };
  
  const handleStartFresh = async () => {
    setIsLoading(true);
    try {
      const noCache = new Date().getTime();
      const shouldSyncResults = Boolean(studentName && inputPhone);
      const [qData, resData] = await Promise.all([
        fetch(`${API_URL}?action=getQuestions&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()),
        shouldSyncResults
          ? fetch(`${API_URL}?action=getResults&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()).catch(() => null)
          : Promise.resolve(null)
      ]);
      if (qData.status === 'success') {
        persistQuestionsBundle(qData);
        syncLessonOrders(qData.lessonOrders);
        const builtData = buildCourseData(qData.data as FlatQuestionRow[]);

        // --- START: Force server sync on start fresh ---
        if (shouldSyncResults && resData) {
          try {
            if (resData.status === 'success') {
              const chronologicalData = [...resData.data].reverse() as TestResult[];
              const formattedPhone = formatPhoneStr(inputPhone);
              
              const myResults = chronologicalData.filter(r => {
                let correctName = r.name;
                const fPhone = formatPhoneStr(r.phone);
                if (fPhone !== formattedPhone) return false;

                const stRecord = studentsList[fPhone];
                if (stRecord) {
                  const stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
                  const matchedStudent = stArr.find(s => s.name.trim() === r.name.trim());
                  if (matchedStudent) correctName = matchedStudent.name;
                  else if (stArr.length === 1) correctName = stArr[0].name;
                }
                return correctName.trim() === studentName.trim();
              });

              const restoredScores: Record<string, number> = {};
              const completedIds: Set<string> = new Set();
              const currentValidLessons = builtData.flatMap(u => u.lessons.map(l => l.title));
              
              let fullResetHit = false;
              const resetLessonIds: Set<string> = new Set();
              
              myResults.forEach(r => {
                if (isAmbiguousOldQuiz(r.quiz)) return;
                if (fullResetHit) return;
                
                if (r.quiz.includes('تصفير') || String(r.score).includes('تصفير')) {
                  if (r.quiz.includes('تصفير الوحدة')) {
                    const unitTitleToReset = r.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                    const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                    if (unitToReset) unitToReset.lessons.forEach(l => resetLessonIds.add(l.id));
                  } else {
                    fullResetHit = true;
                  }
                  return;
                }
                const scoreNum = normalizeScore(r.score);
                let foundLessonId = '', totalQs = 0;
                const mappedTitle = matchQuizToCurrent(r.quiz, currentValidLessons);
                for (const u of builtData) { const l = u.lessons.find(ls => ls.title === (mappedTitle || r.quiz)); if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; } }
                if (foundLessonId && !resetLessonIds.has(foundLessonId) && restoredScores[foundLessonId] === undefined) { restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs); completedIds.add(foundLessonId); }
              });
              
              // دمج الدرجات التي لم ترفع للسيرفر بعد (أوفلاين)
              const offlineResults = JSON.parse(localStorage.getItem('offlineResults') || '[]');
              [...offlineResults].reverse().forEach((offlineRes: any) => {
                  if (isAmbiguousOldQuiz(offlineRes.quiz)) return;
                  if (fullResetHit) return;
                  
                  if (offlineRes.quiz.includes('تصفير') || String(offlineRes.score).includes('تصفير')) {
                    if (offlineRes.quiz.includes('تصفير الوحدة')) {
                      const unitTitleToReset = offlineRes.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                      const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                      if (unitToReset) {
                        unitToReset.lessons.forEach(l => resetLessonIds.add(l.id));
                      }
                    } else {
                      fullResetHit = true;
                    }
                    return;
                  }

                  const mappedTitle = matchQuizToCurrent(offlineRes.quiz, currentValidLessons);
                  let foundLessonId = '', totalQs = 0;
                  for (const u of builtData) {
                    const l = u.lessons.find(ls => ls.title === (mappedTitle || offlineRes.quiz));
                    if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; }
                  }
                  if (foundLessonId && !resetLessonIds.has(foundLessonId) && restoredScores[foundLessonId] === undefined) {
                    const scoreNum = normalizeScore(offlineRes.score);
                    restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs);
                    completedIds.add(foundLessonId);
                  }
              });

              localStorage.setItem('lessonScores', JSON.stringify(restoredScores));
              localStorage.setItem('completedLessons', JSON.stringify(Array.from(completedIds)));
              setLessonScores(restoredScores);
            }
          } catch(e) { console.error(e); }
        }
        // --- END: Force server sync on start fresh ---
        
        const localCompleted = JSON.parse(localStorage.getItem('completedLessons') || '[]');
        builtData.forEach(u => {
          u.lessons.forEach(l => {
            if (localCompleted.includes(l.id)) l.completed = true;
          });
        });

        setData(builtData);
        setExpandedUnits([]);
        if (qData.maps) setMapsList(qData.maps as InteractiveMap[]); else setMapsList([]); 
        setScreen('index');
      } else { 
        setLoginError("فشل تحميل الأسئلة من السيرفر."); 
        setScreen('home'); 
      }
    } catch(e) { 
      setLoginError("حدث خطأ أثناء جلب الأسئلة."); 
      setScreen('home'); 
    }
    setIsLoading(false);
  };
  
  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const noCache = new Date().getTime();
      const shouldSyncResults = Boolean(studentName && inputPhone);
      const [qData, sData, resData] = await Promise.all([
        fetch(`${API_URL}?action=getQuestions&apiKey=${SECRET_API_KEY}&force=1&t=${noCache}`).then(r => r.json()),
        fetch(`${API_URL}?action=getAllStudents&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()).catch(() => ({ status: 'error' })),
        shouldSyncResults
          ? fetch(`${API_URL}?action=getResults&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()).catch(() => null)
          : Promise.resolve(null)
      ]);
      
      if (qData.status === 'success') {
        persistQuestionsBundle(qData);
        syncLessonOrders(qData.lessonOrders);
        const builtData = buildCourseData(qData.data as FlatQuestionRow[]);
        
        // --- مزامنة ومطابقة النتائج مع جوجل شيتس لحل مشكلة اختلاف رقم المنجز ---
        if (shouldSyncResults && resData) {
          try {
            if (resData.status === 'success') {
              const chronologicalData = [...resData.data].reverse() as TestResult[];
              const formattedPhone = formatPhoneStr(inputPhone);
              
              let currentStudentsList = studentsList;
              if (sData && sData.status === 'success' && sData.data) {
                currentStudentsList = sData.data;
              }

              const myResults = chronologicalData.filter(r => {
                let correctName = r.name;
                const fPhone = formatPhoneStr(r.phone);
                if (fPhone !== formattedPhone) return false;

                const stRecord = currentStudentsList[fPhone];
                if (stRecord) {
                  const stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
                  const matchedStudent = stArr.find(s => s.name.trim() === r.name.trim());
                  if (matchedStudent) {
                    correctName = matchedStudent.name;
                  } else if (stArr.length === 1) {
                    correctName = stArr[0].name;
                  }
                }
                return correctName.trim() === studentName.trim();
              });

              const restoredScores: Record<string, number> = {};
              const completedIds: Set<string> = new Set();
              const currentValidLessons = builtData.flatMap(u => u.lessons.map(l => l.title));
              
              myResults.forEach(r => {
                if (isAmbiguousOldQuiz(r.quiz)) return;
                
                if (r.quiz.includes('تصفير') || String(r.score).includes('تصفير')) {
                  if (r.quiz.includes('تصفير الوحدة')) {
                    const unitTitleToReset = r.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                    const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                    if (unitToReset) {
                      unitToReset.lessons.forEach(l => {
                        delete restoredScores[l.id];
                        completedIds.delete(l.id);
                      });
                    }
                  } else {
                    for (const key in restoredScores) delete restoredScores[key];
                    completedIds.clear();
                  }
                  return;
                }
                
                const scoreNum = normalizeScore(r.score);
                let foundLessonId = '';
                let totalQs = 0;
                
                const mappedTitle = matchQuizToCurrent(r.quiz, currentValidLessons);
                for (const u of builtData) {
                  const l = u.lessons.find(ls => ls.title === (mappedTitle || r.quiz));
                  if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; }
                }
                
                if (foundLessonId && restoredScores[foundLessonId] === undefined) {
                  restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs);
                  completedIds.add(foundLessonId);
                }
              });
              
              // دمج الدرجات التي لم ترفع للسيرفر بعد (أوفلاين)
              const offlineResults = JSON.parse(localStorage.getItem('offlineResults') || '[]');
              [...offlineResults].reverse().forEach((offlineRes: any) => {
                  if (isAmbiguousOldQuiz(offlineRes.quiz)) return;
                  
                  if (offlineRes.quiz.includes('تصفير') || String(offlineRes.score).includes('تصفير')) {
                    if (offlineRes.quiz.includes('تصفير الوحدة')) {
                      const unitTitleToReset = offlineRes.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                      const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                      if (unitToReset) {
                        unitToReset.lessons.forEach(l => {
                          delete restoredScores[l.id];
                          completedIds.delete(l.id);
                        });
                      }
                    } else {
                      for (const key in restoredScores) delete restoredScores[key];
                      completedIds.clear();
                    }
                    return;
                  }

                  const mappedTitle = matchQuizToCurrent(offlineRes.quiz, currentValidLessons);
                  let foundLessonId = '', totalQs = 0;
                  for (const u of builtData) {
                    const l = u.lessons.find(ls => ls.title === (mappedTitle || offlineRes.quiz));
                    if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; }
                  }
                  if (foundLessonId && restoredScores[foundLessonId] === undefined) {
                    const scoreNum = normalizeScore(offlineRes.score);
                    restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs);
                    completedIds.add(foundLessonId);
                  }
              });
              
              const finalScores = restoredScores;
              const finalCompleted = Array.from(completedIds);
              
              localStorage.setItem('lessonScores', JSON.stringify(finalScores));
              localStorage.setItem('completedLessons', JSON.stringify(finalCompleted));
              setLessonScores(finalScores);
            }
          } catch(e) { console.error(e); }
        }
        
        const localCompleted = JSON.parse(localStorage.getItem('completedLessons') || '[]');
        builtData.forEach(u => {
          u.lessons.forEach(l => {
            if (localCompleted.includes(l.id)) l.completed = true;
          });
        });
        // --- نهاية المزامنة ---

        setData(builtData);
        setExpandedUnits([]);
        if (qData.maps) setMapsList(qData.maps as InteractiveMap[]); else setMapsList([]); 
        if (sData.status === 'success') {
          if (sData.announcement !== undefined) setAnnouncement(sData.announcement);
          if (sData.fee) setPlatformFee(sData.fee);
          if (sData.graceDay !== undefined) setGraceDayInput(Number(sData.graceDay) || 5);
          if (sData.prepaidMonths !== undefined) setPrepaidMonthsInput(String(sData.prepaidMonths || ''));
          if (sData.prepaidStartDay !== undefined) setPrepaidStartDayInput(Number(sData.prepaidStartDay) || 1);
          if (sData.billingStartMonth !== undefined) setBillingStartMonthInput(String(sData.billingStartMonth || ''));
          if (sData.data) setStudentsList(sData.data);
          if(sData.timerMode) { 
            setTimerMode(sData.timerMode); 
            localStorage.setItem('timerMode', sData.timerMode); 
          }
          if(sData.timerUnitTarget) { 
            let parsed = [];
            try { parsed = JSON.parse(sData.timerUnitTarget); if(!Array.isArray(parsed)) parsed = [sData.timerUnitTarget]; } catch { parsed = [sData.timerUnitTarget]; }
            setTimerUnitTargets(parsed); 
            localStorage.setItem('timerUnitTargets', JSON.stringify(parsed)); 
          }
          if(sData.timerSecondsPerQ !== undefined) { 
            setTimerSecondsPerQ(Number(sData.timerSecondsPerQ)); 
            localStorage.setItem('timerSecondsPerQ', sData.timerSecondsPerQ.toString()); 
          }
          if(sData.timerCalcType === 'question' || sData.timerCalcType === 'exam') {
            setTimerCalcType(sData.timerCalcType);
            localStorage.setItem('timerCalcType', sData.timerCalcType);
          }
          if(sData.timerExamMinutes !== undefined && Number(sData.timerExamMinutes) > 0) {
            const mins = Number(sData.timerExamMinutes);
            setTimerExamMinutes(mins);
            localStorage.setItem('timerExamMinutes', mins.toString());
          }
          if(sData.showResetButton === 'show' || sData.showResetButton === 'hide') {
            setShowResetButton(sData.showResetButton);
            localStorage.setItem('showResetButton', sData.showResetButton);
          }
          if(sData.resetMistakesBehavior === 'bank_only' || sData.resetMistakesBehavior === 'all' || sData.resetMistakesBehavior === 'keep') {
            setResetMistakesBehavior(sData.resetMistakesBehavior);
            localStorage.setItem('resetMistakesBehavior', sData.resetMistakesBehavior);
          }
          if(sData.showMapsBank === 'show' || sData.showMapsBank === 'hide') {
            setShowMapsBank(sData.showMapsBank);
            localStorage.setItem('showMapsBank', sData.showMapsBank);
          }
          if(sData.mapsBankUnlockMode === 'immediate' || sData.mapsBankUnlockMode === 'after_lesson' || sData.mapsBankUnlockMode === 'after_unit') {
            setMapsBankUnlockMode(sData.mapsBankUnlockMode);
            localStorage.setItem('mapsBankUnlockMode', sData.mapsBankUnlockMode);
          }
          if (sData.termVersion) {
            checkAndSyncTermVersion(String(sData.termVersion));
          }
        }
        showAlert('تم تحديث المحتوى والإشعارات بنجاح! 🚀');
      } else {
        showAlert("فشل التحديث من السيرفر.");
      }
    } catch(e) {
      showAlert("حدث خطأ أثناء جلب التحديثات.");
    }
    setIsLoading(false);
  };
  
  const handleLogout = () => {
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('loggedInPhone');
    setStudentData(null);
    setStudentName('');
    setInputPhone('');
    setInputPassword('');
    setShowPasswordInput(false);
    setInputStudentCode('');
    setShowStudentCodeInput(false);
    setScreen('home');
  };
  
  const executeFullReset = () => {
    const completedLessonNames: string[] = [];
    data.forEach(u => u.lessons.forEach(l => { if (l.completed) completedLessonNames.push(l.title); }));

    if (completedLessonNames.length > 0) {
      saveResultToDB({
        quizName: `تصفير 🗑️: ${completedLessonNames.join(' ، ')}`,
        score: 'تصفير 🔄'
      });
    }

    localStorage.removeItem('completedLessons');
    localStorage.removeItem('userStats');
    localStorage.removeItem('savedSession');
    localStorage.removeItem('lessonScores');
    localStorage.removeItem('userStreak');
    localStorage.removeItem('userBadges');
    setStreak({ count: 0, lastDate: '' });
    setBadges([]);
    setLessonScores({});
    if (resetMistakesBehavior === 'bank_only' || resetMistakesBehavior === 'all') {
      localStorage.removeItem('mistakesBank');
      setMistakesBank([]);
      setShowMistakesBankDropdown(false);
    }
    if (resetMistakesBehavior === 'all') {
      localStorage.removeItem('mistakesNotebookHistory');
      setMistakesNotebookHistory([]);
    }
    const resetData = data.map(unit => ({ ...unit, lessons: unit.lessons.map(l => ({ ...l, completed: false })) }));
    setData(resetData);
    setActiveFilter('all');
    setResetConfirmState(null);
    showAlert('تم تصفير جميع البيانات والإجابات بنجاح. يمكنك الآن البدء من جديد.');
  };

  const executeUnitReset = (unitId: string) => {
    const unitToReset = data.find(u => u.id === unitId);
    if (!unitToReset) {
      setResetConfirmState(null);
      return;
    }

    const lessonIdsToReset = unitToReset.lessons.map(l => l.id);
    const lessonQuestionsToReset = unitToReset.lessons.flatMap(l => l.questions.map(q => simpleHash(q.q)));

    saveResultToDB({
      quizName: `تصفير الوحدة 🔄: ${unitToReset.title}`,
      score: 'تصفير 🔄'
    });

    setLessonScores(prev => {
      const newScores = { ...prev };
      lessonIdsToReset.forEach(id => { delete newScores[id]; });
      localStorage.setItem('lessonScores', JSON.stringify(newScores));
      return newScores;
    });

    try {
      const savedCompleted = JSON.parse(localStorage.getItem('completedLessons') || '[]');
      const newCompleted = Array.isArray(savedCompleted)
        ? savedCompleted.filter((id: string) => !lessonIdsToReset.includes(id))
        : [];
      localStorage.setItem('completedLessons', JSON.stringify(newCompleted));
    } catch {
      localStorage.setItem('completedLessons', '[]');
    }

    setData(prevData => prevData.map(unit => {
      if (unit.id === unitId) {
        return { ...unit, lessons: unit.lessons.map(l => ({ ...l, completed: false })) };
      }
      return unit;
    }));

    if (resetMistakesBehavior === 'bank_only' || resetMistakesBehavior === 'all') {
      setMistakesBank(prev => {
        const newBank = prev.filter(q => !lessonQuestionsToReset.includes(simpleHash(q.q)));
        localStorage.setItem('mistakesBank', JSON.stringify(newBank));
        return newBank;
      });
    }
    if (resetMistakesBehavior === 'all') {
      setMistakesNotebookHistory(prev => {
        const newHistory = prev.filter(q => !lessonQuestionsToReset.includes(simpleHash(q.q)));
        localStorage.setItem('mistakesNotebookHistory', JSON.stringify(newHistory));
        return newHistory;
      });
    }

    const session = localStorage.getItem('savedSession');
    if (session) {
      try {
        const parsed = JSON.parse(session);
        if (lessonIdsToReset.includes(parsed.lessonId)) localStorage.removeItem('savedSession');
      } catch {
        localStorage.removeItem('savedSession');
      }
    }

    setResetConfirmState(null);
    showAlert(`تم تصفير وحدة "${unitToReset.title}" بنجاح. يمكنك الآن البدء من جديد.`);
  };

  const handleResetUnit = (unitId: string) => {
    const unitToReset = data.find(u => u.id === unitId);
    if (!unitToReset) return;
    setResetConfirmState({ step: 1, type: 'unit', unitId, unitTitle: unitToReset.title });
  };

  const handleLogin = async () => {
    setLoginError(''); 
    const formattedPhone = formatPhoneStr(inputPhone);
    if (!formattedPhone || formattedPhone.length < 10) { 
      setLoginError('يرجى إدخال رقم هاتف صحيح.'); 
      return; 
    }
    setIsLoading(true);
    
    const loadQuestionsAndNavigate = async (targetScreen: string, stPhone: string, stName: string, knownStudentsArr?: Student[]) => {
      let showedCachedInstantly = false;
      try {
        const noCache = new Date().getTime();
        const shouldSyncResults = targetScreen === 'index';
        if (shouldSyncResults) {
          try {
            const cachedRaw = localStorage.getItem('cachedQuestionsBundle');
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw);
              if (cached && Array.isArray(cached.data) && cached.data.length > 0) {
                syncLessonOrders(cached.lessonOrders);
                setData(buildCourseData(cached.data as FlatQuestionRow[]));
                if (Array.isArray(cached.maps)) setMapsList(cached.maps as InteractiveMap[]);
                setScreen('index');
                setIsLoading(false);
                showedCachedInstantly = true;
              }
            }
          } catch {}
        }

        const [qData, resData] = await Promise.all([
          fetch(`${API_URL}?action=getQuestions&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()),
          shouldSyncResults
            ? fetch(`${API_URL}?action=getResults&apiKey=${SECRET_API_KEY}&t=${noCache}`).then(r => r.json()).catch(() => null)
            : Promise.resolve(null)
        ]);
        if (qData.status === 'success') {
          persistQuestionsBundle(qData);
          syncLessonOrders(qData.lessonOrders);
          const builtData = buildCourseData(qData.data as FlatQuestionRow[]);
          
          if (shouldSyncResults && resData) {
            try {
              if (resData.status === 'success') {
                const chronologicalData = [...resData.data].reverse() as TestResult[];
                
                const myResults = chronologicalData.filter(r => {
                  let correctName = r.name;
                  const fPhone = formatPhoneStr(r.phone);
                  if (fPhone !== stPhone) return false;

                  let stArr = knownStudentsArr;
                  if (!stArr) {
                    const stRecord = studentsList[fPhone];
                    if (stRecord) stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
                  }

                  if (stArr) {
                    const matchedStudent = stArr.find(s => s.name.trim() === r.name.trim());
                    if (matchedStudent) {
                      correctName = matchedStudent.name;
                    } else if (stArr.length === 1) {
                      correctName = stArr[0].name;
                    }
                  }
                  return correctName.trim() === stName.trim();
                });

                if (myResults.length > 0) {
                  const restoredScores: Record<string, number> = {};
                  const completedIds: Set<string> = new Set();
                  const currentValidLessons = builtData.flatMap(u => u.lessons.map(l => l.title));
                  
                  let fullResetHit = false;
                  const resetLessonIds: Set<string> = new Set();
                  
                  myResults.forEach(r => {
                    if (isAmbiguousOldQuiz(r.quiz)) return;
                    if (fullResetHit) return;
                    
                    if (r.quiz.includes('تصفير') || String(r.score).includes('تصفير')) {
                      if (r.quiz.includes('تصفير الوحدة')) {
                        const unitTitleToReset = r.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                        const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                        if (unitToReset) {
                          unitToReset.lessons.forEach(l => resetLessonIds.add(l.id));
                        }
                      } else {
                        fullResetHit = true;
                      }
                      return;
                    }
                    
                    const scoreNum = normalizeScore(r.score);
                    let foundLessonId = '';
                    let totalQs = 0;
                    
                    const mappedTitle = matchQuizToCurrent(r.quiz, currentValidLessons);
                    
                    for (const u of builtData) {
                      const l = u.lessons.find(ls => ls.title === (mappedTitle || r.quiz));
                      if (l) {
                        foundLessonId = l.id;
                        totalQs = l.questions.length;
                        break;
                      }
                    }
                    
                    if (foundLessonId && !resetLessonIds.has(foundLessonId) && restoredScores[foundLessonId] === undefined) {
                      const correctCount = Math.round((scoreNum / 100) * totalQs);
                      restoredScores[foundLessonId] = correctCount;
                      completedIds.add(foundLessonId);
                    }
                  });
                  
                  const offlineResults = JSON.parse(localStorage.getItem('offlineResults') || '[]');
                  [...offlineResults].reverse().forEach((offlineRes: any) => {
                      if (isAmbiguousOldQuiz(offlineRes.quiz)) return;
                      if (fullResetHit) return;
                      
                      if (offlineRes.quiz.includes('تصفير') || String(offlineRes.score).includes('تصفير')) {
                        if (offlineRes.quiz.includes('تصفير الوحدة')) {
                          const unitTitleToReset = offlineRes.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                          const unitToReset = builtData.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                          if (unitToReset) {
                            unitToReset.lessons.forEach(l => resetLessonIds.add(l.id));
                          }
                        } else {
                          fullResetHit = true;
                        }
                        return;
                      }

                      const mappedTitle = matchQuizToCurrent(offlineRes.quiz, currentValidLessons);
                      let foundLessonId = '', totalQs = 0;
                      for (const u of builtData) {
                        const l = u.lessons.find(ls => ls.title === (mappedTitle || offlineRes.quiz));
                        if (l) { foundLessonId = l.id; totalQs = l.questions.length; break; }
                      }
                      if (foundLessonId && !resetLessonIds.has(foundLessonId) && restoredScores[foundLessonId] === undefined) {
                        const scoreNum = normalizeScore(offlineRes.score);
                        restoredScores[foundLessonId] = Math.round((scoreNum / 100) * totalQs);
                        completedIds.add(foundLessonId);
                      }
                  });

                  const finalScores = restoredScores;
                  const finalCompleted = Array.from(completedIds);
                  
                  localStorage.setItem('lessonScores', JSON.stringify(finalScores));
                  localStorage.setItem('completedLessons', JSON.stringify(finalCompleted));
                  setLessonScores(finalScores);
                }
              }
            } catch(e) {
               console.error("Restore failed", e);
            }
          }

          const localCompleted = JSON.parse(localStorage.getItem('completedLessons') || '[]');
          builtData.forEach(u => {
            u.lessons.forEach(l => {
              if (localCompleted.includes(l.id)) l.completed = true;
            });
          });
          
          setData(builtData);
          if (!showedCachedInstantly) {
            setExpandedUnits([]);
            setScreen(targetScreen);
          }
          if (qData.maps) setMapsList(qData.maps as InteractiveMap[]); else setMapsList([]); 
        } else if (!showedCachedInstantly) {
          setLoginError("فشل تحميل الأسئلة من السيرفر.");
        }
      } catch(e) { 
        if (!showedCachedInstantly) {
          setLoginError("حدث خطأ أثناء جلب الأسئلة."); 
        }
      }
    };
    
    if (BASE_STUDENTS[formattedPhone]) {
      if (!showPasswordInput) { 
        setShowPasswordInput(true); 
        setIsLoading(false); 
        return; 
      }
      const user = BASE_STUDENTS[formattedPhone];
      const inputHash = simpleHash(inputPassword);
      if (inputHash === user.passHash) {
        setStudentName(user.name);
        if (user.role === 'admin') { 
          fetchAdminData(); 
          await loadQuestionsAndNavigate('admin', formattedPhone, user.name); 
        } else if (user.role === 'secretary') { 
          await loadQuestionsAndNavigate('index', formattedPhone, user.name); 
        }
        setShowPasswordInput(false); 
        setInputPassword('');
      } else {
        setLoginError("الرقم السري خاطئ.");
      }
      setIsLoading(false); 
      return;
    }
    
    let localStudents = studentsList[formattedPhone];
    if (localStudents) {
      if (!Array.isArray(localStudents)) localStudents = [localStudents];
      const studentsArr = localStudents as Student[];
      if (studentsArr.length > 1 && !selectedTwin) { 
        setLoginError('اختر اسمك من القائمة أولاً.'); 
        setIsLoading(false); 
        return; 
      }
      const st = selectedTwin || studentsArr[0];
      
      if ((st as any).isBlocked) {
        setLoginError('تم حظر هذا الحساب، برجاء التواصل مع الإدارة على الرقم: 01228466613');
        setIsLoading(false);
        return;
      }

      if (st.isPaid === false || (st.missingMonths && st.missingMonths.length > 0)) {
        setStudentData(st); 
        setShowUnpaidModal(true); 
        setIsLoading(false); 
        return;
      }

      if (!showStudentCodeInput) {
        setStudentName(st.name);
        setStudentData(st);
        setShowStudentCodeInput(true);
        setIsLoading(false);
        return;
      }

      const trimmedCode = inputStudentCode.trim();
      if (!trimmedCode) {
        setLoginError('يرجى إدخال كود الطالب أولاً.');
        setIsLoading(false);
        return;
      }

      try {
        const verifyRes = await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'verifyStudentCode',
            phone: formattedPhone,
            name: st.name,
            code: trimmedCode,
            apiKey: SECRET_API_KEY
          })
        });
        const verifyData = await verifyRes.json();
        if (verifyData.status !== 'success') {
          setLoginError(verifyData.message || 'كود الطالب غير صحيح.');
          setIsLoading(false);
          return;
        }
      } catch (e) {
        setLoginError('حدث خطأ أثناء التحقق من الكود، يرجى المحاولة مرة أخرى.');
        setIsLoading(false);
        return;
      }
      
      setStudentName(st.name); 
      setStudentData(st);
      
      const fingerprint = generateDeviceFingerprint();
      try {
        const fpRes = await fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'saveDeviceFingerprint', 
            phone: `${formattedPhone}_${st.name}`, 
            fingerprint: fingerprint, 
            apiKey: SECRET_API_KEY 
          }) 
        });
        const fpData = await fpRes.json();
        if (fpData.status === 'blocked') { 
          setLoginError('لا يمكن فتح التطبيق! لقد سبق واستخدم هذا الحساب في متصفح أو جهاز آخر. برجاء التواصل مع الإدارة لفك الارتباط.'); 
          setIsLoading(false); 
          return; 
        }
      } catch(e) {}
      
      localStorage.setItem('loggedInUser', JSON.stringify(st));
      localStorage.setItem('loggedInPhone', formattedPhone);
      setShowStudentCodeInput(false);
      setInputStudentCode('');
      await loadQuestionsAndNavigate('index', formattedPhone, st.name, studentsArr);
      setIsLoading(false); 
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}?action=login&phone=${formattedPhone}&apiKey=${SECRET_API_KEY}`);
      const result = await response.json();
      if (result.status === 'success') {
        const fetchedStudents: Student[] = Array.isArray(result.student) ? result.student : [result.student];
        if (fetchedStudents.length > 1 && !selectedTwin) {
          setStudentsList(prev => ({...prev, [formattedPhone]: fetchedStudents}));
          setLoginError('الرجاء اختيار اسمك أولاً.'); 
          setIsLoading(false); 
          return;
        }
        const st = selectedTwin || fetchedStudents[0];
        
        if ((st as any).isBlocked) {
          setLoginError('تم حظر هذا الحساب، برجاء التواصل مع الإدارة على الرقم: 01228466613');
          setIsLoading(false);
          return;
        }

        if (st.isPaid === false || (st.missingMonths && st.missingMonths.length > 0)) {
          setStudentData(st); 
          setShowUnpaidModal(true); 
          setIsLoading(false); 
          return;
        }

        if (!showStudentCodeInput) {
          setStudentsList(prev => ({ ...prev, [formattedPhone]: fetchedStudents }));
          setStudentName(st.name);
          setStudentData(st);
          setShowStudentCodeInput(true);
          setIsLoading(false);
          return;
        }

        const trimmedDirectCode = inputStudentCode.trim();
        if (!trimmedDirectCode) {
          setLoginError('يرجى إدخال كود الطالب أولاً.');
          setIsLoading(false);
          return;
        }

        const verifyDirectRes = await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'verifyStudentCode',
            phone: formattedPhone,
            name: st.name,
            code: trimmedDirectCode,
            apiKey: SECRET_API_KEY
          })
        });
        const verifyDirectData = await verifyDirectRes.json();
        if (verifyDirectData.status !== 'success') {
          setLoginError(verifyDirectData.message || 'كود الطالب غير صحيح.');
          setIsLoading(false);
          return;
        }
        
        setStudentName(st.name); 
        setStudentData(st);
        
        const fingerprint = generateDeviceFingerprint();
        const fpRes = await fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'saveDeviceFingerprint', 
            phone: `${formattedPhone}_${st.name}`, 
            fingerprint: fingerprint, 
            apiKey: SECRET_API_KEY 
          }) 
        });
        const fpData = await fpRes.json();
        if (fpData.status === 'blocked') { 
          setLoginError('لا يمكن فتح التطبيق! لقد سبق واستخدم هذا الحساب في متصفح آخر.'); 
          setIsLoading(false); 
          return; 
        }
        
        localStorage.setItem('loggedInUser', JSON.stringify(st));
        localStorage.setItem('loggedInPhone', formattedPhone);
        setShowStudentCodeInput(false);
        setInputStudentCode('');
        await loadQuestionsAndNavigate('index', formattedPhone, st.name, fetchedStudents);
      } else if (result.status === 'unregistered' || result.message === 'الرقم غير مسجل لدينا.') {
        const reqRes = await fetch(`${API_URL}?action=getPendingRequests&apiKey=${SECRET_API_KEY}`); 
        const reqData = await reqRes.json();
        if (reqData.status === 'success' && reqData.data && (reqData.data as PendingRequest[]).some(r => formatPhoneStr(r.phone) === formattedPhone)) {
          setLoginError('طلبك قيد مراجعة الإدارة.');
        } else {
          setShowWelcomeSubscribeModal(true);
        }
      } else {
        setLoginError(result.message || 'حدث خطأ.');
      }
    } catch (error) { 
      setLoginError('خطأ في الاتصال بالإنترنت.'); 
    }
    setIsLoading(false);
  };

  const handleOpenLeaderboard = async () => {
    setShowLeaderboard(true);
    setIsLoadingLeaderboard(true);
    try {
      const noCache = new Date().getTime();
      const res = await fetch(`${API_URL}?action=getResults&apiKey=${SECRET_API_KEY}&t=${noCache}`);
      const resData = await res.json();
      if (resData.status === 'success') {
        const grouped: Record<string, { quizzes: Record<string, number>, latestTestOriginalIndex: number }> = {};
        const currentValidLessons = data.flatMap(u => u.lessons.map(l => l.title));
        
        // إعداد قاموس لعدد أسئلة كل درس لتحويل النسب إلى XP مطابق للصفحة الرئيسية
        const titleToQsMap: Record<string, number> = {};
        data.forEach(u => u.lessons.forEach(l => { titleToQsMap[l.title] = l.questions.length; }));
        
        const chronologicalData = [...resData.data].reverse() as TestResult[];
        chronologicalData.forEach((r, idx) => {
          let correctName = r.name;
          const formattedPhone = formatPhoneStr(r.phone);
          const stRecord = studentsList[formattedPhone];

          if (stRecord) {
            const stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
            const matchedStudent = stArr.find(s => s.name.trim() === r.name.trim());
            
            if (matchedStudent) {
              correctName = matchedStudent.name;
            } else {
              if (stArr.length === 1) {
                correctName = stArr[0].name;
              }
            }
          }

          if (!grouped[correctName]) grouped[correctName] = { quizzes: {}, latestTestOriginalIndex: -1 };
          
          if (isAmbiguousOldQuiz(r.quiz)) return;

          // تصفير سجل الطالب إذا قام بالتصفير للبدء من جديد واعتبار ما بعده محاولة أولى جديدة
          if (r.quiz.includes('تصفير') || String(r.score).includes('تصفير')) {
            if (r.quiz.includes('تصفير الوحدة')) { // تصفير وحدة
              const unitTitleToReset = r.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
              const unitToReset = data.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
              if (unitToReset) {
                  unitToReset.lessons.forEach(l => delete grouped[correctName].quizzes[l.title]);
              }
            } else { // تصفير كامل
              grouped[correctName].quizzes = {};
            }
            return; // الانتقال للنتيجة التالية بعد معالجة التصفير
          }

          const mappedTitle = matchQuizToCurrent(r.quiz, currentValidLessons);
          if (mappedTitle) {
              const scoreNum = normalizeScore(r.score);
              if (grouped[correctName].quizzes[mappedTitle] === undefined) {
                grouped[correctName].quizzes[mappedTitle] = scoreNum;
                const originalIndex = chronologicalData.length - 1 - idx;
                if (grouped[correctName].latestTestOriginalIndex === -1 || originalIndex > grouped[correctName].latestTestOriginalIndex) {
                  grouped[correctName].latestTestOriginalIndex = originalIndex;
                }
              }
          }
        });
        
        const reqKeywords = ['زراع', 'رع', 'تعدين', 'صناع', 'يولي', 'فلسطين', 'كتوبر', 'صراع', 'يناير'];
        const requiredCurrentTitles = currentValidLessons.filter(title => 
            reqKeywords.some(kw => normalizeLessonName(title).includes(normalizeLessonName(kw)))
        );

        const mapped = Object.keys(grouped).map(name => {
          const studentData = grouped[name];
          const uniqueQuizzes = Object.keys(studentData.quizzes);
          
          if (requiredCurrentTitles.length > 0 && !requiredCurrentTitles.every(reqTitle => uniqueQuizzes.includes(reqTitle))) {
            return null;
          }

          let totalXP = 0;
          let sumPerc = 0;
          uniqueQuizzes.forEach(q => {
            const perc = studentData.quizzes[q];
            sumPerc += perc;
            const tQs = titleToQsMap[q] || 0;
            totalXP += Math.round((perc / 100) * tQs) * 10;
          });

          const score = totalXP;
          const testsCount = uniqueQuizzes.length;
          const avg = testsCount > 0 ? Math.min(100, Math.round(sumPerc / testsCount)) : 0;
          
          let trend = 'flat';
          if (testsCount > 1) {
            const lastQuiz = uniqueQuizzes[uniqueQuizzes.length - 1];
            const lastPerc = studentData.quizzes[lastQuiz];
            const prevPercSum = sumPerc - lastPerc;
            const prevAvg = Math.round(prevPercSum / (testsCount - 1));
            if (lastPerc > prevAvg + 2) trend = 'up';
            else if (lastPerc < prevAvg - 2) trend = 'down';
            else if (lastPerc === 100 && avg >= 95) trend = 'up';
          } else if (testsCount === 1) {
            if (avg >= 90) trend = 'up';
            else if (avg <= 75) trend = 'down';
          }
          
          return { name, score, testsCount, avg, trend, latestTestOriginalIndex: studentData.latestTestOriginalIndex };
        }).filter((item): item is NonNullable<typeof item> => item !== null);
        
        const sorted = mapped.sort((a, b) => {
          if (b.score !== a.score) {
            return b.score - a.score;
          }
          if (b.testsCount !== a.testsCount) {
            return b.testsCount - a.testsCount;
          }
          if (b.avg !== a.avg) {
            return b.avg - a.avg;
          }
          if (a.latestTestOriginalIndex !== b.latestTestOriginalIndex) {
            return a.latestTestOriginalIndex - b.latestTestOriginalIndex; // الترتيب تصاعدي: الرقم الأقل يعني أنه حل في وقت أقدم
          }
          return a.name.localeCompare(b.name, 'ar');
        });
        
        let goldCount = 0;
        let silverCount = 0;
        let bronzeCount = 0;
        
        const limitedSorted: {name: string, score: number, testsCount: number, avg: number, tier: string, trend: string, latestTestOriginalIndex?: number}[] = [];
        for (let i = 0; i < sorted.length; i++) {
          if (i >= 40) break; // 10 Gold + 15 Silver + 15 Bronze = 40
          const s = sorted[i];
          let tier = '';
          if (i < 10) {
            tier = 'gold';
          } else if (i < 25) {
            tier = 'silver';
          } else {
            tier = 'bronze';
          }
          limitedSorted.push({ ...s, tier, trend: s.trend });
        }

        let currentUserCurrentStats = null;
        if (studentName && grouped[studentName]) {
          const studentData = grouped[studentName];
          const uniqueQuizzes = Object.keys(studentData.quizzes);
          
          const isEligible = requiredCurrentTitles.length > 0 && requiredCurrentTitles.every(reqTitle => 
              uniqueQuizzes.includes(reqTitle)
          );
          
          const passedUnit1 = currentValidLessons
              .filter(t => ['زراع', 'رع', 'تعدين', 'صناع'].some(kw => normalizeLessonName(t).includes(normalizeLessonName(kw))))
              .every(reqTitle => uniqueQuizzes.includes(reqTitle));
              
          const passedUnit3 = currentValidLessons
              .filter(t => ['يولي', 'فلسطين', 'كتوبر', 'صراع', 'يناير'].some(kw => normalizeLessonName(t).includes(normalizeLessonName(kw))))
              .every(reqTitle => uniqueQuizzes.includes(reqTitle));
          
          let sumPerc = 0;
          uniqueQuizzes.forEach(q => sumPerc += studentData.quizzes[q]);
          const testsCount = uniqueQuizzes.length;
          const avg = testsCount > 0 ? Math.min(100, Math.round(sumPerc / testsCount)) : 0;
          
          const studentGlobalRank = sorted.findIndex(s => s.name === studentName) + 1;

          const missingRequired: string[] = [];
          const completedRequired: { name: string; score: number }[] = [];
          
          requiredCurrentTitles.forEach(reqTitle => {
              if (uniqueQuizzes.includes(reqTitle)) {
                  completedRequired.push({ name: reqTitle, score: studentData.quizzes[reqTitle] });
              } else {
                  missingRequired.push(reqTitle);
              }
          });

          // --- NEW: Calculate Unit-specific Ranks ---
          const unitRanks: Record<string, { rank: number; totalStudents: number; avg: number; title: string }> = {};
          data.forEach(unit => {
              if (unit.lessons.length === 0) return;
      
              const unitLessonTitles = unit.lessons.map(l => l.title);
              
              const unitLeaderboard = Object.keys(grouped).map(name => {
                  const studentData = grouped[name];
                  const studentQuizzes = studentData.quizzes;
      
                  const completedAllUnitLessons = unitLessonTitles.every(lessonTitle => 
                      Object.keys(studentQuizzes).includes(lessonTitle)
                  );
      
                  if (!completedAllUnitLessons) return null;
      
                  let unitScore = 0;
                  unitLessonTitles.forEach(lessonTitle => {
                      unitScore += studentQuizzes[lessonTitle] || 0;
                  });
                  
                  const unitAvg = unitLessonTitles.length > 0 ? Math.round(unitScore / unitLessonTitles.length) : 0;
      
                  return { name, unitScore, unitAvg };
              }).filter((item): item is NonNullable<typeof item> => item !== null);
      
              const sortedUnitLeaderboard = unitLeaderboard.sort((a, b) => b.unitScore - a.unitScore);
      
              const userUnitRank = sortedUnitLeaderboard.findIndex(s => s.name === studentName) + 1;
      
              if (userUnitRank > 0) {
                  const userUnitData = sortedUnitLeaderboard.find(s => s.name === studentName);
                  unitRanks[unit.id] = {
                      rank: userUnitRank,
                      totalStudents: sortedUnitLeaderboard.length,
                      avg: userUnitData?.unitAvg || 0,
                      title: unit.title
                  };
              }
          });

          currentUserCurrentStats = {
            testsCount,
            avg,
            passedUnit1,
            passedUnit3,
            passedEnough: isEligible,
            tier: isEligible ? 'eligible' : '',
            quizzes: studentData.quizzes,
            globalRank: studentGlobalRank,
            missingRequired,
            completedRequired,
            unitRanks
          };
        }
        setCurrentUserStats(currentUserCurrentStats);
        
        setLeaderboardData(limitedSorted);
      }
    } catch(e) {
      console.error("Failed to load leaderboard");
    }
    setIsLoadingLeaderboard(false);
  };

  const downloadTierBoard = (tier: string, title: string, color: string) => {
    const tierStudents = leaderboardData.filter(s => s.tier === tier);
    if (tierStudents.length === 0) return;

    const canvas = document.createElement('canvas');
    const width = 950; // تكبير عرض اللوحة لإعطاء مساحة أكبر للأسماء الرباعية والألقاب
    const headerHeight = 240;
    const rowHeight = 85;
    const footerHeight = 160;
    canvas.width = width;
    canvas.height = headerHeight + (tierStudents.length * rowHeight) + footerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.direction = "rtl";

    // الخلفية بألوان تناسب كل قائمة
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (tier === 'gold') {
      gradient.addColorStop(0, '#fffdf0'); gradient.addColorStop(1, '#fef08a');
    } else if (tier === 'silver') {
      gradient.addColorStop(0, '#f8fafc'); gradient.addColorStop(1, '#e2e8f0');
    } else {
      gradient.addColorStop(0, '#fff7ed'); gradient.addColorStop(1, '#fed7aa');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // الإطار الخارجي المزدوج للفخامة
    ctx.strokeStyle = color;
    ctx.lineWidth = 14;
    ctx.strokeRect(15, 15, canvas.width - 30, canvas.height - 30);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(25, 25, canvas.width - 50, canvas.height - 50);

    // رأس اللوحة (العنوان)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // ظل ناعم للنصوص الرئيسية
    ctx.shadowColor = 'rgba(0,0,0,0.15)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    
    ctx.fillStyle = color;
    ctx.font = '900 55px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
    ctx.fillText(`لوحة الشرف - ${title}`, width / 2, 90);
    
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 28px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
    ctx.fillText(`أوائل موسوعة الكنز التعليمي - أ/ إسلام سعود`, width / 2, 150);

    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-EG') + ' - ' + now.toLocaleTimeString('ar-EG');
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 18px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
    ctx.fillText(`تاريخ الإصدار: ${dateStr}`, width / 2, 195);

    // رسم كروت الطلاب
    let y = headerHeight;
    tierStudents.forEach((st, idx) => {
      // كارت الطالب بخلفية بيضاء وزوايا دائرية وظل
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.1)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      
      if (typeof (ctx as any).roundRect === 'function') {
        ctx.beginPath();
        (ctx as any).roundRect(40, y, width - 80, rowHeight - 20, 15);
        ctx.fill();
      } else {
        ctx.fillRect(40, y, width - 80, rowHeight - 20);
      }
      ctx.shadowColor = 'transparent';

      const centerY = y + (rowHeight - 20) / 2;
      const centerX = width - 70;

      // رسم دائرة الترتيب
      ctx.beginPath();
      ctx.arc(centerX, centerY, 22, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // إضافة التاج المصغر فوق أرقام القائمة الذهبية فقط
      if (tier === 'gold') {
        ctx.font = '22px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', centerX, centerY - 28);
      }

      // كتابة رقم الترتيب داخل الدائرة باللون الأبيض
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(toEasternArabic(idx + 1), centerX, centerY + 2);

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 26px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'right'; // إصلاح هام جداً: إعادة التوجيه لليمين بعد رسم التاج
      const fullName = st.name.split(' ').slice(0, 4).join(' '); // اسم رباعي
      // إضافة (500) كحد أقصى للعرض لضمان عدم خروج أي اسم مهما كان طويلاً عن الإطار
      ctx.fillText(fullName, width - 110, centerY, 500);

      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.font = '900 26px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
      ctx.fillText(`${toEasternArabic(st.score)} نقطة`, 70, centerY);

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 18px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
      ctx.fillText(`المتوسط: ${toEasternArabic(st.avg || 0)}%`, 250, centerY);

      y += rowHeight;
    });

    // تذييل اللوحة والكلمة التحفيزية
    ctx.textAlign = 'center';
    ctx.fillStyle = '#db2777';
    ctx.font = '900 32px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.1)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.fillText('هل ستنقلب الموازين ؟ في انتظار الجديد...', width / 2, y + 70);
    ctx.shadowColor = 'transparent';

    // تحميل الصورة
    const link = document.createElement('a');
    link.download = `لوحة_الشرف_${title.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  
  const calculateAdminLeaderboard = () => {
    const currentValidLessons = data.flatMap(u => u.lessons.map(l => l.title));
    const normalizedValidLessons = currentValidLessons.map(t => normalizeLessonName(t));
    const reqKeywords = ['زراع', 'رع', 'تعدين', 'صناع', 'يولي', 'فلسطين', 'كتوبر', 'صراع', 'يناير'];
    const requiredCurrentTitles = currentValidLessons.filter(title => 
        reqKeywords.some(kw => normalizeLessonName(title).includes(normalizeLessonName(kw)))
    );

    const titleToQsMap: Record<string, number> = {};
    data.forEach(u => u.lessons.forEach(l => { titleToQsMap[l.title] = l.questions.length; }));

    const mapped = adminResults.map(student => {
      
      const firstScores: Record<string, number> = {};
      const firstAttemptIndices: Record<string, number> = {};
      
      // نفترض أن الاختبارات مرتبة زمنياً من الخادم
      student.tests.forEach(t => {
        if (isAmbiguousOldQuiz(t.quiz)) return;
        
        if (t.quiz.includes('تصفير') || String(t.score).includes('تصفير')) {
          if (t.quiz.includes('تصفير الوحدة')) { // تصفير وحدة
            const unitTitleToReset = t.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
            const unitToReset = data.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
            if (unitToReset) {
                unitToReset.lessons.forEach(l => {
                  delete firstScores[l.title];
                  delete firstAttemptIndices[l.title];
                });
            }
          } else {
            for(let key in firstScores) delete firstScores[key];
            for(let key in firstAttemptIndices) delete firstAttemptIndices[key];
          }
          return;
        }
        const mappedTitle = matchQuizToCurrent(t.quiz, currentValidLessons);
        if (mappedTitle) {
              const sc = normalizeScore(t.score);
              if (firstScores[mappedTitle] === undefined) {
                firstScores[mappedTitle] = sc;
                firstAttemptIndices[mappedTitle] = (t as any).originalIndex || 0;
              }
        }
      });
      
      const uniqueQuizzes = Object.keys(firstScores);

      if (requiredCurrentTitles.length > 0 && !requiredCurrentTitles.every(reqTitle => uniqueQuizzes.includes(reqTitle))) {
        return null;
      }
  
      let totalXP = 0;
      let sumPerc = 0;
      uniqueQuizzes.forEach(q => {
         const perc = firstScores[q];
         sumPerc += perc;
         const tQs = titleToQsMap[q] || 0;
         totalXP += Math.round((perc / 100) * tQs) * 10;
      });
      
      let studentLatestTest = -1;
      uniqueQuizzes.forEach(q => {
         const attemptIndex = firstAttemptIndices[q];
         if (attemptIndex > studentLatestTest) studentLatestTest = attemptIndex;
      });
  
      const totalScore = totalXP;
      const testsCount = uniqueQuizzes.length;
      const avg = testsCount > 0 ? Math.min(100, Math.round(sumPerc / testsCount)) : 0;
  
      let trend = 'flat';
      if (testsCount > 1) {
        const lastQuiz = uniqueQuizzes[uniqueQuizzes.length - 1];
        const lastPerc = firstScores[lastQuiz];
        const prevPercSum = sumPerc - lastPerc;
        const prevAvg = Math.round(prevPercSum / (testsCount - 1));
        if (lastPerc > prevAvg + 2) trend = 'up';
        else if (lastPerc < prevAvg - 2) trend = 'down';
        else if (lastPerc === 100 && avg >= 95) trend = 'up';
      } else if (testsCount === 1) {
        if (avg >= 90) trend = 'up';
        else if (avg <= 75) trend = 'down';
      }
  
      return { name: student.name, phone: student.phone, score: totalScore, avg, testsCount, trend, latestTestOriginalIndex: studentLatestTest };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  
    const sorted = mapped.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (b.testsCount !== a.testsCount) {
        return b.testsCount - a.testsCount;
      }
      if (b.avg !== a.avg) {
        return b.avg - a.avg;
      }
      if (a.latestTestOriginalIndex !== b.latestTestOriginalIndex) {
        return a.latestTestOriginalIndex - b.latestTestOriginalIndex;
      }
      return a.name.localeCompare(b.name, 'ar');
    });

    const limitedSorted: {name: string, phone: string, score: number, avg: number, testsCount: number, tier: string, trend: string}[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i >= 40) break; // 10 Gold + 15 Silver + 15 Bronze = 40
      const s = sorted[i];
      let tier = '';
      if (i < 10) {
        tier = 'gold';
      } else if (i < 25) {
        tier = 'silver';
      } else {
        tier = 'bronze';
      }
      limitedSorted.push({ ...s, tier, trend: s.trend });
    }
    return limitedSorted;
  };

  const handleAdminCongratulateTier = (tier: 'gold' | 'silver' | 'bronze') => {
    const list = calculateAdminLeaderboard();
    const tierTitle = tier === 'gold' ? 'القائمة الذهبية' : tier === 'silver' ? 'القائمة الفضية' : 'القائمة البرونزية';
    const studentsInTier = list.filter(s => s.tier === tier);
    if (studentsInTier.length === 0) {
        showAlert(`لا يوجد طلاب في ${tierTitle} لتهنئتهم.`);
        return;
    }

    const sortedStudents = studentsInTier.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.testsCount - a.testsCount;
    });

    const studentNames = sortedStudents
        .map((s, idx) => `${toEasternArabic(idx + 1)}. ${s.name.split(' ').slice(0, 4).join(' ')}`)
        .join('\n');

    const message = `🏆 تهانينا لأبطال ${tierTitle} في موسوعة الكنز! 🏆\n\nنفخر بكم وبمجهودكم الرائع:\n${studentNames}\n\nمع تمنياتنا بدوام التفوق والنجاح،\nأ/ إسلام سعود`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    showAlert(`جاري فتح واتساب مع رسالة التهنئة لـ ${tierTitle}.`);
  };

  const handleSyncFromDrive = async () => {
    setIsSyncingDrive(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'syncFromDrive',
          apiKey: SECRET_API_KEY
        })
      });
      const json = await res.json();
      if (json.status === 'success') {
        const sRes = await fetch(`${API_URL}?action=getAllStudents&apiKey=${SECRET_API_KEY}&t=${Date.now()}`);
        const sData = await sRes.json();
        if (sData.status === 'success' && sData.data) {
          setStudentsList(sData.data);
        }
        const added = json.added ?? 0;
        const updated = json.updated ?? 0;
        showAlert(`تمت المزامنة بنجاح من ملف Drive (${json.file || 'JSON'}) — جديد: ${toEasternArabic(added)} • محدّث: ${toEasternArabic(updated)}.`);
      } else {
        showAlert(json.message || 'تعذر مزامنة ملف Drive JSON.');
      }
    } catch (e) {
      showAlert('فشل الاتصال بالخادم أثناء مزامنة Drive.');
    }
    setIsSyncingDrive(false);
  };

  const compressImageToBase64 = (file: File, maxWidth = 1400, quality = 0.84): Promise<{ base64Data: string; mimeType: string; fileName: string }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetW = Math.round(img.width * scale);
          const targetH = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('تعذر معالجة الصورة.'));
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const base64Data = dataUrl.split(',')[1] || '';
          const cleanName = (file.name || 'map.jpg').replace(/\.[^.]+$/, '') + '.jpg';
          resolve({ base64Data, mimeType: 'image/jpeg', fileName: cleanName });
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  };

  const fetchMapQuestionsAdmin = async () => {
    setMapQuestionsLoading(true);
    try {
      const res = await fetch(`${API_URL}?action=getMapQuestions&apiKey=${SECRET_API_KEY}&force=1&t=${Date.now()}`);
      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.data)) {
        setMapQuestionsAdmin(json.data);
        const existingLinked = json.data.find((x: any) => x.image);
        if (existingLinked && !lastUploadedMapUrl) {
          setLastUploadedMapUrl(String(existingLinked.image));
        }
      }
    } catch (e) {
      showAlert('تعذر جلب أسئلة الخرائط. تأكد من تحديث كود Google Apps Script.');
    }
    setMapQuestionsLoading(false);
  };

  const syncUploadedImageIntoCourseData = (rowIndices: number[], imageUrl: string) => {
    const rowSet = new Set(rowIndices);
    const affectedQHashes = new Set(
      mapQuestionsAdmin
        .filter(item => rowSet.has(item.rowIndex))
        .map(item => simpleHash(item.q))
    );
    if (affectedQHashes.size === 0) return;
    setData(prevData => prevData.map(unit => ({
      ...unit,
      lessons: unit.lessons.map(lesson => ({
        ...lesson,
        questions: lesson.questions.map(q =>
          affectedQHashes.has(simpleHash(q.q)) ? { ...q, image: imageUrl } : q
        )
      }))
    })));
  };

  const handleUploadLessonMap = async (rowIndices: number[], file: File) => {
    if (rowIndices.length === 0) return;
    setMapUploadingRow(rowIndices[0]);
    try {
      const compressed = await compressImageToBase64(file);
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'uploadLessonMapImage',
          rowIndices,
          fileName: compressed.fileName,
          mimeType: compressed.mimeType,
          base64Data: compressed.base64Data,
          apiKey: SECRET_API_KEY
        })
      });
      const json = await res.json();
      if (json.status === 'success' && json.imageUrl) {
        const rowSet = new Set(rowIndices);
        setMapQuestionsAdmin(prev => prev.map(item => rowSet.has(item.rowIndex) ? { ...item, image: json.imageUrl } : item));
        syncUploadedImageIntoCourseData(rowIndices, String(json.imageUrl));
        setLastUploadedMapUrl(String(json.imageUrl));
        showAlert(`تم رفع صورة الخريطة وربطها بـ ${toEasternArabic(rowIndices.length)} أسئلة في الدرس دفعة واحدة! 🗺️`);
      } else {
        showAlert(json.message || 'تعذر رفع الصورة.');
      }
    } catch (e: any) {
      showAlert(e?.message || 'فشل الاتصال أثناء رفع الصورة.');
    }
    setMapUploadingRow(null);
  };

  const handleUploadQuestionMap = async (rowIndex: number, file: File) => {
    setMapUploadingRow(rowIndex);
    try {
      const compressed = await compressImageToBase64(file);
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'uploadQuestionMapImage',
          rowIndex,
          fileName: compressed.fileName,
          mimeType: compressed.mimeType,
          base64Data: compressed.base64Data,
          apiKey: SECRET_API_KEY
        })
      });
      const json = await res.json();
      if (json.status === 'success' && json.imageUrl) {
        setMapQuestionsAdmin(prev => prev.map(item => item.rowIndex === rowIndex ? { ...item, image: json.imageUrl } : item));
        syncUploadedImageIntoCourseData([rowIndex], String(json.imageUrl));
        setLastUploadedMapUrl(String(json.imageUrl));
        showAlert('تم رفع صورة الخريطة وربطها بالسؤال في الشيت بنجاح! 🗺️');
      } else {
        showAlert(json.message || 'تعذر رفع الصورة.');
      }
    } catch (e: any) {
      showAlert(e?.message || 'فشل الاتصال أثناء رفع الصورة.');
    }
    setMapUploadingRow(null);
  };

  const handleReuseQuestionMapUrl = async (rowIndex: number, imageUrl: string) => {
    if (!imageUrl) return;
    setMapUploadingRow(rowIndex);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'setQuestionMapImageUrl',
          rowIndex,
          imageUrl,
          apiKey: SECRET_API_KEY
        })
      });
      const json = await res.json();
      if (json.status === 'success') {
        setMapQuestionsAdmin(prev => prev.map(item => item.rowIndex === rowIndex ? { ...item, image: imageUrl } : item));
        syncUploadedImageIntoCourseData([rowIndex], imageUrl);
        showAlert('تم ربط صورة الخريطة بالسؤال بنجاح!');
      } else {
        showAlert(json.message || 'تعذر ربط الصورة.');
      }
    } catch (e) {
      showAlert('فشل الاتصال بالخادم.');
    }
    setMapUploadingRow(null);
  };

  const handleClearLessonMap = (rowIndices: number[], lessonTitle: string) => {
    if (rowIndices.length === 0) return;
    showConfirm(`هل تريد إزالة صور الخرائط من درس "${lessonTitle}" بالكامل؟`, async () => {
      setMapUploadingRow(rowIndices[0]);
      try {
        for (const rIdx of rowIndices) {
          await fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify({
              action: 'clearQuestionMapImage',
              rowIndex: rIdx,
              apiKey: SECRET_API_KEY
            })
          });
        }
        const rowSet = new Set(rowIndices);
        setMapQuestionsAdmin(prev => prev.map(item => rowSet.has(item.rowIndex) ? { ...item, image: '' } : item));
        syncUploadedImageIntoCourseData(rowIndices, '');
        showAlert('تمت إزالة صور الدرس، وانتقل تلقائياً لتبويب «رفع الخرائط».');
      } catch (e) {
        showAlert('فشل الاتصال بالخادم.');
      }
      setMapUploadingRow(null);
    });
  };

  const handleClearQuestionMap = (rowIndex: number) => {
    showConfirm('هل تريد إزالة صورة الخريطة من هذا السؤال؟', async () => {
      setMapUploadingRow(rowIndex);
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'clearQuestionMapImage',
            rowIndex,
            apiKey: SECRET_API_KEY
          })
        });
        const json = await res.json();
        if (json.status === 'success') {
          setMapQuestionsAdmin(prev => prev.map(item => item.rowIndex === rowIndex ? { ...item, image: '' } : item));
          syncUploadedImageIntoCourseData([rowIndex], '');
          showAlert('تمت إزالة الصورة من السؤال.');
        } else {
          showAlert(json.message || 'تعذر إزالة الصورة.');
        }
      } catch (e) {
        showAlert('فشل الاتصال بالخادم.');
      }
      setMapUploadingRow(null);
    });
  };

  const fetchPublishSchedules = async () => {
    setScheduleLoading(true);
    try {
      const noCache = new Date().getTime();
      const res = await fetch(`${API_URL}?action=getPublishSchedules&apiKey=${SECRET_API_KEY}&force=1&t=${noCache}`);
      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.lessons)) {
        setAdminSchedules(json.lessons);
        if (json.serverTime) setScheduleServerTime(String(json.serverTime));
      }
    } catch (e) {
      showAlert('فشل جلب حالة النشر والجدولة. تأكد من تحديث كود Google Apps Script.');
    }
    setScheduleLoading(false);
  };

  const handleSaveLessonSchedule = async (
    item: { key: string; unit: string; section: string; questionOrder?: 'random' | 'ordered' },
    newStatus: 'published' | 'hidden' | 'scheduled' | 'pending',
    startAt = '',
    endAt = '',
    questionOrder?: 'random' | 'ordered'
  ) => {
    if (newStatus === 'scheduled') {
      if (!startAt && !endAt) {
        showAlert('يرجى تحديد تاريخ بداية أو نهاية على الأقل.');
        return;
      }
      if (startAt && endAt && endAt < startAt) {
        showAlert('تاريخ النهاية يجب أن يكون بعد تاريخ البداية.');
        return;
      }
    }
    setScheduleSavingKey(item.key);
    try {
      const payloadBody: Record<string, any> = {
        action: 'saveLessonSchedule',
        unit: item.unit,
        section: item.section,
        status: newStatus,
        startAt,
        endAt,
        apiKey: SECRET_API_KEY
      };
      if (questionOrder) payloadBody.questionOrder = questionOrder;

      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify(payloadBody)
      });
      const json = await res.json();
      if (json.status === 'success') {
        if (json.serverTime) setScheduleServerTime(String(json.serverTime));
        const savedOrder: 'random' | 'ordered' = json.questionOrder === 'ordered' ? 'ordered' : (questionOrder || item.questionOrder || 'random');
        setAdminSchedules(prev => prev.map(s => s.key === item.key ? {
          ...s,
          status: newStatus,
          startAt: json.startAt || '',
          endAt: json.endAt || '',
          updatedAt: json.updatedAt || '',
          questionOrder: savedOrder,
          effectiveStatus: json.effectiveStatus || newStatus
        } : s));
        setLessonOrders(prev => {
          const next = { ...prev, [item.key]: savedOrder };
          try { localStorage.setItem('lessonOrders', JSON.stringify(next)); } catch {}
          return next;
        });
        setSchedulingModalItem(null);
      } else {
        showAlert(json.message || 'تعذر حفظ حالة النشر.');
      }
    } catch (e) {
      showAlert('فشل الاتصال بالخادم أثناء حفظ الجدولة.');
    }
    setScheduleSavingKey(null);
  };

  const handleBulkUpdateSchedules = (
    items: Array<{ key: string; unit: string; section: string }>,
    newStatus: 'published' | 'hidden',
    label: string
  ) => {
    if (items.length === 0) return;
    const actionLabel = newStatus === 'published' ? 'نشر واعتماد' : 'إخفاء';
    showConfirm(`هل أنت متأكد من ${actionLabel} ${label} (${toEasternArabic(items.length)} درس)؟`, async () => {
      setScheduleLoading(true);
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'bulkUpdateSchedules',
            items: items.map(i => ({ unit: i.unit, section: i.section, status: newStatus })),
            apiKey: SECRET_API_KEY
          })
        });
        const json = await res.json();
        if (json.status === 'success') {
          const keys = new Set(items.map(i => i.key));
          if (json.serverTime) setScheduleServerTime(String(json.serverTime));
          setAdminSchedules(prev => prev.map(s => keys.has(s.key) ? {
            ...s,
            status: newStatus,
            startAt: '',
            endAt: '',
            effectiveStatus: newStatus
          } : s));
          showAlert(`تم ${actionLabel} ${toEasternArabic(items.length)} درس بنجاح.`);
        } else {
          showAlert(json.message || 'تعذر التحديث الجماعي.');
        }
      } catch (e) {
        showAlert('فشل الاتصال بالخادم.');
      }
      setScheduleLoading(false);
    });
  };

  const fetchAdminData = async (showFeedback = false) => {
    setIsLoading(true);
    try {
      const noCache = Date.now();
      const [sRes, res, reqRes] = await Promise.all([
        fetch(`${API_URL}?action=getAllStudents&apiKey=${SECRET_API_KEY}&t=${noCache}`),
        fetch(`${API_URL}?action=getResults&apiKey=${SECRET_API_KEY}&t=${noCache}`),
        fetch(`${API_URL}?action=getPendingRequests&apiKey=${SECRET_API_KEY}&t=${noCache}`)
      ]);
      const [sData, resData, reqData] = await Promise.all([sRes.json(), res.json(), reqRes.json()]);

      let latestStudentsMap = studentsList;
      if (sData && sData.status === 'success') {
        if (sData.data) {
          latestStudentsMap = sData.data;
          setStudentsList(sData.data);
        }
        if (sData.fee) setPlatformFee(sData.fee);
        if (sData.announcement !== undefined) {
          setAnnouncement(sData.announcement);
          setAnnouncementInput(sData.announcement);
        }
        if (sData.graceDay !== undefined) setGraceDayInput(Number(sData.graceDay) || 5);
        if (sData.prepaidMonths !== undefined) setPrepaidMonthsInput(String(sData.prepaidMonths || ''));
        if (sData.prepaidStartDay !== undefined) setPrepaidStartDayInput(Number(sData.prepaidStartDay) || 1);
        if (sData.billingStartMonth !== undefined) setBillingStartMonthInput(String(sData.billingStartMonth || ''));
        if (sData.showMapsBank === 'show' || sData.showMapsBank === 'hide') {
          setShowMapsBank(sData.showMapsBank);
          localStorage.setItem('showMapsBank', sData.showMapsBank);
        }
        if (sData.mapsBankUnlockMode === 'immediate' || sData.mapsBankUnlockMode === 'after_lesson' || sData.mapsBankUnlockMode === 'after_unit') {
          setMapsBankUnlockMode(sData.mapsBankUnlockMode);
          localStorage.setItem('mapsBankUnlockMode', sData.mapsBankUnlockMode);
        }
        if (sData.termVersion) {
          checkAndSyncTermVersion(String(sData.termVersion));
        }
      }

      if (resData && resData.status === 'success') {
        const grouped: Record<string, { phone: string; tests: TestResult[] }> = {};
        const chronologicalData = [...resData.data].reverse() as TestResult[];
        chronologicalData.forEach((r, idx) => {
          let correctName = r.name;
          const formattedPhone = formatPhoneStr(r.phone);
          const stRecord = latestStudentsMap[formattedPhone];

          if (stRecord) {
            const stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
            const matchedStudent = stArr.find(s => s.name.trim() === r.name.trim());

            if (matchedStudent) {
              correctName = matchedStudent.name;
            } else {
              if (stArr.length === 1) {
                correctName = stArr[0].name;
              }
            }
          }

          if(!grouped[correctName]) grouped[correctName] = { phone: formattedPhone || r.phone, tests: [] };
          grouped[correctName].tests.push({ ...r, originalIndex: idx } as any);
        });
        const sortedArray: GroupedResult[] = Object.keys(grouped)
          .sort((a,b)=>a.localeCompare(b, 'ar'))
          .map(k => ({ name: k, phone: grouped[k].phone, tests: grouped[k].tests }));
        setAdminResults(sortedArray);
      }
      if (reqData && reqData.status === 'success') {
        setAdminPendingReqs(reqData.data as PendingRequest[]);
      }
      await Promise.all([fetchPublishSchedules(), fetchMapQuestionsAdmin()]);
      if (showFeedback) {
        showAlert('تم تحديث جميع بيانات الإدارة بنجاح! ✅');
      }
    } catch(e) { 
      showAlert('فشل الاتصال بقاعدة البيانات.'); 
    }
    setIsLoading(false);
  };

  const handleDownloadAdminCert = (studentName: string, unitTitle: string, unitPerc: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1000; canvas.height = 700;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
  
    ctx.direction = "rtl";
    const gradient = ctx.createLinearGradient(0, 0, 1000, 700);
    gradient.addColorStop(0, '#f8fafc'); gradient.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1000, 700);
  
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 15; ctx.strokeRect(30, 30, 940, 640);
    ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 3; ctx.strokeRect(50, 50, 900, 600);
  
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    
    ctx.fillStyle = '#1e3a8a'; ctx.font = 'bold 70px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText('شكر وتقدير', 500, 130);
    ctx.fillStyle = '#475569'; ctx.font = 'bold 30px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText('يسر الأستاذ إسلام سعود أن يمنح هذه الشهادة لـ :', 500, 230);
    ctx.fillStyle = '#d97706'; ctx.font = '900 55px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText(studentName, 500, 320);
    ctx.fillStyle = '#475569'; ctx.font = 'bold 24px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText(`نظراً لمجهوده وتفانيه لإتمام (${unitTitle})`, 500, 400);
    ctx.font = 'bold 24px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText(`ببراعة وعبقرية بنسبة ${toEasternArabic(unitPerc)}%`, 500, 445);
    ctx.fillStyle = '#db2777'; ctx.font = '900 35px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText('أكمل يا بطلي فحقا فخور بك ❤️', 500, 510);
  
    ctx.beginPath(); ctx.moveTo(150, 560); ctx.lineTo(850, 560); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();
  
    ctx.fillStyle = '#0f172a'; ctx.font = '900 30px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText('أ/ إسلام سعود', 800, 610);
    ctx.fillStyle = '#16a34a'; ctx.font = '900 40px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText(`${toEasternArabic(unitPerc)}٪`, 500, 610);
    ctx.fillStyle = '#64748b'; ctx.font = 'bold 25px "Cairo", "Tajawal", "Segoe UI", Arial, sans-serif'; ctx.fillText(new Date().toLocaleDateString('ar-EG'), 200, 610);
  
    const link = document.createElement('a');
    link.download = `شهادة_تفوق_${studentName.split(' ')[0]}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  
  const handleRegisterSubmit = async () => {
    if (!registerName || !registerMethod) { 
      showAlert('أدخل الاسم واختر طريقة الدفع.'); 
      return; 
    }
    const formattedPhone = formatPhoneStr(inputPhone); 
    const sheetPhone = '+20' + formattedPhone.substring(1);
    const whatsappMsg = `السلام عليكم ورحمة الله وبركاته، أ/ إسلام سعود.\nأود الاشتراك في منصة الكنز التعليمي\nالاسم: ${registerName}\nرقم الهاتف: ${inputPhone}\nالمرحلة: ${gradeName}\nقمت بالسداد من خلال: ${registerMethod}\n(سأقوم بإرفاق صورة التحويل الآن لتأكيد السداد)`;
    window.open(`https://wa.me/201228466613?text=${encodeURIComponent(whatsappMsg)}`, '_blank');
    try { 
      fetch(API_URL, { 
        method: 'POST', 
        body: JSON.stringify({ 
          action: 'requestSubscription', 
          date: new Date().toLocaleString('ar-EG'), 
          name: registerName, 
          phone: sheetPhone, 
          method: registerMethod, 
          apiKey: SECRET_API_KEY 
        }) 
      }); 
    } catch(e) {}
  };
  
  const handleActivateMonth = async (phone: string, name: string, month: string) => {
    showConfirm(`تفعيل شهر (${month}) للطالب: ${name}؟`, async () => {
      try {
        fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'activateSpecificMonth', 
            phone: phone, 
            name: name,
            month: month, 
            apiKey: SECRET_API_KEY 
          }) 
        });
        setStudentsList(prev => {
          const newList = {...prev};
          if(newList[phone]) {
            const listArr = Array.isArray(newList[phone]) ? newList[phone] : [newList[phone]];
            newList[phone] = (listArr as Student[]).map(s => 
              s.name === name 
                ? { 
                    ...s, 
                    missingMonths: s.missingMonths ? s.missingMonths.filter(m => m !== month) : [], 
                    isPaid: s.missingMonths ? s.missingMonths.length <= 1 : true 
                  } 
                : s
            );
          }
          return newList;
        });
        
        setTimeout(() => {
          showConfirm(`تم التفعيل بنجاح لـ ${name}!\nهل تحب إرسال رسالة تأكيد عبر الواتساب؟\n(تأكيد للإرسال، وإلغاء للتخطي)`, () => {
            const msg = `${name} : لقد تم تفعيلكم في منصة موسوعة الكنز\nتمنياتي بالتوفيق\n*أ/إسلام سعود*`;
            window.open(`https://wa.me/20${formatPhoneStr(phone).substring(1)}?text=${encodeURIComponent(msg)}`, '_blank');
          });
        }, 300);
      } catch(e) { 
        showAlert('حدث خطأ'); 
      }
    });
  };

  const handleResetDevice = (phone: string, name: string) => {
    showConfirm(`هل أنت متأكد من فك ارتباط الجهاز للطالب: ${name}؟\nسيتمكن من الدخول من جهاز جديد.`, async () => {
      try {
        const res = await fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'resetDevice', 
            phone: `${formatPhoneStr(phone)}_${name}`, 
            apiKey: SECRET_API_KEY 
          }) 
        });
        const data = await res.json();
        if (data.status === 'success') {
          showAlert(`تم فك ارتباط الجهاز للطالب ${name} بنجاح! ✅\nيمكنه الآن تسجيل الدخول من جهازه الجديد.`);
        } else {
          showAlert(data.message || 'لم يتم العثور على جهاز مرتبط بهذا الطالب.');
        }
      } catch(e) { 
        showAlert('حدث خطأ أثناء الاتصال بالخادم.'); 
      }
    });
  };

  const handleBlockStudent = (phone: string, name: string) => {
    showConfirm(`هل أنت متأكد من حظر الطالب: ${name}؟\nلن يتمكن من الدخول للمنصة بعد ذلك.`, async () => {
      try {
        fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'blockStudent', 
            phone: phone, 
            name: name, 
            apiKey: SECRET_API_KEY 
          }) 
        });
        setStudentsList(prev => {
          const newList = {...prev};
          if(newList[phone]) {
            const listArr = Array.isArray(newList[phone]) ? newList[phone] : [newList[phone]];
            newList[phone] = (listArr as Student[]).map(s => 
              s.name === name ? { ...s, isBlocked: true } as unknown as Student : s
            );
          }
          return newList;
        });
        showAlert(`تم حظر الطالب ${name} بنجاح! 🚫`);
      } catch(e) { 
        showAlert('حدث خطأ أثناء الاتصال بالخادم.'); 
      }
    });
  };

  const handleUnblockStudent = (phone: string, name: string) => {
    showConfirm(`هل أنت متأكد من فك الحظر عن الطالب: ${name}؟\nسيتمكن من الدخول للمنصة مرة أخرى.`, async () => {
      try {
        fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'unblockStudent', 
            phone: phone, 
            name: name, 
            apiKey: SECRET_API_KEY 
          }) 
        });
        setStudentsList(prev => {
          const newList = {...prev};
          if(newList[phone]) {
            const listArr = Array.isArray(newList[phone]) ? newList[phone] : [newList[phone]];
            newList[phone] = (listArr as Student[]).map(s => 
              s.name === name ? { ...s, isBlocked: false } as unknown as Student : s
            );
          }
          return newList;
        });
        
        setTimeout(() => {
          showConfirm(`تم فك الحظر عن الطالب ${name} بنجاح! ✅\nهل تحب إرسال رسالة تبشره بذلك عبر الواتساب؟`, () => {
            const msg = `أهلاً بك يا ${name} 🌟\nنبشرك بأنه قد تم فك الحظر عن حسابك، ويمكنك الآن الدخول لمنصة موسوعة الكنز التعليمي ومواصلة التدريب.\nتمنياتي لك بالتوفيق،\n*أ/إسلام سعود*`;
            window.open(`https://wa.me/20${formatPhoneStr(phone).substring(1)}?text=${encodeURIComponent(msg)}`, '_blank');
          });
        }, 300);
        
      } catch(e) { 
        showAlert('حدث خطأ أثناء الاتصال بالخادم.'); 
      }
    });
  };
  
  const handleApproveSubscription = async (phone: string, name: string) => {
    showConfirm(`تفعيل حساب: ${name}؟`, async () => {
      window.open(`https://wa.me/20${formatPhoneStr(phone).substring(1)}?text=${encodeURIComponent(`أهلاً بك ${name} تم التفعيل`)}`, '_blank');
      setAdminPendingReqs(prev => prev.filter(req => req.phone !== phone || req.name !== name));
      try { 
        await fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'approveSubscription', 
            phone: phone, 
            name: name, 
            apiKey: SECRET_API_KEY 
          }) 
        }); 
        showAlert('تم التفعيل بنجاح وإضافة الطالب لجوجل شيت!'); 
        setTimeout(fetchAdminData, 2000);
      } catch(e) { 
        showAlert('خطأ في الاتصال بالخادم'); 
      }
    });
  };
  
  const handleRejectSubscription = async (phone: string, name: string) => {
    showConfirm(`رفض طلب: ${name}؟`, async () => {
      setAdminPendingReqs(prev => prev.filter(req => req.phone !== phone || req.name !== name));
      try { 
        await fetch(API_URL, { 
          method: 'POST', 
          body: JSON.stringify({ 
            action: 'rejectSubscription', 
            phone: phone, 
            name: name, 
            apiKey: SECRET_API_KEY 
          }) 
        }); 
        showAlert('تم الرفض وإزالة الطلب من جوجل شيت!'); 
        setTimeout(fetchAdminData, 2000);
      } catch(e) { 
        showAlert('خطأ في الاتصال بالخادم'); 
      }
    });
  };
  

  const handleCopyScript = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_OPTIMIZED_CODE);
    showAlert('تم نسخ الكود بنجاح! يمكنك الآن لصقه في محرر Google Apps Script.');
  };

  const clearAllLocalTermCaches = () => {
    const keysToRemove = [
      'completedLessons',
      'lessonScores',
      'savedSession',
      'mistakesBank',
      'mistakesNotebookHistory',
      'offlineResults',
      'userBadges',
      'userStats',
      'userStreak',
      'lessonOrders',
      'dismissedAnnouncement',
      'cachedQuestionsBundle'
    ];
    keysToRemove.forEach(k => localStorage.removeItem(k));
    setLessonScores({});
    setMistakesBank([]);
    setMistakesNotebookHistory([]);
    setStreak({ count: 0, lastDate: '' });
    setBadges([]);
    setLessonOrders({});
    setActiveLesson(null);
    setUserAnswers([]);
    setSkippedQuestions([]);
    timerDeadlineRef.current = null;
    timeUpHandledRef.current = null;
  };

  const checkAndSyncTermVersion = (serverTermVersion: string) => {
    const cleanServerVer = String(serverTermVersion || '').trim();
    if (!cleanServerVer) return;
    const savedVer = localStorage.getItem('termVersion');
    if (savedVer && savedVer !== cleanServerVer) {
      clearAllLocalTermCaches();
      localStorage.setItem('termVersion', cleanServerVer);
    } else if (!savedVer) {
      localStorage.setItem('termVersion', cleanServerVer);
    }
  };

  const handleResetForNewTerm = async () => {
    if (newTermConfirmText.trim() !== 'ترم جديد') {
      showAlert('برجاء كتابة عبارة التأكيد (ترم جديد) بشكل مطابق.');
      return;
    }
    const adminUser = BASE_STUDENTS[formatPhoneStr(inputPhone)];
    if (!adminUser || simpleHash(newTermPassword) !== adminUser.passHash) {
      showAlert('كلمة مرور الإدارة غير صحيحة.');
      return;
    }

    setIsResettingNewTerm(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'resetForNewTerm',
          clearDevices: newTermClearDevices,
          clearAnnouncement: newTermClearAnnouncement,
          syncStudentsNow: newTermSyncStudents,
          billingStartMonth: newTermBillingStart,
          apiKey: SECRET_API_KEY
        })
      });
      const json = await res.json();
      if (json.status === 'success') {
        clearAllLocalTermCaches();
        if (json.termVersion) {
          localStorage.setItem('termVersion', String(json.termVersion));
        }
        setData([]);
        setMapsList([]);
        setAdminResults([]);
        setAdminPendingReqs([]);
        setAdminSchedules([]);
        setMapQuestionsAdmin([]);
        if (newTermClearAnnouncement) {
          setAnnouncement('');
          setAnnouncementInput('');
        }
        if (json.billingStartMonth) {
          setBillingStartMonthInput(String(json.billingStartMonth));
        }
        if (newTermSyncStudents) {
          try {
            const sRes = await fetch(`${API_URL}?action=getAllStudents&apiKey=${SECRET_API_KEY}&t=${Date.now()}`);
            const sData = await sRes.json();
            if (sData.status === 'success' && sData.data) {
              setStudentsList(sData.data);
            }
          } catch {}
        } else {
          setStudentsList({});
        }
        setShowNewTermModal(false);
        setNewTermConfirmText('');
        setNewTermPassword('');
        const syncMsg = json.sync && json.sync.status === 'success'
          ? `\nتم استيراد ${toEasternArabic(json.sync.added || 0)} طالب من الترم الجديد.`
          : (newTermSyncStudents && json.sync?.message ? `\nملاحظة المزامنة: ${json.sync.message}` : '');
        const startMsg = json.billingStartMonth ? `\nبداية المحاسبة الجديدة: ${json.billingStartMonth}` : '';
        showAlert(`تمت تهيئة التطبيق للترم الجديد بنجاح! ✅\n\nالنسخة الأرشيفية محفوظة على Drive باسم:\n${json.backupName || ''}${startMsg}${syncMsg}`);
      } else {
        showAlert(json.message || 'تعذر تنفيذ التهيئة. تأكد من تحديث كود Google Apps Script.');
      }
    } catch {
      showAlert('حدث خطأ أثناء الاتصال بالسيرفر أثناء التهيئة.');
    }
    setIsResettingNewTerm(false);
  };

  const handleUpdateFee = async () => {
    const finalFee = newFeeInput ? newFeeInput : platformFee;
    setIsLoading(true);
    try {
      await fetch(API_URL, { 
        method: 'POST', 
        body: JSON.stringify({ 
          action: 'updateSettings', 
          fee: finalFee, 
          announcement: announcementInput, 
          timerMode: timerMode,
          timerUnitTarget: JSON.stringify(timerUnitTargets),
          timerSecondsPerQ: timerSecondsPerQ,
          timerCalcType: timerCalcType,
          timerExamMinutes: timerExamMinutes,
          showResetButton: showResetButton,
          resetMistakesBehavior: resetMistakesBehavior,
          showMapsBank: showMapsBank,
          mapsBankUnlockMode: mapsBankUnlockMode,
          graceDay: graceDayInput,
          prepaidMonths: prepaidMonthsInput,
          prepaidStartDay: prepaidStartDayInput,
          billingStartMonth: billingStartMonthInput,
          apiKey: SECRET_API_KEY 
        }) 
      });
      localStorage.setItem('timerMode', timerMode);
      localStorage.setItem('timerUnitTargets', JSON.stringify(timerUnitTargets));
      localStorage.setItem('timerSecondsPerQ', timerSecondsPerQ.toString());
      localStorage.setItem('timerCalcType', timerCalcType);
      localStorage.setItem('timerExamMinutes', timerExamMinutes.toString());
      localStorage.setItem('showResetButton', showResetButton);
      localStorage.setItem('resetMistakesBehavior', resetMistakesBehavior);
      localStorage.setItem('showMapsBank', showMapsBank);
      localStorage.setItem('mapsBankUnlockMode', mapsBankUnlockMode);
      showAlert('تم حفظ الإعدادات وتحديث الإشعار للطلاب بنجاح! 📢');
      setPlatformFee(finalFee);
      setAnnouncement(announcementInput);
      setNewFeeInput('');
    } catch(e) { 
      showAlert('خطأ في الاتصال بالإنترنت'); 
    }
    setIsLoading(false);
  };
  
  useEffect(() => {
    let isSyncing = false; // قفل لمنع التزامن المزدوج وإرسال نفس البيانات مرتين
    const syncOfflineResults = async () => {
      if (isSyncing) return;
      try {
        const offlineStr = localStorage.getItem('offlineResults');
        if (offlineStr) {
          const offlineResults = JSON.parse(offlineStr);
          if (!Array.isArray(offlineResults) || offlineResults.length === 0) return;
          
          isSyncing = true;
          const remaining = [];
          // إزالة الطلبات من الذاكرة فوراً لمنع دالة أخرى من التقاطها وتكرار إرسالها
          localStorage.removeItem('offlineResults');
          
          for (const payload of offlineResults) {
            try {
              // تعيين مهلة 8 ثوانٍ للطلب لتجنب التعليق الطويل بسبب ضعف النت الذي يسبب التكرار
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 8000);
              
              const response = await fetch(API_URL, { 
                method: 'POST', 
                body: JSON.stringify(payload),
                signal: controller.signal
              });
              clearTimeout(timeoutId);
              if (!response.ok) throw new Error('Network error');
              const result = await response.json();
              if (result.status !== 'success') throw new Error('Server error');
            } catch(e) {
              remaining.push(payload);
            }
          }
          if (remaining.length > 0) {
            // دمج المتبقي (الفاشل) مع أي طلبات جديدة ربما أضيفت أثناء قيامنا بالمزامنة
            const currentOffline = JSON.parse(localStorage.getItem('offlineResults') || '[]');
            const combined = [...remaining, ...currentOffline];
            // فلترة التكرار (منع وجود نفس الدرس بنفس الدرجة)
            const uniqueCombined = combined.filter((v, i, a) => a.findIndex(t => (t.quiz === v.quiz && t.score === v.score)) === i);
            localStorage.setItem('offlineResults', JSON.stringify(uniqueCombined));
          }
        }
      } catch(e) {
      } finally {
        isSyncing = false;
      }
    };

    const handleOnline = () => syncOfflineResults();
    window.addEventListener('online', handleOnline);
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      syncOfflineResults();
    }
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const saveResultToDB = async (scoreObj: { quizName: string; score: string }) => {
    const formattedPhone = formatPhoneStr(inputPhone); 
    if (BASE_STUDENTS[formattedPhone]) return;
    const payload = { 
      action: 'saveResult', 
      phone: formattedPhone.startsWith('0') ? '+20'+formattedPhone.substring(1) : formattedPhone, 
      name: studentName, 
      quiz: scoreObj.quizName, 
      score: scoreObj.score, 
      date: new Date().toLocaleString('ar-EG'), 
      apiKey: SECRET_API_KEY 
    };
    try {
      const response = await fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) });
      if (!response.ok) throw new Error('Network error');
      const result = await response.json();
      if (result.status !== 'success') throw new Error('Server error');
    } catch(e) {
      try {
        const offlineResults = JSON.parse(localStorage.getItem('offlineResults') || '[]');
        if (Array.isArray(offlineResults)) {
              // التأكد من عدم وجود هذا الاختبار مسبقاً في طابور المزامنة
              const isDuplicate = offlineResults.some((r: any) => r.quiz === payload.quiz && r.score === payload.score);
              if (!isDuplicate) {
                offlineResults.push(payload);
                localStorage.setItem('offlineResults', JSON.stringify(offlineResults));
              }
        }
      } catch(err) {}
    }
  };
  
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
  };
  
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    touchEndX.current = e.touches[0].clientX;
  };
  
  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null || isDrawingMode || !activeLesson) return;
    
    const swipeDistance = touchStartX.current - touchEndX.current;
    
    if (swipeDistance > 40) {
      if (isAnswered && currentQIndex < activeLesson.questions.length - 1) {
        setCurrentQIndex(currentQIndex + 1);
      } else if (isAnswered && currentQIndex === activeLesson.questions.length - 1) {
        handleFinishQuiz();
      }
    } else if (swipeDistance < -40) {
      if (currentQIndex > 0) {
        // تم تعطيل الرجوع العشوائي للسابق لمنع الأخطاء والاعتماد على زر المتروك
      }
    }
    
    touchStartX.current = null;
    touchEndX.current = null;
  };
  
  const handleSkip = () => {
    if (!userAnswers[currentQIndex]) {
      setSkippedQuestions(prev => {
        const newSkipped = new Set([...prev, currentQIndex]);
        return Array.from(newSkipped).sort((a, b) => a - b);
      });
    }
    if (currentQIndex < (activeLesson?.questions.length || 0) - 1) {
      setCurrentQIndex(currentQIndex + 1);
    }
  };

  const handleQuestionTimeUp = () => {
    const lesson = latestActiveLessonRef.current;
    const qIdx = latestCurrentQIndexRef.current;
    if (!lesson) return;
    const q = lesson.questions[qIdx];
    if (!q) return;
    const currentAnswers = latestUserAnswersRef.current;
    if (currentAnswers[qIdx] !== undefined) return;

    const updatedAnswers = [...currentAnswers];
    updatedAnswers[qIdx] = {
      isCorrect: false,
      selected: 'لم يتم الإجابة (انتهى وقت السؤال)',
      concept: q.concept,
      paragraph: q.paragraph,
      type: q.type || 'mcq'
    };
    setUserAnswers(updatedAnswers);
    setSkippedQuestions(prev => prev.filter(idx => idx !== qIdx));
    setPendingMultiSelections([]);
    setFeedbackToast({ isCorrect: false, message: '⏰' });
    clearFeedbackToastLater();
    setTimeLeft(-1);
  };

  const handleTimeUpReview = () => {
    const lesson = latestActiveLessonRef.current;
    if (lesson) {
      const finalAnswers = [...latestUserAnswersRef.current];
      let hasUnanswered = false;
      
      lesson.questions.forEach((q, idx) => {
        if (!finalAnswers[idx]) {
          finalAnswers[idx] = {
            isCorrect: false,
            selected: 'لم يتم الإجابة (انتهى الوقت)',
            concept: q.concept,
            paragraph: q.paragraph,
            type: q.type || 'mcq'
          };
          hasUnanswered = true;
        }
      });

      if (hasUnanswered) {
        setUserAnswers(finalAnswers);
      }
      timerDeadlineRef.current = null;
      setTimeLeft(-1); // إشارة للنظام بأن الوقت انتهى ونحن الآن في وضع المراجعة
    }
  };

  const handleFinishQuiz = () => {
    if (activeLesson) {
      const finalAnswers = [...userAnswers];
      const wrongQuestionsToAdd: Question[] = [];
      const correctHashesToRemove = new Set<string>();
      let hasUnanswered = false;
      
      activeLesson.questions.forEach((q, idx) => {
        if (!finalAnswers[idx]) {
          finalAnswers[idx] = {
            isCorrect: false,
            selected: 'لم يتم الإجابة (انتهى الوقت)',
            concept: q.concept,
            paragraph: q.paragraph,
            type: q.type || 'mcq'
          };
          hasUnanswered = true;
          wrongQuestionsToAdd.push(q);
        } else if (!finalAnswers[idx].isCorrect) {
          wrongQuestionsToAdd.push(q);
        } else if (finalAnswers[idx].type !== 'essay') {
          correctHashesToRemove.add(simpleHash(q.q));
        }
      });

      if (hasUnanswered) {
        setUserAnswers(finalAnswers);
      }

      const isMapsPractice = activeLesson.id === 'maps_bank_practice';

      if (!isMapsPractice) {
        if (wrongQuestionsToAdd.length > 0) {
          addToMistakesNotebookHistory(wrongQuestionsToAdd);
        }

        if (wrongQuestionsToAdd.length > 0 || correctHashesToRemove.size > 0) {
          setMistakesBank(prev => {
            let newBank = prev.filter(item => !correctHashesToRemove.has(simpleHash(item.q)));
            wrongQuestionsToAdd.forEach(q => {
              const qHash = simpleHash(q.q);
              if (!newBank.some(item => simpleHash(item.q) === qHash)) {
                newBank.push(q);
              }
            });
            localStorage.setItem('mistakesBank', JSON.stringify(newBank));
            return newBank;
          });
        }
      }

      const totalQs = activeLesson.questions.length;
      const totalPoints = activeLesson.questions.reduce((sum, q) => sum + getQuestionMaxPoints(q), 0);
      const earnedPoints = activeLesson.questions.reduce((sum, q, idx) => sum + getAnswerEarnedPoints(finalAnswers[idx], q), 0);
      const perc = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
      const scaledCorrectForUnit = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * totalQs) : 0;

      if (!isMapsPractice) {
        // --- Streak Logic ---
        const todayStr = new Date().toDateString();
        setStreak(prev => {
          let newCount = prev.count;
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          if (prev.lastDate === yesterday.toDateString()) {
            newCount += 1;
          } else if (prev.lastDate !== todayStr) {
            newCount = 1;
          }
          const newStreak = { count: newCount, lastDate: todayStr };
          localStorage.setItem('userStreak', JSON.stringify(newStreak));
          return newStreak;
        });

        // --- Badges Logic ---
        setBadges(prev => {
          const newBadges = new Set(prev);
          const hour = new Date().getHours();
          if (hour >= 0 && hour <= 4) newBadges.add('night_owl');
          if (perc === 100 && activeLesson.id !== 'mistakes_bank') newBadges.add('perfect_arrow');
          if (activeLesson.id === 'mistakes_bank' && perc === 100) newBadges.add('mistake_conqueror');
          const badgesArr = Array.from(newBadges);
          localStorage.setItem('userBadges', JSON.stringify(badgesArr));
          return badgesArr;
        });

        if (activeLesson.id !== 'mistakes_bank') {
          saveResultToDB({ quizName: activeLesson.title, score: `${perc}%` });
          
          setLessonScores(prev => {
            // تسجيل الدرجة من أول محاولة فقط بناءً على طلب المعلم وعدم احتساب الإعادات
            if (prev[activeLesson.id] === undefined) {
              const newScores = { ...prev, [activeLesson.id]: scaledCorrectForUnit };
              localStorage.setItem('lessonScores', JSON.stringify(newScores));
              return newScores;
            }
            return prev;
          });
        }
      }
    }
    setScreen('result');
  };
  
  const startQuizForLesson = (lesson: Lesson) => {
    const session = localStorage.getItem('savedSession'); 
    let restored = false;
    if (session) {
      try {
        const parsed = JSON.parse(session);
        if (parsed.lessonId === lesson.id) {
          // دمج أي صور خرائط مرفوعة حديثاً حتى لا تبقى الجلسة المحفوظة بدون صورة
          const latestImagesByHash = new Map<string, string>();
          lesson.questions.forEach(lq => {
            if (lq.image) latestImagesByHash.set(simpleHash(lq.q), lq.image);
          });
          const mergedQuestions = (parsed.questions || lesson.questions).map((pq: Question) => {
            const freshImg = latestImagesByHash.get(simpleHash(pq.q));
            return freshImg ? { ...pq, image: freshImg } : pq;
          });
          const restoredLesson = {
            ...lesson,
            questions: mergedQuestions
          };
          const restoredTime = parsed.timeLeft === 0 ? -1 : (parsed.timeLeft !== undefined ? parsed.timeLeft : null);
          timerDeadlineRef.current = (restoredTime !== null && restoredTime > 0) ? Date.now() + restoredTime * 1000 : null;
          timeUpHandledRef.current = null;
          setActiveLesson(restoredLesson); 
          setUserAnswers(parsed.answers || []); 
          setCurrentQIndex(parsed.currentIndex || 0); 
          setTimeLeft(restoredTime);
          setScreen('quiz'); 
          setSkippedQuestions(parsed.skippedQuestions || []);
          restored = true;
        }
      } catch {
        localStorage.removeItem('savedSession');
      }
    }
    if (!restored) { 
      const parentUnitTitle = (data.find(u => u.lessons.some(l => l.id === lesson.id))?.title || 'وحدة عامة').trim();
      const orderKey = `${parentUnitTitle}|||${(lesson.title || 'درس عام').trim()}`;
      const isOrdered = lessonOrders[orderKey] === 'ordered';

      const isMapQ = (q: Question) => {
        const hasImg = Boolean(q.image && q.image.trim() !== '');
        const t = (q.type || '').trim().toLowerCase();
        const txt = q.q || '';
        return hasImg || t === 'map' || t === 'خريطة' || txt.includes('خريطة') || txt.includes('خرائط') || txt.includes('الخريطة');
      };

      // وضع أسئلة الخرائط دائماً في بداية الاختبار ومجمّعة حسب كل خريطة بالترتيب
      const mapGroups = new Map<string, Question[]>();
      const nonMapQs: Question[] = [];
      lesson.questions.forEach(q => {
        if (isMapQ(q)) {
          const groupKey = (q.image || '').trim() || '__no_image__';
          if (!mapGroups.has(groupKey)) mapGroups.set(groupKey, []);
          mapGroups.get(groupKey)!.push(q);
        } else {
          nonMapQs.push(q);
        }
      });

      const orderedMapQs: Question[] = [];
      mapGroups.forEach(group => orderedMapQs.push(...group));
      const orderedRestQs = isOrdered ? nonMapQs : shuffleArray(nonMapQs);

      const preparedQuestions = [...orderedMapQs, ...orderedRestQs].map(q => {
        if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
          return { ...q, options: shuffleOptions(q.options) };
        }
        return q;
      });
      const initialTime = getInitialTimeLeft(lesson.title, lesson.id, lesson.questions.length);
      timerDeadlineRef.current = (initialTime !== null && initialTime > 0) ? Date.now() + initialTime * 1000 : null;
      timeUpHandledRef.current = null;
      setActiveLesson({ ...lesson, questions: preparedQuestions }); 
      setCurrentQIndex(0); 
      setUserAnswers([]); 
      setSkippedQuestions([]);
      setTimeLeft(initialTime);
      setScreen('quiz'); 
    }
    setLessonModalOptions(null); 
  };
  
  let isAnswered = false; 
  let currentAnswer: UserAnswer | null = null; 
  let question: Question | null = null; 
  let totalQs = 0;
  
  if (screen === 'quiz' && activeLesson) {
    question = activeLesson.questions[currentQIndex]; 
    totalQs = activeLesson.questions.length;
    if (question) {
      isAnswered = userAnswers[currentQIndex] !== undefined; 
      currentAnswer = userAnswers[currentQIndex] || null;
    }
  }
  
  const formatLessonTitleJSX = (title: string) => {
    if (!title) return title;
    const parts = title.split(':');
    if (parts.length > 1) {
      return (
        <>
          <span className="text-secondary font-black" style={{ fontSize: '18px' }}>{parts[0]}:</span>
          {parts.slice(1).join(':')}
        </>
      );
    }
    return title;
  };
  
  const renderScreen = () => {
    if (screen === 'returning_welcome') {
      return (
        <div className="min-h-[100dvh] w-full flex items-center justify-center p-4 bg-[#F8FAF9] watermark-container">
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl text-center max-w-md w-full border border-[#E2E8F0] border-t-8 border-t-secondary animate-fade-in relative overflow-hidden">
            <i className="fas fa-hand-sparkles text-5xl sm:text-6xl text-secondary mb-4 block relative z-10"></i>
            <h2 className="text-2xl sm:text-3xl font-black text-primary mb-2 relative z-10">مرحبا بك يا : {studentName} <i className="fas fa-crown text-gold mr-1"></i></h2>
            
            <p className="text-gray-800 text-lg sm:text-xl font-bold mb-6 mt-3 relative z-10 leading-relaxed">
              سعدت بعودتك جاهز يا بطل نكمل
            </p>

            <div className="flex flex-col gap-3 relative z-10 w-full">
              <button 
                onClick={handleResume} 
                disabled={isLoading} 
                className="font-heading bg-secondary text-white font-extrabold text-lg sm:text-xl py-3.5 px-6 rounded-2xl w-full shadow-md hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {isLoading ? <i className="fas fa-spinner fa-spin"></i> : <>نعم <i className="fas fa-check-circle"></i></>}
              </button>

              <button onClick={handleLogout} className="text-gray-500 font-bold text-sm underline hover:text-red-500 mt-3 relative z-10 cursor-pointer">
                تسجيل خروج (لست {studentName.split(' ')[0]})
              </button>
            </div>
          </div>
        </div>
      );
    }
    
    if (screen === 'home') {
      const livePhone = formatPhoneStr(inputPhone); 
      const liveAdmin = BASE_STUDENTS[livePhone];
      let liveStudents = studentsList[livePhone]; 
      if (liveStudents && !Array.isArray(liveStudents)) liveStudents = [liveStudents];
      const studentsArr = liveStudents as Student[];
      
      return (
        <div className="h-[100dvh] w-full flex items-center justify-center px-3.5 py-2.5 sm:p-6 overflow-y-auto overflow-x-hidden custom-scrollbar relative bg-[#F8FAF9] watermark-container">
          <div className="w-full max-w-2xl flex flex-col items-center gap-2.5 sm:gap-5 py-1.5 sm:py-6 z-10 my-auto">
            
            <i className="fas fa-graduation-cap text-[48px] sm:text-7xl md:text-8xl leading-none text-gold drop-shadow-sm"></i>
            <div className="font-heading flex flex-row items-center justify-center gap-2.5 sm:gap-4">
              <span className="text-primary font-extrabold text-[34px] sm:text-6xl md:text-7xl leading-none tracking-tight">موسوعة</span>
              <div className="w-1.5 h-11 sm:h-16 md:h-20 bg-primary rounded-full"></div>
              <div className="flex flex-col justify-center text-right leading-tight">
                <span className="font-extrabold text-[22px] sm:text-3xl md:text-4xl text-gold leading-tight">الكنز</span>
                <span className="text-primary font-extrabold text-[20px] sm:text-3xl md:text-4xl leading-tight">التعليمي</span>
              </div>
            </div>
            <div className="text-center space-y-2 px-1 w-full max-w-md">
              <h2 className="font-heading text-[15.5px] sm:text-xl md:text-2xl font-bold text-primary leading-snug">
                <span>بوابتك الذكية لإتقان</span>
                <span className="block mt-0.5 text-secondary font-extrabold text-[14.5px] sm:text-[18px] md:text-[22px] whitespace-nowrap">({subjectName})</span>
              </h2>
              <p className="font-body text-[11.5px] sm:text-[14px] md:text-[15.5px] font-bold text-primary mx-auto leading-[1.65] border border-gold/70 bg-white/95 px-2.5 py-2 sm:px-5 sm:py-3 rounded-2xl shadow-sm whitespace-nowrap">
                منصتك الشاملة للمراجعة النهائية واختبار قدراتك
                <br />
                قبل الامتحان بأسلوب تفاعلي مميز وعصري.
              </p>
            </div>
            <div className="font-heading inline-block bg-primary text-white px-6 sm:px-8 py-1.5 sm:py-2 rounded-full font-bold shadow-md text-[12.5px] sm:text-[15px] text-center">لـ {gradeName}</div>
            
            <div className="w-full max-w-[360px] sm:max-w-sm md:max-w-md bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] px-5 sm:px-6 pb-4 sm:pb-5 pt-9 sm:pt-10 border border-[#E2E8F0] flex flex-col items-center gap-1.5 sm:gap-2 relative mt-0.5 overflow-hidden">
              <div className="font-heading absolute top-0 right-0 bg-secondary text-white text-[11px] sm:text-[12.5px] font-bold px-4 py-1.5 rounded-bl-[1.15rem] shadow-sm">المراجعة النهائية وليلة الامتحان</div>
              <h3 className="font-heading text-[18px] sm:text-xl font-extrabold text-primary leading-tight">ابدأ رحلتك الآن</h3>
              
              <div className="w-full relative">
                <input 
                  type="tel" 
                  placeholder="أدخل رقم الهاتف المسجل لدينا" 
                  className={`w-full text-center border-b-2 border-gray-200 focus:border-primary outline-none py-1.5 text-[14.5px] sm:text-base font-bold text-primary placeholder:text-slate-400 transition-colors ${(showPasswordInput || showStudentCodeInput) ? 'opacity-50' : ''}`} 
                  value={inputPhone} 
                  onChange={(e) => { 
                    setInputPhone(e.target.value); 
                    setSelectedTwin(null); 
                    if (showPasswordInput) { 
                      setShowPasswordInput(false); 
                      setInputPassword(''); 
                    } 
                    if (showStudentCodeInput) {
                      setShowStudentCodeInput(false);
                      setInputStudentCode('');
                    }
                  }} 
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()} 
                  disabled={showPasswordInput || showStudentCodeInput} 
                />
                {liveAdmin && !showPasswordInput && <div className="text-secondary font-black text-sm mt-1.5 text-center">مرحباً يا : {liveAdmin.name}</div>}
                {liveStudents && !showPasswordInput && !showStudentCodeInput && !liveAdmin && (
                  <div className="w-full mt-1.5">
                    {studentsArr.length === 1 ? <div className="text-secondary font-black text-sm text-center">مرحباً يا : {studentsArr[0].name}</div> : (
                      <div className="flex flex-col gap-1.5 items-center bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                        <div className="text-primary font-bold text-sm text-center">يوجد أكثر من طالب، هل أنت:</div>
                        <div className="flex flex-wrap justify-center gap-2">
                          {studentsArr.map((st, idx) => (
                            <button 
                              key={idx} 
                              onClick={() => { 
                                setSelectedTwin(st); 
                                setLoginError(''); 
                                setShowStudentCodeInput(false);
                                setInputStudentCode('');
                              }} 
                              className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm border-2 ${selectedTwin?.name === st.name ? 'bg-secondary text-white border-secondary' : 'bg-white text-gray-700 hover:border-secondary'}`}
                            >
                              {st.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {showStudentCodeInput && !showPasswordInput && (
                  <div className="w-full text-center mt-2">
                    <div className="text-secondary font-black text-sm mb-0.5 leading-tight">
                      مرحباً يا : {selectedTwin?.name || (studentsArr && studentsArr[0]?.name) || studentName}
                    </div>
                    <input 
                      type="text" 
                      placeholder="أدخل كود الطالب" 
                      dir="ltr"
                      className="w-full text-center border-b-2 border-gray-300 focus:border-secondary outline-none py-1.5 text-base font-bold text-primary placeholder:text-slate-400 tracking-wider uppercase" 
                      value={inputStudentCode} 
                      onChange={(e) => setInputStudentCode(e.target.value)} 
                      onKeyDown={(e) => e.key === 'Enter' && handleLogin()} 
                      autoFocus 
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowStudentCodeInput(false);
                        setInputStudentCode('');
                        setLoginError('');
                      }}
                      className="text-[11px] font-bold text-slate-500 hover:text-primary underline mt-1.5 cursor-pointer"
                    >
                      تغيير رقم الهاتف أو الاسم
                    </button>
                  </div>
                )}
                {showPasswordInput && (
                  <div className="w-full text-center mt-2">
                    <div className="text-secondary font-black text-sm mb-0.5 leading-tight">مرحباً يا : {liveAdmin?.name}</div>
                    <div className="relative w-full">
                      <input 
                        type={isPasswordVisible ? "text" : "password"} 
                        placeholder="الرقم السري" 
                        className="w-full text-center border-b-2 border-gray-300 focus:border-secondary outline-none py-1.5 px-9 text-base font-bold text-primary" 
                        value={inputPassword} 
                        onChange={(e) => setInputPassword(e.target.value)} 
                        onKeyDown={(e) => e.key === 'Enter' && handleLogin()} 
                        autoFocus 
                      />
                      <button
                        type="button"
                        onClick={() => setIsPasswordVisible(prev => !prev)}
                        title={isPasswordVisible ? "إخفاء الرقم السري" : "إظهار الرقم السري"}
                        aria-label={isPasswordVisible ? "إخفاء الرقم السري" : "إظهار الرقم السري"}
                        className="absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-secondary hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <i className={`fas ${isPasswordVisible ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                      </button>
                    </div>
                  </div>
                )}
                {loginError && <div className="text-red-500 text-xs sm:text-sm font-bold mt-4 text-center bg-red-50 py-2 px-3 rounded-lg border border-red-100"><i className="fas fa-exclamation-circle"></i> {loginError}</div>}
              </div>
              
              <button onClick={handleLogin} disabled={isLoading} className="font-heading w-full bg-primary text-white font-bold text-[15px] sm:text-base py-2.5 sm:py-3 rounded-xl hover:bg-[#0E9F6E] transition-colors duration-300 shadow-md flex items-center justify-center gap-2 cursor-pointer">
                {isLoading ? <i className="fas fa-spinner fa-spin"></i> : <>دخول <i className="fas fa-arrow-left"></i></>}
              </button>

              {showInstallBtn && (
                <button 
                  type="button"
                  onClick={handleInstallClick} 
                  className="font-heading w-full bg-[#0E9F6E] hover:bg-emerald-700 text-white font-bold text-[13.5px] sm:text-[15px] py-2 sm:py-2.5 px-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <i className="fas fa-download text-sm"></i> تنزيل التطبيق
                </button>
              )}
            </div>

            <div className="font-heading text-center text-[15px] sm:text-lg flex justify-center items-center gap-1.5 w-full leading-tight pt-0.5">
              <span className={isDarkMode ? "text-[#F1F5F9] font-bold" : "text-primary font-bold"}>رؤية وإعداد</span> <span className="text-gold font-extrabold text-[16px] sm:text-xl">أ/ إسلام سعود</span>
            </div>
          </div>
          
          {showUnpaidModal && studentData && (
            <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl text-center animate-fade-in flex flex-col">
                <i className="fas fa-hand-holding-usd text-5xl text-red-500 mb-4 block"></i>
                <h2 className="text-2xl font-black text-primary mb-2">الحساب موقوف مؤقتاً</h2>
                
                {studentData.missingMonths && studentData.missingMonths.length > 0 ? (
                  <p className="text-gray-700 font-bold mb-3 text-base leading-relaxed">
                    تم إيقاف حسابك مؤقتاً لعدم سداد اشتراك شهر: <span className="text-red-600">({studentData.missingMonths?.join('، ')})</span>
                  </p>
                ) : (
                  <p className="text-gray-700 font-bold mb-3 text-base leading-relaxed">
                    تم إيقاف حسابك مؤقتاً لعدم سداد الاشتراك.
                  </p>
                )}
                
                <div className="border-2 border-dashed border-gray-300 bg-gray-50 p-3 rounded-xl mb-4">
                  <span className="text-gray-800 font-bold">للسداد إلى رقم:</span><br/>
                  <span className="text-primary font-black text-xl" dir="ltr">01228466613</span>
                </div>
                
                <p className="text-sm font-bold text-gray-500 mb-2">اختر طريقة السداد:</p>
                <div className="flex gap-2 mb-4">
                  <button onClick={() => setUnpaidPaymentMethod('فودافون كاش')} className={`flex-1 p-3 rounded-xl border-2 font-black transition-all ${unpaidPaymentMethod === 'فودافون كاش' ? 'bg-red-50 border-red-500 text-red-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>فودافون كاش</button>
                  <button onClick={() => setUnpaidPaymentMethod('إنستاباي')} className={`flex-1 p-3 rounded-xl border-2 font-black transition-all ${unpaidPaymentMethod === 'إنستاباي' ? 'bg-purple-50 border-purple-500 text-purple-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>إنستاباي</button>
                </div>
                
                <p className="text-sm font-bold text-secondary mb-4">ثم انتظار رد الإدارة للتفعيل.</p>
                
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => {
                      if (!unpaidPaymentMethod) { 
                        showAlert('الرجاء اختيار طريقة الدفع (فودافون كاش أو إنستاباي) أولاً.'); 
                        return; 
                      }
                      const whatsappMsg = `السلام عليكم ورحمة الله وبركاته، أ/ إسلام سعود.\nأنا الطالب(ة): ${studentData.name}\nأرغب في سداد متأخرات شهر (${studentData.missingMonths?.join('، ')}) لتفعيل حسابي.\nقمت بالسداد من خلال: ${unpaidPaymentMethod}\n(سأقوم بإرفاق صورة التحويل الآن لتأكيد السداد)`;
                    window.open(`https://wa.me/201228466613?text=${encodeURIComponent(whatsappMsg)}`, '_blank');
                    }} 
                    className="w-full bg-secondary text-white font-black text-lg py-3 rounded-xl shadow-md hover:bg-green-700 transition-colors flex justify-center items-center gap-2"
                  >
                    <i className="fab fa-whatsapp text-xl"></i> إرسال صورة التحويل
                  </button>
                  <button onClick={() => {setShowUnpaidModal(false); setStudentData(null); setUnpaidPaymentMethod('');}} className="w-full bg-gray-200 text-gray-800 font-bold py-3 rounded-xl hover:bg-gray-300 transition-colors">إغلاق وعودة</button>
                </div>
              </div>
            </div>
          )}
          
          {showWelcomeSubscribeModal && (
            <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl text-center animate-fade-in flex flex-col">
                <i className="fas fa-crown text-5xl text-gold mb-4 block drop-shadow-sm"></i>
                <h2 className="text-2xl font-black text-primary mb-2">أهلاً بك يا بطل!</h2>
                <p className="text-gray-700 font-bold mb-6 text-base leading-relaxed">أهلاً بك في منصتك الأولى لضمان الدرجة النهائية.<br/>هل تود الاشتراك معنا؟</p>
                <div className="flex gap-3">
                  <button onClick={() => { setShowWelcomeSubscribeModal(false); setShowRegisterModal(true); }} className="flex-1 bg-secondary text-white font-black text-lg py-3 rounded-xl shadow-md hover:bg-green-700 transition-colors">نعم</button>
                  <button onClick={() => { setShowWelcomeSubscribeModal(false); setInputPhone(''); }} className="flex-1 bg-red-600 text-white font-black text-lg py-3 rounded-xl shadow-md hover:bg-red-700 transition-colors">لا</button>
                </div>
              </div>
            </div>
          )}
          
          {showRegisterModal && (
            <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl text-center animate-fade-in flex flex-col relative max-h-[90dvh] overflow-y-auto custom-scrollbar">
                <i className="fas fa-user-plus text-5xl text-primary mb-4 block"></i>
                <h2 className="text-2xl font-black text-primary mb-2">تسجيل طالب جديد</h2>
                <input 
                  type="text" 
                  placeholder="اسم الطالب رباعي" 
                  className="w-full text-center border-2 border-gray-200 focus:border-primary outline-none py-3 px-4 rounded-xl mb-4 text-sm font-bold" 
                  value={registerName} 
                  onChange={(e) => setRegisterName(e.target.value)} 
                />
                
                <div className="bg-blue-50 border border-blue-100 p-2 rounded-xl mb-3 flex justify-center items-center gap-2">
                  <span className="text-gray-700 font-bold text-sm">قيمة الاشتراك:</span>
                  <span className="text-secondary font-black text-lg">{platformFee} ج.م</span>
                </div>
                
                <div className="border-2 border-dashed border-gray-300 bg-gray-50 p-3 rounded-xl mb-4">
                  <span className="text-gray-800 font-bold">يتم تحويل الاشتراك إلى رقم:</span><br/>
                  <span className="text-primary font-black text-xl" dir="ltr">01228466613</span>
                </div>
                
                <p className="text-sm font-bold text-gray-500 mb-2">أخبرنا بطريقة السداد:</p>
                <div className="flex gap-2 mb-4">
                  <button onClick={() => setRegisterNameMethod('فودافون كاش')} className={`flex-1 p-3 rounded-xl border-2 font-black transition-all ${registerMethod === 'فودافون كاش' ? 'bg-red-50 border-red-500 text-red-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>فودافون كاش</button>
                  <button onClick={() => setRegisterNameMethod('إنستاباي')} className={`flex-1 p-3 rounded-xl border-2 font-black transition-all ${registerMethod === 'إنستاباي' ? 'bg-purple-50 border-purple-500 text-purple-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>إنستاباي</button>
                </div>
                
                <p className="text-sm font-black text-red-600 mb-4">قم بإرفاق وصل السداد</p>
                
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => { 
                      handleRegisterSubmit(); 
                      setShowRegisterModal(false); 
                    }} 
                    className="w-full bg-secondary text-white font-black text-lg py-3 rounded-xl shadow-md hover:bg-green-700 transition-colors flex justify-center items-center gap-2"
                  >
                    <i className="fab fa-whatsapp text-xl"></i> إرسال صورة التحويل
                  </button>
                  <button onClick={() => {setShowRegisterModal(false); setRegisterNameMethod('');}} className="w-full bg-gray-200 text-gray-800 font-bold py-3 rounded-xl hover:bg-gray-300 transition-colors">إلغاء</button>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }
    
    if (screen === 'index') {
      const isTeacherAdmin = BASE_STUDENTS[formatPhoneStr(inputPhone)]?.role === 'admin';
      return (
        <div className={`h-[100dvh] flex flex-col watermark-container ${isDarkMode ? 'bg-gray-900' : 'bg-[#F8FAF9]'}`}>
          <div className={`shadow-sm px-2.5 py-2 sm:px-4 sm:py-3 z-10 border-b-2 flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center w-full shrink-0 ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                <i className="fas fa-graduation-cap text-[22px] sm:text-3xl md:text-4xl text-gold shrink-0 leading-none"></i>
                <div className="flex flex-col items-start text-right min-w-0">
                  <div className="flex items-center gap-1 min-w-0">
                    <div className="font-heading font-extrabold text-[12px] sm:text-lg md:text-xl lg:text-2xl leading-tight whitespace-nowrap truncate">
                      <span className="text-gold">موسوعة </span>
                      <span className={isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}>الكنز التعليمي</span>
                    </div>
                  </div>
                  <div className="text-[9.5px] sm:text-xs md:text-sm font-bold mt-0.5 flex gap-1 justify-start whitespace-nowrap leading-tight">
                    <span className={isDarkMode ? "text-[#94A3B8] font-bold" : "text-primary font-bold"}>رؤية وإعداد</span>
                    <span className="text-gold font-black">أ/ إسلام سعود</span>
                  </div>
                </div>
              </div>

              {/* شارة الصف مقابل موسوعة الكنز على الموبايل */}
              <div className={`font-heading sm:hidden px-2 py-1 rounded-lg text-[9.5px] font-bold shadow-sm text-center shrink-0 whitespace-nowrap border ${isDarkMode ? 'bg-[#081812] text-[#EAB308] border-[#EAB308]/40' : 'bg-[#C59B27]/10 text-[#0F2E22] border-[#C59B27]/40'}`}>
                {gradeName}
              </div>
            </div>
            
            <div className="flex flex-col items-stretch sm:items-end gap-1.5 w-full sm:w-auto shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 justify-end">
                <div className={`font-heading px-2.5 py-1 rounded-lg text-xs md:text-sm font-bold shadow-sm text-center shrink-0 whitespace-nowrap border ${isDarkMode ? 'bg-[#081812] text-[#EAB308] border-[#EAB308]/40' : 'bg-[#C59B27]/10 text-[#0F2E22] border-[#C59B27]/40'}`}>
                  {gradeName}
                </div>
              </div>

              {/* الصف الثاني: جميع الأزرار والأيقونات بدون مسطرة تمرير */}
              <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full">
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={toggleFullscreen} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[11px] sm:text-sm shadow-sm transition-colors shrink-0 border cursor-pointer ${isFullscreen ? 'bg-secondary text-white border-secondary' : isDarkMode ? 'bg-[#081812] text-[#F1F5F9] border-[#1E4233] hover:bg-[#1E4233]' : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'}`} title="تكبير الشاشة">
                    <i className={`fas ${isFullscreen?'fa-compress':'fa-expand'}`}></i>
                  </button>
                  <button onClick={()=>setIsDarkMode(!isDarkMode)} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[11px] sm:text-sm shadow-sm transition-colors shrink-0 border cursor-pointer ${isDarkMode ? 'bg-[#081812] text-[#EAB308] border-[#1E4233] hover:bg-[#1E4233]' : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'}`} title="الوضع الليلي">
                    <i className={`fas ${isDarkMode?'fa-sun':'fa-moon'}`}></i>
                  </button>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {isTeacherAdmin && (
                    <button onClick={() => setScreen('admin')} className={`font-heading px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 shadow-sm transition-colors shrink-0 border cursor-pointer ${isDarkMode ? 'bg-[#1E3A8A]/40 text-blue-200 border-blue-400/40 hover:bg-[#1E3A8A]/60' : 'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe] hover:bg-blue-100'}`}>
                      <i className="fas fa-user-shield text-[10px]"></i> إدارة
                    </button>
                  )}
                  <button onClick={handleRefresh} disabled={isLoading} className={`font-heading px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 shadow-sm transition-colors shrink-0 border cursor-pointer ${isDarkMode ? 'bg-[#081812] text-[#34D399] border-[#10B981]/40 hover:bg-[#1E4233]' : 'bg-[#ECFDF5] text-[#0F2E22] border-[#0E9F6E]/40 hover:bg-emerald-100'}`}>
                    <i className={`fas fa-sync-alt text-[10px] ${isLoading ? 'fa-spin' : ''}`}></i> تحديث
                  </button>
                  
                  {showResetButton !== 'hide' && (
                    <button 
                      onClick={() => setResetConfirmState({ step: 1, type: 'all' })} 
                      className={`font-heading px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 shadow-sm transition-colors shrink-0 border cursor-pointer ${isDarkMode ? 'bg-[#7F1D1D]/40 text-rose-200 border-rose-400/40 hover:bg-[#7F1D1D]/60' : 'bg-[#fff1f2] text-[#ef4444] border-[#fecaca] hover:bg-red-50'}`}
                    >
                      <i className="fas fa-sync-alt text-[10px]"></i> تصفير
                    </button>
                  )}
                  <button onClick={handleLogout} className={`font-heading px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-colors border shadow-sm flex items-center gap-1 shrink-0 cursor-pointer ${isDarkMode ? 'bg-[#7F1D1D]/40 text-rose-200 border-rose-400/40 hover:bg-[#EF4444] hover:text-white' : 'text-red-500 hover:text-white hover:bg-red-500 bg-red-50 border-red-100'}`}>
                    <i className="fas fa-sign-out-alt text-[10px]"></i> خروج
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <div className="px-3 py-2.5 z-10 shrink-0 mx-auto w-full max-w-4xl md:px-4">
            <div 
              className="flex flex-nowrap justify-start sm:justify-center items-stretch gap-2 w-full max-w-4xl mx-auto overflow-x-auto custom-scrollbar pb-1 px-0.5" 
              dir="rtl" 
            >
              <div className={`flex-1 lg:flex-none lg:w-28 rounded-xl py-2 px-1.5 flex flex-col items-center justify-center shadow-md min-w-[68px] border ${isDarkMode ? 'bg-[#112A20] border-[#10B981]/50 text-[#F1F5F9]' : 'bg-primary border-transparent text-white'}`}>
                <div className={`text-[11px] sm:text-xs font-bold mb-0.5 leading-tight ${isDarkMode ? 'text-[#CBD5E1]' : 'text-gray-200'}`}>التقدم</div>
                <div className={`text-sm sm:text-base font-black flex items-center gap-0.5 ${isDarkMode ? 'text-[#34D399]' : 'text-secondary'}`} dir="ltr">
                  <span>%</span><span>{toEasternArabic(stats.progress)}</span>
                </div>
              </div>
              <button 
                onClick={()=>setActiveFilter('all')} 
                className={`flex-1 lg:flex-none lg:w-28 rounded-xl py-2 px-1.5 flex flex-col items-center justify-center shadow-md transition-all min-w-[66px] text-center ${activeFilter==='all'?'bg-secondary text-white ring-2 ring-offset-1 ring-secondary':'bg-secondary text-white opacity-90'}`} 
              >
                <div className="text-[11px] sm:text-xs font-bold text-green-100 mb-0.5 leading-tight">الدروس</div>
                <div className="text-sm sm:text-base font-black">{toEasternArabic(stats.total)}</div>
              </button>
              <button 
                onClick={()=>setActiveFilter('completed')} 
                className={`flex-1 lg:flex-none lg:w-28 rounded-xl py-2 px-1.5 flex flex-col items-center justify-center border shadow-sm transition-all min-w-[66px] text-center ${
                  isDarkMode
                    ? (activeFilter==='completed'?'bg-[#064E3B]/50 border-[#10B981] ring-1 ring-[#10B981]':'bg-[#112A20] border-[#1E4233] hover:border-[#10B981]')
                    : (activeFilter==='completed'?'bg-green-50 border-green-500 ring-1 ring-green-500':'bg-white border-[#E2E8F0] hover:border-green-400')
                }`} 
              >
                <div className={`text-[11px] sm:text-xs font-bold mb-0.5 leading-tight ${isDarkMode ? 'text-[#34D399]' : 'text-[#0E9F6E]'}`}>المنجز</div>
                <div className={`text-sm sm:text-base font-black ${isDarkMode ? 'text-[#34D399]' : 'text-[#0E9F6E]'}`}>{toEasternArabic(stats.completed)}</div>
              </button>
              <button 
                onClick={()=>setActiveFilter('remaining')} 
                className={`flex-1 lg:flex-none lg:w-28 rounded-xl py-2 px-1.5 flex flex-col items-center justify-center shadow-md transition-all min-w-[66px] text-center ${activeFilter==='remaining'?'bg-red-600 text-white ring-2 ring-offset-1 ring-red-600':'bg-[#ef4444] text-white hover:bg-red-600'}`} 
              >
                <div className="text-[11px] sm:text-xs font-bold text-white mb-0.5 leading-tight">المتبقي</div>
                <div className="text-sm sm:text-base font-black text-white">{toEasternArabic(stats.remaining)}</div>
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 pt-0 z-10">
            <div className="max-w-4xl mx-auto space-y-4">
              {announcement && announcement.trim() !== "" && announcement !== dismissedAnnouncement && (
                <div className={`border-r-4 border-gold p-4 rounded-2xl shadow-sm flex items-start gap-3 animate-fade-in mb-2 relative ${isDarkMode ? 'bg-[#422006]/45 text-[#F1F5F9]' : 'bg-orange-50'}`} style={{ fontSize: '11px', lineHeight: '21px', marginBottom: '6px', marginTop: '-5px', paddingLeft: '14px', paddingTop: '9px' }}>
                  <button onClick={() => {
                    setDismissedAnnouncement(announcement);
                    localStorage.setItem('dismissedAnnouncement', announcement);
                  }} className="absolute top-2 left-2 text-gray-400 hover:text-red-500 transition-colors p-1" title="إخفاء الإشعار">
                    <i className="fas fa-times"></i>
                  </button>
                  <span className="text-gold text-xl shrink-0"><i className="fas fa-bullhorn animate-bounce"></i></span>
                  <div className="flex-1">
                    <h4 className="font-black text-gold text-xs sm:text-sm mb-0.5">تنبيه هام من الأستاذ 📢:</h4>
                    <p className={`text-sm sm:text-base font-bold leading-relaxed whitespace-pre-line ${isDarkMode ? 'text-[#F1F5F9]' : 'text-gray-800'}`} style={{ fontSize: '13px', textAlign: 'justify', lineHeight: '19.5px' }}>{announcement}</p>
                  </div>
                </div>
              )}
              
              {/* بنك الأخطاء - أعلى الوحدات، زر تفاعلي يظهر فقط عند وجود أخطاء غير محلولة */}
              {mistakesBank.length > 0 && (
                <div className={`w-full rounded-2xl border-2 shadow-sm overflow-hidden animate-fade-in ${
                  isDarkMode
                    ? 'bg-[#112A20] border-[#EF4444]/60'
                    : 'bg-white border-[#EF4444]/50'
                }`}>
                  <button
                    onClick={() => setShowMistakesBankDropdown(prev => !prev)}
                    className={`font-heading w-full py-3.5 px-4 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isDarkMode
                        ? 'bg-[#7F1D1D]/25 hover:bg-[#7F1D1D]/35 text-[#F1F5F9]'
                        : 'bg-[#FEF2F2] hover:bg-red-50 text-[#0F2E22]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <i className="fas fa-bullseye text-xl text-[#EF4444]"></i>
                      <span className="text-base sm:text-lg font-extrabold">بنك الأخطاء</span>
                      <span className="bg-[#EF4444] text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                        {toEasternArabic(mistakesBank.length)}
                      </span>
                    </div>
                    <i className={`fas fa-chevron-${showMistakesBankDropdown ? 'up' : 'down'} text-sm ${isDarkMode ? 'text-[#94A3B8]' : 'text-[#EF4444]'}`}></i>
                  </button>

                  {showMistakesBankDropdown && (
                    <div className="p-3 sm:p-4 space-y-2.5">
                      <button
                        onClick={() => {
                          const shuffledMistakes = shuffleArray(mistakesBank).map(q => {
                            if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
                              return { ...q, options: shuffleOptions(q.options) };
                            }
                            return q;
                          });
                          setActiveLesson({ id: 'mistakes_bank', title: 'بنك الأخطاء 🎯', questions: shuffledMistakes, completed: false });
                          setCurrentQIndex(0);
                          setUserAnswers([]);
                          setSkippedQuestions([]);
                          setTimeLeft(null);
                          setScreen('quiz');
                        }}
                        className="font-heading w-full bg-[#EF4444] hover:bg-red-600 text-white font-bold text-sm py-2.5 px-4 rounded-xl shadow-sm transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        اختبار الكل <i className="fas fa-play text-xs"></i>
                      </button>

                      {groupedMistakes.map((unitGroup) => (
                        <div
                          key={unitGroup.unitTitle}
                          className={`rounded-xl border overflow-hidden ${isDarkMode ? 'bg-[#081812]/50 border-[#1E4233]' : 'bg-[#F8FAF9] border-[#E2E8F0]'}`}
                        >
                          <div className={`px-3.5 py-2 flex items-center justify-between border-b ${isDarkMode ? 'border-[#1E4233] bg-[#112A20]/60' : 'border-[#E2E8F0] bg-white'}`}>
                            <span className={`font-heading text-[13px] sm:text-sm font-bold flex items-center gap-2 ${isDarkMode ? 'text-[#EAB308]' : 'text-[#0F2E22]'}`}>
                              <i className={`fas fa-layer-group text-xs ${isDarkMode ? 'text-[#EAB308]' : 'text-[#C59B27]'}`}></i>
                              {unitGroup.unitTitle}
                            </span>
                            <span className={`font-heading text-[11px] font-bold px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-[#1E4233] text-[#F1F5F9]' : 'bg-[#E2E8F0] text-[#0F2E22]'}`}>
                              {toEasternArabic(unitGroup.total)}
                            </span>
                          </div>
                          <div className={`divide-y ${isDarkMode ? 'divide-[#1E4233]' : 'divide-[#E2E8F0]'}`}>
                            {unitGroup.lessons.map((lessonGroup) => (
                              <button
                                key={`${unitGroup.unitTitle}_${lessonGroup.lessonTitle}`}
                                onClick={() => {
                                  const shuffledLessonMistakes = shuffleArray(lessonGroup.questions).map(q => {
                                    if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
                                      return { ...q, options: shuffleOptions(q.options) };
                                    }
                                    return q;
                                  });
                                  setActiveLesson({ id: 'mistakes_bank', title: `أخطاء: ${lessonGroup.lessonTitle}`, questions: shuffledLessonMistakes, completed: false });
                                  setCurrentQIndex(0);
                                  setUserAnswers([]);
                                  setSkippedQuestions([]);
                                  setTimeLeft(null);
                                  setScreen('quiz');
                                }}
                                className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
                                  isDarkMode ? 'hover:bg-[#1E4233]/50' : 'hover:bg-white'
                                }`}
                              >
                                <div className={`font-body font-bold text-[14px] sm:text-[15px] leading-snug ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                                  {lessonGroup.lessonTitle}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className={`font-body text-xs font-extrabold px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-[#7F1D1D]/40 text-red-200 border border-[#EF4444]/40' : 'bg-[#FEF2F2] text-[#EF4444] border border-[#EF4444]/30'}`}>
                                    {toEasternArabic(lessonGroup.questions.length)}
                                  </span>
                                  <i className={`fas fa-arrow-left text-xs ${isDarkMode ? 'text-[#10B981]' : 'text-[#0E9F6E]'}`}></i>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {stats.total === 0 ? (
                <div className={`rounded-3xl shadow-md border-2 p-8 text-center animate-fade-in flex flex-col items-center justify-center mt-4 ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
                  <i className="fas fa-book-reader text-6xl text-secondary mb-4 opacity-80"></i>
                  <h2 className={`text-2xl font-black mb-2 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>مرحباً بك في منصتنا</h2>
                  <p className={`text-lg font-bold ${isDarkMode ? 'text-[#94A3B8]' : 'text-slate-600'}`}>سيتم إضافة الدروس قريباً</p>
                </div>
              ) : (
                data.map(unit => {
                  if (unit.lessons.length === 0) return null;
                  if (activeFilter !== 'all' && !unit.lessons.some(l => activeFilter === 'completed' ? l.completed : !l.completed)) return null;
                  return (
                    <div key={unit.id} className={`rounded-2xl shadow-lg border overflow-hidden animate-fade-in backdrop-blur-md transition-all ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
                      <div className={`px-3.5 py-3 sm:px-4 sm:py-4 border-b cursor-pointer flex justify-between items-center transition-colors ${isDarkMode ? 'bg-[#081812]/50 border-[#1E4233] hover:bg-[#1E4233]/40' : 'bg-[#F8FAF9] border-[#E2E8F0] hover:bg-slate-100/70'}`}>
                        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 pl-2" onClick={() => toggleUnit(unit.id)}>
                          <h2 className={`text-[17px] sm:text-xl font-black leading-snug break-words ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>{unit.title}</h2>
                          <i className={`fas fa-chevron-${expandedUnits.includes(unit.id) ? 'up' : 'down'} text-sm shrink-0 ${isDarkMode ? 'text-[#94A3B8]' : 'text-primary'}`}></i>
                        </div>
                        {showResetButton !== 'hide' && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleResetUnit(unit.id); }}
                            title={`تصفير وحدة: ${unit.title}`}
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs transition-colors shrink-0 border ${
                              isDarkMode 
                                ? 'bg-rose-950/30 text-rose-300 border-rose-800/50 hover:bg-rose-900/50' 
                                : 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            <i className="fas fa-sync-alt"></i>
                          </button>
                        )}
                      </div>
                      {(expandedUnits.includes(unit.id) || activeFilter !== 'all') && (
                        <div className={`divide-y backdrop-blur-sm ${isDarkMode ? 'divide-[#1E4233]' : 'divide-[#E2E8F0]'}`} style={{ fontSize: '10px' }}>
                          {unit.lessons.filter(l => activeFilter === 'all' || (activeFilter === 'completed' ? l.completed : !l.completed)).map(lesson => (
                            <div 
                              key={lesson.id} 
                              onClick={() => { 
                                if (lesson.audio || lesson.video) {
                                  setLessonModalOptions(lesson);
                                } else {
                                  startQuizForLesson(lesson);
                                }
                              }} 
                              className={`px-4 py-3.5 sm:px-6 sm:py-5 flex justify-between items-center gap-3 cursor-pointer transition-colors ${isDarkMode ? 'hover:bg-[#1E4233]/40' : 'hover:bg-[#F8FAF9]'}`}
                            >
                              <div className={`font-bold text-[15px] sm:text-lg leading-snug ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>{formatLessonTitleJSX(lesson.title)}</div>
                              {lesson.completed ? <i className="fas fa-check-circle text-secondary text-xl sm:text-2xl shrink-0"></i> : <i className={`fas fa-play-circle text-xl sm:text-2xl shrink-0 ${isDarkMode ? 'text-[#94A3B8]/60' : 'text-slate-300'}`}></i>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              
              <div className="mt-4 mb-8 w-full z-10 shrink-0 flex flex-col gap-2.5 sm:gap-3">
                {(() => {
                  const mapQsCount = showMapsBank !== 'hide'
                    ? data.reduce((acc, unit) => acc + unit.lessons.reduce((la, l) => la + l.questions.filter(q => {
                        const hasImg = Boolean(q.image && q.image.trim() !== '');
                        const t = (q.type || '').trim().toLowerCase();
                        const txt = q.q || '';
                        return hasImg || t === 'map' || t === 'خريطة' || txt.includes('خريطة') || txt.includes('خرائط') || txt.includes('الخريطة');
                      }).length, 0), 0)
                    : 0;
                  const showMapsBtn = mapQsCount > 0;
                  return (
                    <div className={`grid gap-2 sm:gap-3 w-full ${showMapsBtn ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <button
                        onClick={handleOpenLeaderboard}
                        className={`font-heading w-full font-extrabold py-3.5 sm:py-4 px-2 sm:px-4 rounded-2xl shadow-sm transition-transform active:scale-95 flex justify-center items-center gap-1.5 sm:gap-2.5 border-2 cursor-pointer whitespace-nowrap ${isDarkMode ? 'bg-[#112A20] border-[#EAB308]/50 text-[#EAB308] hover:bg-[#1E4233]' : 'bg-[#C59B27]/10 border-[#C59B27]/50 text-[#0F2E22] hover:bg-[#C59B27]/20'}`}
                      >
                        <i className="fas fa-trophy text-lg sm:text-2xl animate-pulse text-gold shrink-0"></i>
                        <span className="text-[13px] sm:text-lg">أوائل الكنز</span>
                      </button>

                      {showMapsBtn && (
                        <button
                          type="button"
                          onClick={() => setShowMapsBankDropdown(true)}
                          className={`font-heading w-full font-extrabold py-3.5 sm:py-4 px-2 sm:px-4 rounded-2xl shadow-sm transition-transform active:scale-95 flex justify-center items-center gap-1.5 sm:gap-2.5 border-2 cursor-pointer whitespace-nowrap ${isDarkMode ? 'bg-[#112A20] border-[#10B981]/50 text-[#F1F5F9] hover:border-[#10B981]' : 'bg-white border-[#0E9F6E]/45 text-[#0F2E22] hover:border-[#0E9F6E]'}`}
                        >
                          <i className={`fas fa-map-marked-alt text-lg sm:text-2xl shrink-0 ${isDarkMode ? 'text-[#34D399]' : 'text-[#0E9F6E]'}`}></i>
                          <span className="text-[13px] sm:text-lg">بنك الخرائط</span>
                          <span className={`text-[10.5px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-full shrink-0 ${isDarkMode ? 'bg-[#10B981]/25 text-[#34D399] border border-[#10B981]/40' : 'bg-[#0E9F6E] text-white'}`}>
                            {toEasternArabic(mapQsCount)}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })()}

                {mapsList && mapsList.length > 0 && (
                  <button onClick={() => setScreen('maps')} className={`font-heading w-full font-extrabold py-3.5 sm:py-4 px-3 rounded-2xl shadow-sm transition-transform active:scale-95 flex justify-center items-center gap-2 border-2 cursor-pointer ${isDarkMode ? 'bg-[#112A20] border-[#1E4233] text-[#F1F5F9] hover:border-[#10B981]' : 'bg-white border-[#E2E8F0] text-[#0F2E22] hover:border-[#0E9F6E]'}`}>
                    <i className="fas fa-map-marked-alt text-lg sm:text-2xl animate-bounce text-secondary"></i>
                    <span className="text-[13.5px] sm:text-lg">الخرائط التفاعلية</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
                  <button
                    onClick={() => {
                      const appLink = window.location.href.split('?')[0];
                      const whatsappText = encodeURIComponent(`موسوعة الكنز التعليمي للأستاذ إسلام سعود 🌍\nأقوى منصة لمراجعة الدراسات الاجتماعية والتاريخ!\n\nادخل وسجل الآن مجاناً من هنا 👇:\n${appLink}`);
                      window.open(`https://wa.me/?text=${whatsappText}`, '_blank');
                    }}
                    className={`font-heading w-full font-extrabold py-3.5 sm:py-4 px-2 sm:px-4 rounded-2xl shadow-sm transition-transform active:scale-95 flex justify-center items-center gap-1.5 sm:gap-2.5 border-2 cursor-pointer whitespace-nowrap ${isDarkMode ? 'bg-[#064E3B]/40 border-[#10B981]/50 text-[#F1F5F9] hover:bg-[#064E3B]/60' : 'bg-[#ECFDF5] border-[#10B981]/50 text-[#0F2E22] hover:bg-emerald-100'}`}
                  >
                    <i className="fab fa-whatsapp text-lg sm:text-2xl text-secondary shrink-0"></i>
                    <span className="text-[13px] sm:text-lg">شارك المنصة</span>
                  </button>

                  <button
                    onClick={() => setShowMistakesNotebook(true)}
                    className={`font-heading w-full font-extrabold py-3.5 sm:py-4 px-2 sm:px-4 rounded-2xl shadow-sm transition-transform active:scale-95 flex justify-center items-center gap-1.5 sm:gap-2.5 border-2 cursor-pointer whitespace-nowrap ${
                      isDarkMode
                        ? 'bg-[#112A20] border-[#EAB308]/50 text-[#F1F5F9] hover:border-[#EAB308]'
                        : 'bg-[#C59B27]/10 border-[#C59B27]/50 text-[#0F2E22] hover:bg-[#C59B27]/20'
                    }`}
                  >
                    <i className="fas fa-book-open text-lg sm:text-2xl text-gold shrink-0"></i>
                    <span className="text-[13px] sm:text-lg">كشكول الأخطاء</span>
                    {mistakesNotebookHistory.length > 0 && (
                      <span className={`text-[10.5px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-full shrink-0 ${isDarkMode ? 'bg-[#EAB308]/20 text-[#EAB308] border border-[#EAB308]/40' : 'bg-white text-[#C59B27] border border-[#C59B27]/40'}`}>
                        {toEasternArabic(mistakesNotebookHistory.length)}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
    
    if (screen === 'maps') {
      return (
        <div className={`h-[100dvh] flex flex-col watermark-container ${isDarkMode ? 'bg-gray-900' : 'bg-[#F8FAF9]'}`}>
          <div className={`shadow-sm px-4 pt-4 pb-3 z-10 border-b-2 flex justify-between items-center w-full shrink-0 ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
            <div className="flex items-center gap-3">
              <i className="fas fa-map-marked-alt text-3xl sm:text-4xl text-secondary"></i>
              <div className={`font-black text-xl sm:text-2xl ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>الخرائط التفاعلية</div>
            </div>
            <button onClick={() => { setScreen('index'); setActiveMapUrl(null); }} className={`font-bold px-5 py-2.5 rounded-xl text-sm sm:text-base shadow-md active:scale-95 transition-transform flex items-center gap-2 ${isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-primary text-white'}`}>
              عودة <i className="fas fa-arrow-left"></i>
            </button>
          </div>
          
          <div className="flex-1 p-4 sm:p-6 z-10 flex flex-col">
            {activeMapUrl ? (
              <div className="w-full h-full relative rounded-3xl overflow-hidden border-4 border-indigo-200 shadow-2xl bg-white flex flex-col animate-fade-in">
                <div className="bg-indigo-100 px-4 py-2 flex justify-between items-center border-b border-indigo-200">
                  <span className="font-bold text-indigo-800"><i className="fas fa-info-circle ml-1"></i> تفاعل مع الخريطة</span>
                  <button onClick={() => setActiveMapUrl(null)} className="bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow font-black text-lg hover:bg-red-600 transition-colors">×</button>
                </div>
                <iframe src={activeMapUrl} className="flex-1 w-full border-0 bg-white" title="Interactive Map"></iframe>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-4 animate-fade-in">
                {mapsList && mapsList.map(map => (
                  <div key={map.id} onClick={() => setActiveMapUrl(map.url)} className={`p-8 rounded-3xl shadow-lg border-2 cursor-pointer transition-transform hover:-translate-y-2 flex flex-col items-center text-center relative overflow-hidden group ${isDarkMode ? 'bg-[#112A20] border-[#1E4233] hover:border-[#10B981]' : 'bg-white border-[#E2E8F0] hover:border-[#0E9F6E]'}`}>
                    <div className="absolute top-0 right-0 w-full h-2 bg-secondary transform scale-x-0 group-hover:scale-x-100 transition-transform origin-right"></div>
                    <i className={`fas fa-map-location-dot text-6xl transition-colors mb-4 block ${isDarkMode ? 'text-[#1E4233] group-hover:text-[#10B981]' : 'text-[#E2E8F0] group-hover:text-[#0E9F6E]'}`}></i>
                    <h3 className={`text-xl font-black mt-2 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>{map.title}</h3>
                    <span className={`mt-4 text-sm font-bold py-1 px-4 rounded-full border ${isDarkMode ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/40' : 'bg-[#ECFDF5] text-[#0E9F6E] border-[#0E9F6E]/30'}`}>فتح الخريطة</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }
    
    if (screen === 'quiz' && activeLesson && question) {
      return (
        <QuizScreen ctx={{
          activeLesson,
          clearFeedbackToastLater,
          currentAnswer,
          currentQIndex,
          feedbackToast,
          handleFinishQuiz,
          handleSkip,
          handleTouchEnd,
          handleTouchMove,
          handleTouchStart,
          isAnswered,
          isDarkMode,
          isDrawingMode,
          isFullscreen,
          pendingMultiSelections,
          question,
          screen,
          setCurrentQIndex,
          setFeedbackToast,
          setIsDarkMode,
          setIsDrawingMode,
          setPendingMultiSelections,
          setScreen,
          setShowQuizMapModal,
          setShowSkippedModal,
          setSkippedQuestions,
          setUserAnswers,
          setZoomedImageUrl,
          showConfirm,
          showQuizMapModal,
          showSkippedModal,
          skippedQuestions,
          timeLeft,
          toggleFullscreen,
          totalQs,
          userAnswers
        }} />
      );
    }
    
    if (screen === 'result' && activeLesson) {
      const totalQs = activeLesson.questions.length;
      const totalPoints = activeLesson.questions.reduce((sum, q) => sum + getQuestionMaxPoints(q), 0);
      const earnedPoints = activeLesson.questions.reduce((sum, q, idx) => sum + getAnswerEarnedPoints(userAnswers[idx], q), 0);
      const perc = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
      const scaledCorrectForUnit = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * totalQs) : 0;
      const hasMultiWeightedScore = totalPoints !== totalQs;
      const wrongConcepts = [...new Set(userAnswers.filter(a => !a.isCorrect).map(a => a.paragraph || a.concept || 'مراجعة عامة'))];
      const firstName = studentName ? studentName.split(' ')[0] : 'يا بطل';
      const earnedXP = earnedPoints * 10;
      
      // حساب نسبة استكمال الوحدة والدرجة الإجمالية
      const activeUnit = data.find(u => u.lessons.some(l => l.id === activeLesson.id));
      let totalUnitQs = 0;
      let totalUnitCorrect = 0;
      let allLessonsAttempted = true;

      if (activeUnit) {
        activeUnit.lessons.forEach(l => {
          totalUnitQs += l.questions.length;
          if (l.id === activeLesson.id) {
             const firstAttemptScore = lessonScores[l.id] !== undefined ? lessonScores[l.id] : scaledCorrectForUnit;
             totalUnitCorrect += Math.min(l.questions.length, firstAttemptScore);
          } else {
             if (lessonScores[l.id] !== undefined) {
                totalUnitCorrect += Math.min(l.questions.length, lessonScores[l.id]);
             } else {
                allLessonsAttempted = false;
             }
          }
        });
      }
      const unitPerc = totalUnitQs > 0 ? Math.min(100, Math.round((totalUnitCorrect / totalUnitQs) * 100)) : 0;
      const showUnitCert = allLessonsAttempted && unitPerc >= 90 && activeLesson.id !== 'mistakes_bank' && activeLesson.id !== 'maps_bank_practice';

      return (
        <div className="h-[100dvh] w-full flex items-center justify-center p-6 bg-[#F8FAF9] overflow-y-auto watermark-container">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 md:p-10 text-center border border-[#E2E8F0] border-t-8 border-t-primary my-auto animate-fade-in flex flex-col items-center">
            <i className={`fas ${perc===100?'fa-trophy text-gold':perc>=75?'fa-medal text-blue-500':'fa-book-open text-secondary'} text-7xl md:text-8xl mb-4 block`}></i>
            <div className={`text-5xl md:text-6xl font-black text-primary ${hasMultiWeightedScore ? 'mb-2' : 'mb-6'} flex justify-center items-center gap-1`} dir="ltr"><span>{toEasternArabic(perc)}</span><span>%</span></div>
            {hasMultiWeightedScore && (
              <div className="font-heading mb-6 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ECFDF5] border border-[#10B981]/40 text-primary text-sm sm:text-base font-extrabold">
                <span>الدرجة:</span>
                <span dir="ltr">{toEasternArabic(earnedPoints)} / {toEasternArabic(totalPoints)}</span>
              </div>
            )}
            <div className="w-full mb-8">
              
              {earnedXP > 0 && activeLesson.id !== 'mistakes_bank' && activeLesson.id !== 'maps_bank_practice' && (
                <div className="flex flex-col items-center gap-2 mb-6">
                  <div className="bg-yellow-100 text-yellow-800 font-black px-4 py-2 rounded-xl text-lg shadow-sm border border-yellow-300 inline-block">
                    +{toEasternArabic(earnedXP)} نقطة خبرة (XP) 🌟
                  </div>
                  <div className="bg-indigo-50 text-indigo-800 font-bold px-4 py-2 rounded-xl text-sm shadow-sm border border-indigo-200 w-full">
                    مستواك الحالي: {levelInfo.icon} <span className="font-black">{levelInfo.title}</span>
                  </div>
                  {badges.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mt-2 w-full">
                      {badges.includes('mistake_conqueror') && <div className="bg-slate-50 border border-slate-300 text-slate-800 px-3 py-1.5 rounded-xl text-xs font-black shadow-sm">🛡️ قاهر الأخطاء</div>}
                      {badges.includes('night_owl') && <div className="bg-indigo-50 border border-indigo-300 text-indigo-800 px-3 py-1.5 rounded-xl text-xs font-black shadow-sm">🦉 بطل الليل</div>}
                      {badges.includes('perfect_arrow') && <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 px-3 py-1.5 rounded-xl text-xs font-black shadow-sm">⚡ وسام السهم</div>}
                    </div>
                  )}
                </div>
              )}
              
              {showUnitCert && (
                <div className="space-y-4 mb-4">
                  <button
                    onClick={() => setShowCertModal(true)}
                    className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white font-black text-lg sm:text-xl py-3.5 px-6 rounded-2xl w-full hover:from-yellow-500 hover:to-yellow-700 transition-all shadow-lg border-2 border-yellow-300 animate-pulse flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <i className="fas fa-award text-2xl"></i> استلام شهادة إتمام الوحدة 📜
                  </button>
                </div>
              )}

              {perc === 100 && (
                <div className="space-y-4">
                  <p className="text-xl md:text-2xl font-bold text-primary leading-loose"><span className="text-gold font-black">عاش يا بطل!</span> لقد اجتزت (<span className="text-secondary font-black">{activeLesson.title}</span>) بنجاح.</p>
                  <div className="bg-[#ECFDF5] border border-[#10B981]/40 rounded-2xl p-4 shadow-sm inline-block w-full"><p className="text-lg font-black text-primary"><span className="text-gold">أ/ إسلام سعود:</span> {firstName}، أنا فخور بك!</p></div>
                </div>
              )}
              {perc >= 75 && perc < 100 && (
                <div className="space-y-4">
                  <p className="text-xl md:text-2xl font-bold text-primary leading-loose"><span className="text-gold font-black">عاش يا بطل!</span> لقد اجتزت (<span className="text-secondary font-black">{activeLesson.title}</span>) بنجاح.<span className="text-slate-600 mt-2 block text-lg">ولكن لضمان التقفيل، راجع هذه الأجزاء السريعة:</span><span className="text-primary block mt-1 font-black text-lg">({wrongConcepts.join('، ')})</span></p>
                  <div className="bg-[#ECFDF5] border border-[#10B981]/40 rounded-2xl p-4 shadow-sm inline-block w-full"><p className="text-lg font-black text-primary"><span className="text-gold">أ/ إسلام سعود:</span> {firstName}، أنا فخور بك!</p></div>
                </div>
              )}
              {perc < 75 && (
                <div className="space-y-4">
                  <p className="text-xl md:text-2xl font-bold text-primary leading-loose"><span className="text-[#EF4444] block mb-1">هناك أجزاء تحتاج تركيز:</span><span className="text-primary font-black block text-lg">({wrongConcepts.join('، ')})</span></p>
                  <div className="bg-[#C59B27]/10 border border-[#C59B27]/40 rounded-2xl p-4 shadow-sm inline-block w-full"><p className="text-base md:text-lg font-black text-primary"><span className="text-gold">أ/ إسلام سعود:</span> {firstName}، لا تنسَ مراجعة ما سبق، في كل الأحوال سوف أكون فخور بك بإذن الله ❤️</p></div>
                </div>
              )}
            </div>
            <div className="w-full flex flex-col gap-3">
              <button 
                onClick={()=>{
                  setScreen('index');
                }} 
                className="font-heading bg-primary text-white font-extrabold text-lg sm:text-2xl py-4 px-10 rounded-full w-full hover:bg-[#0E9F6E] transition-colors shadow-lg active:scale-95"
              >
                العودة للفهرس
              </button>
              
              {perc < 100 && (
                <button 
                  onClick={()=>{
                    const wrongQs = activeLesson.questions.filter((q, idx) => userAnswers[idx] && !userAnswers[idx].isCorrect);
                    const shuffledWrongQs = shuffleArray(wrongQs).map(q => {
                      if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
                        return { ...q, options: shuffleOptions(q.options) };
                      }
                      return q;
                    });
                    const newLesson = { ...activeLesson, questions: shuffledWrongQs };
                    setData(data.map(u=>({...u,lessons:u.lessons.map(l=>l.id===activeLesson.id?newLesson:l)})));
                    setActiveLesson(newLesson);
                    setUserAnswers([]);
                    setCurrentQIndex(0);
                    setSkippedQuestions([]);
                    const retryTime = getInitialTimeLeft(activeLesson.title, activeLesson.id, shuffledWrongQs.length);
                    timerDeadlineRef.current = (retryTime !== null && retryTime > 0) ? Date.now() + retryTime * 1000 : null;
                    timeUpHandledRef.current = null;
                    setTimeLeft(retryTime);
                    setScreen('quiz');
                  }} 
                  className="bg-rose-500 text-white font-black text-xl md:text-2xl py-4 px-10 rounded-full w-full hover:bg-rose-700 transition-colors shadow-lg active:scale-95 border-2 border-rose-600"
                >
                  إعادة اختبار الأخطاء فقط <i className="fas fa-redo-alt ml-2"></i>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    
    if (screen === 'admin') {
      return (
        <React.Suspense fallback={
          <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#F8FAF9] text-primary gap-3" dir="rtl">
            <i className="fas fa-circle-notch fa-spin text-4xl text-secondary"></i>
            <div className="font-heading text-base font-extrabold">جاري تحميل لوحة الإدارة...</div>
          </div>
        }>
          <AdminPanel ctx={{
            adminActiveTab,
            adminPendingReqs,
            adminResults,
            adminSchedules,
            adminScrollRef,
            adminSelectedUnit,
            adminSort,
            adminTabsDragRef,
            adminTabsRef,
            announcementInput,
            billingStartMonthInput,
            calculateAdminLeaderboard,
            data,
            expandedScheduleUnits,
            fetchAdminData,
            fetchMapQuestionsAdmin,
            fetchPublishSchedules,
            filterMonthsFromBillingStart,
            graceDayInput,
            handleActivateMonth,
            handleAdminCongratulateTier,
            handleApproveSubscription,
            handleBlockStudent,
            handleBulkUpdateSchedules,
            handleDownloadAdminCert,
            handleRejectSubscription,
            handleResetDevice,
            handleSaveLessonSchedule,
            handleSyncFromDrive,
            handleUnblockStudent,
            handleUpdateFee,
            honorSubTab,
            isLoading,
            isSyncingDrive,
            mapQuestionsAdmin,
            mapsBankUnlockMode,
            newFeeInput,
            openSettingSection,
            platformFee,
            prepaidMonthsInput,
            prepaidStartDayInput,
            resetMistakesBehavior,
            resultsGenderFilter,
            resultsSearchQuery,
            scheduleFilter,
            scheduleLoading,
            scheduleSavingKey,
            scheduleServerTime,
            screen,
            searchQuery,
            selectedResultStudent,
            selectedSubStudent,
            setAdminActiveTab,
            setAdminSelectedUnit,
            setAdminSort,
            setAnnouncementInput,
            setBillingStartMonthInput,
            setExpandedScheduleUnits,
            setGraceDayInput,
            setHonorSubTab,
            setInputPassword,
            setInputPhone,
            setIsLoading,
            setMapsBankUnlockMode,
            setMapsManagerTab,
            setNewFeeInput,
            setNewTermBillingStart,
            setNewTermClearAnnouncement,
            setNewTermClearDevices,
            setNewTermConfirmText,
            setNewTermPassword,
            setNewTermPasswordVisible,
            setNewTermSyncStudents,
            setOpenSettingSection,
            setPrepaidMonthsInput,
            setPrepaidStartDayInput,
            setResetMistakesBehavior,
            setResultsGenderFilter,
            setResultsSearchQuery,
            setScheduleFilter,
            setSchedulingModalItem,
            setScreen,
            setSearchQuery,
            setSelectedResultStudent,
            setSelectedSubStudent,
            setShowAdminScrollTop,
            setShowMapsBank,
            setShowMapsManagerModal,
            setShowNewTermModal,
            setShowPasswordInput,
            setShowResetButton,
            setStudentsList,
            setSubscriptionGenderFilter,
            setTimerCalcType,
            setTimerExamMinutes,
            setTimerMode,
            setTimerSecondsPerQ,
            setTimerUnitTargets,
            showAdminScrollTop,
            showAlert,
            showConfirm,
            showMapsBank,
            showResetButton,
            studentsList,
            subscriptionGenderFilter,
            timerCalcType,
            timerExamMinutes,
            timerMode,
            timerSecondsPerQ,
            timerUnitTargets
          }} />
        </React.Suspense>
      );
    }
    return null;
  };
  
  return (
    <React.Fragment>
      {renderScreen()}
      
      <Modals ctx={{
        activeLesson,
        closeDialog,
        currentUserStats,
        data,
        dialog,
        downloadTierBoard,
        executeFullReset,
        executeUnitReset,
        expandedMapManagerUnits,
        expandedMapsBankUnits,
        expandedNotebookLessons,
        expandedNotebookUnits,
        fetchMapQuestionsAdmin,
        formatAudioTime,
        formatLessonTitleJSX,
        globalAudio,
        globalAudioDuration,
        globalAudioRef,
        globalAudioTime,
        groupedNotebookHistory,
        handleClearLessonMap,
        handleClearQuestionMap,
        handleGlobalAudioLoadedMetadata,
        handleGlobalAudioSeek,
        handleGlobalAudioTimeUpdate,
        handleResetForNewTerm,
        handleReuseQuestionMapUrl,
        handleSaveLessonSchedule,
        handleUploadLessonMap,
        handleUploadQuestionMap,
        installTab,
        isAudioLoading,
        isDarkMode,
        isGlobalAudioPlaying,
        isLoadingLeaderboard,
        isResettingNewTerm,
        lastUploadedMapUrl,
        leaderboardData,
        lessonMapMode,
        lessonModalOptions,
        lessonScores,
        mapQuestionsAdmin,
        mapQuestionsLoading,
        mapUploadingRow,
        mapsBankUnlockMode,
        mapsManagerTab,
        mistakesNotebookHistory,
        newTermBillingStart,
        newTermClearAnnouncement,
        newTermClearDevices,
        newTermConfirmText,
        newTermPassword,
        newTermPasswordVisible,
        newTermSyncStudents,
        playLessonAudio,
        playbackRate,
        resetConfirmState,
        scheduleSavingKey,
        schedulingModalItem,
        screen,
        setActiveLesson,
        setCurrentQIndex,
        setExpandedMapManagerUnits,
        setExpandedMapsBankUnits,
        setExpandedNotebookLessons,
        setExpandedNotebookUnits,
        setGlobalAudio,
        setInstallTab,
        setIsAudioLoading,
        setIsGlobalAudioPlaying,
        setLessonMapMode,
        setLessonModalOptions,
        setMapsManagerTab,
        setNewTermBillingStart,
        setNewTermClearAnnouncement,
        setNewTermClearDevices,
        setNewTermConfirmText,
        setNewTermPassword,
        setNewTermPasswordVisible,
        setNewTermSyncStudents,
        setResetConfirmState,
        setSchedulingModalItem,
        setScreen,
        setShowCertModal,
        setShowIOSInstallGuide,
        setShowLeaderboard,
        setShowMapsBankDropdown,
        setShowMapsManagerModal,
        setShowMistakesNotebook,
        setShowNewTermModal,
        setShowWhyModal,
        setSkippedQuestions,
        setTimeLeft,
        setTimerUnitTargets,
        setUserAnswers,
        setZoomedImageUrl,
        showCertModal,
        showIOSInstallGuide,
        showLeaderboard,
        showMapsBankDropdown,
        showMapsManagerModal,
        showMistakesNotebook,
        showNewTermModal,
        showWhyModal,
        startQuizForLesson,
        studentName,
        timeUpHandledRef,
        timerDeadlineRef,
        timerMode,
        timerUnitTargets,
        toggleGlobalAudio,
        togglePlaybackRate,
        userAnswers,
        zoomedImageUrl
      }} />
    </React.Fragment>
  );
}
