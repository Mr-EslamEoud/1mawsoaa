import { Unit, Lesson, Question } from "./types";
import { simpleHash } from "./utils";

export interface FlatQuestionRow {
  unit?: string;
  section?: string;
  audio?: string;
  video?: string;
  image?: string;
  opt1?: string;
  opt2?: string;
  opt3?: string;
  opt4?: string;
  type?: string;
  q: string;
  correct: string;
  reason: string;
  concept: string;
  paragraph: string;
}

const getDirectImageLink = (url?: string): string => {
  if (!url) return "";
  const trimmed = url.toString().trim();
  if (!trimmed) return "";
  if (trimmed.includes("drive.google.com") || trimmed.includes("docs.google.com")) {
    const match = trimmed.match(/id=([a-zA-Z0-9_-]+)/) || trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}=w1600`;
    }
  }
  return trimmed.replace(/^http:\/\//i, "https://");
};

const cleanChoiceText = (val?: string): string => {
  if (!val) return "";
  return val
    .toString()
    .replace(/\u00A0/g, " ")
    .replace(/\*+/g, "")
    .replace(/\s+/g, " ")
    .trim();
};

export const buildCourseData = (flatQuestions: FlatQuestionRow[]): Unit[] => {
  const course: Unit[] = [];
  let completedLessons: string[] = [];
  try {
    completedLessons = JSON.parse(localStorage.getItem('completedLessons') || '[]');
  } catch(e) {}
  
  flatQuestions.forEach(row => {
    const unitTitle = row.unit || "وحدة عامة";
    const lessonTitle = row.section || "درس عام";
    
    let unit = course.find(u => u.title === unitTitle);
    if (!unit) {
      unit = { id: `unit_${simpleHash(unitTitle)}`, title: unitTitle, lessons: [] };
      course.push(unit);
    }
    
    const lessonId = `lesson_${simpleHash(unitTitle + lessonTitle)}`;
    let lesson = unit.lessons.find((l): l is Lesson => l.title === lessonTitle);
    
    if (!lesson) {
      lesson = { 
        id: lessonId, 
        title: lessonTitle, 
        questions: [], 
        completed: completedLessons.includes(lessonId), 
        audio: null, 
        video: null 
      };
      unit.lessons.push(lesson);
    }
    
    if (!lesson.audio && row.audio && row.audio.toString().trim() !== "") {
      lesson.audio = row.audio.toString().trim();
    }
    if (!lesson.video && row.video && row.video.toString().trim() !== "") {
      lesson.video = row.video.toString().trim();
    }

    const options = [row.opt1, row.opt2, row.opt3, row.opt4]
      .map(o => cleanChoiceText(o))
      .filter((o): o is string => o !== "");
    
    let determinedType = (row.type || "").toString().trim().toLowerCase();
    if (!determinedType) {
      determinedType = options.length > 0 ? "mcq" : "essay";
    } else if (determinedType === "tf" || determinedType === "true_false" || determinedType === "true/false") {
      determinedType = options.length > 0 ? "mcq" : "essay";
    }

    const question: Question = {
      type: determinedType,
      q: row.q,
      options: options,
      correct: cleanChoiceText(row.correct),
      reason: row.reason ? row.reason.toString().trim() : "",
      answer: row.reason ? row.reason.toString().trim() : "",
      concept: row.concept ? row.concept.toString().trim() : "",
      paragraph: row.paragraph ? row.paragraph.toString().trim() : "",
      section: lessonTitle,
      image: getDirectImageLink(row.image)
    };

    lesson.questions.push(question);
  });
  
  return course;
};
