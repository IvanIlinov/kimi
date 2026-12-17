import type { Exercise } from './topic-11-practice.js';
export type Task = Exercise & { id: string; topic: number; exam: boolean; file?: { name: string; url: string } };
export const exercises: Task[];
export const catalog: Record<number, {
    title: string;
    cheat?: string[][];
    cheatSections?: {title:string; steps:string[][]}[];
    workedExamples?: Exercise[];
    lessons: {title:string;prompt:string;steps:string[][];file?:Task['file']}[];
}>;
