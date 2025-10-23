
export type CardDifficulty = 'easy' | 'medium' | 'hard';

export type Folder = {
  id: string;
  name: string;
};

export type Card = {
  id: string;
  deckId: string;
  front: string;
  back:string;
  example: string;
  audioBase64: string | null;
  imageBase64: string | null;
  dueDate: string; // ISO string
  interval: number; // in days
  easeFactor: number; // multiplier for interval
  difficulty: CardDifficulty;
};

export type Deck = {
  id: string;
  name: string;
  folderId?: string | null;
};

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export enum AppView {
  DECK_LIST,
  DECK_DETAIL,
  FOLDER_DETAIL,
  STUDY_SESSION,
  ADD_CARD,
  EXERCISE_SESSION,
  SPELLING_SESSION,
  PRACTICE_CONFIG,
  CLASSIC_PRACTICE_SESSION,
  TEST_CONFIG, // The hub/chooser screen
  AI_TEST_CONFIG,
  CLASSIC_TEST_CONFIG,
  AI_TEST_SESSION,
  CLASSIC_TEST_SESSION,
}

export type QuestionType = 'mcq' | 'fill_in_the_blank' | 'short_answer';

export type Question = {
  type: QuestionType;
  question: string;
  options?: string[]; // Only for MCQ
  answer: string;
  isRetry?: boolean;
};

export type ClassicPracticeConfig = {
    questionTypes: ('mcq' | 'short_answer')[];
    promptWith: ('front' | 'back')[];
    practiceScope: 'due' | 'all';
    timedMode: boolean;
};

export type AiPracticeConfig = {
    practiceScope: 'due' | 'all';
    timedMode: boolean;
};

export type ClassicTestConfig = {
    deckIds: string[];
    questionCount: number;
    questionTypes: ('mcq' | 'short_answer')[];
    promptWith: ('front' | 'back')[];
};