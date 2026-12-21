import React from 'react';

interface HighlightTextProps {
  text: string;
  concept?: string;
  isDarkMode?: boolean;
}

interface ComparisonRow {
  aspect: string;
  cells: Record<string, string>;
}

const stripStarsAndColon = (s: string): string =>
  s.replace(/\*+/g, '').replace(/[:：]\s*$/, '').trim();

const parseComparisonTable = (text: string): { headers: string[]; rows: ComparisonRow[] } | null => {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;

  const headers: string[] = [];
  const rows: ComparisonRow[] = [];

  for (const line of lines) {
    // يطابق صيغة: **وجه المقارنة:** (الطرف الأول: ... / الطرف الثاني: ...)
    const match = line.match(/^(?:\*{0,2})([^:：(]+?)(?:\*{0,2})[:：](?:\*{0,2})\s*\(([\s\S]+)\)\s*$/);
    if (!match) return null;

    const aspect = stripStarsAndColon(match[1]);
    const inner = match[2].trim();
    const rawParts = inner.split(/\s*\/\s*/).map(p => p.trim()).filter(Boolean);
    if (rawParts.length < 2) return null;

    const cells: Record<string, string> = {};
    for (const part of rawParts) {
      const colonIdx = part.search(/[:：]/);
      if (colonIdx <= 0) return null;
      const sideName = stripStarsAndColon(part.slice(0, colonIdx));
      const sideVal = part.slice(colonIdx + 1).replace(/^\*{1,2}\s*/, '').trim();
      if (!sideName) return null;
      if (!headers.includes(sideName)) headers.push(sideName);
      cells[sideName] = sideVal;
    }

    if (Object.keys(cells).length < 2) return null;
    rows.push({ aspect, cells });
  }

  if (rows.length === 0 || headers.length < 2) return null;
  return { headers, rows };
};

const renderInlineHighlight = (
  rawText: string,
  concept?: string,
  isDarkMode?: boolean
): React.ReactNode => {
  const processedText = String(rawText).replace(/(^|\s+)([0-9٠-٩]{1,2}\s*[-ـ\)])/g, '\n$2');
  const continents = ['آسيا', 'أوروبا', 'إفريقيا', 'أمريكا الشمالية', 'أمريكا الجنوبية', 'أستراليا', 'القارة القطبية'];
  const countries = ['مصر', 'الشام', 'العراق', 'فلسطين', 'سوريا', 'السعودية', 'اليمن', 'عمان', 'المغرب', 'الجزائر', 'تونس', 'ليبيا', 'السودان', 'الصومال', 'جيبوتي', 'موريتانيا'];
  const other_entities = ['الوطن العربي', 'الإسلامي', 'الطولونية', 'الإخشيدية', 'الفاطمية', 'الأيوبية', 'المملوكية', 'العثماني', 'الفرنسية', 'صلاح الدين', 'عمر بن الخطاب', 'الأموي', 'العباسي', 'الفارسي', 'الرومي', 'البيزنطي', 'المحيط الهندي', 'المحيط الأطلنطي', 'البحر الأحمر', 'البحر المتوسط'];
  const keywords = ['أولى', 'الأولى', 'أول', 'الأول', 'ثاني', 'الثاني', 'ثانية', 'الثانية', 'ثالث', 'الثالث', 'ثالثة', 'الثالثة', 'رابع', 'الرابع', 'رابعة', 'الرابعة', 'خامس', 'الخامس', 'خامسة', 'الخامسة', 'سادس', 'السادس', 'سادسة', 'السادسة', 'سابع', 'السابع', 'سابعة', 'السابعة', 'ثامن', 'الثامن', 'ثامنة', 'الثامنة', 'تاسع', 'التاسع', 'تاسعة', 'التاسعة', 'عاشر', 'العاشر', 'عاشرة', 'العاشرة', 'أعلى', 'أقل', 'أكثر', 'يختلف', 'تختلف', 'تتشابه', 'أكبر', 'أصغر', 'أهم', 'أطول', 'أقصر', 'أسرع', 'أبطأ', 'شرق', 'غرب', 'شمال', 'جنوب', 'صيفاً', 'شتاءً', 'نادر', 'دائم', 'مؤقت', 'إيجابي', 'سلبي'];
  
  interface ElementChunk {
    type: 'text' | 'concept' | 'quote' | 'parenthesis' | 'manual' | 'numbered_start' | 'number_date' | 'keyword' | 'continent' | 'country' | 'other_entity';
    content: string;
  }

  let elements: ElementChunk[] = [{ type: 'text', content: processedText }];
  
  const processElements = (
    elems: ElementChunk[],
    regex: RegExp,
    type: ElementChunk['type']
  ): ElementChunk[] => {
    const newElems: ElementChunk[] = [];
    elems.forEach(el => {
      if (el.type !== 'text') {
        newElems.push(el);
        return;
      }
      const parts = el.content.split(regex);
      parts.forEach((part, idx) => {
        if (part) {
          newElems.push({ 
            type: idx % 2 === 1 ? type : 'text', 
            content: part 
          });
        }
      });
    });
    return newElems;
  };

  // معالجة **...** قبل الأقواس والاقتباسات حتى لا تظهر النجوم داخل الأقواس
  elements = processElements(elements, /\*\*([^*]+?)\*\*/g, 'manual');
  elements = processElements(elements, /((?:["'«”])[^"'»“]+(?:["'»“]))/g, 'quote');
  elements = processElements(elements, /(\([^0-9٠-٩][^)]+\))/g, 'parenthesis');
  // تمييز الترقيم فقط في بداية السطر (مثل "1- " أو "2) ") بدون التقاط كلمة "على" بعد "(1)"
  elements = processElements(elements, /((?:^|(?<=\n))[0-9٠-٩]{1,2}\s*[-ـ\)]\s*[^\s]+)/g, 'numbered_start');

  if (concept) {
    const escapedConcept = concept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    elements = processElements(elements, new RegExp(`([\\u0600-\\u06FF]*${escapedConcept}[\\u0600-\\u06FF]*)`, 'gi'), 'concept');
  }
  
  elements = processElements(elements, /((?:[0-9٠-٩]+)(?:\s*(?:ق\.م|م|هـ))?)/g, 'number_date');
  elements = processElements(elements, new RegExp(`([\\u0600-\\u06FF]*(?:${keywords.join('|')})[\\u0600-\\u06FF]*)`, 'g'), 'keyword');
  elements = processElements(elements, new RegExp(`([\\u0600-\\u06FF]*(?:${continents.join('|')})[\\u0600-\\u06FF]*)`, 'g'), 'continent');
  elements = processElements(elements, new RegExp(`([\\u0600-\\u06FF]*(?:${countries.join('|')})[\\u0600-\\u06FF]*)`, 'g'), 'country');
  elements = processElements(elements, new RegExp(`([\\u0600-\\u06FF]*(?:${other_entities.join('|')})[\\u0600-\\u06FF]*)`, 'g'), 'other_entity');

  return (
    <>
      {elements.map((el, idx) => {
        if (el.type === 'concept') return <span key={idx} className={`${isDarkMode ? 'text-[#34D399]' : 'text-secondary'} font-body font-extrabold`}>{el.content}</span>;
        if (el.type === 'quote') return <span key={idx} className={`${isDarkMode ? 'text-purple-200' : 'text-purple-600'} font-body font-extrabold`}>{el.content}</span>;
        if (el.type === 'parenthesis') return <span key={idx} className={`${isDarkMode ? 'text-sky-300' : 'text-blue-900'} font-body font-extrabold mx-1`}>{el.content}</span>;
        if (el.type === 'manual') return <span key={idx} className={`font-body font-extrabold ${isDarkMode ? 'text-sky-300' : 'text-blue-700'}`}>{el.content}</span>;
        if (el.type === 'numbered_start') return <span key={idx} className={`${isDarkMode ? 'text-rose-300' : 'text-red-600'} font-body font-extrabold mx-1`}>{el.content}</span>;
        
        if (el.type === 'number_date') return <span key={idx} className={`${isDarkMode ? 'text-rose-300' : 'text-red-600'} font-body font-extrabold`}>{el.content}</span>;
        if (el.type === 'continent') return <span key={idx} className={`${isDarkMode ? 'text-emerald-300' : 'text-green-600'} font-body font-extrabold`}>{el.content}</span>;
        if (el.type === 'country') return <span key={idx} className={`${isDarkMode ? 'text-sky-300' : 'text-blue-700'} font-body font-extrabold`}>{el.content}</span>;
        if (el.type === 'keyword') return <span key={idx} className={`${isDarkMode ? 'text-pink-300' : 'text-pink-600'} font-body font-extrabold`}>{el.content}</span>;
        if (el.type === 'other_entity') return <span key={idx} className={`${isDarkMode ? 'text-[#FACC15]' : 'text-[#C59B27]'} font-body font-extrabold`}>{el.content}</span>;
        
        return <span key={idx} className={`${isDarkMode ? 'text-[#F8FAFC]' : 'text-[#0F2E22]'} font-body font-medium whitespace-pre-line`}>{el.content}</span>;
      })}
    </>
  );
};

export const HighlightText: React.FC<HighlightTextProps> = ({ text, concept, isDarkMode }) => {
  if (text === undefined || text === null) return null;
  // تحويل [BR] و <br> إلى سطر جديد في جميع النصوص
  const withBreaks = String(text).replace(/\[BR\]|<br\s*\/?>/gi, '\n');

  const tableData = parseComparisonTable(withBreaks);
  if (tableData) {
    return (
      <div
        className="w-full overflow-x-auto touch-pan-x rounded-xl border mt-1 shadow-sm"
        style={{ borderColor: isDarkMode ? '#1E4233' : '#CBD5E1', WebkitOverflowScrolling: 'touch' }}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        <table className="w-full min-w-[460px] border-collapse text-right text-[13.5px] sm:text-[15.5px] leading-[1.65]" dir="rtl">
          <thead>
            <tr className={isDarkMode ? 'bg-[#0F2E22] text-[#EAB308]' : 'bg-[#0F2E22] text-white'}>
              <th className="font-heading font-extrabold px-2.5 py-2.5 sm:px-3.5 border-l border-white/15 whitespace-nowrap text-[12px] sm:text-[14px]">
                وجه المقارنة
              </th>
              {tableData.headers.map((header, hIdx) => (
                <th
                  key={hIdx}
                  className={`font-heading font-extrabold px-2.5 py-2.5 sm:px-3.5 text-[12.5px] sm:text-[14.5px] ${hIdx < tableData.headers.length - 1 ? 'border-l border-white/15' : ''}`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={`border-t ${isDarkMode ? 'border-[#1E4233] bg-[#112A20]' : 'border-[#E2E8F0] bg-white'}`}
              >
                <td className={`font-heading font-extrabold px-2.5 py-2.5 sm:px-3.5 align-top border-l text-[12px] sm:text-[13.5px] whitespace-nowrap ${
                  isDarkMode ? 'bg-[#081812]/60 text-[#10B981] border-[#1E4233]' : 'bg-[#F8FAF9] text-[#0E9F6E] border-[#E2E8F0]'
                }`}>
                  {row.aspect}
                </td>
                {tableData.headers.map((header, hIdx) => (
                  <td
                    key={hIdx}
                    className={`font-body font-medium px-2.5 py-2.5 sm:px-3.5 align-top ${
                      hIdx < tableData.headers.length - 1
                        ? (isDarkMode ? 'border-l border-[#1E4233]' : 'border-l border-[#E2E8F0]')
                        : ''
                    }`}
                  >
                    {renderInlineHighlight(row.cells[header] || '—', concept, isDarkMode)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return <>{renderInlineHighlight(withBreaks, concept, isDarkMode)}</>;
};
