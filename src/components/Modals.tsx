import React from 'react';
import { FormatQuestionText } from './FormatQuestionText';
import { HighlightText } from './HighlightText';
import { Lesson, Question } from '../types';
import {
  getAnswerEarnedPoints,
  getQuestionMaxPoints,
  formatMultiAnswerDisplay,
  getYoutubeEmbedLink,
  isMultiSelectType,
  shuffleArray,
  shuffleOptions,
  simpleHash,
  toEasternArabic
} from '../utils';

export default function Modals({ ctx }: { ctx: Record<string, any> }) {
  const {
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
  } = ctx;

  return (
    <React.Fragment>
      {lessonModalOptions && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl text-center animate-fade-in flex flex-col relative max-h-[90dvh] overflow-y-auto custom-scrollbar">
            <div className="absolute top-0 right-0 w-full h-2 bg-secondary"></div>
            
            <h2 className="text-xl md:text-2xl font-black text-primary mb-6 mt-2">{formatLessonTitleJSX(lessonModalOptions.title)}</h2>
            
            {lessonModalOptions.video && (
              <div className="mb-4 w-full rounded-2xl overflow-hidden shadow-sm border border-gray-200 relative flex items-center justify-center" style={lessonModalOptions.video.startsWith('http') ? { paddingTop: '56.25%', backgroundColor: 'black' } : { minHeight: '120px', backgroundColor: '#f3f4f6' }}>
                {lessonModalOptions.video.startsWith('http') ? (
                  <iframe 
                    className="absolute top-0 left-0 w-full h-full"
                    src={getYoutubeEmbedLink(lessonModalOptions.video)} 
                    title="YouTube video" 
                    frameBorder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen>
                  </iframe>
                ) : (
                  <div className="flex flex-col items-center justify-center p-4">
                    <i className="fas fa-video-slash text-4xl text-gray-400 mb-2"></i>
                    <span className="font-black text-rose-600 text-lg">{lessonModalOptions.video}</span>
                  </div>
                )}
              </div>
            )}
            
            {lessonModalOptions.audio && (
              <div className="bg-blue-50 border-2 border-blue-100 dark:bg-gray-800/10 dark:border-gray-800 rounded-2xl p-4 mb-4" dir="rtl">
                <p className="text-sm font-bold text-blue-800 dark:text-blue-300 mb-3 flex items-center justify-center gap-2">
                  <i className="fas fa-headphones-alt text-xl"></i> الاستماع للشرح:
                </p>
                {lessonModalOptions.audio.startsWith('http') ? (
                  <div className="text-center space-y-2">
                    {globalAudio && globalAudio.url === lessonModalOptions.audio ? (
                      <div className="space-y-3 bg-white dark:bg-gray-900 border border-blue-100 dark:border-gray-800 rounded-xl p-3 shadow-sm">
                        <div className="flex items-center justify-center gap-3">
                          <button 
                            onClick={toggleGlobalAudio} 
                            className="w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center text-lg transition-transform active:scale-95 shadow-md cursor-pointer"
                            title={isGlobalAudioPlaying ? "إيقاف مؤقت" : "تشغيل"}
                            disabled={isAudioLoading}
                          >
                            {isAudioLoading ? <i className="fas fa-spinner fa-spin"></i> : <i className={`fas ${isGlobalAudioPlaying ? 'fa-pause' : 'fa-play ml-1'}`}></i>}
                          </button>
                          
                          <div className="text-right flex-1 min-w-0">
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-bold">يتم تشغيل الشرح الصوتي 🎧</p>
                          </div>
                        </div>

                        {/* Progress slider synced globally */}
                        <div className="space-y-1">
                          <input 
                            type="range" 
                            min={0} 
                            max={globalAudioDuration || 100} 
                            value={globalAudioTime} 
                            onChange={handleGlobalAudioSeek} 
                            className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                          />
                          <div className="flex justify-between text-[10px] text-gray-500 font-bold" dir="ltr">
                            <span>{formatAudioTime(globalAudioTime)}</span>
                            <span>{formatAudioTime(globalAudioDuration)}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button 
                        onClick={() => playLessonAudio(lessonModalOptions.audio!, lessonModalOptions.title)}
                        className={`w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer text-base ${isAudioLoading ? 'opacity-80 cursor-wait' : ''}`}
                        disabled={isAudioLoading}
                      >
                        {isAudioLoading ? <i className="fas fa-spinner fa-spin text-xl"></i> : <i className="fas fa-play-circle text-xl animate-pulse"></i>}
                        {isAudioLoading ? 'جاري التحميل...' : 'تشغيل الشرح الصوتي والاستماع في الخلفية'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="bg-white border border-blue-200 rounded-xl py-3 px-4 text-center shadow-sm">
                    <span className="font-black text-rose-600 text-lg">{lessonModalOptions.audio}</span>
                  </div>
                )}
              </div>
            )}
            
            <div className="flex flex-col gap-3 mt-2 mt-auto">
              <button onClick={() => startQuizForLesson(lessonModalOptions)} className="w-full bg-primary text-white font-black text-lg py-3 rounded-xl shadow-md hover:bg-gray-900 transition-colors flex justify-center items-center gap-2">
                <i className="fas fa-pen-alt"></i> الدخول للتدريبات
              </button>
              <button onClick={() => setLessonModalOptions(null)} className="w-full bg-gray-100 text-gray-600 font-bold py-3 rounded-xl hover:bg-gray-200 transition-colors">
                إغلاق وعودة
              </button>
            </div>
          </div>
        </div>
      )}
      
      {dialog.isOpen && (
        <div className="fixed inset-0 bg-black/70 z-[100000] flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl text-center animate-fade-in">
            <i className={`fas ${dialog.type === 'confirm' ? 'fa-question-circle text-primary' : 'fa-info-circle text-secondary'} text-5xl mb-4 block`}></i>
            <h2 className="text-base sm:text-lg font-black text-gray-800 mb-6 whitespace-pre-line leading-relaxed break-words overflow-wrap-anywhere">{dialog.message}</h2>
            <div className="flex gap-3">
              {dialog.type === 'confirm' ? (
                <React.Fragment>
                  <button onClick={() => { if(dialog.onConfirm) dialog.onConfirm(); closeDialog(); }} className="flex-1 bg-secondary text-white font-black text-lg py-3 rounded-xl hover:bg-green-700 transition-colors">تأكيد</button>
                  <button onClick={closeDialog} className="flex-1 bg-gray-200 text-gray-800 font-black text-lg py-3 rounded-xl hover:bg-gray-300 transition-colors">إلغاء</button>
                </React.Fragment>
              ) : (
                <button onClick={closeDialog} className="w-full bg-primary text-white font-black text-lg py-3 rounded-xl hover:bg-gray-900 transition-colors">حسناً</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Two-Step Reset Confirmation Modal */}
      {resetConfirmState && (
        <div className="fixed inset-0 bg-black/75 z-[1001] flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm" dir="rtl">
          <div className={`rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl text-center border-2 ${isDarkMode ? 'bg-[#112A20] border-[#EF4444]/60 text-[#F1F5F9]' : 'bg-white border-[#EF4444]/40 text-[#0F2E22]'}`}>
            <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-3xl mb-3 ${
              resetConfirmState.step === 1
                ? (isDarkMode ? 'bg-[#EAB308]/15 text-[#EAB308]' : 'bg-[#FEF3C7] text-[#C59B27]')
                : (isDarkMode ? 'bg-[#7F1D1D]/50 text-red-300' : 'bg-[#FEF2F2] text-[#EF4444]')
            }`}>
              <i className={`fas ${resetConfirmState.step === 1 ? 'fa-exclamation-triangle' : 'fa-trash-alt'}`}></i>
            </div>

            {resetConfirmState.step === 1 ? (
              <>
                <h2 className="font-heading text-lg sm:text-xl font-extrabold mb-2">
                  {resetConfirmState.type === 'all' ? 'تنبيه: مسح كل شيء' : 'تنبيه: تصفير الوحدة'}
                </h2>
                <p className={`font-body text-[14.5px] sm:text-base font-medium leading-[1.7] mb-5 ${isDarkMode ? 'text-[#94A3B8]' : 'text-slate-600'}`}>
                  {resetConfirmState.type === 'all'
                    ? 'سيقوم هذا الإجراء بمسح جميع إجاباتك ودرجاتك والدروس المنجزة وبنك الأخطاء والبدء من جديد، ولابد من التأكيد للمتابعة.'
                    : `سيقوم هذا الإجراء بمسح جميع إجاباتك ودرجاتك في "${resetConfirmState.unitTitle}" والبدء من جديد، ولابد من التأكيد للمتابعة.`}
                </p>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => setResetConfirmState(prev => prev ? { ...prev, step: 2 } : null)}
                    className="font-heading flex-1 bg-[#EF4444] hover:bg-red-600 text-white font-bold text-sm sm:text-base py-3 rounded-xl shadow-md transition-colors cursor-pointer"
                  >
                    تأكيد المتابعة
                  </button>
                  <button
                    onClick={() => setResetConfirmState(null)}
                    className={`font-heading flex-1 font-bold text-sm sm:text-base py-3 rounded-xl transition-colors cursor-pointer ${isDarkMode ? 'bg-[#1E4233] text-[#F1F5F9] hover:bg-[#1E4233]/80' : 'bg-slate-100 text-[#0F2E22] hover:bg-slate-200'}`}
                  >
                    إلغاء
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-heading text-lg sm:text-xl font-extrabold text-[#EF4444] mb-2">
                  التأكيد النهائي
                </h2>
                <p className={`font-body text-[14.5px] sm:text-base font-medium leading-[1.7] mb-5 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                  {resetConfirmState.type === 'all'
                    ? 'هل أنت موافق على مسح البيانات ومسح الإجابات والبدء من جديد؟'
                    : `هل أنت موافق على مسح وحدة "${resetConfirmState.unitTitle}" والبدء من جديد؟`}
                </p>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => {
                      if (resetConfirmState.type === 'all') {
                        executeFullReset();
                      } else if (resetConfirmState.unitId) {
                        executeUnitReset(resetConfirmState.unitId);
                      }
                    }}
                    className="font-heading flex-1 bg-[#EF4444] hover:bg-red-700 text-white font-extrabold text-sm sm:text-base py-3 rounded-xl shadow-md transition-colors cursor-pointer"
                  >
                    {resetConfirmState.type === 'all' ? 'موافق، امسح الكل' : 'موافق، امسح الوحدة'}
                  </button>
                  <button
                    onClick={() => setResetConfirmState(null)}
                    className={`font-heading flex-1 font-bold text-sm sm:text-base py-3 rounded-xl transition-colors cursor-pointer ${isDarkMode ? 'bg-[#1E4233] text-[#F1F5F9] hover:bg-[#1E4233]/80' : 'bg-slate-100 text-[#0F2E22] hover:bg-slate-200'}`}
                  >
                    إلغاء
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {schedulingModalItem && (
        <div className="fixed inset-0 bg-black/70 z-[1001] flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <i className="fas fa-clock"></i>
                </span>
                <div className="min-w-0">
                  <h3 className="font-heading text-base font-extrabold text-primary">جدولة الدرس</h3>
                  <p className="font-body text-xs font-bold text-slate-500 truncate">{schedulingModalItem.section}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSchedulingModalItem(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-body block text-xs font-bold text-slate-600 mb-1">من (بداية الظهور)</label>
                <input
                  type="datetime-local"
                  dir="ltr"
                  value={schedulingModalItem.startAt}
                  onChange={e => setSchedulingModalItem(prev => prev ? { ...prev, startAt: e.target.value } : null)}
                  className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-[#2563EB] outline-none rounded-xl px-3 py-2.5 text-sm font-bold text-primary"
                />
              </div>
              <div>
                <label className="font-body block text-xs font-bold text-slate-600 mb-1">إلى (نهاية الظهور)</label>
                <input
                  type="datetime-local"
                  dir="ltr"
                  value={schedulingModalItem.endAt}
                  onChange={e => setSchedulingModalItem(prev => prev ? { ...prev, endAt: e.target.value } : null)}
                  className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] focus:bg-white focus:border-[#2563EB] outline-none rounded-xl px-3 py-2.5 text-sm font-bold text-primary"
                />
              </div>
              <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                <i className="fas fa-globe-africa text-[#0E9F6E]"></i> بتوقيت القاهرة
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={scheduleSavingKey === schedulingModalItem.key}
                onClick={() => handleSaveLessonSchedule(
                  schedulingModalItem,
                  'scheduled',
                  schedulingModalItem.startAt,
                  schedulingModalItem.endAt
                )}
                className="font-heading flex-1 bg-[#2563EB] hover:bg-blue-700 text-white font-extrabold text-sm py-2.5 rounded-xl shadow-md transition-colors cursor-pointer disabled:opacity-60"
              >
                {scheduleSavingKey === schedulingModalItem.key ? 'جاري الحفظ...' : 'حفظ الجدولة'}
              </button>
              <button
                type="button"
                onClick={() => setSchedulingModalItem(null)}
                className="font-heading flex-1 bg-slate-100 hover:bg-slate-200 text-[#0F2E22] font-bold text-sm py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {showIOSInstallGuide && (
        <div className="fixed inset-0 bg-black/80 z-[1000] flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-center">
            <button 
              onClick={() => setShowIOSInstallGuide(false)} 
              className="absolute top-4 left-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <i className="fas fa-times-circle text-2xl"></i>
            </button>
            <i className="fas fa-download text-5xl text-emerald-600 mb-3 block animate-bounce"></i>
            <h2 className="text-xl sm:text-2xl font-black text-primary mb-3">دليلك لتثبيت التطبيق 📱💻</h2>
            
            {/* Tabs Selector */}
            <div className="bg-gray-100 p-1.5 rounded-2xl flex gap-1 w-full mb-6">
              <button 
                onClick={() => setInstallTab('android')}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${installTab === 'android' ? 'bg-white text-emerald-700 shadow-md scale-102' : 'text-gray-600 hover:text-gray-800'}`}
              >
                أندرويد 🤖
              </button>
              <button 
                onClick={() => setInstallTab('ios')}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${installTab === 'ios' ? 'bg-white text-emerald-700 shadow-md scale-102' : 'text-gray-600 hover:text-gray-800'}`}
              >
                آيفون / آيباد 🍎
              </button>
              <button 
                onClick={() => setInstallTab('pc')}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${installTab === 'pc' ? 'bg-white text-emerald-700 shadow-md scale-102' : 'text-gray-600 hover:text-gray-800'}`}
              >
                الكمبيوتر 💻
              </button>
            </div>

            {/* TAB: Android */}
            {installTab === 'android' && (
              <div className="space-y-4 text-right mb-6 animate-fade-in">
                <p className="text-gray-700 font-bold mb-4 text-sm sm:text-base text-center leading-relaxed">
                  لتثبيت التطبيق مباشرة (مثل جوجل بلاي)، يجب أن يفتح الرابط في متصفح كروم <span className="text-primary font-black">الكامل</span>.
                </p>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">١</span>
                  <p className="text-sm font-bold text-gray-800">
                    إذا فتحت الرابط من الواتساب، اضغط على النقاط الثلاث <i className="fas fa-ellipsis-v text-primary mx-1 text-base"></i> <span className="text-red-600 font-black">بالأعلى</span> واختر <span className="text-primary font-black">"فتح في متصفح كروم" (Open in Chrome)</span>.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">٢</span>
                  <p className="text-sm font-bold text-gray-800">
                    انتظر ثوانٍ وسيظهر لك زر التثبيت أسفل الشاشة أو في القائمة (التثبيت كالتطبيقات الأصلية).
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">٣</span>
                  <p className="text-sm font-bold text-gray-800">
                    في حال لم يظهر، اضغط على النقاط الثلاث <i className="fas fa-ellipsis-v text-primary mx-1 text-base"></i> واختر <span className="text-primary font-black">"تثبيت التطبيق" (Install App)</span> ولن يكون مجرد اختصار، بل تطبيق كامل!
                  </p>
                </div>
              </div>
            )}

            {/* TAB: iOS */}
            {installTab === 'ios' && (
              <div className="space-y-4 text-right mb-6 animate-fade-in">
                <p className="text-gray-700 font-bold mb-4 text-sm sm:text-base text-center leading-relaxed">
                  خطوات تثبيت التطبيق على أجهزة الآيفون والآيباد:
                </p>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">١</span>
                  <p className="text-sm font-bold text-gray-800">
                    اضغط على زر المشاركة <i className="fas fa-share-square text-primary mx-1 text-base"></i> في أسفل شاشة متصفح Safari.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">٢</span>
                  <p className="text-sm font-bold text-gray-800">
                    قم بالتمرير لأسفل القائمة واضغط على <span className="text-primary font-black">"إضافة إلى الشاشة الرئيسية"</span> (Add to Home Screen).
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">٣</span>
                  <p className="text-sm font-bold text-gray-800">
                    اضغط على كلمة "إضافة" (Add) في أعلى اليسار لتثبيت التطبيق بنجاح!
                  </p>
                </div>
              </div>
            )}

            {/* TAB: Computer */}
            {installTab === 'pc' && (
              <div className="space-y-4 text-right mb-6 animate-fade-in">
                <p className="text-gray-700 font-bold mb-4 text-sm sm:text-base text-center leading-relaxed">
                  خطوات تثبيت التطبيق على الكمبيوتر (ويندوز أو ماك):
                </p>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">١</span>
                  <p className="text-sm font-bold text-gray-800">
                    افتح المنصة من خلال متصفح <span className="text-primary font-black">Google Chrome</span> أو <span className="text-primary font-black">Microsoft Edge</span> على حاسوبك.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">٢</span>
                  <p className="text-sm font-bold text-gray-800">
                    اضغط على زر التثبيت الصغير <i className="fas fa-plus-circle text-primary mx-1 text-base animate-pulse"></i> (أو السهم لأسفل) الذي يظهر في شريط العنوان (URL bar) بالجهة اليسرى/اليمنى بجوار النجمة.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-secondary text-white font-black w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5">٣</span>
                  <p className="text-sm font-bold text-gray-800">
                    اضغط على <span className="text-primary font-black">"تثبيت" (Install)</span> وسيظهر البرنامج فوراً بأيقونة واضحة على سطح المكتب الخاص بك ليفتح بشكل سريع ومستقل!
                  </p>
                </div>
              </div>
            )}

            <button 
              onClick={() => setShowIOSInstallGuide(false)} 
              className="w-full bg-primary text-white font-black text-lg py-3 rounded-xl hover:bg-gray-900 transition-colors shadow-md cursor-pointer"
            >
              فهمت، شكراً 👍
            </button>
          </div>
        </div>
      )}

      {showLeaderboard && (
        <div className="fixed inset-0 bg-black/80 z-[1000] flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className={`rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-center flex flex-col max-h-[90dvh] border ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
            <button 
              onClick={() => setShowLeaderboard(false)} 
              className={`absolute top-4 left-4 cursor-pointer transition-colors ${isDarkMode ? 'text-[#94A3B8] hover:text-[#F1F5F9]' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <i className="fas fa-times-circle text-2xl"></i>
            </button>
            
            <div className="shrink-0">
              <i className="fas fa-crown text-5xl text-gold mb-3 block drop-shadow-md"></i>
              <h2 className={`text-2xl sm:text-3xl font-black mb-1 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>أوائل الكنز</h2>
              <p className={`text-sm font-bold mb-2 ${isDarkMode ? 'text-[#94A3B8]' : 'text-slate-500'}`}>أبطال المنصة مقسمين حسب متوسط درجاتهم</p>
              <div className={`text-[10px] sm:text-xs font-bold inline-block px-3 py-1.5 rounded-lg mb-4 border ${isDarkMode ? 'bg-indigo-900/50 text-indigo-200 border-indigo-700/50' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
                <i className="fas fa-info-circle"></i> الدخول للقائمة يتطلب إتمام جميع دروس الوحدة الأولى والثالثة!
              </div>
            </div>

            {leaderboardData.length > 0 && (
              <div className="w-full bg-slate-900 overflow-hidden py-3 px-3 rounded-xl mb-4 flex items-center shadow-inner border border-slate-700 relative shrink-0">
                <style>{`
                  @keyframes stockTickerRight {
                    0% { transform: translateX(-150%); }
                    100% { transform: translateX(100%); }
                  }
                  .animate-stock-ticker {
                    display: flex;
                    white-space: nowrap;
                    animation: stockTickerRight 30s linear infinite;
                  }
                  .animate-stock-ticker:hover {
                    animation-play-state: paused;
                  }
                `}</style>
                <div className="absolute right-0 top-0 bottom-0 bg-slate-900 z-10 px-3 flex items-center shadow-[-5px_0_15px_rgba(15,23,42,1)] border-l border-slate-700">
                  <i className="fas fa-chart-line text-xl text-emerald-400 animate-pulse"></i>
                  <span className="mr-2 font-black text-xs text-white">بورصة الأبطال</span>
                </div>
                <div className="flex-1 overflow-hidden relative mr-28" dir="ltr">
                  <div className="animate-stock-ticker gap-6 items-center flex-row">
                    {leaderboardData.filter(s => s.trend === 'up' || s.trend === 'down').length > 0 
                      ? leaderboardData.filter(s => s.trend === 'up' || s.trend === 'down').slice(0, 15).map((s, i) => (
                          <span key={i} className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 shadow-sm text-xs sm:text-sm font-bold ${s.trend === 'up' ? 'bg-emerald-900/50 text-emerald-400 border-emerald-800' : 'bg-rose-900/50 text-rose-400 border-rose-800'}`}>
                            {s.trend === 'up' ? <i className="fas fa-arrow-trend-up"></i> : <i className="fas fa-arrow-trend-down"></i>}
                            <span dir="rtl" className={s.trend === 'up' ? 'text-emerald-300' : 'text-rose-300'}>{s.name.split(' ').slice(0, 3).join(' ')}</span>
                            <span className={`text-[10px] ${s.trend === 'up' ? 'text-emerald-500' : 'text-rose-500'}`}>({toEasternArabic(s.score)})</span>
                          </span>
                        ))
                      : <span className="text-emerald-400 font-bold text-sm" dir="rtl">📊 ترقبوا التغيرات في مستويات الأبطال... المنافسة تشتعل! 🔥</span>}
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
              {isLoadingLeaderboard ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <i className="fas fa-spinner fa-spin text-3xl text-secondary"></i>
                  <p className={`font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>جاري جلب بيانات الأبطال...</p>
                </div>
              ) : leaderboardData.length > 0 ? (
                <div className="flex flex-col gap-3 pb-2">
                  {leaderboardData.map((student, idx) => {
                    const prevTier = idx > 0 ? leaderboardData[idx - 1].tier : '';
                    const showHeader = student.tier !== prevTier;
                    
                    const isGold = student.tier === 'gold';
                    const isSilver = student.tier === 'silver';
                    const isBronze = student.tier === 'bronze';
                    
                    return (
                    <React.Fragment key={idx}>
                      {showHeader && isGold && (
                        <div className="flex flex-col items-center mt-2 mb-2 gap-2">
                          <div className="text-center font-black text-gold text-lg">🏆 القائمة الذهبية (أول ١٠ أبطال) 🏆</div>
                          <button onClick={() => downloadTierBoard('gold', 'القائمة الذهبية', '#d97706')} className="bg-amber-100 text-amber-800 text-xs font-black py-1.5 px-4 rounded-full border border-amber-300 shadow-sm active:scale-95 transition-all flex items-center gap-2"><i className="fas fa-download"></i> تنزيل ومشاركة القائمة</button>
                        </div>
                      )}
                      {showHeader && isSilver && (
                        <div className="flex flex-col items-center mt-6 mb-2 gap-2">
                          <div className="text-center font-black text-slate-500 text-lg">🥈 القائمة الفضية (من ١١ إلى ٢٥) 🥈</div>
                          <button onClick={() => downloadTierBoard('silver', 'القائمة الفضية', '#64748b')} className="bg-slate-100 text-slate-700 text-xs font-black py-1.5 px-4 rounded-full border border-slate-300 shadow-sm active:scale-95 transition-all flex items-center gap-2"><i className="fas fa-download"></i> تنزيل ومشاركة القائمة</button>
                        </div>
                      )}
                      {showHeader && isBronze && (
                        <div className="flex flex-col items-center mt-6 mb-2 gap-2">
                          <div className="text-center font-black text-orange-600 text-lg">🥉 القائمة البرونزية (من ٢٦ إلى ٤٠) 🥉</div>
                          <button onClick={() => downloadTierBoard('bronze', 'القائمة البرونزية', '#ea580c')} className="bg-orange-100 text-orange-800 text-xs font-black py-1.5 px-4 rounded-full border border-orange-300 shadow-sm active:scale-95 transition-all flex items-center gap-2"><i className="fas fa-download"></i> تنزيل ومشاركة القائمة</button>
                        </div>
                      )}
                      
                      <div className={`flex items-center justify-between p-3 rounded-2xl border-2 transition-transform hover:-translate-y-1 ${isGold ? (isDarkMode ? 'bg-amber-900/30 border-gold' : 'bg-amber-50 border-gold') : isSilver ? (isDarkMode ? 'bg-slate-800 border-slate-400' : 'bg-slate-50 border-slate-300') : (isDarkMode ? 'bg-orange-950/30 border-orange-700' : 'bg-orange-50 border-orange-300')}`}>
                      <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            {isGold && <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-[12px]"><i className="fas fa-crown text-amber-400 drop-shadow-sm"></i></div>}
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg shadow-inner ${isGold ? 'bg-gold text-white shadow-yellow-400/50' : isSilver ? 'bg-slate-400 text-white' : 'bg-orange-600 text-white'}`}>
                              {idx + 1}
                            </div>
                          </div>
                        <div className="flex flex-col items-start text-right">
                          <span className={`font-black text-sm sm:text-base ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>{student.name.split(' ').slice(0, 4).join(' ')}</span>
                          <span className={`text-[10px] sm:text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{student.testsCount} اختبارات | متوسط %{toEasternArabic(student.avg || 0)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 pl-1">
                        <div className="flex flex-col items-center justify-center w-8">
                          {student.trend === 'up' && <i className="fas fa-arrow-trend-up text-emerald-500 animate-bounce text-xl" title="مستوى صاعد"></i>}
                          {student.trend === 'down' && <i className="fas fa-arrow-trend-down text-rose-500 animate-pulse text-xl" title="مستوى هابط"></i>}
                          {student.trend === 'flat' && <i className="fas fa-minus text-gray-400 text-lg" title="مستوى مستقر"></i>}
                        </div>
                        <div className="flex flex-col items-end w-14">
                          <span className={`font-black text-lg ${isGold ? 'text-gold' : (isDarkMode ? 'text-secondary' : 'text-primary')}`} dir="ltr">{toEasternArabic(student.score)}</span>
                        <span className={`text-[9px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>نقطة</span>
                        </div>
                      </div>
                    </div>
                    </React.Fragment>
                    );
                  })}
                </div>
              ) : (
                <div className={`py-10 font-bold px-4 leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  لا توجد بيانات متاحة في هذه الفئات بعد.<br/>
                  <span className="text-secondary mt-2 block">تذكر: يجب إتمام تدريبات الوحدة الأولى والثالثة للدخول في المنافسة!</span>
                </div>
              )}

              {!isLoadingLeaderboard && studentName && (currentUserStats?.globalRank ?? 0) > 0 && (
                <div className={`mt-4 pt-4 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} flex flex-col items-center gap-3 shrink-0`}>
                  <div className={`w-full p-3 rounded-2xl border-2 flex items-center justify-between ${isDarkMode ? 'bg-indigo-900/30 border-indigo-700' : 'bg-indigo-50 border-indigo-300'}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center font-black text-lg bg-indigo-600 text-white shadow-inner">
                        {currentUserStats!.globalRank}
                      </div>
                      <div className="flex flex-col items-start text-right">
                        <span className={`font-black text-sm sm:text-base ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>ترتيبك الإجمالي</span>
                        <span className={`text-[10px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>على مستوى المنصة للمؤهلين</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className={`font-black text-lg ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} dir="ltr">{toEasternArabic(currentUserStats!.avg)}%</span>
                      <span className={`text-[9px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>متوسطك</span>
                    </div>
                  </div>
                </div>
              )}

              {!leaderboardData.some(s => s.name === studentName) && !isLoadingLeaderboard && studentName && (
                <div className={`${(currentUserStats?.globalRank ?? 0) > 0 ? 'mt-3' : 'mt-4 pt-4 border-t border-gray-200 dark:border-gray-700'} flex flex-col items-center gap-3 pb-4 shrink-0`}>
                  <p className={`text-sm font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>لم تجد اسمك في لوحة الشرف؟</p>
                  <button 
                    onClick={() => setShowWhyModal(true)}
                    className={`border-2 font-black py-2 px-6 rounded-xl transition-colors flex items-center gap-2 shadow-sm active:scale-95 ${isDarkMode ? 'bg-indigo-900/50 border-indigo-700 text-indigo-300 hover:bg-indigo-800' : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300'}`}
                  >
                    <i className="fas fa-question-circle"></i> لماذا لم أُكتب؟
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showWhyModal && (
        <div className="fixed inset-0 bg-black/80 z-[1001] flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className={`rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative flex flex-col max-h-[90dvh] border ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
            <button 
              onClick={() => setShowWhyModal(false)} 
              className={`absolute top-4 left-4 cursor-pointer transition-colors ${isDarkMode ? 'text-[#94A3B8] hover:text-[#F1F5F9]' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <i className="fas fa-times-circle text-2xl"></i>
            </button>
            <div className="text-center mb-4 shrink-0">
              <i className="fas fa-search text-4xl text-secondary mb-3 drop-shadow-sm"></i>
              <h2 className={`text-2xl font-black mb-1 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>شفافية التقييم</h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 text-sm sm:text-base font-bold leading-relaxed space-y-4">
              {!currentUserStats ? (
                <div className={`p-4 rounded-xl text-center ${isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                  لم تقم بحل أي اختبارات بعد، أو أنك قمت بتصفير بياناتك مؤخراً ولم ترسل إجابات جديدة.
                </div>
              ) : (
                <React.Fragment>
                  <div className={`p-4 rounded-xl border flex flex-col gap-4 ${isDarkMode ? 'bg-gray-700/50 border-gray-600 text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
                    <div>
                      <h3 className="text-indigo-600 dark:text-indigo-400 font-black mb-3 border-b border-indigo-200 dark:border-indigo-800 pb-2 text-base">حالة الدروس الإجبارية للانضمام:</h3>
                      
                      {currentUserStats.completedRequired && currentUserStats.completedRequired.length > 0 && (
                        <div className="mb-4">
                          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mb-2">
                            <i className="fas fa-check-circle mr-1"></i> الدروس التي قمت بحلها:
                          </p>
                          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                            {currentUserStats.completedRequired.map((lesson, i) => (
                              <div key={i} className={`flex justify-between items-center text-xs p-2 rounded-lg border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} shadow-sm`}>
                                <span className="truncate max-w-[75%] text-right font-bold">{lesson.name}</span>
                                <span className={`font-black px-2 py-1 rounded-md ${lesson.score >= 85 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}`} dir="ltr">{toEasternArabic(lesson.score)}%</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {currentUserStats.missingRequired && currentUserStats.missingRequired.length > 0 && (
                        <div>
                          <p className="text-sm font-bold text-rose-600 dark:text-rose-400 mb-2">
                            <i className="fas fa-exclamation-circle mr-1"></i> دروس متبقية (يجب حلها):
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {currentUserStats.missingRequired.map((lessonName, i) => (
                              <span key={i} className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border shadow-sm ${isDarkMode ? 'bg-rose-950/30 text-rose-300 border-rose-800' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                {lessonName}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {!currentUserStats.passedEnough && (
                        <p className={`mt-3 font-black text-xs p-3 rounded-xl border text-center ${isDarkMode ? 'bg-orange-950/30 text-orange-400 border-orange-800' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                          لكي تدخل المنافسة، يجب عليك الانتهاء من جميع الدروس الإجبارية!
                        </p>
                      )}
                      
                      {timerMode === 'custom_lessons' && (
                        <div className="mb-4 animate-fade-in">
                          <label className="block text-gray-700 font-bold mb-2">اختر الاختبارات المستهدفة:</label>
                          <div className="flex flex-col gap-4 max-h-64 overflow-y-auto custom-scrollbar p-2 border-2 border-gray-200 rounded-xl bg-gray-50">
                            {data.filter(u => u.lessons.length > 0).map(u => (
                              <div key={u.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100">
                                <div className="font-black text-primary mb-2 border-b pb-2">{u.title}</div>
                                <div className="flex flex-col gap-2 pl-4">
                                  {u.lessons.map(l => (
                                    <label key={l.id} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-50 transition-colors">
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
                                        className="w-4 h-4 accent-secondary"
                                      />
                                      <span className="font-bold text-gray-700 text-sm">{l.title}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {timerMode === 'custom_lessons' && (
                        <div className="mb-4 animate-fade-in">
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-gray-700 font-bold">اختر الاختبارات المستهدفة:</label>
                            <button 
                              onClick={() => {
                                const allLessonIds = data.flatMap(u => u.lessons.map(l => l.id));
                                if (timerUnitTargets.length === allLessonIds.length) {
                                  setTimerUnitTargets([]);
                                } else {
                                  setTimerUnitTargets(allLessonIds);
                                }
                              }}
                              className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1 rounded-lg font-bold transition-colors"
                            >
                              {timerUnitTargets.length > 0 && timerUnitTargets.length === data.flatMap(u => u.lessons.map(l => l.id)).length ? 'إلغاء التحديد' : 'تحديد الكل'}
                            </button>
                          </div>
                          <div className="flex flex-col gap-4 max-h-64 overflow-y-auto custom-scrollbar p-2 border-2 border-gray-200 rounded-xl bg-gray-50">
                            {data.filter(u => u.lessons.length > 0).map(u => (
                              <div key={u.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100">
                                <div className="font-black text-primary mb-2 border-b pb-2">{u.title}</div>
                                <div className="flex flex-col gap-2 pl-4">
                                  {u.lessons.map(l => (
                                    <label key={l.id} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-50 transition-colors">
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
                                        className="w-4 h-4 accent-secondary"
                                      />
                                      <span className="font-bold text-gray-700 text-sm">{l.title}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-gray-700/50 border-gray-600 text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
                    <h3 className="text-indigo-600 dark:text-indigo-400 font-black mb-2 border-b border-indigo-200 dark:border-indigo-800 pb-2">متوسط درجاتك:</h3>
                    <p className="text-center font-black text-2xl my-3" dir="ltr">{toEasternArabic(currentUserStats.avg)}%</p>
                    <p className="text-xs text-center font-bold text-gray-500 dark:text-gray-400">الترتيب يعتمد على إجمالي النقاط ثم عدد الاختبارات.</p>
                    {currentUserStats.passedEnough && (
                      <p className="mt-3 text-emerald-600 text-center font-black text-xs bg-emerald-50 dark:bg-emerald-900/30 p-2.5 rounded-lg">لقد حققت شروط الانضمام! استمر في زيادة نقاطك لرفع ترتيبك في القائمة.</p>
                    )}
                  </div>
                </React.Fragment>
              )}

              {currentUserStats && currentUserStats.unitRanks && Object.keys(currentUserStats.unitRanks).length > 0 && (
                <div className={`mt-4 p-4 rounded-xl border ${isDarkMode ? 'bg-gray-700/50 border-gray-600 text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
                    <h3 className="text-emerald-600 dark:text-emerald-400 font-black mb-3 border-b border-emerald-200 dark:border-emerald-800 pb-2 text-base">
                        <i className="fas fa-chart-pie mr-2"></i>
                        ترتيبك على مستوى الوحدات المكتملة:
                    </h3>
                    <div className="space-y-3">
                        {Object.values(currentUserStats.unitRanks).map((unitStat: any) => (
                            <div key={unitStat.title} className={`p-3 rounded-lg border flex justify-between items-center ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} shadow-sm`}>
                                <div className="flex flex-col items-start">
                                    <span className="font-bold text-sm truncate max-w-[180px]">{unitStat.title}</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 font-bold">
                                        ترتيبك: {toEasternArabic(unitStat.rank)} من {toEasternArabic(unitStat.totalStudents)}
                                    </span>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="font-black text-emerald-600 dark:text-emerald-400 text-lg" dir="ltr">{toEasternArabic(unitStat.avg)}%</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 font-bold">متوسطك</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
              )}

              <div className="mt-4 bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl shadow-inner text-amber-900 text-center animate-pulse">
                <i className="fas fa-lightbulb text-2xl text-amber-500 mb-2 block"></i>
                <p className="text-sm font-black leading-relaxed">
                  (بص التفوق مش بسهولة هنتعب شوية قم بتصفير الدرس ثم ابدأ من جديد اعلم انه قد يكون متعبا ولكن لحظة التفوق لو فتحت لك فرصة اغتنمها)
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Mistakes Notebook Modal (كشكول الأخطاء) */}
      {showMistakesNotebook && (
        <div className="fixed inset-0 bg-black/75 z-[1000] flex items-center justify-center p-3 sm:p-4 animate-fade-in backdrop-blur-sm" dir="rtl">
          <div className={`rounded-3xl p-4 sm:p-6 max-w-2xl w-full shadow-2xl relative flex flex-col max-h-[90dvh] border-2 ${isDarkMode ? 'bg-[#081812] border-[#1E4233] text-[#F1F5F9]' : 'bg-[#F8FAF9] border-[#E2E8F0] text-[#0F2E22]'}`}>
            <button
              onClick={() => setShowMistakesNotebook(false)}
              className={`absolute top-4 left-4 cursor-pointer transition-colors ${isDarkMode ? 'text-[#94A3B8] hover:text-[#F1F5F9]' : 'text-slate-400 hover:text-slate-700'}`}
              title="إغلاق"
            >
              <i className="fas fa-times-circle text-2xl"></i>
            </button>

            <div className="text-center mb-4 shrink-0 px-6">
              <div className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center text-2xl mb-2 ${isDarkMode ? 'bg-[#EAB308]/15 text-[#EAB308]' : 'bg-[#C59B27]/15 text-[#C59B27]'}`}>
                <i className="fas fa-book-open"></i>
              </div>
              <h2 className={`font-heading text-xl sm:text-2xl font-extrabold ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                كشكول الأخطاء
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 px-0.5 pb-2">
              {mistakesNotebookHistory.length === 0 ? (
                <div className={`rounded-2xl border-2 p-8 text-center ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
                  <i className="fas fa-check-circle text-5xl text-[#10B981] mb-3 block"></i>
                  <h3 className={`font-heading text-lg font-extrabold ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                    لا توجد أخطاء مسجلة
                  </h3>
                </div>
              ) : (
                groupedNotebookHistory.map((unitGroup) => {
                  const isUnitOpen = expandedNotebookUnits.includes(unitGroup.unitTitle);
                  return (
                    <div
                      key={unitGroup.unitTitle}
                      className={`rounded-2xl border overflow-hidden ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}
                    >
                      <button
                        onClick={() => setExpandedNotebookUnits(prev =>
                          prev.includes(unitGroup.unitTitle)
                            ? prev.filter(u => u !== unitGroup.unitTitle)
                            : [...prev, unitGroup.unitTitle]
                        )}
                        className={`w-full px-4 py-3.5 flex items-center justify-between cursor-pointer transition-colors ${isDarkMode ? 'bg-[#1E4233]/40 hover:bg-[#1E4233]/60' : 'bg-[#0F2E22] hover:bg-[#0F2E22]/95'}`}
                      >
                        <h3 className={`font-heading text-sm sm:text-base font-extrabold flex items-center gap-2 ${isDarkMode ? 'text-[#EAB308]' : 'text-white'}`}>
                          <i className="fas fa-layer-group text-gold text-xs"></i>
                          {unitGroup.unitTitle}
                        </h3>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-heading text-xs font-bold px-2.5 py-0.5 rounded-full ${isDarkMode ? 'bg-[#EAB308]/20 text-[#EAB308]' : 'bg-white/15 text-white'}`}>
                            {toEasternArabic(unitGroup.total)}
                          </span>
                          <i className={`fas fa-chevron-${isUnitOpen ? 'up' : 'down'} text-xs ${isDarkMode ? 'text-[#EAB308]' : 'text-white'}`}></i>
                        </div>
                      </button>

                      {isUnitOpen && (
                        <div className={`divide-y ${isDarkMode ? 'divide-[#1E4233]' : 'divide-[#E2E8F0]'}`}>
                          {unitGroup.lessons.map((lessonGroup) => {
                            const lessonKey = `${unitGroup.unitTitle}__${lessonGroup.lessonTitle}`;
                            const isLessonOpen = expandedNotebookLessons.includes(lessonKey);
                            return (
                              <div key={lessonKey}>
                                <button
                                  onClick={() => setExpandedNotebookLessons(prev =>
                                    prev.includes(lessonKey)
                                      ? prev.filter(k => k !== lessonKey)
                                      : [...prev, lessonKey]
                                  )}
                                  className={`w-full px-4 py-3 flex items-center justify-between gap-2 text-right cursor-pointer transition-colors ${isDarkMode ? 'hover:bg-[#1E4233]/40' : 'hover:bg-[#F8FAF9]'}`}
                                >
                                  <h4 className={`font-heading text-[13.5px] sm:text-sm font-bold flex items-center gap-2 ${isDarkMode ? 'text-[#10B981]' : 'text-[#0E9F6E]'}`}>
                                    <i className="fas fa-bookmark text-xs shrink-0"></i>
                                    <span>{lessonGroup.lessonTitle}</span>
                                  </h4>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className={`font-body text-xs font-extrabold px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-[#1E4233] text-[#F1F5F9]' : 'bg-[#ECFDF5] text-[#0E9F6E]'}`}>
                                      {toEasternArabic(lessonGroup.questions.length)}
                                    </span>
                                    <i className={`fas fa-chevron-${isLessonOpen ? 'up' : 'down'} text-xs ${isDarkMode ? 'text-[#94A3B8]' : 'text-slate-400'}`}></i>
                                  </div>
                                </button>

                                {isLessonOpen && (
                                  <div className="px-3.5 pb-3.5 pt-1 space-y-3">
                                    <button
                                      onClick={() => {
                                        const shuffledLessonMistakes = shuffleArray(lessonGroup.questions).map((q: any) => {
                                          if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
                                            return { ...q, options: shuffleOptions(q.options) };
                                          }
                                          return q;
                                        });
                                        setShowMistakesNotebook(false);
                                        setActiveLesson({ id: 'mistakes_bank', title: `كشكول: ${lessonGroup.lessonTitle}`, questions: shuffledLessonMistakes, completed: false });
                                        setCurrentQIndex(0);
                                        setUserAnswers([]);
                                        setSkippedQuestions([]);
                                        setTimeLeft(null);
                                        setScreen('quiz');
                                      }}
                                      className={`font-heading w-full text-xs sm:text-sm font-bold py-2 px-3 rounded-xl transition-transform active:scale-95 cursor-pointer ${isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-[#0E9F6E] text-white'}`}
                                    >
                                      تدرب على أخطاء الدرس <i className="fas fa-play mr-1 text-[10px]"></i>
                                    </button>

                                    {lessonGroup.questions.map((mq, qIdx) => (
                                      <div
                                        key={`${simpleHash(mq.q)}_${qIdx}`}
                                        className={`rounded-2xl p-3.5 sm:p-4 border ${isDarkMode ? 'bg-[#081812]/60 border-[#1E4233]' : 'bg-[#F8FAF9] border-[#E2E8F0]'}`}
                                      >
                                        <div className={`font-body font-medium text-[15px] sm:text-base leading-[1.7] mb-2.5 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                                          <span className={`font-heading font-extrabold text-xs px-2 py-0.5 rounded-md ml-2 ${isDarkMode ? 'bg-[#7F1D1D]/50 text-red-200' : 'bg-[#FEF2F2] text-[#EF4444]'}`}>
                                            {toEasternArabic(qIdx + 1)}
                                          </span>
                                          <FormatQuestionText text={mq.q} concept={mq.concept} isDarkMode={isDarkMode} />
                                        </div>

                                        {mq.image && (
                                          <button
                                            type="button"
                                            onClick={() => setZoomedImageUrl(mq.image || null)}
                                            className={`mb-2.5 w-full rounded-xl overflow-hidden border block cursor-zoom-in ${isDarkMode ? 'border-[#1E4233] bg-[#081812]' : 'border-[#E2E8F0] bg-white'}`}
                                          >
                                            <img src={mq.image} alt="خريطة السؤال" referrerPolicy="no-referrer" className="w-full max-h-40 object-contain mx-auto" />
                                          </button>
                                        )}

                                        {(mq.correct || mq.answer) && (
                                          <div className={`rounded-xl px-3 py-2 border-r-4 border-[#10B981] mb-2 ${isDarkMode ? 'bg-[#064E3B]/30 text-[#F1F5F9]' : 'bg-[#ECFDF5] text-[#0F2E22]'}`}>
                                            <span className={`font-heading font-extrabold text-xs block mb-0.5 ${isDarkMode ? 'text-[#10B981]' : 'text-[#0E9F6E]'}`}>الإجابة الصحيحة:</span>
                                            <div className="quiz-explanation text-[14.5px] sm:text-[15.5px]">
                                              <HighlightText text={isMultiSelectType(mq.type) ? formatMultiAnswerDisplay(mq.correct || mq.answer) : (mq.correct || mq.answer)} concept={mq.concept} isDarkMode={isDarkMode} />
                                            </div>
                                          </div>
                                        )}

                                        {mq.reason && mq.reason !== mq.correct && (
                                          <div className={`rounded-xl px-3 py-2 border-r-4 border-[#C59B27] ${isDarkMode ? 'bg-[#112A20] text-[#F1F5F9]' : 'bg-white text-[#0F2E22]'}`}>
                                            <span className={`font-heading font-extrabold text-xs block mb-0.5 ${isDarkMode ? 'text-[#EAB308]' : 'text-[#C59B27]'}`}>التعليل:</span>
                                            <div className="quiz-explanation text-[14px] sm:text-[15px]">
                                              <HighlightText text={mq.reason} concept={mq.concept} isDarkMode={isDarkMode} />
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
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

            {mistakesNotebookHistory.length > 0 && (
              <div className="pt-3 mt-2 border-t border-[#E2E8F0]/40 shrink-0 flex gap-2">
                <button
                  onClick={() => {
                    const shuffledAll = shuffleArray(mistakesNotebookHistory).map((q: any) => {
                      if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
                        return { ...q, options: shuffleOptions(q.options) };
                      }
                      return q;
                    });
                    setShowMistakesNotebook(false);
                    setActiveLesson({ id: 'mistakes_bank', title: 'كشكول الأخطاء', questions: shuffledAll, completed: false });
                    setCurrentQIndex(0);
                    setUserAnswers([]);
                    setSkippedQuestions([]);
                    setTimeLeft(null);
                    setScreen('quiz');
                  }}
                  className={`font-heading flex-1 font-extrabold text-sm sm:text-base py-3 rounded-xl shadow-md transition-transform active:scale-95 cursor-pointer ${isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-[#0F2E22] text-white'}`}
                >
                  التدريب على الكل <i className="fas fa-play mr-1 text-xs"></i>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Certificate Modal */}
      {showCertModal && screen === 'result' && activeLesson && (() => {
        const activeUnit = data.find(u => u.lessons.some(l => l.id === activeLesson.id));
        const totalActivePts = activeLesson.questions.reduce((sum: number, q: Question) => sum + getQuestionMaxPoints(q), 0);
        const earnedActivePts = activeLesson.questions.reduce((sum: number, q: Question, idx: number) => sum + getAnswerEarnedPoints(userAnswers[idx], q), 0);
        const correct = totalActivePts > 0 ? Math.round((earnedActivePts / totalActivePts) * activeLesson.questions.length) : 0;
        let totalUnitQs = 0; let totalUnitCorrect = 0;
        if (activeUnit) {
          activeUnit.lessons.forEach(l => {
            totalUnitQs += l.questions.length;
            if (l.id === activeLesson.id) {
               const firstAttemptScore = lessonScores[l.id] !== undefined ? lessonScores[l.id] : correct;
               totalUnitCorrect += Math.min(l.questions.length, firstAttemptScore);
            } else {
               totalUnitCorrect += Math.min(l.questions.length, (lessonScores[l.id] || 0));
            }
          });
        }
        const unitPerc = totalUnitQs > 0 ? Math.min(100, Math.round((totalUnitCorrect / totalUnitQs) * 100)) : 0;
        const unitTitle = activeUnit?.title || activeLesson.title;

        return (
          <div className="fixed inset-0 bg-black/80 z-[1000] flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative text-center flex flex-col items-center">
            <button
              onClick={() => setShowCertModal(false)}
              className="absolute top-4 left-4 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors z-10"
            >
              <i className="fas fa-times-circle text-3xl"></i>
            </button>

            {/* HTML Certificate Preview (For UI Viewing) */}
            <div className="w-full relative bg-gradient-to-br from-slate-50 to-slate-200 border-8 border-double border-gold p-6 sm:p-10 mb-6 mt-4 shadow-inner rounded-xl overflow-hidden">
              <div className="absolute inset-0 border-2 border-primary m-2 rounded-lg opacity-50 pointer-events-none"></div>
              <i className="fas fa-award text-5xl sm:text-6xl text-gold mb-3 sm:mb-4 drop-shadow-md"></i>
              <h2 className="text-2xl sm:text-4xl font-black text-primary mb-3 sm:mb-4" style={{ fontFamily: 'Alexandria, sans-serif' }}>شكر وتقدير</h2>
              <p className="text-gray-600 font-bold mb-3 sm:mb-4 text-xs sm:text-base">يسر الأستاذ إسلام سعود أن يمنح هذه الشهادة لـ :</p>
              <h3 className="text-2xl sm:text-4xl font-black text-gold mb-4 sm:mb-6">{studentName}</h3>
              <p className="text-gray-600 font-bold mb-2 text-xs sm:text-base leading-relaxed">نظراً لمجهوده وتفانيه لإتمام <span className="text-secondary font-black">{unitTitle}</span> ببراعة وعبقرية بنسبة <span className="text-primary font-black" dir="ltr">{toEasternArabic(unitPerc)}%</span>.</p>
              <p className="text-gold font-black mb-4 sm:mb-6 text-sm sm:text-lg">أكمل يا بطلي فحقا فخور بك ❤️</p>
              
              <div className="flex justify-between items-end mt-4 sm:mt-8 pt-4 border-t-2 border-gray-300 border-dashed">
                <div className="text-center w-1/3">
                  <p className="text-gray-800 font-black text-sm sm:text-lg mb-1">أ/ إسلام سعود</p>
                  <p className="text-gray-500 font-bold text-[8px] sm:text-xs">معلم الدراسات الاجتماعية</p>
                </div>
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gold text-white rounded-full flex items-center justify-center font-black text-sm sm:text-xl shadow-lg transform -rotate-12 border-2 border-yellow-200">
                  {toEasternArabic(unitPerc)}%
                </div>
                <div className="text-center w-1/3">
                  <p className="text-gray-500 font-bold text-[9px] sm:text-sm mb-1">تاريخ الاجتياز</p>
                  <p className="text-gray-800 font-black text-[10px] sm:text-sm" dir="ltr">{new Date().toLocaleDateString('ar-EG')}</p>
                </div>
              </div>
            </div>

            {/* Button to Generate and Download Canvas Image */}
            <button
              onClick={() => {
                const canvas = document.createElement('canvas');
                canvas.width = 1000; canvas.height = 700;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                ctx.direction = "rtl";
                const gradient = ctx.createLinearGradient(0, 0, 1000, 700);
                gradient.addColorStop(0, '#f8fafc'); gradient.addColorStop(1, '#e2e8f0');
                ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1000, 700);

                ctx.strokeStyle = '#C59B27'; ctx.lineWidth = 15; ctx.strokeRect(30, 30, 940, 640);
                ctx.strokeStyle = '#0F2E22'; ctx.lineWidth = 3; ctx.strokeRect(50, 50, 900, 600);

                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                
                ctx.fillStyle = '#0F2E22'; ctx.font = 'bold 70px "Alexandria", "Tajawal", sans-serif'; ctx.fillText('شكر وتقدير', 500, 130);
                ctx.fillStyle = '#475569'; ctx.font = '500 30px "Tajawal", sans-serif'; ctx.fillText('يسر الأستاذ إسلام سعود أن يمنح هذه الشهادة لـ :', 500, 230);
                ctx.fillStyle = '#C59B27'; ctx.font = '800 55px "Alexandria", "Tajawal", sans-serif'; ctx.fillText(studentName, 500, 320);
                ctx.fillStyle = '#475569'; ctx.font = '500 24px "Tajawal", sans-serif'; ctx.fillText(`نظراً لمجهوده وتفانيه لإتمام (${unitTitle})`, 500, 400);
                ctx.font = '500 24px "Tajawal", sans-serif'; ctx.fillText(`ببراعة وعبقرية بنسبة ${toEasternArabic(unitPerc)}%`, 500, 445);
                ctx.fillStyle = '#0E9F6E'; ctx.font = '800 35px "Alexandria", "Tajawal", sans-serif'; ctx.fillText('أكمل يا بطلي فحقا فخور بك ❤️', 500, 510);

                ctx.beginPath(); ctx.moveTo(150, 560); ctx.lineTo(850, 560); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();

                ctx.fillStyle = '#0F2E22'; ctx.font = '800 30px "Alexandria", "Tajawal", sans-serif'; ctx.fillText('أ/ إسلام سعود', 800, 610);
                ctx.fillStyle = '#0E9F6E'; ctx.font = '800 40px "Alexandria", "Tajawal", sans-serif'; ctx.fillText(`${toEasternArabic(unitPerc)}٪`, 500, 610);
                ctx.fillStyle = '#64748b'; ctx.font = '700 25px "Tajawal", sans-serif'; ctx.fillText(new Date().toLocaleDateString('ar-EG'), 200, 610);

                const link = document.createElement('a');
                link.download = `شهادة_تفوق_${studentName.split(' ')[0]}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
              }}
              className="w-full bg-primary text-white font-black text-lg sm:text-xl py-4 rounded-2xl hover:bg-gray-900 transition-colors shadow-md flex items-center justify-center gap-3 cursor-pointer"
            >
              <i className="fas fa-download"></i> تحميل الشهادة كصورة للمشاركة
            </button>
          </div>
        </div>
        );
      })()}

      {/* Global Background Audio Handler (hidden HTML5 Audio tag) */}
      <audio
        ref={globalAudioRef}
        onPlay={() => { setIsGlobalAudioPlaying(true); setIsAudioLoading(false); }}
        onPlaying={() => { setIsGlobalAudioPlaying(true); setIsAudioLoading(false); }}
        onPause={() => setIsGlobalAudioPlaying(false)}
        onWaiting={() => setIsAudioLoading(true)}
        onCanPlay={() => setIsAudioLoading(false)}
        onEnded={() => {
          if (globalAudio) {
            localStorage.removeItem(`audioProgress_${simpleHash(globalAudio.url)}`);
          }
          setIsGlobalAudioPlaying(false);
          setGlobalAudio(null);
        }}
        onTimeUpdate={handleGlobalAudioTimeUpdate}
        onLoadedMetadata={handleGlobalAudioLoadedMetadata}
        onError={(e) => {
          const err = e.currentTarget.error;
          console.error('Audio streaming error:', err);
          // تجاهل الخطأ رقم 1 (Abort) لأنه يحدث طبيعياً عند تغيير مقطع الصوت
          if (err && err.code === 1) return;
          // تجاهل الخطأ في حالة خدعة فك القفل الصوتي للهواتف
          if (globalAudioRef.current && globalAudioRef.current.src.includes('data:audio')) return;
          
          setIsGlobalAudioPlaying(false);
          // تمت إزالة التنبيه المزعج وتصفير الصوت، ليتمكن المستخدم من إعادة المحاولة بالضغط على التشغيل ببساطة
        }}
        className="fixed -top-20 -left-20 w-1 h-1 opacity-0 pointer-events-none"
        preload="none"
        playsInline
        crossOrigin="anonymous"
      />

      {/* Global Background Audio Floating Control Bar */}
      {globalAudio && (
        <div 
          className={`fixed bottom-0 left-0 right-0 md:bottom-4 md:left-auto md:right-4 w-full md:w-[340px] px-4 py-2.5 rounded-t-2xl md:rounded-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.08)] md:shadow-[0_10px_40px_rgba(0,0,0,0.12)] z-[9999] animate-fade-in flex flex-col justify-between gap-1.5 border-t md:border ${isDarkMode ? 'bg-[#112A20]/95 border-[#1E4233] text-[#F1F5F9]' : 'bg-white/95 border-[#E2E8F0] text-[#0F2E22]'} backdrop-blur-md`} 
          dir="rtl"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 overflow-hidden min-w-0 flex-1">
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <i className={`fas fa-headphones-alt text-sm ${isGlobalAudioPlaying ? 'animate-bounce' : ''}`}></i>
              </div>
              <div className="overflow-hidden flex flex-col min-w-0">
                <p className="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider shrink-0 leading-tight">شرح مسموع في الخلفية 🎧</p>
                <div className="overflow-hidden w-full whitespace-nowrap">
                  <p className={`text-xs font-black whitespace-nowrap inline-block ${isGlobalAudioPlaying ? 'animate-lesson-reveal' : 'truncate'}`}>
                    {globalAudio.title}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-1 shrink-0">
              <button 
                onClick={togglePlaybackRate} 
                className="w-7 h-7 rounded-full bg-purple-50 dark:bg-gray-800 hover:bg-purple-100 dark:hover:bg-gray-700 text-purple-600 dark:text-purple-400 flex items-center justify-center transition-colors cursor-pointer text-[10px] font-black"
                title="سرعة الصوت"
              >
                {playbackRate}x
              </button>
              <button 
                onClick={toggleGlobalAudio} 
                className="w-8 h-8 rounded-full bg-blue-50 dark:bg-gray-800 hover:bg-blue-100 dark:hover:bg-gray-700 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-colors cursor-pointer text-xs"
                title={isGlobalAudioPlaying ? "إيقاف مؤقت" : "تشغيل"}
                disabled={isAudioLoading}
              >
                {isAudioLoading ? <i className="fas fa-spinner fa-spin"></i> : <i className={`fas ${isGlobalAudioPlaying ? 'fa-pause' : 'fa-play ml-0.5'}`}></i>}
              </button>
              <button 
                onClick={() => {
                  if (globalAudioRef.current) {
                    globalAudioRef.current.pause();
                  }
                  setGlobalAudio(null);
                  setIsGlobalAudioPlaying(false);
                }} 
                className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center transition-colors cursor-pointer text-xs"
                title="إغلاق تماماً"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>
          
          {/* Progress bar controller */}
          <div className="flex items-center gap-2 px-0.5 leading-none">
            <span className="text-[9px] font-bold text-gray-500 w-7 text-left" dir="ltr">{formatAudioTime(globalAudioTime)}</span>
            <input 
              type="range" 
              min={0} 
              max={globalAudioDuration || 100} 
              value={globalAudioTime} 
              onChange={handleGlobalAudioSeek} 
              className="flex-1 h-0.5 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <span className="text-[9px] font-bold text-gray-500 w-7 text-right" dir="ltr">{formatAudioTime(globalAudioDuration)}</span>
          </div>
        </div>
      )}

      {showMapsBankDropdown && (() => {
        const isMapQHelper = (q: Question) => {
          const hasImg = Boolean(q.image && q.image.trim() !== '');
          const t = (q.type || '').trim().toLowerCase();
          const txt = q.q || '';
          return hasImg || t === 'map' || t === 'خريطة' || txt.includes('خريطة') || txt.includes('خرائط') || txt.includes('الخريطة');
        };
        const isLessonSolvedForMaps = (lesson: Lesson) =>
          Boolean(lesson.completed || lessonScores[lesson.id] !== undefined);

        const mapsByUnit = data
          .map(unit => {
            const totalUnitLessons = unit.lessons.length;
            const solvedUnitLessons = unit.lessons.filter(isLessonSolvedForMaps).length;
            const allUnitLessonsSolved = totalUnitLessons > 0 && solvedUnitLessons === totalUnitLessons;
            const lessonsWithMaps = unit.lessons
              .map(lesson => {
                const questions = lesson.questions.filter(isMapQHelper);
                const isSolved = isLessonSolvedForMaps(lesson);
                const isUnlocked =
                  mapsBankUnlockMode === 'immediate' ||
                  (mapsBankUnlockMode === 'after_lesson' && isSolved) ||
                  (mapsBankUnlockMode === 'after_unit' && allUnitLessonsSolved);
                return { lesson, questions, isSolved, isUnlocked };
              })
              .filter(item => item.questions.length > 0);
            const allUnitMapQs = lessonsWithMaps.flatMap(item => item.questions);
            const unlockedUnitMapQs = lessonsWithMaps.filter(item => item.isUnlocked).flatMap(item => item.questions);
            const isUnitFullyUnlocked =
              mapsBankUnlockMode === 'immediate'
                ? true
                : mapsBankUnlockMode === 'after_unit'
                  ? allUnitLessonsSolved
                  : lessonsWithMaps.every(item => item.isUnlocked);
            return {
              unitId: unit.id,
              unitTitle: unit.title,
              lessons: lessonsWithMaps,
              allQuestions: allUnitMapQs,
              unlockedQuestions: unlockedUnitMapQs,
              totalUnitLessons,
              solvedUnitLessons,
              allUnitLessonsSolved,
              isUnitFullyUnlocked
            };
          })
          .filter(u => u.allQuestions.length > 0);

        const allCurriculumMapQs = mapsByUnit.flatMap(u => u.allQuestions);
        const unlockedCurriculumMapQs = mapsByUnit.flatMap(u => u.unlockedQuestions);

        const launchFreeMapsQuiz = (title: string, questions: Question[]) => {
          const grouped = new Map<string, Question[]>();
          questions.forEach(q => {
            const key = (q.image || '').trim() || '__no_image__';
            if (!grouped.has(key)) grouped.set(key, []);
            grouped.get(key)!.push(q);
          });
          const prepared: Question[] = [];
          grouped.forEach(group => {
            group.forEach(q => {
              if ((q.type === 'mcq' || isMultiSelectType(q.type)) && q.options && q.options.length > 0) {
                prepared.push({ ...q, options: shuffleOptions(q.options) });
              } else {
                prepared.push(q);
              }
            });
          });
          timerDeadlineRef.current = null;
          timeUpHandledRef.current = null;
          setShowMapsBankDropdown(false);
          setActiveLesson({ id: 'maps_bank_practice', title, questions: prepared, completed: false });
          setCurrentQIndex(0);
          setUserAnswers([]);
          setSkippedQuestions([]);
          setTimeLeft(null);
          setScreen('quiz');
        };

        return (
          <div
            className="fixed inset-0 bg-black/75 z-[10000] flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm animate-fade-in"
            dir="rtl"
            onClick={() => setShowMapsBankDropdown(false)}
          >
            <div
              className={`w-full max-w-lg max-h-[85dvh] rounded-3xl shadow-2xl border-2 flex flex-col overflow-hidden ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${isDarkMode ? 'bg-[#081812] border-[#1E4233]' : 'bg-[#ECFDF5] border-[#0E9F6E]/25'}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <i className={`fas fa-map-marked-alt text-xl shrink-0 ${isDarkMode ? 'text-[#34D399]' : 'text-[#0E9F6E]'}`}></i>
                  <h2 className={`font-heading text-lg font-extrabold truncate ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                    بنك الخرائط
                  </h2>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${isDarkMode ? 'bg-[#10B981]/25 text-[#34D399] border border-[#10B981]/40' : 'bg-[#0E9F6E] text-white'}`}>
                    {toEasternArabic(allCurriculumMapQs.length)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMapsBankDropdown(false)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${isDarkMode ? 'bg-[#1E4233] text-[#F1F5F9] hover:bg-[#EF4444]' : 'bg-white text-slate-600 hover:bg-red-50 hover:text-red-500 border border-[#E2E8F0]'}`}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="p-3.5 sm:p-4 overflow-y-auto custom-scrollbar space-y-2.5 flex-1">
                {allCurriculumMapQs.length === 0 ? (
                  <div className={`text-center py-8 font-bold text-sm ${isDarkMode ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                    لا توجد أسئلة خرائط متاحة حالياً.
                  </div>
                ) : (
                  <>
                    {unlockedCurriculumMapQs.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => launchFreeMapsQuiz(
                          unlockedCurriculumMapQs.length === allCurriculumMapQs.length ? 'شامل كل الخرائط' : 'شامل الخرائط المفتوحة',
                          unlockedCurriculumMapQs
                        )}
                        className={`font-heading w-full py-3 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95 cursor-pointer ${
                          isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-[#0F2E22] hover:bg-[#0E9F6E] text-white'
                        }`}
                      >
                        <i className="fas fa-globe-africa"></i>
                        <span>
                          {unlockedCurriculumMapQs.length === allCurriculumMapQs.length
                            ? `شامل كل الخرائط (${toEasternArabic(allCurriculumMapQs.length)})`
                            : `شامل الخرائط المفتوحة (${toEasternArabic(unlockedCurriculumMapQs.length)}/${toEasternArabic(allCurriculumMapQs.length)})`}
                        </span>
                      </button>
                    ) : (
                      <div
                        className={`font-heading w-full py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 border ${
                          isDarkMode ? 'bg-[#081812] border-[#1E4233] text-[#94A3B8]' : 'bg-slate-100 border-[#E2E8F0] text-slate-500'
                        }`}
                      >
                        <i className="fas fa-lock text-xs"></i>
                        <span>
                          {mapsBankUnlockMode === 'after_unit'
                            ? 'أكمل وحدة كاملة لفتح بنك الخرائط'
                            : 'حلّ درساً واحداً على الأقل لفتح خرائطه'}
                        </span>
                      </div>
                    )}

                    {mapsByUnit.map(uGroup => {
                      const isUnitOpen = expandedMapsBankUnits.includes(uGroup.unitId);
                      const isUnitLocked = uGroup.unlockedQuestions.length === 0;
                      return (
                        <div
                          key={uGroup.unitId}
                          className={`rounded-2xl border overflow-hidden ${isDarkMode ? 'bg-[#081812]/50 border-[#1E4233]' : 'bg-[#F8FAF9] border-[#E2E8F0]'}`}
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedMapsBankUnits(prev => prev.includes(uGroup.unitId) ? prev.filter(id => id !== uGroup.unitId) : [...prev, uGroup.unitId])}
                            className={`w-full px-3.5 py-3 flex items-center justify-between gap-2 text-right cursor-pointer transition-colors ${
                              isDarkMode ? 'hover:bg-[#1E4233]/40 text-[#F1F5F9]' : 'hover:bg-slate-100 text-[#0F2E22]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <i className={`fas fa-chevron-${isUnitOpen ? 'up' : 'down'} text-xs shrink-0 opacity-75`}></i>
                              <div className="min-w-0 flex-1">
                                <div className="font-heading font-extrabold text-[13.5px] sm:text-sm leading-snug break-words flex items-center gap-1.5">
                                  {isUnitLocked && <i className="fas fa-lock text-[11px] text-amber-500 shrink-0"></i>}
                                  <span className="break-words">{uGroup.unitTitle}</span>
                                </div>
                                {mapsBankUnlockMode === 'after_unit' && !uGroup.allUnitLessonsSolved && (
                                  <div className={`font-body text-[10.5px] font-bold mt-0.5 ${isDarkMode ? 'text-amber-300/90' : 'text-amber-700'}`}>
                                    أكمل دروس الوحدة ({toEasternArabic(uGroup.solvedUnitLessons)}/{toEasternArabic(uGroup.totalUnitLessons)})
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                              isUnitLocked
                                ? (isDarkMode ? 'bg-[#1E4233] text-[#94A3B8]' : 'bg-slate-200 text-slate-600')
                                : (isDarkMode ? 'bg-[#112A20] text-[#34D399] border border-[#1E4233]' : 'bg-white text-[#0E9F6E] border border-[#10B981]/30')
                            }`}>
                              {uGroup.unlockedQuestions.length === uGroup.allQuestions.length
                                ? toEasternArabic(uGroup.allQuestions.length)
                                : `${toEasternArabic(uGroup.unlockedQuestions.length)}/${toEasternArabic(uGroup.allQuestions.length)}`}
                            </span>
                          </button>

                          {isUnitOpen && (
                            <div className={`px-3 pb-3 pt-1.5 space-y-2 border-t ${isDarkMode ? 'border-[#1E4233]' : 'border-[#E2E8F0]'}`}>
                              {uGroup.isUnitFullyUnlocked ? (
                                <button
                                  type="button"
                                  onClick={() => launchFreeMapsQuiz(`شامل خرائط: ${uGroup.unitTitle}`, uGroup.allQuestions)}
                                  className={`font-heading w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border transition-colors cursor-pointer ${
                                    isDarkMode
                                      ? 'bg-[#064E3B]/45 border-[#10B981]/40 text-[#34D399] hover:bg-[#064E3B]/65'
                                      : 'bg-[#ECFDF5] border-[#10B981]/40 text-[#0E9F6E] hover:bg-emerald-100'
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5"><i className="fas fa-layer-group text-[11px]"></i> شامل الوحدة</span>
                                  <span>{toEasternArabic(uGroup.allQuestions.length)} سؤال</span>
                                </button>
                              ) : (
                                <div
                                  className={`font-heading w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border opacity-80 ${
                                    isDarkMode ? 'bg-[#081812] border-[#1E4233] text-[#94A3B8]' : 'bg-slate-100 border-[#E2E8F0] text-slate-500'
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5">
                                    <i className="fas fa-lock text-[10px]"></i>
                                    {mapsBankUnlockMode === 'after_unit'
                                      ? 'شامل الوحدة (أكمل كل دروس الوحدة)'
                                      : 'شامل الوحدة (حلّ دروس خرائطها أولاً)'}
                                  </span>
                                  <span>{toEasternArabic(uGroup.allQuestions.length)}</span>
                                </div>
                              )}

                              {uGroup.lessons.map(lItem => (
                                lItem.isUnlocked ? (
                                  <button
                                    key={lItem.lesson.id}
                                    type="button"
                                    onClick={() => launchFreeMapsQuiz(`خرائط: ${lItem.lesson.title}`, lItem.questions)}
                                    className={`font-body w-full py-2.5 px-3 rounded-xl text-xs sm:text-[13.5px] font-bold flex items-center justify-between gap-2 border transition-colors cursor-pointer text-right ${
                                      isDarkMode
                                        ? 'bg-[#112A20] border-[#1E4233] text-[#F1F5F9] hover:border-[#10B981]'
                                        : 'bg-white border-[#E2E8F0] text-[#0F2E22] hover:border-[#0E9F6E]'
                                    }`}
                                  >
                                    <span className="min-w-0 flex-1 leading-snug">{lItem.lesson.title}</span>
                                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                      isDarkMode ? 'bg-[#1E4233] text-[#F1F5F9]' : 'bg-[#F8FAF9] text-slate-600 border border-[#E2E8F0]'
                                    }`}>
                                      {toEasternArabic(lItem.questions.length)}
                                    </span>
                                  </button>
                                ) : (
                                  <div
                                    key={lItem.lesson.id}
                                    className={`font-body w-full py-2.5 px-3 rounded-xl text-xs sm:text-[13.5px] font-bold flex items-center justify-between gap-2 border text-right opacity-75 ${
                                      isDarkMode
                                        ? 'bg-[#081812] border-[#1E4233] text-[#94A3B8]'
                                        : 'bg-slate-100 border-[#E2E8F0] text-slate-500'
                                    }`}
                                  >
                                    <span className="min-w-0 flex-1 leading-snug flex items-center gap-1.5">
                                      <i className="fas fa-lock text-[10px] text-amber-500 shrink-0"></i>
                                      <span>{lItem.lesson.title}</span>
                                    </span>
                                    <span className="text-[10px] font-bold shrink-0">
                                      {mapsBankUnlockMode === 'after_unit' ? 'أكمل الوحدة' : 'حلّ الدرس أولاً'}
                                    </span>
                                  </div>
                                )
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {showMapsManagerModal && (() => {
        // تجميع كل أسئلة الخرائط حسب الوحدة ← الدرس
        interface MapLessonGroup {
          key: string;
          unit: string;
          section: string;
          items: typeof mapQuestionsAdmin;
          linkedCount: number;
          uniqueImages: string[];
          isComplete: boolean;
        }
        const lessonGroupsMap = new Map<string, MapLessonGroup>();
        mapQuestionsAdmin.forEach(item => {
          const lKey = `${item.unit}|||${item.section}`;
          if (!lessonGroupsMap.has(lKey)) {
            lessonGroupsMap.set(lKey, {
              key: lKey,
              unit: item.unit,
              section: item.section,
              items: [],
              linkedCount: 0,
              uniqueImages: [],
              isComplete: false
            });
          }
          const grp = lessonGroupsMap.get(lKey)!;
          grp.items.push(item);
          if (item.image) {
            grp.linkedCount += 1;
            if (!grp.uniqueImages.includes(item.image)) grp.uniqueImages.push(item.image);
          }
        });

        const allLessonGroups: MapLessonGroup[] = [];
        lessonGroupsMap.forEach(g => {
          g.isComplete = g.items.length > 0 && g.linkedCount === g.items.length;
          allLessonGroups.push(g);
        });

        const uploadGroups = allLessonGroups.filter(g => !g.isComplete);
        const editGroups = allLessonGroups.filter(g => g.isComplete);
        const activeGroups = mapsManagerTab === 'upload' ? uploadGroups : editGroups;

        const unitsTree: Array<{ unit: string; lessons: MapLessonGroup[] }> = [];
        activeGroups.forEach(lg => {
          let uNode = unitsTree.find(u => u.unit === lg.unit);
          if (!uNode) {
            uNode = { unit: lg.unit, lessons: [] };
            unitsTree.push(uNode);
          }
          uNode.lessons.push(lg);
        });

        return (
          <div
            className="fixed inset-0 bg-black/75 z-[10000] flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm animate-fade-in"
            dir="rtl"
            onClick={() => setShowMapsManagerModal(false)}
          >
            <div
              className="w-full max-w-xl max-h-[88dvh] bg-white rounded-3xl shadow-2xl border-2 border-[#E2E8F0] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* رأس النافذة */}
              <div className="bg-primary text-white px-4 py-3.5 border-b-4 border-gold flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <i className="fas fa-map-marked-alt text-gold text-xl shrink-0"></i>
                  <h2 className="font-heading text-base sm:text-lg font-extrabold truncate">إدارة الخرائط</h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={fetchMapQuestionsAdmin}
                    disabled={mapQuestionsLoading}
                    className="bg-white/15 hover:bg-white/25 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <i className={`fas fa-sync-alt text-[10px] ${mapQuestionsLoading ? 'fa-spin' : ''}`}></i> تحديث
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMapsManagerModal(false)}
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <i className="fas fa-times text-sm"></i>
                  </button>
                </div>
              </div>

              {/* تبويبان: رفع الخرائط | التعديل */}
              <div className="p-2.5 bg-[#F8FAF9] border-b border-[#E2E8F0] grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMapsManagerTab('upload')}
                  className={`font-heading py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    mapsManagerTab === 'upload'
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-white text-primary border border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  <i className="fas fa-cloud-upload-alt text-xs"></i>
                  <span>رفع الخرائط</span>
                  <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    mapsManagerTab === 'upload' ? 'bg-amber-400 text-[#0F2E22]' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {toEasternArabic(uploadGroups.length)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapsManagerTab('edit')}
                  className={`font-heading py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    mapsManagerTab === 'edit'
                      ? 'bg-[#0E9F6E] text-white shadow-sm'
                      : 'bg-white text-primary border border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  <i className="fas fa-edit text-xs"></i>
                  <span>التعديل</span>
                  <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    mapsManagerTab === 'edit' ? 'bg-white text-[#0E9F6E]' : 'bg-[#ECFDF5] text-[#0E9F6E]'
                  }`}>
                    {toEasternArabic(editGroups.length)}
                  </span>
                </button>
              </div>

              {/* محتوى التبويب النشط */}
              <div className="p-3 sm:p-4 overflow-y-auto custom-scrollbar space-y-2.5 flex-1">
                {mapQuestionsLoading && mapQuestionsAdmin.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 font-bold text-sm">
                    <i className="fas fa-spinner fa-spin text-2xl text-secondary mb-2 block"></i>
                    جاري جلب أسئلة الخرائط...
                  </div>
                ) : unitsTree.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 font-bold text-sm bg-[#F8FAF9] rounded-2xl border border-[#E2E8F0]">
                    <i className={`fas ${mapsManagerTab === 'upload' ? 'fa-check-circle text-[#0E9F6E]' : 'fa-images text-slate-400'} text-3xl mb-2 block`}></i>
                    {mapsManagerTab === 'upload'
                      ? 'جميع دروس الخرائط مربوطة بصور وانتقلت لتبويب «التعديل».'
                      : 'لا توجد خرائط مرفوعة بعد. ابدأ من تبويب «رفع الخرائط».'}
                  </div>
                ) : (
                  unitsTree.map(uNode => {
                    const isUnitOpen = expandedMapManagerUnits.includes(uNode.unit);
                    return (
                      <div key={uNode.unit} className="bg-[#F8FAF9] border border-[#E2E8F0] rounded-2xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedMapManagerUnits(prev => prev.includes(uNode.unit) ? prev.filter(x => x !== uNode.unit) : [...prev, uNode.unit])}
                          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-right hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <i className={`fas fa-chevron-${isUnitOpen ? 'up' : 'down'} text-xs text-slate-500 shrink-0`}></i>
                            <span className="font-heading text-xs sm:text-sm font-extrabold text-primary leading-snug break-words">{uNode.unit}</span>
                          </div>
                          <span className="text-[10px] font-bold bg-white border border-[#E2E8F0] text-slate-600 px-2 py-0.5 rounded-full shrink-0">
                            {toEasternArabic(uNode.lessons.length)} {uNode.lessons.length === 1 ? 'درس' : 'دروس'}
                          </span>
                        </button>

                        {isUnitOpen && (
                          <div className="p-2.5 space-y-2.5 border-t border-[#E2E8F0] bg-white">
                            {uNode.lessons.map(grp => {
                              const allRows = grp.items.map(i => i.rowIndex);
                              const isGrpUploading = mapUploadingRow !== null && allRows.includes(mapUploadingRow);
                              const isUniform = grp.uniqueImages.length <= 1;
                              const detectedMode: 'whole' | 'per_question' = lessonMapMode[grp.key]
                                || (grp.uniqueImages.length > 1 ? 'per_question' : 'whole');

                              return (
                                <div key={grp.key} className="bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl p-3 space-y-2.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      <div className="font-heading text-xs sm:text-[13.5px] font-extrabold text-primary leading-snug">
                                        {grp.section || grp.unit}
                                      </div>
                                      <div className="text-[10.5px] font-bold text-slate-500 mt-0.5">
                                        {toEasternArabic(grp.items.length)} أسئلة
                                        {mapsManagerTab === 'upload' && grp.linkedCount > 0 && (
                                          <span className="text-amber-700 mr-1.5">
                                            • ناقص {toEasternArabic(grp.items.length - grp.linkedCount)}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <span className={`font-heading text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${
                                      mapsManagerTab === 'edit'
                                        ? (isUniform ? 'bg-[#ECFDF5] text-[#0E9F6E] border-[#10B981]/30' : 'bg-[#EFF6FF] text-[#2563EB] border-[#3B82F6]/30')
                                        : 'bg-amber-50 text-amber-700 border-amber-300'
                                    }`}>
                                      {mapsManagerTab === 'edit'
                                        ? (isUniform ? 'خريطة موحّدة' : 'خرائط متنوعة')
                                        : `مربوطة ${toEasternArabic(grp.linkedCount)}/${toEasternArabic(grp.items.length)}`}
                                    </span>
                                  </div>

                                  {mapsManagerTab === 'upload' ? (
                                    <>
                                      {/* اختيار نوع الربط: خريطة واحدة للدرس كامل أم متنوعة لكل سؤال */}
                                      <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-[#E2E8F0]">
                                        <button
                                          type="button"
                                          onClick={() => setLessonMapMode(prev => ({ ...prev, [grp.key]: 'whole' }))}
                                          className={`font-heading py-1.5 px-2 rounded-lg text-[10.5px] sm:text-xs font-bold transition-colors cursor-pointer ${
                                            detectedMode === 'whole' ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100'
                                          }`}
                                        >
                                          خريطة للدرس كامل
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setLessonMapMode(prev => ({ ...prev, [grp.key]: 'per_question' }))}
                                          className={`font-heading py-1.5 px-2 rounded-lg text-[10.5px] sm:text-xs font-bold transition-colors cursor-pointer ${
                                            detectedMode === 'per_question' ? 'bg-[#2563EB] text-white' : 'text-slate-600 hover:bg-slate-100'
                                          }`}
                                        >
                                          متنوعة (لكل سؤال)
                                        </button>
                                      </div>

                                      {detectedMode === 'whole' ? (
                                        <label className={`font-heading w-full bg-[#0E9F6E] hover:bg-emerald-700 text-white py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm ${isGrpUploading ? 'opacity-60 pointer-events-none' : ''}`}>
                                          <i className={`fas ${isGrpUploading ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'} text-xs`}></i>
                                          <span>
                                            {isGrpUploading
                                              ? 'جاري الرفع والربط...'
                                              : `رفع خريطة واحدة للدرس (${toEasternArabic(grp.items.length)} أسئلة)`}
                                          </span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            disabled={isGrpUploading}
                                            onChange={(e) => {
                                              const f = e.target.files?.[0];
                                              e.target.value = '';
                                              if (f) handleUploadLessonMap(allRows, f);
                                            }}
                                          />
                                        </label>
                                      ) : (
                                        <div className="space-y-1.5">
                                          {grp.items.map(item => {
                                            const isQUp = mapUploadingRow === item.rowIndex;
                                            return (
                                              <div key={item.rowIndex} className="bg-white border border-[#E2E8F0] rounded-lg p-2 flex items-center justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                  <div className="font-body text-[11px] font-bold text-primary line-clamp-2 leading-snug">
                                                    <span className="text-slate-400 ml-1">({toEasternArabic(item.rowIndex)})</span>
                                                    {item.q}
                                                  </div>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                  {item.image ? (
                                                    <span className="bg-[#ECFDF5] text-[#0E9F6E] border border-[#10B981]/30 px-2 py-1 rounded-md text-[10px] font-bold">
                                                      <i className="fas fa-check"></i>
                                                    </span>
                                                  ) : (
                                                    <>
                                                      <label className={`font-heading bg-primary hover:bg-[#0E9F6E] text-white px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${isQUp ? 'opacity-60 pointer-events-none' : ''}`}>
                                                        <i className={`fas ${isQUp ? 'fa-spinner fa-spin' : 'fa-upload'} text-[9px]`}></i> رفع
                                                        <input
                                                          type="file"
                                                          accept="image/*"
                                                          className="hidden"
                                                          disabled={isQUp}
                                                          onChange={(e) => {
                                                            const f = e.target.files?.[0];
                                                            e.target.value = '';
                                                            if (f) handleUploadQuestionMap(item.rowIndex, f);
                                                          }}
                                                        />
                                                      </label>
                                                      {lastUploadedMapUrl && (
                                                        <button
                                                          type="button"
                                                          disabled={isQUp}
                                                          onClick={() => handleReuseQuestionMapUrl(item.rowIndex, lastUploadedMapUrl)}
                                                          title="ربط آخر صورة مرفوعة"
                                                          className="bg-[#EFF6FF] text-[#2563EB] border border-[#3B82F6]/30 px-2 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer"
                                                        >
                                                          <i className="fas fa-link text-[9px]"></i>
                                                        </button>
                                                      )}
                                                    </>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {/* تبويب التعديل */}
                                      {isUniform && grp.uniqueImages[0] && (
                                        <button
                                          type="button"
                                          onClick={() => setZoomedImageUrl(grp.uniqueImages[0])}
                                          className="w-full rounded-lg overflow-hidden border border-[#E2E8F0] bg-white block cursor-zoom-in"
                                        >
                                          <img src={grp.uniqueImages[0]} alt="خريطة الدرس" referrerPolicy="no-referrer" className="w-full max-h-32 object-contain mx-auto" />
                                        </button>
                                      )}

                                      <div className="grid grid-cols-2 gap-1.5">
                                        <label className={`font-heading bg-primary hover:bg-[#0E9F6E] text-white py-2 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${isGrpUploading ? 'opacity-60 pointer-events-none' : ''}`}>
                                          <i className={`fas ${isGrpUploading ? 'fa-spinner fa-spin' : 'fa-sync-alt'} text-[10px]`}></i>
                                          <span>{isGrpUploading ? 'جاري الرفع...' : 'تغيير خريطة الدرس'}</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            disabled={isGrpUploading}
                                            onChange={(e) => {
                                              const f = e.target.files?.[0];
                                              e.target.value = '';
                                              if (f) handleUploadLessonMap(allRows, f);
                                            }}
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          disabled={isGrpUploading}
                                          onClick={() => handleClearLessonMap(allRows, grp.section || grp.unit)}
                                          className="font-heading bg-[#FEF2F2] hover:bg-red-100 text-[#EF4444] border border-[#EF4444]/30 py-2 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-60"
                                        >
                                          <i className="fas fa-trash text-[10px]"></i> إزالة الكل
                                        </button>
                                      </div>

                                      <details className="group">
                                        <summary className="text-[11px] font-bold text-slate-600 cursor-pointer select-none list-none flex items-center justify-between px-1 py-1 hover:text-primary">
                                          <span>تعديل سؤال منفرد ({toEasternArabic(grp.items.length)})</span>
                                          <i className="fas fa-chevron-down text-[10px] transition-transform group-open:rotate-180"></i>
                                        </summary>
                                        <div className="space-y-1.5 pt-2">
                                          {grp.items.map(item => {
                                            const isQUp = mapUploadingRow === item.rowIndex;
                                            return (
                                              <div key={item.rowIndex} className="bg-white border border-[#E2E8F0] rounded-lg p-2 space-y-1.5">
                                                <div className="flex items-start gap-2">
                                                  {item.image && (
                                                    <button type="button" onClick={() => setZoomedImageUrl(item.image)} className="w-14 h-12 rounded-md border border-[#E2E8F0] overflow-hidden shrink-0 cursor-zoom-in bg-[#F8FAF9]">
                                                      <img src={item.image} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                                                    </button>
                                                  )}
                                                  <div className="font-body text-[11px] font-bold text-primary line-clamp-2 leading-snug flex-1 min-w-0">
                                                    <span className="text-slate-400 ml-1">({toEasternArabic(item.rowIndex)})</span>
                                                    {item.q}
                                                  </div>
                                                </div>
                                                <div className="flex gap-1.5">
                                                  <label className={`font-heading flex-1 bg-[#F8FAF9] hover:bg-primary hover:text-white text-primary border border-[#E2E8F0] py-1 px-2 rounded-md text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${isQUp ? 'opacity-60 pointer-events-none' : ''}`}>
                                                    <i className={`fas ${isQUp ? 'fa-spinner fa-spin' : 'fa-upload'} text-[9px]`}></i> تغيير
                                                    <input
                                                      type="file"
                                                      accept="image/*"
                                                      className="hidden"
                                                      disabled={isQUp}
                                                      onChange={(e) => {
                                                        const f = e.target.files?.[0];
                                                        e.target.value = '';
                                                        if (f) handleUploadQuestionMap(item.rowIndex, f);
                                                      }}
                                                    />
                                                  </label>
                                                  <button
                                                    type="button"
                                                    disabled={isQUp}
                                                    onClick={() => handleClearQuestionMap(item.rowIndex)}
                                                    className="font-heading bg-[#FEF2F2] hover:bg-red-100 text-[#EF4444] border border-[#EF4444]/30 py-1 px-2.5 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                                  >
                                                    <i className="fas fa-trash text-[9px]"></i> إزالة
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </details>
                                    </>
                                  )}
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
            </div>
          </div>
        );
      })()}

      {showNewTermModal && (
        <div
          className="fixed inset-0 bg-black/75 z-[10000] flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm animate-fade-in"
          dir="rtl"
          onClick={() => { if (!isResettingNewTerm) setShowNewTermModal(false); }}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] bg-white rounded-3xl shadow-2xl border-2 border-[#EF4444]/40 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#B91C1C] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <i className="fas fa-exclamation-triangle text-amber-300 text-lg shrink-0"></i>
                <h2 className="font-heading text-base font-extrabold truncate">تهيئة بداية ترم جديد</h2>
              </div>
              <button
                type="button"
                disabled={isResettingNewTerm}
                onClick={() => setShowNewTermModal(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-black/25 text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
            </div>

            <div className="p-4 overflow-y-auto custom-scrollbar space-y-3 flex-1">
              <div className="bg-[#FEF2F2] border border-[#EF4444]/30 rounded-xl p-3 text-xs font-body font-bold text-[#991B1B] space-y-1">
                <div>• تُحفظ نسخة أرشيفية كاملة على Google Drive أولاً.</div>
                <div>• تُمسح بيانات: الأسئلة، الخرائط، النتائج، الطلبات، الجدولة، الطلاب (وتُحدَّث الكاشات تلقائياً لدى الطلاب).</div>
                <div>• تبقى إعدادات السعر والمؤقت والخرائط محفوظة.</div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTermSyncStudents}
                    onChange={e => setNewTermSyncStudents(e.target.checked)}
                    className="w-4 h-4 accent-[#0E9F6E]"
                  />
                  <span className="font-body text-xs font-bold text-primary">استيراد طلاب وشهور الترم الجديد تلقائياً من Drive JSON</span>
                </label>

                <label className="flex items-center gap-2 bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTermClearDevices}
                    onChange={e => setNewTermClearDevices(e.target.checked)}
                    className="w-4 h-4 accent-[#EF4444]"
                  />
                  <span className="font-body text-xs font-bold text-primary">مسح بصمات الأجهزة (الأجهزة)</span>
                </label>

                <label className="flex items-center gap-2 bg-[#F8FAF9] border border-[#E2E8F0] rounded-xl px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTermClearAnnouncement}
                    onChange={e => setNewTermClearAnnouncement(e.target.checked)}
                    className="w-4 h-4 accent-[#EF4444]"
                  />
                  <span className="font-body text-xs font-bold text-primary">مسح نص الإشعار العام</span>
                </label>
              </div>

              <div className="space-y-1">
                <label className="font-body block text-xs font-bold text-slate-600">شهر بداية المحاسبة للترم الجديد</label>
                <select
                  value={newTermBillingStart}
                  onChange={e => setNewTermBillingStart(e.target.value)}
                  className="font-body w-full border border-[#E2E8F0] bg-[#F8FAF9] rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-primary outline-none focus:border-secondary"
                >
                  <option value="__AUTO__">تلقائي (أول شهر في ملف JSON)</option>
                  {['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-body block text-xs font-bold text-slate-600">
                  اكتب <span className="text-[#EF4444] font-extrabold">ترم جديد</span> للتأكيد
                </label>
                <input
                  type="text"
                  value={newTermConfirmText}
                  onChange={e => setNewTermConfirmText(e.target.value)}
                  placeholder="ترم جديد"
                  className="font-body w-full border-2 border-[#E2E8F0] focus:border-[#EF4444] rounded-xl px-3 py-2 text-sm font-bold text-primary outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-body block text-xs font-bold text-slate-600">كلمة مرور الإدارة</label>
                <div className="relative">
                  <input
                    type={newTermPasswordVisible ? 'text' : 'password'}
                    value={newTermPassword}
                    onChange={e => setNewTermPassword(e.target.value)}
                    placeholder="أدخل كلمة مرور الإدارة"
                    className="font-body w-full border-2 border-[#E2E8F0] focus:border-[#EF4444] rounded-xl pr-3 pl-10 py-2 text-sm font-bold text-primary outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setNewTermPasswordVisible(v => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-primary cursor-pointer"
                  >
                    <i className={`fas ${newTermPasswordVisible ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3.5 border-t border-[#E2E8F0] grid grid-cols-2 gap-2 shrink-0 bg-[#F8FAF9]">
              <button
                type="button"
                disabled={isResettingNewTerm}
                onClick={() => setShowNewTermModal(false)}
                className="font-heading py-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:bg-slate-100 text-primary text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={isResettingNewTerm || newTermConfirmText.trim() !== 'ترم جديد' || !newTermPassword}
                onClick={handleResetForNewTerm}
                className="font-heading py-2.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResettingNewTerm ? (
                  <><i className="fas fa-spinner fa-spin"></i> جاري التهيئة...</>
                ) : (
                  <><i className="fas fa-check"></i> تأكيد التهيئة</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomedImageUrl && (
        <div
          className="fixed inset-0 bg-black/90 z-[100001] flex flex-col items-center justify-center p-3 sm:p-6 animate-fade-in"
          onClick={() => setZoomedImageUrl(null)}
          dir="rtl"
        >
          <button
            type="button"
            onClick={() => setZoomedImageUrl(null)}
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-lg cursor-pointer transition-colors"
            title="إغلاق"
          >
            <i className="fas fa-times"></i>
          </button>
          <img
            src={zoomedImageUrl}
            alt="عرض الخريطة بحجم كبير"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85dvh] object-contain rounded-2xl shadow-2xl bg-white"
          />
        </div>
      )}
    </React.Fragment>
  );
}
