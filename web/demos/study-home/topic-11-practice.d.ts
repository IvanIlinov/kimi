export interface Exercise {
    title: string;
    type: string;
    text: string;
    answer: string;
    solution: string[][];
}
export const topic11Practice: (Exercise & { id: string })[];
