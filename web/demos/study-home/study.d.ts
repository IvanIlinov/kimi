export interface StudyProfile {
    name: string;
    standing: 'ontrack' | 'behind';
    start?: string;
    solved: number;
    week: number;
    exam: number | null;
    examMax: number;
    weekGoal: number;
    weekActivity?: { days: number[]; today: number; start?: number };
}

export interface StudySnapshot {
    profile: StudyProfile;
    statuses: number[];
}

interface RankingEntry {
    id: number;
    name: string;
    current: boolean;
    progress?: number;
    week?: number;
    goal?: number | null;
}

export interface StudyService {
    profile: StudyProfile | null;
    statuses?: number[];
    canEdit: boolean;
    canEditProfile: boolean;
    startAtRanking: boolean;
    settingsActions: HTMLElement;
    ranking(period: 'global' | 'week'): Promise<RankingEntry[]>;
    player(id: number): Promise<Pick<StudyProfile, 'solved' | 'exam'> & { studied: number }>;
    saveProfile(name: string, start: string): Promise<{ name: string; start: string }>;
    addTasks(delta: number, day?: number): Promise<StudySnapshot>;
    canEditDays: boolean;
    setExam(value: number): Promise<StudySnapshot>;
    cycleTopic(topic: number): Promise<StudySnapshot>;
}

export function createDemoSnapshot(): StudySnapshot;

export function mountStudyHome(root: ShadowRoot, service: StudyService): {
    close(): void;
    back(): boolean;
};
