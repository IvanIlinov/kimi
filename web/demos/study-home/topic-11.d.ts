import type { Exercise } from './topic-11-practice.js';
export const topic11: {
    title: string;
    tasks: (Exercise & { id: string })[];
    workedExamples: Exercise[];
    cheatSections: { title: string; steps: string[][] }[];
};
