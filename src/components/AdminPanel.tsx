import React from 'react';
import { GroupedResult, Lesson, PendingRequest, Student, TestResult, Unit } from '../types';
import {
  API_URL,
  SECRET_API_KEY,
  formatPhoneStr,
  isAmbiguousOldQuiz,
  matchQuizToCurrent,
  normalizeLessonName,
  normalizeScore,
  toEasternArabic
} from '../utils';

export default function AdminPanel({ ctx }: { ctx: Record<string, any> }) {
  const {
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
  } = ctx;

    if (screen === 'admin') {
      const calculateAdminCertificates = () => {
        const certStudents: { name: string; phone: string; avg: number; unitTitle: string; totalScore?: number }[] = [];
        
        const unitsToProcess = adminSelectedUnit === 'all' 
          ? [] // تتم معالجة "الكل" بشكل مستقل
          : data.filter(u => u.id === adminSelectedUnit);
      
        if (adminSelectedUnit !== 'all' && unitsToProcess.length === 0) return [];
        
        const currentValidLessons = data.flatMap(u => u.lessons.map(l => l.title));
        
        adminResults.forEach(student => {
          const firstScores: Record<string, number> = {};
          
          student.tests.forEach(t => {
            if (isAmbiguousOldQuiz(t.quiz)) return;
            
            if (t.quiz.includes('تصفير') || String(t.score).includes('تصفير')) {
              if (t.quiz.includes('تصفير الوحدة')) { 
                const unitTitleToReset = t.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                const unitToReset = data.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                if (unitToReset) {
                    unitToReset.lessons.forEach(l => delete firstScores[l.title]);
                }
              }
              else {
                for(let key in firstScores) delete firstScores[key];
              }
              return;
            }
            
            const mappedTitle = matchQuizToCurrent(t.quiz, currentValidLessons);
            if (mappedTitle) {
                  const sc = normalizeScore(t.score);
                  if (firstScores[mappedTitle] === undefined) {
                    firstScores[mappedTitle] = sc;
                  }
            }
          });

          if (adminSelectedUnit === 'all') {
            let totalPerc = 0;
            let attemptedCount = 0;
            
            currentValidLessons.forEach(lTitle => {
              if (firstScores[lTitle] !== undefined) {
                attemptedCount++;
                totalPerc += firstScores[lTitle];
              }
            });
            
            if (attemptedCount > 0) {
               const overallAvg = Math.min(100, Math.round(totalPerc / attemptedCount));
               certStudents.push({ 
                 name: student.name, 
                 phone: student.phone, 
                 avg: overallAvg, 
                 unitTitle: `شامل (${toEasternArabic(attemptedCount)} دروس)`,
                 totalScore: totalPerc
               });
            }
          } else {
            unitsToProcess.forEach(selectedUnitObj => {
              let allLessonsAttempted = true;
              let totalPerc = 0;

              selectedUnitObj.lessons.forEach(l => {
                if (firstScores[l.title] === undefined) {
                  allLessonsAttempted = false;
                } else {
                  totalPerc += firstScores[l.title];
                }
              });
        
              if (allLessonsAttempted && selectedUnitObj.lessons.length > 0) {
                const unitAvg = Math.min(100, Math.round(totalPerc / selectedUnitObj.lessons.length));
                if (unitAvg >= 90) {
                  certStudents.push({ name: student.name, phone: student.phone, avg: unitAvg, unitTitle: selectedUnitObj.title, totalScore: totalPerc });
                }
              }
            });
          }
        });
      
        if (adminSelectedUnit === 'all') {
          return certStudents.sort((a, b) => {
            if (b.totalScore !== a.totalScore) return (b.totalScore || 0) - (a.totalScore || 0);
            return b.avg - a.avg;
          });
        } else {
          return certStudents.sort((a, b) => b.avg - a.avg);
        }
      };

      const formatAdminQuizName = (name: string) => {
        if (!name) return null;
        const regex = /(الوحدة\s+[\u0600-\u06FF]+|الدرس\s+[\u0600-\u06FF]+|تصفير\s*[^:]*|بنك الأخطاء\s*[^\s:]*)/g;
        const parts = name.split(regex);
        return parts.map((part, idx) => {
          if (part.startsWith('الوحدة')) return <span key={idx} className="text-rose-600 font-black">{part}</span>;
          if (part.startsWith('الدرس')) return <span key={idx} className="text-emerald-600 font-black">{part}</span>;
          if (part.startsWith('تصفير')) return <span key={idx} className="text-red-600 font-black">{part}</span>;
          if (part.startsWith('بنك الأخطاء')) return <span key={idx} className="text-rose-500 font-black">{part}</span>;
          return <span key={idx} className="text-indigo-600 font-black">{part}</span>;
        });
      };

      return (
        <div className="h-[100dvh] w-full flex flex-col bg-[#F8FAF9] watermark-container">
          <div className="bg-primary text-white px-4 pt-3 md:pt-4 lg:pt-3 pb-3 flex justify-between items-center z-10 border-b-4 border-gold flex-wrap gap-y-3 shadow-md shrink-0">
            <div className="flex items-center gap-3 shrink-0 justify-start">
              <i className="fas fa-graduation-cap text-2xl sm:text-3xl md:text-4xl text-gold shrink-0"></i>
              <div className="flex flex-col items-start text-right">
                <div className="flex items-center gap-1 font-black text-xl sm:text-2xl leading-none mb-1"><span className="text-gold">موسوعة</span><span className="text-white">الكنز التعليمي</span></div>
                <div className="text-[10px] sm:text-xs font-bold flex gap-1"><span className="text-gray-300">الإدارة</span></div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 shrink-0">
              <button onClick={() => setScreen('index')} className="bg-blue-600 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm hover:bg-blue-500 transition-all shadow-sm border border-blue-500 flex items-center gap-2"><i className="fas fa-book-reader"></i> طالب</button>
              <button onClick={() => fetchAdminData(true)} disabled={isLoading} className="bg-emerald-600 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm hover:bg-emerald-500 transition-all shadow-sm border border-emerald-500 flex items-center gap-2 cursor-pointer disabled:opacity-60"><i className={`fas fa-sync-alt ${isLoading ? 'fa-spin' : ''}`}></i> تحديث</button>
              <button onClick={() => { setInputPhone(''); setInputPassword(''); setShowPasswordInput(false); setScreen('home'); }} className="bg-rose-600 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm hover:bg-rose-500 transition-all shadow-sm border border-rose-500 flex items-center gap-2"><i className="fas fa-sign-out-alt"></i> خروج</button>
            </div>
          </div>
          
          <div 
            className="flex-1 overflow-y-auto px-4 pb-4 pt-0 md:pt-4 z-10 flex flex-col md:flex-row gap-3 md:gap-6"
            ref={adminScrollRef}
            onScroll={(e) => setShowAdminScrollTop(e.currentTarget.scrollTop > 300)}
          >
            <div className="sticky top-0 md:top-4 z-20 bg-[#F8FAF9] pt-3 pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:py-0 md:bg-transparent md:self-start md:w-64 shrink-0">
              <div
                ref={adminTabsRef}
                onMouseDown={(e) => {
                  const el = adminTabsRef.current;
                  if (!el) return;
                  adminTabsDragRef.current = { isDown: true, startX: e.pageX, scrollLeft: el.scrollLeft, moved: false };
                }}
                onMouseMove={(e) => {
                  const el = adminTabsRef.current;
                  if (!el || !adminTabsDragRef.current.isDown) return;
                  const walk = e.pageX - adminTabsDragRef.current.startX;
                  if (Math.abs(walk) > 4) adminTabsDragRef.current.moved = true;
                  el.scrollLeft = adminTabsDragRef.current.scrollLeft - walk;
                }}
                onMouseUp={() => { adminTabsDragRef.current.isDown = false; }}
                onMouseLeave={() => { adminTabsDragRef.current.isDown = false; }}
                onClickCapture={(e) => {
                  if (adminTabsDragRef.current.moved) {
                    e.preventDefault();
                    e.stopPropagation();
                    adminTabsDragRef.current.moved = false;
                  }
                }}
                onWheel={(e) => {
                  const el = adminTabsRef.current;
                  if (!el || el.scrollWidth <= el.clientWidth) return;
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    el.scrollLeft -= e.deltaY;
                  }
                }}
                className="w-full bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-2 sm:p-2.5 flex flex-row md:flex-col overflow-x-auto no-scrollbar touch-pan-x cursor-grab active:cursor-grabbing select-none gap-1.5 sm:gap-2"
              >
                <button onClick={() => setAdminActiveTab('results')} className={`font-heading shrink-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap text-right transition-all flex items-center gap-1.5 sm:gap-2.5 cursor-pointer ${adminActiveTab==='results'?'bg-primary text-white shadow-md':'text-primary bg-[#F8FAF9] border border-[#E2E8F0] hover:bg-slate-100'}`}><i className="fas fa-chart-bar w-4 text-center"></i> النتائج والمتابعة</button>
                <button onClick={() => setAdminActiveTab('settings')} className={`font-heading shrink-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap text-right transition-all flex items-center gap-1.5 sm:gap-2.5 cursor-pointer ${adminActiveTab==='settings'?'bg-primary text-white shadow-md':'text-primary bg-[#F8FAF9] border border-[#E2E8F0] hover:bg-slate-100'}`}><i className="fas fa-cog w-4 text-center"></i> الإعدادات</button>
                <button onClick={() => { setAdminActiveTab('publish'); fetchPublishSchedules(); }} className={`font-heading shrink-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap text-right transition-all flex items-center gap-1.5 sm:gap-2.5 cursor-pointer ${adminActiveTab==='publish'?'bg-primary text-white shadow-md':'text-primary bg-[#F8FAF9] border border-[#E2E8F0] hover:bg-slate-100'}`}><i className="fas fa-calendar-alt w-4 text-center text-secondary"></i> النشر والجدولة {adminSchedules.filter(s => s.effectiveStatus === 'pending').length > 0 && <span className="bg-amber-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">{adminSchedules.filter(s => s.effectiveStatus === 'pending').length}</span>}</button>
                <button onClick={() => setAdminActiveTab('search')} className={`font-heading shrink-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap text-right transition-all flex items-center gap-1.5 sm:gap-2.5 cursor-pointer ${adminActiveTab==='search'?'bg-primary text-white shadow-md':'text-primary bg-[#F8FAF9] border border-[#E2E8F0] hover:bg-slate-100'}`}><i className="fas fa-search-dollar w-4 text-center"></i> الاشتراكات</button>
                <button onClick={() => setAdminActiveTab('requests')} className={`font-heading shrink-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap text-right transition-all flex items-center gap-1.5 sm:gap-2.5 cursor-pointer ${adminActiveTab==='requests'?'bg-primary text-white shadow-md':'text-primary bg-[#F8FAF9] border border-[#E2E8F0] hover:bg-slate-100'}`}><i className="fas fa-user-clock w-4 text-center"></i> الطلبات {adminPendingReqs.length>0&&<span className="bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center animate-pulse">{adminPendingReqs.length}</span>}</button>
                <button onClick={() => setAdminActiveTab('leaderboard')} className={`font-heading shrink-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap text-right transition-all flex items-center gap-1.5 sm:gap-2.5 cursor-pointer ${adminActiveTab==='leaderboard'||adminActiveTab==='certificates'?'bg-primary text-white shadow-md':'text-primary bg-[#F8FAF9] border border-[#E2E8F0] hover:bg-slate-100'}`}><i className="fas fa-trophy w-4 text-center text-gold"></i> الشرف والشهادات</button>
              </div>
            </div>
            
            <div className="flex-1 w-full space-y-6 min-w-0">
              {adminActiveTab === 'results' && (() => {
                const normalizeResGender = (raw?: string): 'boys' | 'girls' | '' => {
                  const g = String(raw || '').trim().toLowerCase();
                  if (g === 'boys' || g === 'boy' || g === 'male' || g === 'بنين' || g === 'ولد' || g === 'ذكر') return 'boys';
                  if (g === 'girls' || g === 'girl' || g === 'female' || g === 'بنات' || g === 'بنت' || g === 'أنثى' || g === 'انثى') return 'girls';
                  return '';
                };
                const getStudentGender = (phone: string, name: string): 'boys' | 'girls' | '' => {
                  const fPhone = formatPhoneStr(phone);
                  const stRecord = studentsList[fPhone] || studentsList[phone];
                  if (stRecord) {
                    const stArr = Array.isArray(stRecord) ? stRecord : [stRecord];
                    const matched = (stArr as Student[]).find(st => st.name.trim() === (name || '').trim()) || (stArr.length === 1 ? (stArr[0] as Student) : undefined);
                    const found = normalizeResGender(matched?.gender);
                    if (found) return found;
                  }
                  const trimmedName = (name || '').trim();
                  if (trimmedName) {
                    for (const arr of Object.values(studentsList)) {
                      const stArr = Array.isArray(arr) ? arr : [arr];
                      const matched = (stArr as Student[]).find(st => st.name.trim() === trimmedName);
                      if (matched) {
                        const found = normalizeResGender(matched.gender);
                        if (found) return found;
                      }
                    }
                  }
                  return '';
                };

                const currentValidLessons = data.flatMap(u => u.lessons.map(l => l.title));
                const reqKeywords = ['زراع', 'رع', 'تعدين', 'صناع', 'يولي', 'فلسطين', 'كتوبر', 'صراع', 'يناير'];
                const requiredCurrentTitles = currentValidLessons.filter(title =>
                  reqKeywords.some(kw => normalizeLessonName(title).includes(normalizeLessonName(kw)))
                );

                const getUniqueActiveTests = (tests: TestResult[]) => {
                  if (!tests || tests.length === 0) return [];
                  const firstScores: Record<string, number> = {};
                  const resetTitles = new Set<string>();
                  tests.forEach(t => {
                    if (t.quiz.includes('تصفير') || String(t.score).includes('تصفير')) {
                      if (t.quiz.includes('تصفير الوحدة')) {
                        const unitTitleToReset = t.quiz.replace(/.*تصفير الوحدة.*?:/, '').trim();
                        const unitToReset = data.find(u => normalizeLessonName(u.title) === normalizeLessonName(unitTitleToReset));
                        if (unitToReset) {
                          unitToReset.lessons.forEach(l => resetTitles.add(normalizeLessonName(l.title)));
                        }
                      }
                      return;
                    }
                    const mappedTitle = matchQuizToCurrent(t.quiz, currentValidLessons);
                    if (mappedTitle) {
                      const normTitle = normalizeLessonName(mappedTitle);
                      if (!resetTitles.has(normTitle)) {
                        const sc = normalizeScore(t.score);
                        firstScores[mappedTitle] = sc;
                      }
                    }
                  });
                  return Object.keys(firstScores);
                };

                const list = [...adminResults];
                const activeNames = new Set(adminResults.map(r => r.name ? r.name.trim() : ''));
                const inactive: GroupedResult[] = [];
                Object.entries(studentsList).forEach(([phone, arr]) => {
                  const stArr = Array.isArray(arr) ? arr : [arr];
                  stArr.forEach(st => {
                    if (st && st.name && !activeNames.has(st.name.trim())) {
                      inactive.push({ name: st.name, phone: phone, tests: [] });
                    }
                  });
                });

                let baseList = [...list, ...inactive];
                if (adminSort === 'none') {
                  baseList = inactive.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
                } else if (adminSort === 'most') {
                  baseList = list.sort((a, b) => getUniqueActiveTests(b.tests).length - getUniqueActiveTests(a.tests).length);
                } else if (adminSort === 'least') {
                  baseList = list.sort((a, b) => getUniqueActiveTests(a.tests).length - getUniqueActiveTests(b.tests).length);
                } else if (adminSort === 'blocked') {
                  baseList = baseList.filter(s => {
                    const stRecord = studentsList[s.phone];
                    const stArr = stRecord ? (Array.isArray(stRecord) ? stRecord : [stRecord]) : [];
                    const matchedSt = stArr.find(st => st.name.trim() === (s.name || '').trim());
                    return matchedSt && (matchedSt as any).isBlocked;
                  }).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
                } else {
                  baseList = list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
                }

                const searchMatchedList = resultsSearchQuery.trim()
                  ? baseList.filter(s => {
                      const q = resultsSearchQuery.trim().toLowerCase();
                      return (s.name && String(s.name).toLowerCase().includes(q)) || (s.phone && String(s.phone).includes(q));
                    })
                  : baseList;

                const boysCount = searchMatchedList.filter(s => getStudentGender(s.phone, s.name) === 'boys').length;
                const girlsCount = searchMatchedList.filter(s => getStudentGender(s.phone, s.name) === 'girls').length;
                const displayList = resultsGenderFilter === 'all'
                  ? searchMatchedList
                  : searchMatchedList.filter(s => getStudentGender(s.phone, s.name) === resultsGenderFilter);

                const getNameColor = (testsCount: number) => {
                  if (testsCount === 0) return 'text-rose-600';
                  if (testsCount > 5) return 'text-emerald-700';
                  return 'text-blue-700';
                };

                let defaultColorClass = 'text-blue-700';
                if (adminSort === 'most') defaultColorClass = 'text-emerald-700';
                else if (adminSort === 'least') defaultColorClass = 'text-orange-600';
                else if (adminSort === 'none') defaultColorClass = 'text-rose-600';
                else if (adminSort === 'blocked') defaultColorClass = 'text-gray-900';

                const canShowActionsBase = adminSort === 'none' || adminSort === 'blocked';

                const activeResultStudent = selectedResultStudent
                  ? (() => {
                      const trimmedSel = selectedResultStudent.name.trim();
                      const foundInAll = [...list, ...inactive].find(
                        s => (s.name || '').trim() === trimmedSel && formatPhoneStr(s.phone) === formatPhoneStr(selectedResultStudent.phone)
                      ) || [...list, ...inactive].find(s => (s.name || '').trim() === trimmedSel);
                      const phoneVal = foundInAll?.phone || selectedResultStudent.phone;
                      const nameVal = foundInAll?.name || selectedResultStudent.name;
                      const testsVal = foundInAll?.tests || [];
                      const fPhone = formatPhoneStr(phoneVal);
                      const stRec = studentsList[fPhone] || studentsList[phoneVal];
                      const stArr = stRec ? (Array.isArray(stRec) ? stRec : [stRec]) : [];
                      const matchedSt = (stArr as Student[]).find(s => s.name.trim() === nameVal.trim());
                      const isBlockedVal = matchedSt ? Boolean((matchedSt as any).isBlocked) : false;
                      const genderVal = getStudentGender(phoneVal, nameVal);
                      const testCountVal = getUniqueActiveTests(testsVal).length;
                      const origStatusVal = matchedSt ? String((matchedSt as any).originalStatus || '').trim() : '';
                      const isExemptVal = origStatusVal.includes('معفي') || origStatusVal.includes('معفى');
                      const isDroppedVal = origStatusVal.includes('منقطع') || origStatusVal.includes('موقوف');
                      const filteredMissingVal = matchedSt ? filterMonthsFromBillingStart(matchedSt.missingMonths) : [];
                      const isPaidVal = matchedSt ? Boolean(matchedSt.isPaid || filteredMissingVal.length === 0) : false;
                      const subLabel = !matchedSt
                        ? ''
                        : isExemptVal
                          ? 'معفي'
                          : isDroppedVal
                            ? 'منقطع'
                            : isPaidVal
                              ? 'سداد'
                              : `متأخر (${filteredMissingVal.join('، ')})`;
                      const subKind: 'exempt' | 'dropped' | 'paid' | 'overdue' | 'unknown' = !matchedSt
                        ? 'unknown'
                        : isExemptVal
                          ? 'exempt'
                          : isDroppedVal
                            ? 'dropped'
                            : isPaidVal
                              ? 'paid'
                              : 'overdue';
                      const scoresArr = testsVal
                        .filter(t => !String(t.quiz || '').includes('تصفير') && !String(t.score || '').includes('تصفير'))
                        .map(t => normalizeScore(t.score));
                      const avgScoreVal = scoresArr.length > 0
                        ? Math.round(scoresArr.reduce((a, b) => a + b, 0) / scoresArr.length)
                        : null;
                      return {
                        name: nameVal,
                        phone: phoneVal,
                        tests: testsVal,
                        isBlocked: isBlockedVal,
                        gender: genderVal,
                        realTestCount: testCountVal,
                        subLabel,
                        subKind,
                        filteredMissing: filteredMissingVal,
                        avgScore: avgScoreVal
                      };
                    })()
                  : null;

                return (
                <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                  <div className="bg-white px-2.5 sm:px-3.5 py-2 sm:py-2.5 border-b border-[#E2E8F0] space-y-1.5">
                    {/* السطر الأول: العنوان + عدد الطلاب (مضغوط للموبايل) */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center text-xs shrink-0">
                          <i className="fas fa-chart-line"></i>
                        </span>
                        <h2 className="font-heading text-[13px] sm:text-base font-extrabold text-primary truncate">نتائج ومتابعة الطلاب</h2>
                      </div>
                      <span className="font-heading text-[10.5px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F8FAF9] text-primary border border-[#E2E8F0] shrink-0">
                        {toEasternArabic(displayList.length)} {displayList.length === 1 ? 'طالب' : 'طلاب'}
                      </span>
                    </div>

                    {/* السطر الثاني: البحث */}
                    <div className="relative">
                      <i className="fas fa-search absolute top-1/2 -translate-y-1/2 right-2.5 text-slate-400 text-[11px] pointer-events-none"></i>
                      <input
                        type="text"
                        placeholder="بحث بالاسم أو الهاتف..."
                        className="font-body border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary rounded-lg pr-8 pl-7 py-1.5 w-full outline-none text-xs font-bold text-primary placeholder:text-slate-400 transition-colors"
                        value={resultsSearchQuery}
                        onChange={e => setResultsSearchQuery(e.target.value)}
                      />
                      {resultsSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setResultsSearchQuery('')}
                          className="absolute top-1/2 -translate-y-1/2 left-2 w-4.5 h-4.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center text-[9px] cursor-pointer"
                          title="مسح البحث"
                        >
                          <i className="fas fa-times"></i>
                        </button>
                      )}
                    </div>

                    {/* السطر الثالث: تصفية الكل / بنين / بنات بألوان فاتحة مميزة */}
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        {
                          id: 'all' as const,
                          label: 'الكل',
                          count: searchMatchedList.length,
                          icon: 'fa-users',
                          activeCls: 'bg-primary text-white border-primary shadow-sm',
                          idleCls: 'bg-emerald-50/80 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70'
                        },
                        {
                          id: 'boys' as const,
                          label: 'بنين',
                          count: boysCount,
                          icon: 'fa-male',
                          activeCls: 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm',
                          idleCls: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100/70'
                        },
                        {
                          id: 'girls' as const,
                          label: 'بنات',
                          count: girlsCount,
                          icon: 'fa-female',
                          activeCls: 'bg-pink-600 text-white border-pink-600 shadow-sm',
                          idleCls: 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100/70'
                        }
                      ].map(gBtn => (
                        <button
                          key={gBtn.id}
                          type="button"
                          onClick={() => setResultsGenderFilter(gBtn.id)}
                          className={`font-heading py-1 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                            resultsGenderFilter === gBtn.id ? gBtn.activeCls : gBtn.idleCls
                          }`}
                        >
                          <i className={`fas ${gBtn.icon} text-[9.5px]`}></i>
                          <span>{gBtn.label}</span>
                          <span className={`text-[9.5px] px-1 rounded-full ${
                            resultsGenderFilter === gBtn.id ? 'bg-white/25 text-white' : 'bg-white/85 text-slate-700'
                          }`}>
                            {toEasternArabic(gBtn.count)}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* السطر الرابع: تبويبات الترتيب والحالة بألوان فاتحة ومقاس مضغوط */}
                    <div className="space-y-1 pt-1 border-t border-[#E2E8F0]/70">
                      <div className="grid grid-cols-3 gap-1">
                        <button type="button" onClick={() => setAdminSort('alpha')} className={`font-heading py-1.5 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-all flex justify-center items-center gap-1 border cursor-pointer whitespace-nowrap ${adminSort === 'alpha' ? 'bg-sky-600 border-sky-700 text-white shadow-sm' : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'}`}><i className="fas fa-sort-alpha-down text-[10px]"></i> الأبجدية</button>
                        <button type="button" onClick={() => setAdminSort('most')} className={`font-heading py-1.5 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-all flex justify-center items-center gap-1 border cursor-pointer whitespace-nowrap ${adminSort === 'most' ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm' : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'}`}><i className="fas fa-fire text-[10px]"></i> تفاعلاً</button>
                        <button type="button" onClick={() => setAdminSort('least')} className={`font-heading py-1.5 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-all flex justify-center items-center gap-1 border cursor-pointer whitespace-nowrap ${adminSort === 'least' ? 'bg-amber-500 border-amber-600 text-white shadow-sm' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'}`}><i className="fas fa-battery-quarter text-[10px]"></i> تكاسلاً</button>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <button type="button" onClick={() => setAdminSort('none')} className={`font-heading py-1.5 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-all flex justify-center items-center gap-1 border cursor-pointer whitespace-nowrap ${adminSort === 'none' ? 'bg-rose-600 border-rose-700 text-white shadow-sm' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'}`}><i className="fas fa-ghost text-[10px]"></i> لم يدخلوا</button>
                        <button type="button" onClick={() => setAdminSort('blocked')} className={`font-heading py-1.5 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-all flex justify-center items-center gap-1 border cursor-pointer whitespace-nowrap ${adminSort === 'blocked' ? 'bg-slate-800 border-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'}`}><i className="fas fa-user-lock text-[10px]"></i> المحظورين</button>
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5">
                    <React.Fragment>
                          {adminSort === 'none' && (
                            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 bg-rose-50 border border-rose-200 p-3 rounded-xl gap-3 shadow-sm">
                              <span className="text-rose-800 font-black text-sm">
                                <i className="fas fa-ghost ml-1"></i>
                                إجمالي غير المتفاعلين: {toEasternArabic(displayList.length)}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                <button 
                                  onClick={() => {
                                    const inactiveToBlock = displayList.filter(s => {
                                      if (getUniqueActiveTests(s.tests).length > 0) return false;
                                      const stRecord = studentsList[s.phone];
                                      const stArr = stRecord ? (Array.isArray(stRecord) ? stRecord : [stRecord]) : [];
                                      const matchedSt = stArr.find(student => student.name.trim() === (s.name || '').trim());
                                      return matchedSt && !(matchedSt as any).isBlocked;
                                    });

                                    if (inactiveToBlock.length === 0) {
                                      showAlert('لا يوجد طلاب غير متفاعلين (وغير محظورين مسبقاً) لحظرهم.');
                                      return;
                                    }
                                    showConfirm(`هل أنت متأكد من حظر الطلاب غير المتفاعلين (وعددهم ${inactiveToBlock.length} طالب) دفعة واحدة؟\n(لن يتم حظر أي طالب متفاعل أو محظور مسبقاً).`, async () => {
                                      setIsLoading(true);
                                      setStudentsList(prev => {
                                        const newList = { ...prev };
                                        inactiveToBlock.forEach(st => {
                                          if (newList[st.phone]) {
                                            const listArr = Array.isArray(newList[st.phone]) ? newList[st.phone] : [newList[st.phone]];
                                            newList[st.phone] = (listArr as Student[]).map(s => 
                                              s.name.trim() === (st.name || '').trim() ? { ...s, isBlocked: true } as unknown as Student : s
                                            );
                                          }
                                        });
                                        return newList;
                                      });
                                      
                                      try {
                                        const studentsPayload = inactiveToBlock.map(st => ({ phone: st.phone, name: st.name }));
                                        await fetch(API_URL, { 
                                          method: 'POST', 
                                          body: JSON.stringify({ action: 'blockMultipleStudents', students: studentsPayload, apiKey: SECRET_API_KEY }) 
                                        });
                                      } catch(e) {}
                                      
                                      setIsLoading(false);
                                      showAlert('تم حظر جميع الطلاب غير المتفاعلين بنجاح! 🚫');
                                    });
                                  }}
                                  className="flex-1 sm:flex-none bg-rose-600 text-white hover:bg-rose-700 px-3 py-2 rounded-lg text-xs font-black shadow-sm flex justify-center items-center gap-2 transition-all active:scale-95"
                                >
                                  <i className="fas fa-user-slash"></i> حظر جماعي
                                </button>
                                <button 
                                  onClick={() => {
                                    if(displayList.length === 0) { showAlert('لا توجد أسماء لنسخها.'); return; }
                                    const text = displayList.map((s, idx) => `${idx + 1}- ${s.name}`).join('\n');
                                    navigator.clipboard.writeText(text);
                                    showAlert('تم نسخ قائمة الأسماء بنجاح! يمكنك الآن لصقها في أي مكان.');
                                  }}
                                  className="flex-1 sm:flex-none bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-3 py-2 rounded-lg text-xs font-black shadow-sm flex justify-center items-center gap-2 transition-all active:scale-95"
                                >
                                  <i className="fas fa-copy"></i> نسخ الأسماء
                                </button>
                              </div>
                            </div>
                          )}
                          
                          {adminSort === 'blocked' && (
                            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 bg-gray-100 border border-gray-300 p-3 rounded-xl gap-3 shadow-sm">
                              <span className="text-gray-800 font-black text-sm">
                                <i className="fas fa-user-lock ml-1"></i>
                                إجمالي الطلاب المحظورين: {toEasternArabic(displayList.length)}
                              </span>
                            </div>
                          )}
                          
                          {displayList.length > 0 ? displayList.map((student, i) => {
                            const realTestCount = getUniqueActiveTests(student.tests).length;
                            const stRecord = studentsList[formatPhoneStr(student.phone)] || studentsList[student.phone];
                            const stArr = stRecord ? (Array.isArray(stRecord) ? stRecord : [stRecord]) : [];
                            const matchedSt = stArr.find(s => s.name.trim() === student.name.trim());
                            const isBlocked = matchedSt ? Boolean((matchedSt as any).isBlocked) : false;

                            return (
                              <button
                                key={i}
                                type="button"
                                onClick={() => setSelectedResultStudent({ name: student.name, phone: student.phone })}
                                className={`w-full text-right border rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors active:scale-[0.99] ${
                                  isBlocked
                                    ? 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/70'
                                    : 'bg-[#F8FAF9] border-[#E2E8F0] hover:bg-emerald-50/50 hover:border-[#0E9F6E]/40'
                                }`}
                              >
                                <span className={`font-body font-extrabold text-[12.5px] sm:text-sm leading-snug min-w-0 flex-1 whitespace-nowrap overflow-x-auto no-scrollbar ${resultsSearchQuery.trim() ? getNameColor(realTestCount) : defaultColorClass}`}>
                                  {student.name}
                                </span>
                                <span className="flex items-center gap-1.5 shrink-0">
                                  {isBlocked && (
                                    <i className="fas fa-lock text-[10px] text-rose-500" title="محظور"></i>
                                  )}
                                  {realTestCount > 0 && (
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${realTestCount > 5 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                      {toEasternArabic(realTestCount)}
                                    </span>
                                  )}
                                  <i className="fas fa-chevron-left text-[10px] text-slate-400"></i>
                                </span>
                              </button>
                            );
                          }) : <div className="text-center text-gray-500 font-bold py-8">لا توجد بيانات لهذه الفئة.</div>}

                          {/* نافذة منبثقة لتفاصيل الطالب وأزرار التحكم (حظر / إلغاء الحظر / فك الارتباط) */}
                          {activeResultStudent && (
                            <div
                              className="fixed inset-0 bg-black/65 z-[9998] flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm animate-fade-in"
                              dir="rtl"
                              onClick={() => setSelectedResultStudent(null)}
                            >
                              <div
                                className="w-full max-w-md max-h-[86dvh] bg-white rounded-3xl shadow-2xl border-2 border-[#E2E8F0] flex flex-col overflow-hidden"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className={`${activeResultStudent.isBlocked ? 'bg-[#991B1B]' : 'bg-primary'} text-white px-4 py-3.5 border-b-4 border-gold flex items-start justify-between gap-2 shrink-0`}>
                                  <div className="min-w-0 flex-1">
                                    <div className="font-heading text-sm sm:text-base font-extrabold leading-snug break-words">
                                      {activeResultStudent.name}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                      <span className="font-body text-[11px] font-bold bg-white/15 px-2 py-0.5 rounded-md" dir="ltr">
                                        {activeResultStudent.phone}
                                      </span>
                                      {activeResultStudent.gender && (
                                        <span className={`font-heading text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                          activeResultStudent.gender === 'boys' ? 'bg-blue-500/85 text-white' : 'bg-pink-500/85 text-white'
                                        }`}>
                                          {activeResultStudent.gender === 'boys' ? 'بنين' : 'بنات'}
                                        </span>
                                      )}
                                      <span className={`font-heading text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                        activeResultStudent.realTestCount === 0
                                          ? 'bg-rose-500/80 text-white'
                                          : 'bg-emerald-500/85 text-white'
                                      }`}>
                                        {activeResultStudent.realTestCount === 0 ? 'لم يتفاعل' : `${toEasternArabic(activeResultStudent.realTestCount)} اختبارات`}
                                      </span>
                                      {activeResultStudent.subKind !== 'unknown' && (
                                        <span className={`font-heading text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                          activeResultStudent.subKind === 'paid'
                                            ? 'bg-teal-400/90 text-[#0F2E22]'
                                            : activeResultStudent.subKind === 'exempt'
                                              ? 'bg-amber-300 text-[#0F2E22]'
                                              : activeResultStudent.subKind === 'dropped'
                                                ? 'bg-slate-600 text-white'
                                                : 'bg-red-500 text-white'
                                        }`}>
                                          {activeResultStudent.subKind === 'overdue'
                                            ? `متأخر: ${toEasternArabic(activeResultStudent.filteredMissing.length)}`
                                            : activeResultStudent.subLabel}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedResultStudent(null)}
                                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-black/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                  >
                                    <i className="fas fa-times text-sm"></i>
                                  </button>
                                </div>

                                {/* أزرار الإجراءات */}
                                <div className="p-3 bg-[#F8FAF9] border-b border-[#E2E8F0] space-y-2 shrink-0">
                                  <div className="grid grid-cols-2 gap-2">
                                    {activeResultStudent.isBlocked ? (
                                      <button
                                        type="button"
                                        onClick={() => handleUnblockStudent(activeResultStudent.phone, activeResultStudent.name)}
                                        className="font-heading bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-3 rounded-xl text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                      >
                                        <i className="fas fa-unlock"></i> إلغاء الحظر
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleBlockStudent(activeResultStudent.phone, activeResultStudent.name)}
                                        className="font-heading bg-rose-600 hover:bg-rose-700 text-white py-2.5 px-3 rounded-xl text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                      >
                                        <i className="fas fa-ban"></i> حظر الطالب
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleResetDevice(activeResultStudent.phone, activeResultStudent.name)}
                                      className="font-heading bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-200 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                    >
                                      <i className="fas fa-mobile-alt"></i> فك الارتباط
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const fPhone = formatPhoneStr(activeResultStudent.phone);
                                      if (!fPhone || fPhone.length < 10) {
                                        showAlert('رقم الهاتف غير متاح لإرسال التقرير.');
                                        return;
                                      }
                                      const isGirl = activeResultStudent.gender === 'girls';
                                      const isBoy = activeResultStudent.gender === 'boys';
                                      const studentWord = isGirl ? 'الطالبة' : (isBoy ? 'الطالب' : 'الطالب/ة');
                                      const childWord = isGirl ? 'نجلتكم' : (isBoy ? 'نجلكم' : 'نجلكم/نجلتكم');
                                      const totalLessonsCount = data.reduce((acc, u) => acc + u.lessons.length, 0);
                                      const remainingCount = Math.max(0, totalLessonsCount - activeResultStudent.realTestCount);
                                      const scoreLine = activeResultStudent.avgScore !== null
                                        ? `📊 متوسط الدرجات: ${activeResultStudent.avgScore}%`
                                        : '📊 متوسط الدرجات: لم يبدأ بعد';
                                      const subLine = activeResultStudent.subKind !== 'unknown'
                                        ? `\n💳 حالة الاشتراك: ${activeResultStudent.subLabel}`
                                        : '';
                                      const remainingLine = totalLessonsCount > 0
                                        ? `\n📌 الدروس المتبقية: ${remainingCount} من ${totalLessonsCount}`
                                        : '';
                                      const msg = `السيد ولي أمر ${studentWord}:\n*${activeResultStudent.name}*\nتحية طيبة وبعد،\nحرصاً منا على المتابعة، نود إخباركم بمستوى ${childWord} في اختبارات *موسوعة الكنز* وهي:\n✅ الاختبارات المنجزة: ${activeResultStudent.realTestCount}\n${scoreLine}${remainingLine}${subLine}\nتمنياتي بالنجاح والتوفيق\n*أ/إسلام سعود*`;
                                      window.open(`https://wa.me/20${fPhone.substring(1)}?text=${encodeURIComponent(msg)}`, '_blank');
                                    }}
                                    className="group font-heading w-full bg-[#ECFDF5] hover:bg-[#0E9F6E] text-[#0F2E22] hover:text-white border border-[#0E9F6E]/45 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95"
                                  >
                                    <i className="fab fa-whatsapp text-sm text-[#0E9F6E] group-hover:text-white"></i> تقرير واتساب لولي الأمر
                                  </button>
                                </div>

                                {/* سجل الاختبارات */}
                                <div className="overflow-y-auto custom-scrollbar divide-y divide-gray-100 flex-1">
                                  {(() => {
                                    const uniqueQuizzes = getUniqueActiveTests(activeResultStudent.tests);
                                    const missingRequired = requiredCurrentTitles.filter(reqTitle => !uniqueQuizzes.includes(reqTitle));
                                    if (missingRequired.length > 0 && uniqueQuizzes.length > 0) {
                                      return (
                                        <div className="px-3.5 py-2.5 bg-rose-50 flex flex-col gap-1.5">
                                          <span className="text-[11px] font-black text-rose-700">
                                            <i className="fas fa-exclamation-triangle ml-1"></i>
                                            نواقص لوحة الشرف ({toEasternArabic(missingRequired.length)}):
                                          </span>
                                          <div className="flex flex-wrap gap-1">
                                            {missingRequired.map((m, mIdx) => (
                                              <span key={mIdx} className="bg-white border border-rose-200 text-rose-600 px-2 py-0.5 rounded text-[10px] font-bold">{m}</span>
                                            ))}
                                          </div>
                                        </div>
                                      );
                                    } else if (missingRequired.length === 0 && uniqueQuizzes.length > 0) {
                                      return (
                                        <div className="px-3.5 py-2 bg-emerald-50 flex items-center gap-1.5">
                                          <span className="text-[11px] font-black text-emerald-700">
                                            <i className="fas fa-check-circle ml-1"></i> مؤهل للوحة الشرف بامتياز
                                          </span>
                                        </div>
                                      );
                                    }
                                    return null;
                                  })()}

                                  {activeResultStudent.tests && activeResultStudent.tests.length > 0 ? (
                                    [...activeResultStudent.tests].reverse().map((test, tIdx) => {
                                      const normalizedScore = normalizeScore(test.score);
                                      const isGood = normalizedScore >= 75;
                                      return (
                                        <div key={tIdx} className="px-3.5 py-2.5 flex justify-between items-center bg-white gap-2">
                                          <div className="flex flex-col min-w-0 flex-1">
                                            <span className="text-xs sm:text-sm leading-snug break-words">{formatAdminQuizName(test.quiz)}</span>
                                            <span className="text-[10px] text-gray-400">{test.date || ''}</span>
                                          </div>
                                          <span className={`${isGood ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} px-2 py-1 rounded-lg font-black text-xs shrink-0`}>
                                            {toEasternArabic(normalizedScore)}٪
                                          </span>
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <div className="px-4 py-6 text-center text-xs sm:text-sm text-gray-500 font-bold bg-white">
                                      لم يقم بحل أي اختبارات حتى الآن.
                                    </div>
                                  )}
                                </div>

                                <div className="p-2.5 bg-[#F8FAF9] border-t border-[#E2E8F0] shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedResultStudent(null)}
                                    className="font-heading w-full py-2 rounded-xl bg-white border border-[#E2E8F0] hover:bg-slate-100 text-primary text-xs font-bold cursor-pointer"
                                  >
                                    إغلاق
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </React.Fragment>
                  </div>
                </div>
                );
              })()}
              {(adminActiveTab === 'leaderboard' || adminActiveTab === 'certificates') && (
                <div className="space-y-3">
                  <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => { setHonorSubTab('leaderboard'); setAdminActiveTab('leaderboard'); }}
                      className={`font-heading py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        honorSubTab === 'leaderboard'
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-[#F8FAF9] text-primary hover:bg-slate-100'
                      }`}
                    >
                      <i className="fas fa-trophy text-gold text-xs"></i> لوحة الشرف
                    </button>
                    <button
                      type="button"
                      onClick={() => { setHonorSubTab('certificates'); setAdminActiveTab('leaderboard'); }}
                      className={`font-heading py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        honorSubTab === 'certificates'
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-[#F8FAF9] text-primary hover:bg-slate-100'
                      }`}
                    >
                      <i className="fas fa-award text-secondary text-xs"></i> شهادات التقدير
                    </button>
                  </div>

                  {honorSubTab === 'leaderboard' && (
                    <div className="bg-white rounded-2xl shadow-md overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex items-center">
                        <h2 className="font-heading text-base sm:text-xl font-black text-primary whitespace-nowrap flex items-center gap-1.5"><i className="fas fa-trophy text-gold shrink-0"></i> أوائل الكنز (لوحة الشرف)</h2>
                      </div>
                      <div className="p-4 space-y-3">
                    {(() => {
                      const list = calculateAdminLeaderboard();
                      if (list.length === 0) return <div className="text-center py-6 text-gray-500 font-bold">لا يوجد أبطال مؤهلين في القوائم حالياً.</div>;
                      
                      return list.map((st, idx) => {
                        const prevTier = idx > 0 ? list[idx - 1].tier : '';
                        const showHeader = st.tier !== prevTier;
                        const isGold = st.tier === 'gold';
                        const isSilver = st.tier === 'silver';
                        const isBronze = st.tier === 'bronze';
                        
                        return (
                          <React.Fragment key={idx}>
                            {showHeader && isGold && (
                              <div className="flex flex-col items-center mt-2 mb-2 gap-2">
                                <div className="text-center font-black text-gold text-lg">🏆 القائمة الذهبية (أول ١٠ أبطال) 🏆</div>
                                <button onClick={() => handleAdminCongratulateTier('gold')} className="bg-emerald-100 text-emerald-800 text-xs font-black py-1.5 px-4 rounded-full border border-emerald-300 shadow-sm active:scale-95 transition-all flex items-center gap-2"><i className="fab fa-whatsapp"></i> تهنئة القائمة عبر واتساب</button>
                              </div>
                            )}
                            {showHeader && isSilver && (
                              <div className="flex flex-col items-center mt-4 mb-2 gap-2">
                                <div className="text-center font-black text-slate-500 text-lg">🥈 القائمة الفضية (من ١١ إلى ٢٥) 🥈</div>
                                <button onClick={() => handleAdminCongratulateTier('silver')} className="bg-emerald-100 text-emerald-800 text-xs font-black py-1.5 px-4 rounded-full border border-emerald-300 shadow-sm active:scale-95 transition-all flex items-center gap-2"><i className="fab fa-whatsapp"></i> تهنئة القائمة عبر واتساب</button>
                              </div>
                            )}
                            {showHeader && isBronze && (
                              <div className="flex flex-col items-center mt-4 mb-2 gap-2">
                                <div className="text-center font-black text-orange-600 text-lg">🥉 القائمة البرونزية (من ٢٦ إلى ٤٠) 🥉</div>
                                <button onClick={() => handleAdminCongratulateTier('bronze')} className="bg-emerald-100 text-emerald-800 text-xs font-black py-1.5 px-4 rounded-full border border-emerald-300 shadow-sm active:scale-95 transition-all flex items-center gap-2"><i className="fab fa-whatsapp"></i> تهنئة القائمة عبر واتساب</button>
                              </div>
                            )}
                            
                            <div className={`flex items-center justify-between p-3 rounded-xl border-2 ${isGold ? 'bg-amber-50 border-gold' : isSilver ? 'bg-slate-50 border-slate-300' : 'bg-orange-50 border-orange-300'}`}>
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="relative shrink-0">
                                  {isGold && <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px]"><i className="fas fa-crown text-amber-500 drop-shadow-sm"></i></div>}
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${isGold ? 'bg-gold text-white' : isSilver ? 'bg-slate-400 text-white' : 'bg-orange-600 text-white'}`}>
                                    {idx + 1}
                                  </div>
                                </div>
                                <div className="flex flex-col items-start truncate min-w-0 pr-1">
                                  <span className="font-black text-sm text-gray-800 truncate max-w-[150px] sm:max-w-[200px]" title={st.name}>{st.name}</span>
                                  <span className="text-[10px] font-bold text-gray-500">{toEasternArabic(st.testsCount)} اختبارات | {toEasternArabic(st.score)} نقطة</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <div className="flex flex-col items-center justify-center w-6">
                                  {st.trend === 'up' && <i className="fas fa-arrow-trend-up text-emerald-500 animate-bounce text-lg" title="مستوى صاعد"></i>}
                                  {st.trend === 'down' && <i className="fas fa-arrow-trend-down text-rose-500 animate-pulse text-lg" title="مستوى هابط"></i>}
                                  {st.trend === 'flat' && <i className="fas fa-minus text-gray-400 text-sm" title="مستوى مستقر"></i>}
                                </div>
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      });
                    })()}
                  </div>
                    </div>
                  )}

                  {honorSubTab === 'certificates' && (
                    <div className="bg-white rounded-2xl shadow-md overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex flex-col gap-3">
                        <h2 className="font-heading text-base sm:text-xl font-black text-primary whitespace-nowrap flex items-center gap-1.5"><i className="fas fa-award text-blue-500 shrink-0"></i> متابعة شهادات التقدير</h2>
                    <select 
                      value={adminSelectedUnit} 
                      onChange={(e) => setAdminSelectedUnit(e.target.value)}
                      className="border border-gray-300 rounded-lg p-2 font-bold text-gray-700 outline-none focus:border-primary text-sm"
                    >
                      <option value="">اختر الوحدة للمتابعة...</option>
                      <option value="all">الكل (إحصائية شاملة لكل الوحدات)</option>
                      {data.filter(u => u.lessons.length > 0).map(u => (
                        <option key={u.id} value={u.id}>{u.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="p-4 space-y-3">
                    {(() => {
                      if (!adminSelectedUnit) return <div className="text-center py-6 text-gray-500 font-bold">الرجاء اختيار وحدة لعرض الحاصلين على الشهادة.</div>;
                      
                      const list = calculateAdminCertificates();
                      if (list.length === 0) return <div className="text-center py-6 text-gray-500 font-bold">لا توجد درجات مسجلة للطلاب في هذا الاختيار حتى الآن.</div>;
                      
                      return list.map((st, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 rounded-xl border border-blue-200 bg-blue-50">
                          <div className="flex items-center gap-3 min-w-0 pr-1">
                            <i className="fas fa-award text-2xl text-gold shrink-0"></i>
                            <div className="flex flex-col items-start truncate min-w-0">
                              <span className="font-black text-sm text-gray-800 truncate max-w-[120px] sm:max-w-[200px]" title={st.name}>{st.name}</span>
                              <span className="text-[10px] font-bold text-blue-600">متوسط: %{toEasternArabic(st.avg)} | {st.unitTitle} {st.totalScore ? `(${toEasternArabic(st.totalScore)} نقطة)` : ''}</span>
                            </div>
                          </div>
                          <button onClick={() => handleDownloadAdminCert(st.name, st.unitTitle, st.avg)} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-black shadow-sm transition-colors active:scale-95 shrink-0 flex items-center gap-1">
                            <i className="fas fa-download"></i> شهادة
                          </button>
                        </div>
                      ));
                    })()}
                  </div>
                    </div>
                  )}
                </div>
              )}
              {adminActiveTab === 'requests' && (
                <div className="bg-white rounded-2xl shadow-md overflow-hidden">
                  <div className="bg-gray-50 px-6 py-4 border-b border-gray-200"><h2 className="text-xl font-black text-primary"><i className="fas fa-user-plus text-primary ml-1"></i> طلبات التسجيل</h2></div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right"><thead className="bg-gray-100 text-gray-600"><tr><th className="p-4">التاريخ</th><th className="p-4">الاسم</th><th className="p-4">الرقم</th><th className="p-4">الدفع</th><th className="p-4 text-center">الإجراء</th></tr></thead>
                    <tbody className="divide-y divide-gray-100">
                      {adminPendingReqs.map((req, i) => (<tr key={i}><td className="p-4 text-sm">{req.date}</td><td className="p-4 font-black">{req.name}</td><td className="p-4 font-bold" dir="ltr">{req.phone}</td><td className="p-4">{req.method}</td><td className="p-4 text-center"><div className="flex gap-2 justify-center"><button onClick={()=>handleApproveSubscription(req.phone, req.name)} className="bg-green-500 text-white px-3 py-1 rounded-lg text-sm shadow">موافقة</button><button onClick={()=>handleRejectSubscription(req.phone, req.name)} className="bg-red-500 text-white px-3 py-1 rounded-lg text-sm shadow">رفض</button></div></td></tr>))}
                      {adminPendingReqs.length === 0 && <tr><td colSpan={5} className="text-center p-8 font-bold text-gray-500">لا توجد طلبات معلقة.</td></tr>}
                    </tbody></table>
                  </div>
                </div>
              )}
              {adminActiveTab === 'search' && (() => {
                const normalizeSubGender = (raw?: string): 'boys' | 'girls' | '' => {
                  const g = String(raw || '').trim().toLowerCase();
                  if (g === 'boys' || g === 'boy' || g === 'male' || g === 'بنين' || g === 'ولد' || g === 'ذكر') return 'boys';
                  if (g === 'girls' || g === 'girl' || g === 'female' || g === 'بنات' || g === 'بنت' || g === 'أنثى' || g === 'انثى') return 'girls';
                  return '';
                };

                const allMatchingOverdue: { phone: string; st: Student; idx: number; filteredMissing: string[]; normGender: 'boys' | 'girls' | '' }[] = [];
                Object.entries(studentsList).forEach(([phone, arr]) => {
                  const students = Array.isArray(arr) ? arr : [arr];
                  students.forEach((st, idx) => {
                    if (searchQuery) {
                      const sq = searchQuery.toLowerCase();
                      const n = st.name ? String(st.name).toLowerCase() : '';
                      const p = phone ? String(phone) : '';
                      if (!n.includes(sq) && !p.includes(sq)) return;
                    }
                    const filteredMissing = filterMonthsFromBillingStart(st.missingMonths);
                    if (st.isPaid || filteredMissing.length === 0) return;
                    allMatchingOverdue.push({ phone, st, idx, filteredMissing, normGender: normalizeSubGender(st.gender) });
                  });
                });

                const boysCount = allMatchingOverdue.filter(item => item.normGender === 'boys').length;
                const girlsCount = allMatchingOverdue.filter(item => item.normGender === 'girls').length;
                const overdueItems = subscriptionGenderFilter === 'all'
                  ? allMatchingOverdue
                  : allMatchingOverdue.filter(item => item.normGender === subscriptionGenderFilter);

                const activeModalEntry = selectedSubStudent
                  ? (() => {
                      const rawArr = studentsList[selectedSubStudent.phone];
                      if (!rawArr) return null;
                      const listArr = Array.isArray(rawArr) ? rawArr : [rawArr];
                      const stMatch = (listArr as Student[]).find(s => s.name === selectedSubStudent.name);
                      if (!stMatch) return null;
                      return {
                        phone: selectedSubStudent.phone,
                        st: stMatch,
                        normGender: normalizeSubGender(stMatch.gender),
                        filteredMissing: filterMonthsFromBillingStart(stMatch.missingMonths)
                      };
                    })()
                  : null;

                return (
                  <div className="space-y-3 pb-20 sm:pb-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-heading text-base sm:text-xl font-extrabold text-primary flex items-center gap-2">
                          <i className="fas fa-search-dollar text-secondary"></i>
                          تفعيل المتأخرات
                        </h2>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleSyncFromDrive}
                            disabled={isSyncingDrive}
                            className="font-heading text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0F2E22] border border-[#0E9F6E]/40 hover:bg-[#0E9F6E] hover:text-white transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            <i className={`fab fa-google-drive text-[11px] ${isSyncingDrive ? 'fa-spin' : ''}`}></i>
                            {isSyncingDrive ? 'جاري المزامنة...' : 'مزامنة Drive'}
                          </button>
                          <span className="font-heading text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#EF4444] border border-[#EF4444]/30 shrink-0">
                            {toEasternArabic(overdueItems.length)} {overdueItems.length === 1 ? 'طالب' : 'طلاب'}
                          </span>
                        </div>
                      </div>
                      <div className="relative">
                        <i className="fas fa-search absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none"></i>
                        <input
                          type="text"
                          placeholder="بحث بالاسم أو رقم الهاتف..."
                          className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] rounded-xl pr-10 pl-4 py-2 focus:border-secondary focus:bg-white outline-none text-sm font-bold text-primary placeholder:text-slate-400 transition-colors"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'all' as const, label: 'الكل', count: allMatchingOverdue.length, icon: 'fa-users', activeCls: 'bg-primary text-white border-primary' },
                          { id: 'boys' as const, label: 'بنين', count: boysCount, icon: 'fa-male', activeCls: 'bg-[#2563EB] text-white border-[#2563EB]' },
                          { id: 'girls' as const, label: 'بنات', count: girlsCount, icon: 'fa-female', activeCls: 'bg-pink-600 text-white border-pink-600' }
                        ].map(gBtn => (
                          <button
                            key={gBtn.id}
                            type="button"
                            onClick={() => setSubscriptionGenderFilter(gBtn.id)}
                            className={`font-heading py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              subscriptionGenderFilter === gBtn.id
                                ? `${gBtn.activeCls} shadow-sm`
                                : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'
                            }`}
                          >
                            <i className={`fas ${gBtn.icon} text-[11px]`}></i>
                            <span>{gBtn.label}</span>
                            <span className={`text-[10px] px-1.5 py-[1px] rounded-full ${
                              subscriptionGenderFilter === gBtn.id ? 'bg-white/25 text-white' : 'bg-white text-slate-600 border border-[#E2E8F0]'
                            }`}>
                              {toEasternArabic(gBtn.count)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {overdueItems.length === 0 ? (
                      <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-8 text-center">
                        <i className="fas fa-check-circle text-4xl text-secondary mb-2 block"></i>
                        <div className="font-body text-slate-600 font-bold text-sm sm:text-base">لا توجد اشتراكات متأخرة مطابقة.</div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {overdueItems.map(({ phone, st, idx }) => (
                          <button
                            key={`${phone}-${idx}`}
                            type="button"
                            onClick={() => setSelectedSubStudent({ phone, name: st.name })}
                            className="w-full text-right bg-white border border-[#E2E8F0] border-r-[3px] border-r-[#EF4444] hover:border-secondary hover:bg-[#ECFDF5]/40 px-2.5 py-2.5 rounded-lg shadow-sm flex items-center justify-between gap-2 cursor-pointer transition-colors active:scale-[0.99]"
                          >
                            <div className="font-body font-extrabold text-[11.5px] sm:text-[13px] text-primary leading-tight min-w-0 flex-1 whitespace-nowrap overflow-x-auto no-scrollbar">
                              {st.name}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <div
                                className="font-body font-bold text-[10px] sm:text-[11px] text-slate-600 bg-[#F8FAF9] border border-[#E2E8F0] px-1.5 py-[1px] rounded whitespace-nowrap"
                                dir="ltr"
                              >
                                {phone}
                              </div>
                              <i className="fas fa-chevron-left text-[10px] text-slate-400"></i>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* نافذة منبثقة لتفعيل شهور الطالب */}
                    {activeModalEntry && (
                      <div
                        className="fixed inset-0 bg-black/65 z-[9998] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in"
                        dir="rtl"
                        onClick={() => setSelectedSubStudent(null)}
                      >
                        <div
                          className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border-2 border-[#E2E8F0] overflow-hidden"
                          onClick={e => e.stopPropagation()}
                        >
                          <div className="bg-primary text-white px-4 py-3.5 border-b-4 border-gold flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-heading text-sm sm:text-base font-extrabold leading-snug break-words">
                                {activeModalEntry.st.name}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="font-body text-xs font-bold text-white/90 bg-white/15 px-2 py-0.5 rounded-md" dir="ltr">
                                  {activeModalEntry.phone}
                                </span>
                                {activeModalEntry.normGender && (
                                  <span className={`font-heading text-[10.5px] font-bold px-2 py-0.5 rounded-md ${
                                    activeModalEntry.normGender === 'boys' ? 'bg-blue-500/80 text-white' : 'bg-pink-500/80 text-white'
                                  }`}>
                                    {activeModalEntry.normGender === 'boys' ? 'بنين' : 'بنات'}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedSubStudent(null)}
                              className="w-8 h-8 rounded-full bg-white/15 hover:bg-rose-500 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              <i className="fas fa-times text-sm"></i>
                            </button>
                          </div>

                          <div className="p-4 space-y-3">
                            {activeModalEntry.st.isPaid || activeModalEntry.filteredMissing.length === 0 ? (
                              <div className="text-center py-5 space-y-2">
                                <i className="fas fa-check-circle text-4xl text-[#10B981]"></i>
                                <div className="font-heading text-sm font-extrabold text-primary">
                                  تم تفعيل جميع الشهور المستحقة!
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="font-body text-xs font-bold text-slate-600">
                                  اختر الشهر لتفعيله ({toEasternArabic(activeModalEntry.filteredMissing.length)}):
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  {activeModalEntry.filteredMissing.map((m, mIdx) => (
                                    <button
                                      key={mIdx}
                                      type="button"
                                      onClick={() => handleActivateMonth(activeModalEntry.phone, activeModalEntry.st.name, m)}
                                      className="font-heading bg-[#FEF2F2] border-2 border-[#EF4444]/40 text-[#EF4444] hover:bg-[#EF4444] hover:text-white font-bold py-2.5 px-3 rounded-xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                    >
                                      <i className="fas fa-check-circle text-xs"></i>
                                      <span>{m}</span>
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedSubStudent(null)}
                              className="font-heading w-full py-2.5 rounded-xl bg-[#F8FAF9] hover:bg-slate-200 border border-[#E2E8F0] text-primary text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                            >
                              إغلاق
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              {adminActiveTab === 'publish' && (() => {
                const pendingCount = adminSchedules.filter(s => s.effectiveStatus === 'pending').length;
                const publishedCount = adminSchedules.filter(s => s.effectiveStatus === 'published' || s.effectiveStatus === 'scheduled_active').length;
                const scheduledCount = adminSchedules.filter(s => s.status === 'scheduled').length;
                const hiddenCount = adminSchedules.filter(s => s.effectiveStatus === 'hidden').length;

                const filteredLessons = adminSchedules.filter(s => {
                  if (scheduleFilter === 'all') return true;
                  if (scheduleFilter === 'pending') return s.effectiveStatus === 'pending';
                  if (scheduleFilter === 'published') return s.effectiveStatus === 'published' || s.effectiveStatus === 'scheduled_active';
                  if (scheduleFilter === 'scheduled') return s.status === 'scheduled';
                  if (scheduleFilter === 'hidden') return s.effectiveStatus === 'hidden';
                  return true;
                });

                const groupedUnits: Array<{ unit: string; lessons: typeof adminSchedules }> = [];
                filteredLessons.forEach(item => {
                  let grp = groupedUnits.find(g => g.unit === item.unit);
                  if (!grp) {
                    grp = { unit: item.unit, lessons: [] };
                    groupedUnits.push(grp);
                  }
                  grp.lessons.push(item);
                });

                const formatDateLabel = (iso: string) => {
                  if (!iso) return '';
                  return iso.replace('T', ' ');
                };

                const getStatusBadge = (eff: string) => {
                  switch (eff) {
                    case 'published':
                      return { text: 'منشور', cls: 'bg-[#ECFDF5] text-[#0E9F6E] border-[#10B981]/30' };
                    case 'scheduled_active':
                      return { text: 'مجدول • متاح', cls: 'bg-teal-50 text-teal-700 border-teal-300' };
                    case 'scheduled_upcoming':
                      return { text: 'مجدول', cls: 'bg-[#EFF6FF] text-[#2563EB] border-[#3B82F6]/30' };
                    case 'scheduled_expired':
                      return { text: 'انتهى الموعد', cls: 'bg-slate-100 text-slate-600 border-slate-300' };
                    case 'hidden':
                      return { text: 'مخفي', cls: 'bg-[#FEF2F2] text-[#EF4444] border-[#EF4444]/30' };
                    default:
                      return { text: 'بانتظار الموافقة', cls: 'bg-amber-50 text-amber-700 border-amber-300' };
                  }
                };

                return (
                  <div className="w-full max-w-3xl space-y-3 pb-24 sm:pb-8">
                    <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] p-3.5 sm:p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#0E9F6E] flex items-center justify-center text-sm shrink-0">
                            <i className="fas fa-calendar-alt"></i>
                          </span>
                          <h2 className="font-heading text-sm sm:text-base font-extrabold text-primary">النشر والجدولة</h2>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {scheduleServerTime && (
                            <span className="font-body text-[11px] font-bold text-slate-600 bg-[#F8FAF9] border border-[#E2E8F0] px-2 py-1 rounded-lg" dir="ltr">
                              {formatDateLabel(scheduleServerTime)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={fetchPublishSchedules}
                            disabled={scheduleLoading}
                            className="font-heading bg-[#ECFDF5] text-[#0F2E22] border border-[#0E9F6E]/40 hover:bg-emerald-100 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <i className={`fas fa-sync-alt text-[10px] ${scheduleLoading ? 'fa-spin' : ''}`}></i> تحديث
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'all', label: 'الكل', count: adminSchedules.length },
                          { id: 'pending', label: 'بانتظار الموافقة', count: pendingCount },
                          { id: 'published', label: 'منشور', count: publishedCount },
                          { id: 'scheduled', label: 'مجدول', count: scheduledCount },
                          { id: 'hidden', label: 'مخفي', count: hiddenCount }
                        ].map(f => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setScheduleFilter(f.id as any)}
                            className={`font-heading px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                              scheduleFilter === f.id
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'
                            }`}
                          >
                            <span>{f.label}</span>
                            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                              scheduleFilter === f.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-[#E2E8F0]'
                            }`}>
                              {toEasternArabic(f.count)}
                            </span>
                          </button>
                        ))}
                      </div>

                      {adminSchedules.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleBulkUpdateSchedules(adminSchedules, 'published', 'جميع الدروس')}
                            disabled={scheduleLoading}
                            className="font-heading bg-[#0E9F6E] hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <i className="fas fa-check-double"></i> نشر الكل
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBulkUpdateSchedules(adminSchedules, 'hidden', 'جميع الدروس')}
                            disabled={scheduleLoading}
                            className="font-heading bg-[#FEF2F2] hover:bg-red-100 text-[#EF4444] border border-[#EF4444]/30 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <i className="fas fa-eye-slash"></i> إخفاء الكل
                          </button>
                        </div>
                      )}
                    </div>

                    {scheduleLoading && adminSchedules.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center text-slate-500 font-bold text-sm">
                        <i className="fas fa-spinner fa-spin text-xl text-secondary mb-2 block"></i>
                        جاري تحميل الدروس...
                      </div>
                    ) : groupedUnits.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center text-slate-500 font-bold text-sm">
                        لا توجد دروس مطابقة.
                      </div>
                    ) : (
                      groupedUnits.map(grp => {
                        const isOpen = expandedScheduleUnits.includes(grp.unit) || scheduleFilter !== 'all';
                        const unitPending = grp.lessons.filter(l => l.effectiveStatus === 'pending').length;
                        return (
                          <div key={grp.unit} className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                            <div
                              onClick={() => setExpandedScheduleUnits(prev => prev.includes(grp.unit) ? prev.filter(u => u !== grp.unit) : [...prev, grp.unit])}
                              className="bg-[#F8FAF9] hover:bg-slate-100 px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1 pl-1">
                                <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'} text-xs text-slate-500 shrink-0`}></i>
                                <h3 className="font-heading text-[13px] sm:text-sm font-extrabold text-primary leading-snug break-words">{grp.unit}</h3>
                                <span className="text-[10px] font-bold bg-white border border-[#E2E8F0] text-slate-600 px-2 py-0.5 rounded-full shrink-0">
                                  {toEasternArabic(grp.lessons.length)}
                                </span>
                                {unitPending > 0 && (
                                  <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full shrink-0">
                                    {toEasternArabic(unitPending)} جديد
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => handleBulkUpdateSchedules(grp.lessons, 'published', grp.unit)}
                                  className="font-heading bg-[#ECFDF5] text-[#0E9F6E] border border-[#10B981]/30 hover:bg-[#0E9F6E] hover:text-white px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                                >
                                  نشر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBulkUpdateSchedules(grp.lessons, 'hidden', grp.unit)}
                                  className="font-heading bg-[#FEF2F2] text-[#EF4444] border border-[#EF4444]/30 hover:bg-[#EF4444] hover:text-white px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                                >
                                  إخفاء
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="p-3 space-y-2.5 border-t border-[#E2E8F0]">
                                {grp.lessons.map(lesson => {
                                  const badge = getStatusBadge(lesson.effectiveStatus);
                                  const isSaving = scheduleSavingKey === lesson.key;
                                  return (
                                    <div key={lesson.key} className="bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl p-3 space-y-2.5">
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                          <div className="font-body text-sm font-extrabold text-primary leading-snug">{lesson.section}</div>
                                          <div className="flex flex-wrap items-center gap-2 mt-1">
                                            <span className="text-[11px] font-bold text-slate-500">
                                              {toEasternArabic(lesson.questionCount)} سؤال
                                            </span>
                                            <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 gap-0.5">
                                              <button
                                                type="button"
                                                disabled={isSaving}
                                                onClick={() => handleSaveLessonSchedule(lesson, lesson.status, lesson.startAt, lesson.endAt, 'random')}
                                                className={`font-heading px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                                  (lesson.questionOrder || 'random') === 'random'
                                                    ? 'bg-primary text-white'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                                }`}
                                              >
                                                <i className="fas fa-random text-[9px] ml-1"></i>عشوائي
                                              </button>
                                              <button
                                                type="button"
                                                disabled={isSaving}
                                                onClick={() => handleSaveLessonSchedule(lesson, lesson.status, lesson.startAt, lesson.endAt, 'ordered')}
                                                className={`font-heading px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                                  lesson.questionOrder === 'ordered'
                                                    ? 'bg-[#C59B27] text-white'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                                }`}
                                              >
                                                <i className="fas fa-list-ol text-[9px] ml-1"></i>بالترتيب
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                        <span className={`font-heading text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 whitespace-nowrap ${badge.cls}`}>
                                          {badge.text}
                                        </span>
                                      </div>

                                      {lesson.status === 'scheduled' && (lesson.startAt || lesson.endAt) && (
                                        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-[#2563EB]" dir="ltr">
                                          {lesson.startAt && (
                                            <span className="bg-[#EFF6FF] border border-[#3B82F6]/30 px-2 py-0.5 rounded-lg">
                                              من: {formatDateLabel(lesson.startAt)}
                                            </span>
                                          )}
                                          {lesson.endAt && (
                                            <span className="bg-[#EFF6FF] border border-[#3B82F6]/30 px-2 py-0.5 rounded-lg">
                                              إلى: {formatDateLabel(lesson.endAt)}
                                            </span>
                                          )}
                                        </div>
                                      )}

                                      <div className="grid grid-cols-3 gap-1.5">
                                        <button
                                          type="button"
                                          disabled={isSaving}
                                          onClick={() => handleSaveLessonSchedule(lesson, 'published')}
                                          className={`font-heading py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                                            lesson.status === 'published'
                                              ? 'bg-[#0E9F6E] text-white border-[#0E9F6E] shadow-sm'
                                              : 'bg-white text-[#0E9F6E] border-[#10B981]/40 hover:bg-[#ECFDF5]'
                                          } ${isSaving ? 'opacity-60' : ''}`}
                                        >
                                          <i className="fas fa-check text-[10px]"></i> نشر
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isSaving}
                                          onClick={() => handleSaveLessonSchedule(lesson, 'hidden')}
                                          className={`font-heading py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                                            lesson.status === 'hidden'
                                              ? 'bg-[#EF4444] text-white border-[#EF4444] shadow-sm'
                                              : 'bg-white text-[#EF4444] border-[#EF4444]/40 hover:bg-[#FEF2F2]'
                                          } ${isSaving ? 'opacity-60' : ''}`}
                                        >
                                          <i className="fas fa-eye-slash text-[10px]"></i> إخفاء
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isSaving}
                                          onClick={() => setSchedulingModalItem({
                                            key: lesson.key,
                                            unit: lesson.unit,
                                            section: lesson.section,
                                            startAt: lesson.startAt || '',
                                            endAt: lesson.endAt || ''
                                          })}
                                          className={`font-heading py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                                            lesson.status === 'scheduled'
                                              ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                                              : 'bg-white text-[#2563EB] border-[#3B82F6]/40 hover:bg-[#EFF6FF]'
                                          } ${isSaving ? 'opacity-60' : ''}`}
                                        >
                                          <i className="fas fa-clock text-[10px]"></i> جدولة
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })()}
              {adminActiveTab === 'settings' && (
                <div className="w-full max-w-2xl space-y-3 pb-24 sm:pb-8">
                  {/* قسم 1: الاشتراك والإشعار (مطوي) */}
                  <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenSettingSection(prev => prev === 'general' ? null : 'general')}
                      className="w-full bg-[#F8FAF9] hover:bg-slate-100 px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#C59B27]/15 text-[#C59B27] flex items-center justify-center text-sm shrink-0">
                          <i className="fas fa-bullhorn"></i>
                        </span>
                        <h2 className="font-heading text-sm sm:text-base font-extrabold text-primary">الاشتراك والإشعار</h2>
                      </div>
                      <i className={`fas fa-chevron-${openSettingSection === 'general' ? 'up' : 'down'} text-xs text-slate-500`}></i>
                    </button>
                    {openSettingSection === 'general' && (
                      <div className="p-4 border-t border-[#E2E8F0] space-y-3.5 animate-fade-in">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-body block text-xs font-bold text-slate-600 mb-1">السعر الحالي</label>
                            <div className="font-heading bg-[#ECFDF5] px-3 py-2.5 rounded-xl font-extrabold text-[#0E9F6E] text-sm border border-[#10B981]/30 text-center">
                              {platformFee}
                            </div>
                          </div>
                          <div>
                            <label className="font-body block text-xs font-bold text-slate-600 mb-1">السعر الجديد</label>
                            <input
                              type="text"
                              placeholder="60 جنيهاً"
                              className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3 py-2.5 text-sm font-bold text-primary transition-colors"
                              value={newFeeInput}
                              onChange={e => setNewFeeInput(e.target.value)}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="font-body block text-xs font-bold text-slate-600 mb-1">الإشعار العام</label>
                          <textarea
                            placeholder="نص الإشعار..."
                            className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3.5 py-2.5 text-sm font-medium leading-[1.7] h-24 resize-none text-right text-primary transition-colors"
                            value={announcementInput}
                            onChange={e => setAnnouncementInput(e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* قسم 2: تحصيل الشهور (مطوي) */}
                  <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenSettingSection(prev => prev === 'billing' ? null : 'billing')}
                      className="w-full bg-[#F8FAF9] hover:bg-slate-100 px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#0E9F6E] flex items-center justify-center text-sm shrink-0">
                          <i className="fas fa-calendar-check"></i>
                        </span>
                        <h2 className="font-heading text-sm sm:text-base font-extrabold text-primary">تحصيل الشهور</h2>
                      </div>
                      <i className={`fas fa-chevron-${openSettingSection === 'billing' ? 'up' : 'down'} text-xs text-slate-500`}></i>
                    </button>
                    {openSettingSection === 'billing' && (
                      <div className="p-4 border-t border-[#E2E8F0] space-y-3.5 animate-fade-in">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-body block text-xs font-bold text-slate-600 mb-1">مهلة المؤخر (يوم)</label>
                            <input
                              type="number"
                              className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3 py-2.5 text-base font-bold text-center text-primary transition-colors"
                              value={graceDayInput}
                              onChange={e => setGraceDayInput(Math.max(1, Math.min(28, Number(e.target.value) || 5)))}
                              min="1" max="28"
                            />
                          </div>
                          <div>
                            <label className="font-body block text-xs font-bold text-slate-600 mb-1">بداية المقدم (يوم)</label>
                            <input
                              type="number"
                              className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3 py-2.5 text-base font-bold text-center text-primary transition-colors"
                              value={prepaidStartDayInput}
                              onChange={e => setPrepaidStartDayInput(Math.max(1, Math.min(28, Number(e.target.value) || 1)))}
                              min="1" max="28"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="font-body block text-xs font-bold text-slate-600 mb-1">الشهور المقدمة</label>
                          <input
                            type="text"
                            placeholder="يناير، مايو"
                            className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3.5 py-2.5 text-sm font-bold text-primary transition-colors"
                            value={prepaidMonthsInput}
                            onChange={e => setPrepaidMonthsInput(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="font-body block text-xs font-bold text-slate-600 mb-1">بداية المحاسبة</label>
                          <select
                            className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3.5 py-2.5 text-sm font-bold text-primary transition-colors"
                            value={billingStartMonthInput}
                            onChange={e => setBillingStartMonthInput(e.target.value)}
                          >
                            <option value="">الكل</option>
                            <option value="أغسطس">أغسطس</option>
                            <option value="سبتمبر">سبتمبر</option>
                            <option value="أكتوبر">أكتوبر</option>
                            <option value="نوفمبر">نوفمبر</option>
                            <option value="ديسمبر">ديسمبر</option>
                            <option value="يناير">يناير</option>
                            <option value="فبراير">فبراير</option>
                            <option value="مارس">مارس</option>
                            <option value="أبريل">أبريل</option>
                            <option value="مايو">مايو</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* قسم 3: العداد الزمني (مطوي) */}
                  <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenSettingSection(prev => prev === 'timer' ? null : 'timer')}
                      className="w-full bg-[#F8FAF9] hover:bg-slate-100 px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center text-sm shrink-0">
                          <i className="fas fa-clock"></i>
                        </span>
                        <h2 className="font-heading text-sm sm:text-base font-extrabold text-primary">العداد الزمني</h2>
                      </div>
                      <i className={`fas fa-chevron-${openSettingSection === 'timer' ? 'up' : 'down'} text-xs text-slate-500`}></i>
                    </button>
                    {openSettingSection === 'timer' && (
                      <div className="p-4 border-t border-[#E2E8F0] space-y-3.5 animate-fade-in">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setTimerCalcType('exam')}
                            className={`font-heading py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              timerCalcType === 'exam'
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'
                            }`}
                          >
                            <i className="fas fa-hourglass-half text-[11px]"></i> عداد الامتحان
                          </button>
                          <button
                            type="button"
                            onClick={() => setTimerCalcType('question')}
                            className={`font-heading py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              timerCalcType === 'question'
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'
                            }`}
                          >
                            <i className="fas fa-stopwatch text-[11px]"></i> عداد السؤال
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="font-body block text-xs font-bold text-slate-600 mb-1">النطاق</label>
                            <select
                              value={timerMode}
                              onChange={(e) => setTimerMode(e.target.value)}
                              className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary rounded-xl px-3 py-2.5 text-sm font-bold text-primary outline-none transition-colors"
                            >
                              <option value="custom_units">وحدات محددة</option>
                              <option value="custom_lessons">دروس محددة</option>
                              <option value="all">الكل</option>
                              <option value="disabled">معطل</option>
                            </select>
                          </div>
                          {timerCalcType === 'exam' ? (
                            <div>
                              <label className="font-body block text-xs font-bold text-slate-600 mb-1">مدة الامتحان (دقيقة)</label>
                              <input
                                type="number"
                                className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3 py-2.5 text-base font-bold text-center text-primary transition-colors"
                                value={timerExamMinutes}
                                onChange={e => setTimerExamMinutes(Math.max(1, Math.min(240, Number(e.target.value) || 1)))}
                                min="1" max="240"
                              />
                            </div>
                          ) : (
                            <div>
                              <label className="font-body block text-xs font-bold text-slate-600 mb-1">وقت السؤال (ثانية)</label>
                              <input
                                type="number"
                                className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary outline-none rounded-xl px-3 py-2.5 text-base font-bold text-center text-primary transition-colors"
                                value={timerSecondsPerQ}
                                onChange={e => setTimerSecondsPerQ(Math.max(5, Math.min(600, Number(e.target.value) || 5)))}
                                min="5" max="600"
                              />
                            </div>
                          )}
                        </div>

                        {(timerMode === 'custom_units' || timerMode === 'unit') && (
                          <div className="flex flex-col gap-2">
                            {data.filter(u => u.lessons.length > 0).map(u => (
                              <label key={u.id} className="flex items-center gap-3 cursor-pointer p-2.5 border border-[#E2E8F0] bg-[#F8FAF9] rounded-xl hover:border-secondary transition-colors">
                                <input
                                  type="checkbox"
                                  checked={timerUnitTargets.includes(u.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setTimerUnitTargets(prev => [...prev, u.id]);
                                    } else {
                                      setTimerUnitTargets(prev => prev.filter(id => id !== u.id));
                                    }
                                  }}
                                  className="w-4 h-4 accent-secondary shrink-0"
                                />
                                <span className="font-body font-bold text-sm text-primary leading-snug">{u.title}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {timerMode === 'custom_lessons' && (
                          <div className="space-y-2">
                            <div className="flex justify-end">
                              <button
                                onClick={() => {
                                  const allLessonIds = data.flatMap(u => u.lessons.map(l => l.id));
                                  if (timerUnitTargets.length === allLessonIds.length) {
                                    setTimerUnitTargets([]);
                                  } else {
                                    setTimerUnitTargets(allLessonIds);
                                  }
                                }}
                                className="font-heading text-[11px] bg-[#E2E8F0] hover:bg-slate-300 text-primary px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer"
                              >
                                {timerUnitTargets.length > 0 && timerUnitTargets.length === data.flatMap(u => u.lessons.map(l => l.id)).length ? 'إلغاء التحديد' : 'تحديد الكل'}
                              </button>
                            </div>
                            <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto custom-scrollbar p-2 border border-[#E2E8F0] rounded-xl bg-[#F8FAF9]">
                              {data.filter(u => u.lessons.length > 0).map(u => (
                                <div key={u.id} className="bg-white p-2.5 rounded-xl border border-[#E2E8F0]">
                                  <div className="font-heading font-bold text-xs text-primary mb-1.5 pb-1 border-b border-[#E2E8F0]">{u.title}</div>
                                  <div className="flex flex-col gap-1">
                                    {u.lessons.map(l => (
                                      <label key={l.id} className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-[#F8FAF9] transition-colors">
                                        <input
                                          type="checkbox"
                                          checked={timerUnitTargets.includes(l.id)}
                                          onChange={(e) => {
                                            if (e.target.checked) {
                                              setTimerUnitTargets(prev => [...prev, l.id]);
                                            } else {
                                              setTimerUnitTargets(prev => prev.filter(id => id !== l.id));
                                            }
                                          }}
                                          className="w-4 h-4 accent-secondary shrink-0"
                                        />
                                        <span className="font-body font-bold text-primary text-[13px] leading-snug">{l.title}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* قسم 4: التصفير والأخطاء (مطوي) */}
                  <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenSettingSection(prev => prev === 'reset' ? null : 'reset')}
                      className="w-full bg-[#F8FAF9] hover:bg-slate-100 px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#EF4444] flex items-center justify-center text-sm shrink-0">
                          <i className="fas fa-redo-alt"></i>
                        </span>
                        <h2 className="font-heading text-sm sm:text-base font-extrabold text-primary">التصفير والأخطاء</h2>
                      </div>
                      <i className={`fas fa-chevron-${openSettingSection === 'reset' ? 'up' : 'down'} text-xs text-slate-500`}></i>
                    </button>
                    {openSettingSection === 'reset' && (
                      <div className="p-4 border-t border-[#E2E8F0] space-y-3.5 animate-fade-in">
                        <div>
                          <label className="font-body block text-xs font-bold text-slate-600 mb-1.5">زر التصفير</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setShowResetButton('show')}
                              className={`font-heading py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                showResetButton === 'show'
                                  ? 'bg-[#0E9F6E] text-white border-[#0E9F6E] shadow-sm'
                                  : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'
                              }`}
                            >
                              <i className="fas fa-eye text-[11px]"></i> إظهار
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowResetButton('hide')}
                              className={`font-heading py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                showResetButton === 'hide'
                                  ? 'bg-[#EF4444] text-white border-[#EF4444] shadow-sm'
                                  : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-100'
                              }`}
                            >
                              <i className="fas fa-eye-slash text-[11px]"></i> إخفاء
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="font-body block text-xs font-bold text-slate-600 mb-1.5">الأخطاء عند التصفير</label>
                          <select
                            value={resetMistakesBehavior}
                            onChange={(e) => setResetMistakesBehavior(e.target.value as 'bank_only' | 'all' | 'keep')}
                            className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-secondary rounded-xl px-3 py-2.5 text-sm font-bold text-primary outline-none transition-colors"
                          >
                            <option value="bank_only">مسح بنك الأخطاء وإبقاء الكشكول</option>
                            <option value="all">مسح البنك والكشكول معاً</option>
                            <option value="keep">إبقاء كل الأخطاء</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* قسم 5: صور وخرائط الأسئلة (مطوي) */}
                  <div className="bg-white rounded-2xl shadow-sm border border-[#E2E8F0] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        const next = openSettingSection === 'maps' ? null : 'maps';
                        setOpenSettingSection(next);
                        if (next === 'maps') fetchMapQuestionsAdmin();
                      }}
                      className="w-full bg-[#F8FAF9] hover:bg-slate-100 px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center text-sm shrink-0">
                          <i className="fas fa-map-marked-alt"></i>
                        </span>
                        <h2 className="font-heading text-sm sm:text-base font-extrabold text-primary">صور وخرائط الأسئلة</h2>
                        {mapQuestionsAdmin.filter(x => !x.image).length > 0 && (
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {toEasternArabic(mapQuestionsAdmin.filter(x => !x.image).length)}
                          </span>
                        )}
                      </div>
                      <i className={`fas fa-chevron-${openSettingSection === 'maps' ? 'up' : 'down'} text-xs text-slate-500`}></i>
                    </button>
                    {openSettingSection === 'maps' && (() => {
                      const pendingLessonsCount = (() => {
                        const grouped = new Map<string, boolean[]>();
                        mapQuestionsAdmin.forEach(item => {
                          const k = `${item.unit}|||${item.section}`;
                          if (!grouped.has(k)) grouped.set(k, []);
                          grouped.get(k)!.push(Boolean(item.image));
                        });
                        let count = 0;
                        grouped.forEach(arr => { if (arr.some(v => !v)) count++; });
                        return count;
                      })();
                      const completedLessonsCount = (() => {
                        const grouped = new Map<string, boolean[]>();
                        mapQuestionsAdmin.forEach(item => {
                          const k = `${item.unit}|||${item.section}`;
                          if (!grouped.has(k)) grouped.set(k, []);
                          grouped.get(k)!.push(Boolean(item.image));
                        });
                        let count = 0;
                        grouped.forEach(arr => { if (arr.length > 0 && arr.every(v => v)) count++; });
                        return count;
                      })();
                      return (
                        <div className="p-3.5 border-t border-[#E2E8F0] space-y-3 animate-fade-in">
                          <div className="bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl p-2.5 space-y-1.5">
                            <label className="font-body block text-xs font-bold text-slate-600">بنك الخرائط للطلاب</label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setShowMapsBank('show')}
                                className={`font-heading py-2 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                  showMapsBank === 'show'
                                    ? 'bg-[#0E9F6E] text-white border-[#0E9F6E] shadow-sm'
                                    : 'bg-white text-primary border-[#E2E8F0] hover:bg-slate-100'
                                }`}
                              >
                                <i className="fas fa-eye text-[10px]"></i> إظهار
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowMapsBank('hide')}
                                className={`font-heading py-2 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                  showMapsBank === 'hide'
                                    ? 'bg-[#EF4444] text-white border-[#EF4444] shadow-sm'
                                    : 'bg-white text-primary border-[#E2E8F0] hover:bg-slate-100'
                                }`}
                              >
                                <i className="fas fa-eye-slash text-[10px]"></i> إخفاء
                              </button>
                            </div>
                          </div>

                          <div className="bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl p-2.5 space-y-1.5">
                            <label className="font-body block text-xs font-bold text-slate-600">موعد فتح بنك الخرائط للطالب</label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { id: 'immediate' as const, label: 'مباشرة', icon: 'fa-bolt' },
                                { id: 'after_lesson' as const, label: 'بعد حل الدرس', icon: 'fa-check' },
                                { id: 'after_unit' as const, label: 'بعد الوحدة', icon: 'fa-lock-open' }
                              ].map(opt => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setMapsBankUnlockMode(opt.id)}
                                  className={`font-heading py-2 px-1.5 rounded-lg text-[10.5px] sm:text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                                    mapsBankUnlockMode === opt.id
                                      ? 'bg-primary text-white border-primary shadow-sm'
                                      : 'bg-white text-primary border-[#E2E8F0] hover:bg-slate-100'
                                  }`}
                                >
                                  <i className={`fas ${opt.icon} text-[9px]`}></i>
                                  <span>{opt.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setMapsManagerTab('upload');
                                setShowMapsManagerModal(true);
                                fetchMapQuestionsAdmin();
                              }}
                              className="font-heading bg-primary hover:bg-[#0E9F6E] text-white py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                            >
                              <i className="fas fa-cloud-upload-alt text-[11px]"></i>
                              <span>رفع الخرائط</span>
                              {pendingLessonsCount > 0 && (
                                <span className="bg-amber-400 text-[#0F2E22] text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                                  {toEasternArabic(pendingLessonsCount)}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMapsManagerTab('edit');
                                setShowMapsManagerModal(true);
                                fetchMapQuestionsAdmin();
                              }}
                              className="font-heading bg-[#ECFDF5] hover:bg-emerald-100 text-[#0F2E22] border border-[#0E9F6E]/40 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <i className="fas fa-edit text-[11px] text-[#0E9F6E]"></i>
                              <span>التعديل</span>
                              {completedLessonsCount > 0 && (
                                <span className="bg-[#0E9F6E] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                                  {toEasternArabic(completedLessonsCount)}
                                </span>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* زر الحفظ الرئيسي */}
                  <button
                    onClick={handleUpdateFee}
                    className="font-heading w-full text-white font-extrabold text-base py-3.5 rounded-2xl shadow-lg transition-all bg-primary hover:bg-[#0E9F6E] active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <i className="fas fa-save"></i> حفظ الإعدادات
                  </button>

                  {/* قسم 6: تهيئة بداية ترم جديد (منطقة خطرة — مطوي افتراضياً) */}
                  <div className="bg-white rounded-2xl shadow-sm border-2 border-[#EF4444]/35 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenSettingSection(prev => prev === 'newterm' ? null : 'newterm')}
                      className="w-full bg-[#FEF2F2] hover:bg-red-100/70 px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#EF4444]/15 text-[#EF4444] flex items-center justify-center text-sm shrink-0">
                          <i className="fas fa-rotate-left"></i>
                        </span>
                        <h2 className="font-heading text-sm sm:text-base font-extrabold text-[#B91C1C]">تهيئة بداية ترم جديد</h2>
                      </div>
                      <i className={`fas fa-chevron-${openSettingSection === 'newterm' ? 'up' : 'down'} text-xs text-[#EF4444]`}></i>
                    </button>
                    {openSettingSection === 'newterm' && (
                      <div className="p-3.5 border-t border-[#EF4444]/20 space-y-3 animate-fade-in">
                        <div className="bg-[#FEF2F2] border border-[#EF4444]/30 rounded-xl p-3 text-xs font-body font-bold text-[#991B1B] leading-relaxed">
                          يتم حفظ نسخة أرشيفية كاملة من الملف على Google Drive تلقائياً قبل مسح بيانات الترم السابق، وتُجلب شهور الترم الجديد تلقائياً من ملف الـ JSON.
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setNewTermConfirmText('');
                            setNewTermPassword('');
                            setNewTermPasswordVisible(false);
                            setNewTermBillingStart('__AUTO__');
                            setNewTermSyncStudents(true);
                            setNewTermClearDevices(true);
                            setNewTermClearAnnouncement(true);
                            setShowNewTermModal(true);
                          }}
                          className="font-heading w-full bg-[#EF4444] hover:bg-[#DC2626] text-white font-extrabold text-sm py-3 rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                        >
                          <i className="fas fa-exclamation-triangle"></i> بدء تهيئة الترم الجديد
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {showAdminScrollTop && (
            <button
              onClick={() => adminScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              className="fixed bottom-6 left-6 md:bottom-8 md:left-8 bg-primary hover:bg-blue-800 text-white w-12 h-12 rounded-full shadow-2xl border-2 border-blue-400 flex items-center justify-center transition-all hover:-translate-y-1 active:scale-95 z-[999] cursor-pointer animate-fade-in"
              title="العودة للأعلى"
            >
              <i className="fas fa-arrow-up text-xl"></i>
            </button>
          )}
        </div>
      );
    }
  return null;
}
