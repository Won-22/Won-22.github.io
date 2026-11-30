export interface Experience {
  id: string;
  title: string;
  period: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  learned: string;
  tags: string[];
  updatedAt: string;
}
export type ExperienceInput = Omit<Experience, 'id' | 'updatedAt'>;

export interface Narrative {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}
export type NarrativeInput = Omit<Narrative, 'id' | 'updatedAt'>;

export interface Version {
  text: string;
  charCount: number;
  usedExperienceIds: string[];
  feedback: string | null;
  overLimit: boolean;
  createdAt: string;
}

export interface Question {
  id: string;
  prompt: string;
  charLimit: number;
  pinnedExperienceIds: string[];
  versions: Version[];
  selectedVersion: number | null;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  posting: string;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
}

export interface DraftResult {
  text: string;
  usedExperienceIds: string[];
}

export const SUGGESTED_TAGS = [
  '리더십', '협업', '갈등해결', '실패극복', '도전',
  '문제해결', '성실', '창의성', '고객지향', '전문성',
];
export const SUGGESTED_NARRATIVE_TITLES = ['성장 과정', '가치관', '직업관'];
