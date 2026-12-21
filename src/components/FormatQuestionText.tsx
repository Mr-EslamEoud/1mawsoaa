import React from 'react';
import { HighlightText } from './HighlightText';

interface FormatQuestionTextProps {
  text: string;
  concept?: string;
  isDarkMode?: boolean;
}

export const FormatQuestionText: React.FC<FormatQuestionTextProps> = ({ text, concept, isDarkMode }) => {
  if (text === undefined || text === null) return null;
  const processedText = String(text).replace(/(^|\s+)([0-9٠-٩]{1,2}\s*[-ـ\)])/g, '\n$2');
  
  let starterSpan: React.ReactNode = null;
  let remainingText = processedText;

  const tfRegex = /^(حدد صحة او خطأ العبارة التالية|حدد صحة أو خطأ العبارة التالية|حدد صحة او خطأ العبارة|حدد صحة أو خطأ العبارة|حدد صحة أو خطأ|صح أم خطأ|ضع علامة صح أو خطأ|اكتب كلمة صواب أو خطأ|هل العبارة صحيحة أم خاطئة مع التعليل|هل العبارة صحيحة ام خاطئة مع التعليل|هل العبارة صحيحة أم خطأ|هل العبارة صحيحة ام خطأ|بالادلة حدد مدي صحة او خطأ العبارة|حدد مدى صحة أو خطأ العبارة)\s*[:：؟\?\-]?\s*/i;
  const standardRegex = /^(بم تفسر|بما تفسر|ما النتائج المترتبة على|ما النتائج|دلل|أيد بالدليل|أيد|ماذا يحدث إذا|ماذا يحدث لو|قارن|ما العلاقة|وضح العلاقة بين|وضح العلاقة|وضح|فسر|ما الدروس المستفادة من|ما الدروس المستفادة|إلى من تُنسب الأعمال الآتية|إلى من تنسب الأعمال الآتية|إلى من تُنسب|إلى من تنسب|ما المقصود بـ|ما المقصود|ما أهمية|اذكر|اكتب المفهوم|اكتب ما تشير إليه|اكتب ما تشير|ما رأيك|ما مقترحات|ما مقترحاتك|اختر الإجابة الصحيحة|خريطة جغرافية|حدد)\s*[:：؟\?\-]?\s*/i;

  let match = processedText.match(tfRegex);
  if (match) {
    starterSpan = <span key="starter" className={`${isDarkMode ? 'text-red-400' : 'text-red-800'} font-body font-extrabold ml-1.5 sm:ml-2 text-[17px] sm:text-2xl leading-[1.6]`}>{match[0]}</span>;
    remainingText = processedText.substring(match[0].length);
  } else {
    match = processedText.match(standardRegex);
    if (match) {
      const colonUntilMatch = processedText.match(/^([^:：]{1,75}[:：])\s*/);
      const matchedPrefix = colonUntilMatch && colonUntilMatch[0].length >= match[0].length
        ? colonUntilMatch[0]
        : match[0];
      starterSpan = <span key="starter" className={`${isDarkMode ? 'text-red-400' : 'text-red-800'} font-body font-extrabold ml-1.5 sm:ml-2 text-[17px] sm:text-2xl leading-[1.6]`}>{matchedPrefix}</span>;
      remainingText = processedText.substring(matchedPrefix.length);
    } else {
      const colonMatch = processedText.match(/^([^:：]{1,75}[:：])\s*/);
      if (colonMatch) {
        starterSpan = <span key="starter" className={`${isDarkMode ? 'text-red-400' : 'text-red-800'} font-body font-extrabold ml-1.5 sm:ml-2 text-[17px] sm:text-2xl leading-[1.6]`}>{colonMatch[0]}</span>;
        remainingText = processedText.substring(colonMatch[0].length);
      }
    }
  }

  return (
    <React.Fragment>
      {starterSpan}
      <HighlightText text={remainingText} concept={concept} isDarkMode={isDarkMode} />
    </React.Fragment>
  );
};
