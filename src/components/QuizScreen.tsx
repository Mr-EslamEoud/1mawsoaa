import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DrawingCanvas } from './DrawingCanvas';
import { FormatQuestionText } from './FormatQuestionText';
import { HighlightText } from './HighlightText';
import { Question, UserAnswer } from '../types';
import {
  isMultiSelectType,
  normalizeChoiceForCompare,
  parseMultiCorrectAnswers,
  toEasternArabic
} from '../utils';

export default function QuizScreen({ ctx }: { ctx: Record<string, any> }) {
  const {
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
  } = ctx;

    if (screen === 'quiz' && activeLesson && question) {
      const isMultiQuestion = isMultiSelectType(question.type);
      const isChoiceQuestion = isMultiQuestion || question.type === 'mcq' || (question.type === 'tf' && question.options && question.options.length > 0);
      const isEssayQuestion = question.type === 'essay' || (!isChoiceQuestion && (!question.options || question.options.length === 0));
      const multiCorrectList = isMultiQuestion ? parseMultiCorrectAnswers(question.correct) : [];
      const requiredMultiCount = isMultiQuestion ? Math.max(2, multiCorrectList.length) : 1;

      const handleMultiOptionToggle = (option: string) => {
        if (isAnswered) return;
        setPendingMultiSelections(prev => {
          if (prev.includes(option)) {
            return prev.filter(o => o !== option);
          }
          if (prev.length >= requiredMultiCount) {
            return prev;
          }
          return [...prev, option];
        });
      };

      const handleConfirmMultiAnswer = () => {
        if (isAnswered || pendingMultiSelections.length !== requiredMultiCount) return;
        const selectedSet = new Set<string>(pendingMultiSelections.map(normalizeChoiceForCompare));
        const correctSet = new Set<string>(multiCorrectList.map(normalizeChoiceForCompare));
        const maxPoints = correctSet.size || requiredMultiCount;
        let pointsEarned = 0;
        selectedSet.forEach(sel => {
          if (correctSet.has(sel)) pointsEarned += 1;
        });
        const isCorrect = pointsEarned === maxPoints && selectedSet.size === correctSet.size;
        const isPartial = pointsEarned > 0 && pointsEarned < maxPoints;

        const newAns = [...userAnswers];
        newAns[currentQIndex] = {
          isCorrect,
          pointsEarned,
          maxPoints,
          selected: pendingMultiSelections.join(' & '),
          selectedOptions: [...pendingMultiSelections],
          concept: question!.concept,
          paragraph: question!.paragraph,
          type: question!.type
        };
        setUserAnswers(newAns);
        setSkippedQuestions(prev => prev.filter(idx => idx !== currentQIndex));
        setPendingMultiSelections([]);

        setFeedbackToast({
          isCorrect,
          message: isCorrect
            ? `عاش 💪 (${toEasternArabic(pointsEarned)}/${toEasternArabic(maxPoints)})`
            : isPartial
              ? `إجابة جزئية 👏 (${toEasternArabic(pointsEarned)}/${toEasternArabic(maxPoints)})`
              : `ركز (${toEasternArabic(pointsEarned)}/${toEasternArabic(maxPoints)})`
        });
        clearFeedbackToastLater();
      };

      const handleOptionClick = (option: string) => {
        if (isAnswered) return;
        const isCorrect = normalizeChoiceForCompare(option) === normalizeChoiceForCompare(question!.correct);
        const newAns = [...userAnswers]; 
        newAns[currentQIndex] = { 
          isCorrect, 
          selected: option, 
          concept: question!.concept, 
          paragraph: question!.paragraph, 
          type: 'mcq' 
        }; 
        setUserAnswers(newAns);
        setSkippedQuestions(prev => prev.filter(idx => idx !== currentQIndex));
        
        // Show temporary feedback toast for MCQ questions (lasting ~1 second)
        if (isCorrect) {
          setFeedbackToast({ isCorrect: true, message: '👍' });
        } else {
          setFeedbackToast({ isCorrect: false, message: '😔' });
        }
        clearFeedbackToastLater();
      };
      
      const handleEssayReveal = () => {
        if (isAnswered) return;
        const newAns = [...userAnswers]; 
        newAns[currentQIndex] = { 
          isCorrect: true, 
          concept: question!.concept, 
          paragraph: question!.paragraph, 
          type: 'essay' 
        }; 
        setUserAnswers(newAns);
        setSkippedQuestions(prev => prev.filter(idx => idx !== currentQIndex));
      };
      
      return (
        <div className={`h-[100dvh] flex flex-col watermark-container relative ${isDarkMode ? 'bg-gray-900' : 'bg-[#F8FAF9]'}`} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
          <DrawingCanvas isEnabled={isDrawingMode} />
          
          <div className={`shadow-md px-3 sm:px-4 py-2 sm:py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 z-50 sticky top-0 shrink-0 w-full border-b-4 ${isDarkMode ? 'bg-[#112A20] border-[#10B981]' : 'bg-white border-primary'}`}>
            {/* السطر الأول على الموبايل: الشعار + زر التقدم التفاعلي */}
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto min-w-0">
              <div className="flex items-center gap-1.5 min-w-0 shrink">
                <i className="fas fa-graduation-cap text-xl sm:text-2xl md:text-3xl lg:text-4xl shrink-0 text-gold"></i>
                <div className="flex flex-col items-start text-right min-w-0 shrink">
                  <div className="font-heading flex items-center gap-1 font-extrabold text-[13px] sm:text-sm md:text-lg lg:text-xl leading-tight whitespace-nowrap">
                    <span className="text-gold">موسوعة</span>
                    <span className={isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}>الكنز</span>
                  </div>
                  <div className="text-[9.5px] sm:text-[11px] md:text-xs font-bold flex gap-1 justify-start whitespace-nowrap leading-tight">
                    <span className={isDarkMode ? "text-[#94A3B8] font-bold" : "text-primary font-bold"}>رؤية وإعداد</span>
                    <span className="text-gold font-black">أ/ إسلام سعود</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowQuizMapModal(true)}
                title="عرض حالة جميع الأسئلة"
                className={`sm:hidden flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full shadow-inner border shrink-0 cursor-pointer active:scale-95 transition-all ${isDarkMode ? 'bg-[#10B981]/20 border-[#10B981] hover:bg-[#10B981]/30' : 'bg-[#0E9F6E]/10 border-[#0E9F6E] hover:bg-[#0E9F6E]/20'}`}
              >
                <i className="fas fa-th-large text-[10px] text-secondary"></i>
                <div className={`font-black text-[12px] flex items-center gap-0.5 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`} dir="ltr">
                  <span className="text-secondary">{toEasternArabic(currentQIndex + 1)}</span>
                  <span className="opacity-50">/</span>
                  <span>{toEasternArabic(totalQs)}</span>
                </div>
              </button>
            </div>
            
            {/* زر التقدم التفاعلي على الكمبيوتر/التابلت */}
            <button
              type="button"
              onClick={() => setShowQuizMapModal(true)}
              title="عرض حالة جميع الأسئلة"
              className={`hidden sm:flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full shadow-inner border shrink-0 cursor-pointer active:scale-95 transition-all ${isDarkMode ? 'bg-[#10B981]/20 border-[#10B981] hover:bg-[#10B981]/30' : 'bg-[#0E9F6E]/10 border-[#0E9F6E] hover:bg-[#0E9F6E]/20'}`}
            >
              <i className="fas fa-th-large text-xs text-secondary"></i>
              <div className={`font-black text-sm md:text-lg flex items-center gap-0.5 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`} dir="ltr">
                <span className="text-secondary">{toEasternArabic(currentQIndex + 1)}</span>
                <span className="opacity-50">/</span>
                <span>{toEasternArabic(totalQs)}</span>
              </div>
            </button>
            
            {/* السطر الثاني على الموبايل: العداد + المتروك + أيقونات التحكم */}
            <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto shrink-0 border-t pt-1.5 sm:border-t-0 sm:pt-0" style={{ borderColor: isDarkMode ? 'rgba(30,66,51,0.7)' : 'rgba(226,232,240,0.9)' }}>
              <div className="flex items-center gap-1.5 min-w-0">
                {timeLeft !== null && timeLeft >= 0 && (
                  <div className={`flex items-center justify-center px-2 py-1 md:px-3 md:py-1.5 rounded-full shadow-inner border shrink-0 font-black text-xs md:text-sm gap-1 ${timeLeft < 60 ? (isDarkMode ? 'bg-[#7F1D1D]/55 border-[#EF4444] text-rose-200 animate-pulse' : 'bg-red-100 border-red-300 text-red-600 animate-pulse') : isDarkMode ? 'bg-[#081812] border-[#1E4233] text-[#F1F5F9]' : 'bg-orange-50 border-orange-200 text-orange-600'}`} dir="ltr">
                    <i className="fas fa-clock text-[10px] sm:text-xs"></i>
                    <span>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>
                  </div>
                )}
                {timeLeft === -1 && (
                  <div className={`flex items-center justify-center px-2 py-1 md:px-3 md:py-1.5 rounded-full shadow-inner border shrink-0 font-black text-[11px] sm:text-xs md:text-sm gap-1 animate-pulse ${isDarkMode ? 'bg-[#7F1D1D]/55 border-[#EF4444] text-rose-200' : 'bg-red-100 border-red-300 text-red-600'}`} dir="rtl">
                    <i className="fas fa-clock text-[10px]"></i>
                    <span>انتهى الوقت</span>
                  </div>
                )}
                {skippedQuestions.length > 0 && timeLeft !== -1 && (
                  <button onClick={() => setShowSkippedModal(true)} className={`flex items-center justify-center px-2 py-1 md:px-3 md:py-1.5 rounded-full shadow-inner border shrink-0 font-black text-[11px] sm:text-xs md:text-sm gap-1 animate-pulse cursor-pointer ${isDarkMode ? 'bg-yellow-900/50 border-yellow-600 text-yellow-200' : 'bg-yellow-50 border-yellow-300 text-yellow-700'}`} dir="rtl">
                    <i className="fas fa-list-ul text-[10px]"></i>
                    <span>{toEasternArabic(skippedQuestions.length)} متروك</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={toggleFullscreen} className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs md:text-sm shrink-0 transition-colors border cursor-pointer ${isFullscreen ? 'bg-secondary text-white border-secondary' : isDarkMode ? 'bg-[#081812] text-[#F1F5F9] border-[#1E4233] hover:bg-[#1E4233]' : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-200'}`}><i className={`fas ${isFullscreen?'fa-compress':'fa-expand'}`}></i></button>
                <button onClick={()=>setIsDrawingMode(!isDrawingMode)} className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs md:text-sm shrink-0 transition-colors border cursor-pointer ${isDrawingMode ? 'bg-secondary text-white border-secondary' : isDarkMode ? 'bg-[#081812] text-[#F1F5F9] border-[#1E4233] hover:bg-[#1E4233]' : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-200'}`}><i className="fas fa-pen"></i></button>
                <button onClick={()=>setIsDarkMode(!isDarkMode)} className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs md:text-sm shrink-0 transition-colors border cursor-pointer ${isDarkMode ? 'bg-[#081812] text-[#EAB308] border-[#1E4233] hover:bg-[#1E4233]' : 'bg-[#F8FAF9] text-primary border-[#E2E8F0] hover:bg-slate-200'}`}><i className={`fas ${isDarkMode?'fa-sun':'fa-moon'}`}></i></button>
                <button onClick={()=>showConfirm('هل أنت متأكد من مغادرة الاختبار؟\nسيتم حفظ تقدمك الحالي.', () => setScreen('index'))} className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs md:text-sm shrink-0 border transition-colors cursor-pointer ${isDarkMode ? 'bg-[#7F1D1D]/40 border-rose-400/40 text-rose-200 hover:bg-[#EF4444] hover:text-white' : 'bg-red-50 border-red-100 text-red-600 hover:bg-red-500 hover:text-white'}`}><i className="fas fa-home"></i></button>
              </div>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto px-3 sm:px-4 pb-6 sm:pb-16 z-10 flex flex-col pt-2 sm:pt-6">
            <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col mt-1 sm:mt-2">
              <div className={`rounded-2xl sm:rounded-3xl shadow-md px-3.5 pb-3 pt-4 sm:p-5 sm:pt-6 mb-3 sm:mb-6 relative border-2 mt-3 sm:mt-7 transition-all ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}>
                <div className={`font-heading absolute -top-3 right-3.5 sm:right-8 text-[11px] sm:text-sm font-bold px-3 py-0.5 sm:px-4 sm:py-1 rounded-full shadow ${isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-[#0E9F6E] text-white'}`}>سؤال {toEasternArabic(currentQIndex+1)}</div>
                <h2 className={`font-body text-[15.5px] sm:text-[20px] font-medium mt-0.5 sm:mt-1 leading-[1.55] sm:leading-[1.65] ${isDarkMode ? 'text-[#F1F5F9]' : 'text-[#0F2E22]'}`}>
                  <FormatQuestionText text={question.q} concept={question.concept} isDarkMode={isDarkMode} />
                </h2>
                {question.image && !isChoiceQuestion && (
                  <button
                    type="button"
                    onClick={() => setZoomedImageUrl(question.image || null)}
                    className={`mt-2.5 w-full rounded-xl overflow-hidden border relative group cursor-zoom-in block ${isDarkMode ? 'border-[#1E4233] bg-[#081812]' : 'border-[#E2E8F0] bg-[#F8FAF9]'}`}
                    title="اضغط لتكبير الخريطة"
                  >
                    <img
                      src={question.image}
                      alt="خريطة السؤال"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[240px] sm:max-h-[340px] object-contain mx-auto"
                      loading="eager"
                    />
                    <span className="font-heading absolute bottom-2 left-2 bg-black/65 text-white text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow">
                      <i className="fas fa-search-plus text-[10px]"></i> تكبير
                    </span>
                  </button>
                )}
              </div>
              
              {isChoiceQuestion && (() => {
                const hasMapImage = Boolean(question.image);
                const useCompactGrid = hasMapImage && question.options.length > 0 && question.options.length <= 4 && question.options.every(o => (o || '').trim().length <= 16);
                return (
                <div className={hasMapImage ? 'flex flex-col md:flex-row-reverse md:items-start gap-2.5 md:gap-4 mb-3 sm:mb-6' : 'flex flex-col gap-2 sm:gap-3 mb-3 sm:mb-6'}>
                  {hasMapImage && (
                    <button
                      type="button"
                      onClick={() => setZoomedImageUrl(question.image || null)}
                      className={`w-full md:w-[48%] shrink-0 rounded-2xl overflow-hidden border-2 relative group cursor-zoom-in block shadow-sm md:sticky md:top-2 ${isDarkMode ? 'border-[#1E4233] bg-[#081812]' : 'border-[#E2E8F0] bg-white'}`}
                      title="اضغط لتكبير الخريطة"
                    >
                      <img
                        src={question.image}
                        alt="خريطة السؤال"
                        referrerPolicy="no-referrer"
                        className="w-full max-h-[210px] md:max-h-[360px] object-contain mx-auto"
                        loading="eager"
                      />
                      <span className="font-heading absolute bottom-2 left-2 bg-black/70 text-white text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow">
                        <i className="fas fa-search-plus text-[10px]"></i> تكبير
                      </span>
                    </button>
                  )}
                  <div className={hasMapImage ? `flex-1 min-w-0 flex flex-col gap-2 sm:gap-3` : 'contents'}>
                  {isMultiQuestion && !isAnswered && (
                    <div className={`font-heading self-start px-3 py-1 rounded-full text-xs sm:text-sm font-bold border flex items-center gap-2 ${
                      isDarkMode
                        ? 'bg-[#1E3A8A]/20 border-[#3B82F6] text-blue-200'
                        : 'bg-[#EFF6FF] border-[#3B82F6] text-[#2563EB]'
                    }`}>
                      <i className="fas fa-check-double"></i>
                      <span>
                        {requiredMultiCount === 2 ? 'اختر إجابتين' : `اختر ${toEasternArabic(requiredMultiCount)} إجابات`}
                        {' '}({toEasternArabic(pendingMultiSelections.length)}/{toEasternArabic(requiredMultiCount)})
                      </span>
                    </div>
                  )}
                  <div className={useCompactGrid ? 'grid grid-cols-2 md:grid-cols-1 gap-2 sm:gap-2.5' : 'contents'}>
                  {question.options.map((opt, idx) => {
                    const isSelectedPending = isMultiQuestion && !isAnswered && pendingMultiSelections.includes(opt);
                    const isCorrectOpt = isMultiQuestion
                      ? multiCorrectList.some(c => normalizeChoiceForCompare(c) === normalizeChoiceForCompare(opt))
                      : normalizeChoiceForCompare(opt) === normalizeChoiceForCompare(question!.correct);
                    const wasSelectedByUser = isMultiQuestion
                      ? (currentAnswer?.selectedOptions || []).some(s => normalizeChoiceForCompare(s) === normalizeChoiceForCompare(opt))
                      : normalizeChoiceForCompare(currentAnswer?.selected) === normalizeChoiceForCompare(opt);

                    let btnClass = isSelectedPending
                      ? (isDarkMode
                          ? "font-body group bg-[#1E3A8A]/20 border-2 border-[#3B82F6] text-[#F1F5F9] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-bold text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-md cursor-pointer transition-all active:scale-95"
                          : "font-body group bg-[#EFF6FF] border-2 border-[#3B82F6] text-[#0F2E22] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-bold text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-md cursor-pointer transition-all active:scale-95")
                      : (isDarkMode
                          ? "font-body group bg-[#112A20] border-2 border-[#1E4233] text-[#F1F5F9] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-medium text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-sm cursor-pointer transition-all active:scale-95 hover:border-[#3B82F6] hover:bg-[#1E3A8A]/20 focus:border-[#3B82F6] focus:bg-[#1E3A8A]/20 active:border-[#3B82F6] active:bg-[#1E3A8A]/20"
                          : "font-body group bg-white border-2 border-[#E2E8F0] text-[#0F2E22] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-medium text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-sm cursor-pointer transition-all active:scale-95 hover:border-[#3B82F6] hover:bg-[#EFF6FF] focus:border-[#3B82F6] focus:bg-[#EFF6FF] active:border-[#3B82F6] active:bg-[#EFF6FF]");

                    if (isAnswered && currentAnswer) {
                      if (isCorrectOpt) {
                        btnClass = isDarkMode 
                          ? "font-body bg-[#064E3B]/30 border-[#10B981] text-[#F1F5F9] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-bold text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-md border-2"
                          : "font-body bg-[#ECFDF5] border-[#10B981] text-[#0F2E22] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-bold text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-md border-2";
                      } else if (wasSelectedByUser) {
                        btnClass = isDarkMode
                          ? "font-body bg-[#7F1D1D]/30 border-[#EF4444] text-[#F1F5F9] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-bold text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-md border-2"
                          : "font-body bg-[#FEF2F2] border-[#EF4444] text-[#0F2E22] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-bold text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center shadow-md border-2";
                      } else {
                        btnClass = isDarkMode
                          ? "font-body bg-[#112A20]/50 border-[#1E4233] text-[#94A3B8] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-medium text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center opacity-40 border-2"
                          : "font-body bg-white border-[#E2E8F0] text-[#475569] px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl font-medium text-[14.5px] sm:text-[18px] leading-[1.45] sm:leading-[1.6] flex items-center opacity-50 border-2";
                      }
                    }
                    return (
                      <button 
                        key={idx} 
                        onClick={() => isMultiQuestion ? handleMultiOptionToggle(opt) : handleOptionClick(opt)} 
                        className={btnClass} 
                        disabled={isAnswered}
                      >
                        <span 
                          className={`font-heading w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-extrabold text-[13.5px] sm:text-base ml-2.5 sm:ml-3.5 shrink-0 transition-all border ${
                            isAnswered && currentAnswer 
                              ? (isCorrectOpt 
                                  ? 'bg-[#10B981] border-[#10B981] text-white shadow-md' 
                                  : (wasSelectedByUser 
                                      ? 'bg-[#EF4444] border-[#EF4444] text-white shadow-md' 
                                      : (isDarkMode 
                                          ? 'bg-[#1E4233] border-[#1E4233] text-[#94A3B8] opacity-50' 
                                          : 'bg-[#E2E8F0] border-[#E2E8F0] text-[#475569] opacity-60')))
                              : isSelectedPending
                                  ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-md'
                                  : (isDarkMode
                                      ? 'bg-[#1E4233] border-[#1E4233] text-[#F1F5F9] group-hover:bg-[#2563EB] group-hover:border-[#2563EB] group-hover:text-white group-focus:bg-[#2563EB] group-focus:border-[#2563EB] group-focus:text-white'
                                      : 'bg-[#0F2E22] border-[#0F2E22] text-white group-hover:bg-[#2563EB] group-hover:border-[#2563EB] group-focus:bg-[#2563EB] group-focus:border-[#2563EB]')
                          }`}
                        >
                          {['أ','ب','ج','د'][idx]}
                        </span>
                        <span className="text-right leading-snug whitespace-pre-line">{opt}</span>
                      </button>
                    );
                  })}

                  </div>
                  {isMultiQuestion && !isAnswered && (
                    <button
                      onClick={handleConfirmMultiAnswer}
                      disabled={pendingMultiSelections.length !== requiredMultiCount}
                      className={`font-heading mt-1.5 w-full py-2.5 sm:py-3.5 px-6 rounded-xl sm:rounded-2xl text-sm sm:text-lg font-extrabold shadow-md transition-all flex items-center justify-center gap-2 ${
                        pendingMultiSelections.length === requiredMultiCount
                          ? (isDarkMode
                              ? 'bg-[#10B981] text-[#081812] hover:bg-emerald-400 active:scale-95 cursor-pointer'
                              : 'bg-[#0F2E22] text-white hover:bg-[#0E9F6E] active:scale-95 cursor-pointer')
                          : (isDarkMode
                              ? 'bg-[#1E4233] text-[#94A3B8] opacity-60 cursor-not-allowed'
                              : 'bg-[#E2E8F0] text-slate-500 opacity-70 cursor-not-allowed')
                      }`}
                    >
                      <i className="fas fa-check-circle"></i> تأكيد الإجابة
                    </button>
                  )}
                  </div>
                </div>
                );
              })()}
              
              {isEssayQuestion && (
                <div className="mb-4 sm:mb-6 w-full text-center">
                  {!isAnswered ? (
                    <button onClick={handleEssayReveal} className={`font-heading font-extrabold text-[16px] sm:text-xl py-3 sm:py-4 px-8 sm:px-12 rounded-2xl w-full max-w-lg shadow-lg active:scale-95 transition-transform ${isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-[#0F2E22] text-white'}`}>
                      الإجابة <i className="fas fa-eye ml-2"></i>
                    </button>
                  ) : (
                    <div className={`rounded-2xl sm:rounded-3xl p-3 sm:p-5 border-r-8 border-[#10B981] text-right shadow-sm ${isDarkMode ? 'bg-[#064E3B]/45 text-[#F8FAFC]' : 'bg-[#ECFDF5] text-[#0F2E22]'}`}>
                      <h3 className={`font-heading text-[15.5px] sm:text-xl font-extrabold underline underline-offset-4 mb-2 sm:mb-3 ${isDarkMode ? 'text-[#34D399] decoration-[#34D399]' : 'text-[#0E9F6E] decoration-[#0E9F6E]'}`}>الإجابة:</h3>
                      <div className="quiz-explanation text-[14.5px] sm:text-[17.5px]">
                        <HighlightText text={question.answer || question.reason || question.correct} concept={question.concept} isDarkMode={isDarkMode} />
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {isAnswered && currentAnswer && isChoiceQuestion && (isMultiQuestion || question.reason) && (() => {
                const isPartialMulti = isMultiQuestion && typeof currentAnswer.pointsEarned === 'number' && typeof currentAnswer.maxPoints === 'number' && currentAnswer.pointsEarned > 0 && currentAnswer.pointsEarned < currentAnswer.maxPoints;
                return (
                <div className={`mt-2 sm:mt-3 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-md border-r-8 ${
                  isDarkMode 
                    ? (currentAnswer.isCorrect ? 'bg-[#064E3B]/45 border-[#10B981] text-[#F8FAFC]' : isPartialMulti ? 'bg-amber-950/45 border-amber-400 text-[#F8FAFC]' : 'bg-[#7F1D1D]/45 border-[#EF4444] text-[#F8FAFC]')
                    : (currentAnswer.isCorrect ? 'bg-[#ECFDF5] border-[#10B981] text-[#0F2E22]' : isPartialMulti ? 'bg-amber-50 border-amber-500 text-[#0F2E22]' : 'bg-[#FEF2F2] border-[#EF4444] text-[#0F2E22]')
                }`}>
                  {isMultiQuestion && typeof currentAnswer.maxPoints === 'number' && (
                    <div className="mb-2 flex items-center gap-2">
                      <span className={`font-heading text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-full border ${
                        currentAnswer.isCorrect
                          ? 'bg-[#10B981] text-white border-[#0E9F6E]'
                          : isPartialMulti
                            ? 'bg-amber-500 text-white border-amber-600'
                            : 'bg-[#EF4444] text-white border-red-600'
                      }`} dir="ltr">
                        {toEasternArabic(currentAnswer.pointsEarned || 0)} / {toEasternArabic(currentAnswer.maxPoints)}
                      </span>
                      <span className="font-heading text-xs sm:text-sm font-bold">
                        {currentAnswer.isCorrect ? 'إجابة كاملة صحيحة' : isPartialMulti ? 'إجابة صحيحة جزئياً' : 'إجابة خاطئة'}
                      </span>
                    </div>
                  )}
                  {question.reason && (
                    <>
                      <h3 className={`font-heading text-[15.5px] sm:text-xl font-extrabold underline underline-offset-4 mb-1.5 sm:mb-2 ${isDarkMode ? (currentAnswer.isCorrect ? 'text-[#34D399] decoration-[#34D399]' : isPartialMulti ? 'text-amber-300 decoration-amber-300' : 'text-rose-300 decoration-rose-300') : (isPartialMulti ? 'text-amber-700 decoration-amber-600' : 'text-red-600 decoration-red-600')}`}>التعليل:</h3>
                      <div className="quiz-explanation text-[14.5px] sm:text-[17.5px]">
                        <HighlightText text={question.reason} concept={question.concept} isDarkMode={isDarkMode} />
                      </div>
                    </>
                  )}
                </div>
                );
              })()}
              
              <div className="pt-3 sm:pt-6 flex justify-between items-center gap-3 bg-transparent z-10">
                {/* مساحة فارغة بدلاً من زر السابق للحفاظ على التنسيق ومنع الرجوع بالخطأ */}
                <div className="w-4 sm:w-24"></div>

                {!isAnswered && currentQIndex < totalQs - 1 && timeLeft !== -1 && (
                  <button
                    onClick={handleSkip}
                    className={`font-heading font-bold text-[14px] sm:text-lg py-2.5 sm:py-3 px-5 sm:px-6 rounded-xl sm:rounded-2xl transition-transform active:scale-95 shadow-md flex items-center gap-2 border ${isDarkMode ? 'bg-[#1E4233] border-[#2E624D] text-[#F8FAFC] hover:bg-[#275442]' : 'bg-gray-200 border-gray-300 text-gray-700 hover:bg-gray-300'}`}
                  >
                    تخطي <i className="fas fa-forward"></i>
                  </button>
                )}

                {isAnswered ? (
                  <button 
                    onClick={()=>currentQIndex<totalQs-1?setCurrentQIndex(currentQIndex+1):handleFinishQuiz()} 
                    className={`font-heading font-extrabold text-[14.5px] sm:text-xl py-2.5 sm:py-3 px-6 sm:px-8 rounded-xl sm:rounded-2xl shadow-md transition-transform active:scale-95 ${currentQIndex===totalQs-1 ? 'bg-[#EF4444] text-white' : (isDarkMode ? 'bg-[#10B981] text-[#081812]' : 'bg-[#0E9F6E] text-white')}`}
                  >
                    {currentQIndex===totalQs-1?'إنهاء':'التالي'} <i className="fas fa-arrow-left"></i>
                  </button>
                ) : (
                  currentQIndex === totalQs - 1 && (
                    <button 
                      onClick={handleFinishQuiz} 
                      className="font-heading text-white font-extrabold text-[14.5px] sm:text-xl py-2.5 sm:py-3 px-6 sm:px-8 rounded-xl sm:rounded-2xl shadow-md transition-transform active:scale-95 bg-red-500"
                    >
                      إنهاء الاختبار
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
          
          {/* Quiz Questions Map Modal (Interactive progress badge) */}
          <AnimatePresence>
            {showQuizMapModal && (() => {
              const answeredCount = activeLesson.questions.filter((_, i) => userAnswers[i] !== undefined).length;
              const correctCount = activeLesson.questions.filter((_, i) => userAnswers[i]?.isCorrect).length;
              const wrongCount = activeLesson.questions.filter((_, i) => userAnswers[i] !== undefined && !userAnswers[i].isCorrect).length;
              const unansweredCount = totalQs - answeredCount;
              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowQuizMapModal(false)}
                  className="fixed inset-0 bg-black/70 z-[99999] flex items-center justify-center p-4 backdrop-blur-sm"
                  dir="rtl"
                >
                  <motion.div
                    initial={{ scale: 0.92, y: 16, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.92, y: 16, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    className={`rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 border-2 ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <h2 className={`font-heading text-base sm:text-lg font-extrabold flex items-center gap-2 ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>
                        <i className="fas fa-th-large text-secondary"></i>
                        خريطة الأسئلة
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowQuizMapModal(false)}
                        className={`text-xl cursor-pointer transition-colors ${isDarkMode ? 'text-[#94A3B8] hover:text-[#F1F5F9]' : 'text-slate-400 hover:text-slate-600'}`}
                      >
                        <i className="fas fa-times-circle"></i>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className={`rounded-xl py-1.5 px-1 border ${isDarkMode ? 'bg-[#081812] border-[#1E4233] text-[#F1F5F9]' : 'bg-[#F8FAF9] border-[#E2E8F0] text-primary'}`}>
                        <div className="font-heading text-sm font-extrabold">{toEasternArabic(answeredCount)}</div>
                        <div className="text-[10px] font-bold opacity-75">محلول</div>
                      </div>
                      <div className={`rounded-xl py-1.5 px-1 border ${isDarkMode ? 'bg-[#064E3B]/30 border-[#10B981]/50 text-[#10B981]' : 'bg-[#ECFDF5] border-[#10B981]/40 text-[#0E9F6E]'}`}>
                        <div className="font-heading text-sm font-extrabold">{toEasternArabic(correctCount)}</div>
                        <div className="text-[10px] font-bold">صحيح</div>
                      </div>
                      <div className={`rounded-xl py-1.5 px-1 border ${isDarkMode ? 'bg-[#7F1D1D]/30 border-[#EF4444]/50 text-[#EF4444]' : 'bg-[#FEF2F2] border-[#EF4444]/40 text-[#EF4444]'}`}>
                        <div className="font-heading text-sm font-extrabold">{toEasternArabic(wrongCount)}</div>
                        <div className="text-[10px] font-bold">خطأ</div>
                      </div>
                      <div className={`rounded-xl py-1.5 px-1 border ${isDarkMode ? 'bg-[#1E4233]/40 border-[#1E4233] text-[#94A3B8]' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                        <div className="font-heading text-sm font-extrabold">{toEasternArabic(unansweredCount)}</div>
                        <div className="text-[10px] font-bold">متبقي</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-[55vh] overflow-y-auto custom-scrollbar p-1">
                      {activeLesson.questions.map((_, qIdx) => {
                        const ans = userAnswers[qIdx];
                        const isSkipped = skippedQuestions.includes(qIdx);
                        const isCurrent = qIdx === currentQIndex;
                        let cellCls = isDarkMode
                          ? 'bg-[#081812] border-[#1E4233] text-[#94A3B8]'
                          : 'bg-[#F8FAF9] border-[#E2E8F0] text-slate-600';
                        if (ans) {
                          if (ans.type === 'essay') {
                            cellCls = isDarkMode
                              ? 'bg-[#1E3A8A]/30 border-[#3B82F6] text-blue-200'
                              : 'bg-[#EFF6FF] border-[#3B82F6] text-[#2563EB]';
                          } else if (ans.isCorrect) {
                            cellCls = isDarkMode
                              ? 'bg-[#064E3B]/40 border-[#10B981] text-[#10B981]'
                              : 'bg-[#ECFDF5] border-[#10B981] text-[#0E9F6E]';
                          } else if (typeof ans.pointsEarned === 'number' && ans.pointsEarned > 0) {
                            cellCls = isDarkMode
                              ? 'bg-amber-900/40 border-amber-400 text-amber-300'
                              : 'bg-amber-50 border-amber-500 text-amber-700';
                          } else {
                            cellCls = isDarkMode
                              ? 'bg-[#7F1D1D]/40 border-[#EF4444] text-red-300'
                              : 'bg-[#FEF2F2] border-[#EF4444] text-[#EF4444]';
                          }
                        } else if (isSkipped) {
                          cellCls = isDarkMode
                            ? 'bg-amber-900/40 border-amber-500 text-amber-300'
                            : 'bg-amber-50 border-amber-400 text-amber-700';
                        }
                        return (
                          <button
                            key={qIdx}
                            type="button"
                            onClick={() => {
                              setCurrentQIndex(qIdx);
                              setShowQuizMapModal(false);
                            }}
                            className={`aspect-square rounded-xl font-heading font-extrabold text-sm flex items-center justify-center border-2 transition-transform active:scale-95 cursor-pointer ${cellCls} ${isCurrent ? 'ring-2 ring-[#C59B27] ring-offset-1' : ''}`}
                          >
                            {toEasternArabic(qIdx + 1)}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </motion.div>
              );
            })()}
          </AnimatePresence>

          {/* Skipped Questions Modal */}
          <AnimatePresence>
            {showSkippedModal && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/70 z-[99999] flex items-center justify-center p-4 backdrop-blur-sm" 
                dir="rtl"
              >
                <motion.div 
                  initial={{ scale: 0.9, y: 20, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.9, y: 20, opacity: 0 }}
                  className={`rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl flex flex-col border-2 ${isDarkMode ? 'bg-[#112A20] border-[#1E4233]' : 'bg-white border-[#E2E8F0]'}`}
                >
                  <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-xl font-black ${isDarkMode ? 'text-[#F1F5F9]' : 'text-primary'}`}>
                      <i className="fas fa-list-ul ml-2 text-gold"></i>
                      الأسئلة المتروكة
                    </h2>
                    <button onClick={() => setShowSkippedModal(false)} className={`text-2xl transition-colors ${isDarkMode ? 'text-[#94A3B8] hover:text-[#F1F5F9]' : 'text-gray-400 hover:text-gray-600'}`}>
                      <i className="fas fa-times-circle"></i>
                    </button>
                  </div>
                  <p className={`text-sm font-bold mb-4 ${isDarkMode ? 'text-[#94A3B8]' : 'text-gray-600'}`}>
                    لا تقلق، يتم حفظ الأسئلة التي قمت بتخطيها هنا، اضغط على رقم السؤال للعودة إليه:
                  </p>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 max-h-[60vh] overflow-y-auto custom-scrollbar p-1">
                    {skippedQuestions.map((qIdx) => (
                      <button
                        key={qIdx}
                        onClick={() => {
                          setCurrentQIndex(qIdx);
                          setShowSkippedModal(false);
                        }}
                        className={`aspect-square rounded-xl font-black text-lg flex items-center justify-center shadow-sm transition-transform active:scale-95 border-2 ${isDarkMode ? 'bg-[#081812] border-[#1E4233] text-[#F1F5F9] hover:border-[#10B981]' : 'bg-[#F8FAF9] border-[#E2E8F0] text-primary hover:border-[#0E9F6E]'}`}
                      >
                        {toEasternArabic(qIdx + 1)}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Feedback Toast Overlay */}
          <AnimatePresence>
            {feedbackToast && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 z-[99999] flex items-center justify-center backdrop-blur-xs"
              >
                {(() => {
                const isPartialToast = !feedbackToast.isCorrect && typeof feedbackToast.message === 'string' && feedbackToast.message.includes('جزئية');
                const customTextToast = typeof feedbackToast.message === 'string' && feedbackToast.message.length > 2;
                return (
                <motion.div 
                  initial={{ scale: 0.4, rotate: -10, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', damping: 12 } }}
                  exit={{ scale: 0.6, rotate: 10, opacity: 0, transition: { duration: 0.2 } }}
                  className={`px-8 py-6 rounded-3xl flex flex-col items-center justify-center gap-2 shadow-[0_25px_60px_rgba(0,0,0,0.5)] border-4 transition-all ${
                    feedbackToast.isCorrect 
                      ? 'bg-[#ECFDF5] border-[#10B981] text-[#0F2E22]' 
                      : isPartialToast
                        ? 'bg-amber-50 border-amber-500 text-[#0F2E22]'
                        : 'bg-[#FEF2F2] border-[#EF4444] text-[#0F2E22]'
                  }`}
                >
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center text-[2.75rem] shadow-sm border-2 ${
                    feedbackToast.isCorrect 
                      ? 'bg-[#10B981] text-white border-[#0E9F6E] animate-bounce' 
                      : isPartialToast
                        ? 'bg-amber-500 text-white border-amber-600'
                        : 'bg-[#EF4444] text-white border-red-600'
                  }`}>
                    {feedbackToast.isCorrect ? '👍' : isPartialToast ? '👏' : '😔'}
                  </div>
                  <span className="text-xl sm:text-2xl font-black mt-1 select-none tracking-wide text-center">
                    {customTextToast ? feedbackToast.message : (feedbackToast.isCorrect ? 'عاش 💪' : 'ركز')}
                  </span>
                </motion.div>
                );
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }
  return null;
}
