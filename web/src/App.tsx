import { Companion } from './pages/Companion';
import { useState } from 'preact/hooks';
import { useApi } from './api/useApi';
import { setPreviewAs } from './api/client';
import type { Me } from './api/types';
import { TabBar } from './components/TabBar';
import type { Tab } from './components/TabBar';
import { Empty, Loading, Screen } from './components/ui';
import { ArenaPage } from './pages/ArenaPage';
import { HistoryPage } from './pages/HistoryPage';
import { AdminHomePage } from './pages/AdminHomePage';
import { TopicsPage } from './pages/TopicsPage';
import { StudentHomePage } from './pages/StudentHomePage';
import { StagingStudyHome } from './pages/StagingStudyHome';
import { isStaging } from './lib/staging';
import { insideTelegram, useBackButton } from './lib/telegram';

type TabId = 'home' | 'week' | 'topics' | 'arena' | 'adminHistory';

const STUDENT_TABS: Tab<TabId>[] = [
    { id: 'arena', icon: 'trophy', label: 'Рейтинг' },
    { id: 'home', icon: 'user-round', label: 'Главная' },
    { id: 'topics', icon: 'target', label: 'Задания' },
];

const GUEST_TABS: Tab<TabId>[] = [
    { id: 'arena', icon: 'trophy', label: 'Главная' },
];

const ADMIN_TABS: Tab<TabId>[] = [
    { id: 'arena', icon: 'trophy', label: 'Рейтинг' },
    { id: 'week', icon: 'calendar-days', label: 'Главная' },
    { id: 'adminHistory', icon: 'clipboard-list', label: 'История' },
];

type Preview = { mode: 'student'; id: number; editing: boolean } | { mode: 'guest' };

export function App({ StudentHome = StudentHomePage } = {}) {
    const [dashboard, setDashboard] = useState(!location.hash || location.hash.startsWith('#tgWebApp'));
    const [preview, setPreview] = useState<Preview | null>(null);
    const me = useApi<Me>(preview ? `/api/me?preview=${preview.mode === 'guest' ? 'guest' : preview.id}` : '/api/me');
    const [tab, setTab] = useState<TabId | null>(null);
    const [adminOpen, setAdminOpen] = useState(false);
    const [openId, setOpenId] = useState<number | null>(null);

    const startPreview = (id: number, editing = false, initialTab: 'home' | 'topics' = 'home') => {
        if (isStaging) history.replaceState(history.state, '', initialTab === 'topics' ? '#settings' : '#tasks');
        setPreviewAs(editing ? `edit:${id}` : String(id));
        setPreview({ mode: 'student', id, editing });
        setOpenId(null);
        setTab(initialTab);
    };

    const startGuestPreview = () => {
        if (isStaging) history.replaceState(history.state, '', '#ranking');
        setPreviewAs('guest');
        setPreview({ mode: 'guest' });
        setOpenId(null);
        setTab('arena');
    };

    const stopPreview = () => {
        setPreviewAs(null);
        setPreview(null);
        setOpenId(null);
        setTab(preview?.mode === 'student' && preview.editing ? 'arena' : 'week');
    };

    const editingStudent = preview?.mode === 'student' && preview.editing;
    const isStudyShell = isStaging && !!me.data && (preview !== null || me.data.role !== 'admin' || !adminOpen);
    useBackButton(isStudyShell ? null : openId !== null ? () => setOpenId(null) : editingStudent ? stopPreview : null);

    if (!insideTelegram || me.error || !me.data) {
        const message = insideTelegram ? me.error : 'Откройте Арену через Telegram-бота';
        return (
            <div class="arena-shell">
                <Screen title="Арена">
                    {message ? <Empty text={message} /> : <Loading />}
                    {message && editingStudent && <button class="chip" onClick={stopPreview}>Выйти из предпросмотра</button>}
                </Screen>
            </div>
        );
    }

    if (isStudyShell && dashboard && !preview && me.data.role === 'student') {
        return <Companion open={rank => {
            location.hash = rank ? 'ranking' : 'tasks';
            setDashboard(false);
        }} />;
    }

    if (isStudyShell) {
        const personId = preview ? (preview.mode === 'student' ? preview.id : null)
            : me.data.role === 'admin' ? null : me.data.personId;
        const canEdit = preview ? editingStudent : me.data.role === 'student';
        return <StagingStudyHome key={preview ? (preview.mode === 'guest' ? 'guest-preview' : `student-preview-${preview.id}`) : me.data.role}
            personId={personId} canEdit={canEdit} canEditProfile={!preview && canEdit}
            simulateEdits={preview?.mode === 'student' && !preview.editing}
            onAdmin={me.data.role === 'admin' && !preview ? () => {
                setAdminOpen(true);
                setTab('week');
            } : undefined}
            onExit={editingStudent ? stopPreview : !preview && me.data.role === 'student' ? () => {
                history.replaceState(null, '', location.pathname + location.search);
                setDashboard(true);
            } : undefined} />;
    }

    const tabs = preview?.mode === 'guest'
        ? GUEST_TABS
        : preview
            ? STUDENT_TABS
            : me.data.role === 'admin'
                ? ADMIN_TABS
                : me.data.personId !== null ? STUDENT_TABS : GUEST_TABS;

    const defaultTab = tabs === STUDENT_TABS ? 'home' : tabs === ADMIN_TABS ? 'week' : tabs[0].id;
    const active = tab && tabs.some((t) => t.id === tab) ? tab : defaultTab;
    const open = (id: number) => setOpenId(id);

    const go = (id: TabId) => {
        setOpenId(null);
        setTab(id);
    };

    let page;
    if (openId !== null) page = <StudentHomePage key={openId} id={openId} />;
    else if (active === 'week') page = <AdminHomePage onPreview={startPreview} onGuestPreview={startGuestPreview} />;
    else if (active === 'adminHistory') page = <HistoryPage />;
    else if (active === 'home') page = <StudentHome autoOpenWeeklyRecap={me.data.role === 'student' && !preview} />;
    else if (active === 'topics') page = <TopicsPage readOnly={preview !== null && !editingStudent} />;
    else {
        const admin = tabs === ADMIN_TABS;
        page = <ArenaPage viewer={me.data} onOpen={admin ? (id) => startPreview(id, true) : open}
            onEdit={admin ? (id) => startPreview(id, true, 'topics') : undefined} />;
    }

    return (
        <div class="arena-shell">
            {page}
            <TabBar tabs={tabs} active={openId !== null ? null : active} onChange={go}
                exit={editingStudent ? {
                    label: 'Вернуться в рейтинг',
                    onClick: stopPreview,
                } : !preview && isStaging && adminOpen ? {
                    label: 'Вернуться к заданиям',
                    onClick: () => setAdminOpen(false),
                } : undefined} />
        </div>
    );
}
