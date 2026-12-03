export interface StudyProfile {
    name: string;
    start?: string;
    place: number;
    progress: number;
    daysLeft: number | null;
    studied: number;
    solved: number;
    week: number;
    exam: number | null;
    examMax: number;
    goals: { studied: number; week: number; exam: number };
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
    player(id: number): Promise<Pick<StudyProfile, 'studied' | 'solved' | 'exam'>>;
    saveProfile(name: string, start: string): Promise<{ name: string; start: string }>;
    addTasks(delta: number): Promise<StudySnapshot>;
    setExam(value: number): Promise<StudySnapshot>;
    cycleTopic(topic: number): Promise<StudySnapshot>;
}

export function mountStudyHome(root: ShadowRoot, service: StudyService): {
    close(): void;
    back(): boolean;
};
