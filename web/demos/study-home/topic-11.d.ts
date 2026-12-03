export type FormulaStep = [label: string, formula: string, explanation?: string];

export interface StudyTask {
    type: string;
    title: string;
    text: string;
    answer: string;
    solution: FormulaStep[];
    encoding?: string;
}

export const topic11: {
    title: string;
    cheatSections: { title: string; steps: FormulaStep[] }[];
    lessons: { title: string; prompt: string; steps: FormulaStep[] }[];
    workedExamples: StudyTask[];
    tasks: StudyTask[];
};
