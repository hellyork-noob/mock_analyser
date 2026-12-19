import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { AppDialogsProvider } from '../components/AppDialogs';
import { useUI } from "./uiStore";
import { useWorkspaceData } from "./useWorkspaceData";
import Sidebar from "./Sidebar";
import GlassNavigation from "./GlassNavigation";
import { SelectedExamControl } from "./WorkspaceControls";
import { useAppearance } from "./appearanceStore";
import { appearanceColors, glassVariables } from "./appearance";
import { useMediaPreference, useResolvedTheme } from "./useResolvedTheme";
import { useLiquidGlassHover } from "./useLiquidGlassHover";
import FocusTimerController from "../features/study/FocusTimerController";
import FocusTimerIndicator from "../features/study/FocusTimerIndicator";
import QuickTaskDialog from "../features/study/QuickTaskDialog";
import TaskReminders from "../features/study/TaskReminders";
import { localDateKey } from "../features/study/studyMath";
const StudyPlannerPage = lazy(() => import("../features/study/StudyPlannerPage"));
const AnalyticsPage = lazy(() => import('../features/analytics/AnalyticsPage'));
const MockForm = lazy(() => import('../features/mocks/MockForm'));
const HistoryPage = lazy(() => import('../features/mocks/HistoryPage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));
const CountdownBoard = lazy(() => import('../features/countdown/CountdownBoard').then(module => ({ default: module.CountdownBoard })));
const PlaylistBoard = lazy(() => import('../features/playlists/PlaylistBoard').then(module => ({ default: module.PlaylistBoard })));
export default function App() {
    const { view, theme, compact, setView, exam, setExam, setSettingsSection, } = useUI();
    const { mocks, exams, playlists, customProfiles, tasks, sessions, reload, dbReady, dbError } = useWorkspaceData();
    const [studyDay, setStudyDay] = useState(localDateKey);
    const [quickTaskOpen, setQuickTaskOpen] = useState(false);
    useEffect(() => {
        function handleQuickTask(event: KeyboardEvent) {
            if (event.repeat || event.isComposing || event.defaultPrevented || !event.altKey || !event.shiftKey ||
                event.ctrlKey || event.metaKey || event.code !== 'KeyQ' || document.querySelector('.modal-layer, dialog[open]')) return;
            event.preventDefault();
            if (dbReady) setQuickTaskOpen(true);
        }
        window.addEventListener('keydown', handleQuickTask);
        return () => window.removeEventListener('keydown', handleQuickTask);
    }, [dbReady]);
    const availableExams = useMemo(() => [...new Set([
        ...customProfiles.map(profile => profile.key),
        ...mocks.map(mock => mock.exam).filter(Boolean),
    ])], [customProfiles, mocks]);
    useEffect(() => {
        if (!dbReady)
            return;
        if (!availableExams.includes(exam) && exam !== (availableExams[0] ?? ''))
            setExam(availableExams[0] ?? '');
    }, [availableExams, exam, setExam, dbReady]);
    const resolvedTheme = useResolvedTheme(theme);
    const preferences = useAppearance(state => state.preferences);
    const reducedMotion = useMediaPreference('(prefers-reduced-motion: reduce)') || preferences.reducedMotion;
    const reducedTransparency = useMediaPreference('(prefers-reduced-transparency: reduce)') || preferences.reducedTransparency;
    const colors = appearanceColors(preferences, resolvedTheme);
    const glass = preferences.glass[resolvedTheme];
    const appRef = useRef<HTMLDivElement>(null);
    useLiquidGlassHover(appRef, glass.material === 'liquid' && !reducedMotion && !reducedTransparency);
    const appearanceStyle = {
        ...glassVariables(glass),
        "--accent": colors.accent,
        "--on-accent": colors.onAccent,
        "--text": colors.text,
        "--accentbg": `${colors.accent}1c`,
        "--ui-focus": `${colors.accent}40`,
        "--study-week-extra": preferences.studyExtraColors[resolvedTheme],
    } as CSSProperties;
    const examControl = preferences.navigation === 'glass' ? <SelectedExamControl availableExams={availableExams}/> : undefined;
    return (<div ref={appRef} className={"app " + resolvedTheme + (compact && preferences.navigation === 'sidebar' ? " compact" : "")} data-navigation={preferences.navigation} data-glass-material={glass.material} data-glass-performance={glass.performance} data-density={preferences.density}
      data-reduced-motion={reducedMotion || undefined} data-reduced-transparency={reducedTransparency || undefined} style={appearanceStyle}>
      <AppDialogsProvider>
      {dbError && <div className="app-notice app-notice-error" role="alert">
        <CircleAlert size={18} aria-hidden="true"/>
        <span>Database could not be loaded: {dbError}. Check browser storage and your backup before adding records.</span>
      </div>}
      {!dbReady && !dbError && <div className="app-notice" role="status">
        <LoaderCircle className="app-loading-icon" size={17} aria-hidden="true"/> Loading saved records…
      </div>}
      <FocusTimerController onSaved={reload}/>
      <FocusTimerIndicator theme={resolvedTheme} accent={colors.accent} onAccent={colors.onAccent} glass={glass} reducedTransparency={reducedTransparency}/>
      {preferences.navigation === 'glass'
        ? <GlassNavigation quickTaskEnabled={dbReady} onQuickTask={() => setQuickTaskOpen(true)}/>
        : <Sidebar availableExams={availableExams} quickTaskEnabled={dbReady} onQuickTask={() => setQuickTaskOpen(true)}/>}
      {quickTaskOpen && <QuickTaskDialog day={view === 'Study Planner' ? studyDay : localDateKey()}
        onClose={() => setQuickTaskOpen(false)} onSaved={() => { setQuickTaskOpen(false); reload(); }}/>}
      <TaskReminders tasks={tasks} onChange={reload} onOpen={day => { setStudyDay(day); setView('Study Planner'); }}/>
      <main aria-label={view} className={view === "Study Planner" ? "study-workspace" : undefined}>
        <section className="content">
    <Suspense fallback={<div className="panel app-page-loader" role="status"><LoaderCircle className="app-loading-icon" size={17} aria-hidden="true"/> Loading page…</div>}>
          {view === "Analytics" &&
            (exam ? (<AnalyticsPage mocks={mocks} exam={exam} profile={customProfiles.find((p) => p.key === exam)}
              examControl={examControl}
              onAdd={() => setView("Add Mock")}/>) : (<div className="panel p5-empty-start">
                <h3>No exams configured</h3>
                <p>
                  Create your first exam and tier in Settings to begin analyzing
                  mocks.
                </p>
                <button className="primary" onClick={() => { setSettingsSection("exams"); setView("Settings"); }}>
                  Create an exam
                </button>
              </div>))}
          {view === "Add Mock" &&
            (exam && customProfiles.some(profile => profile.key === exam) ? (<>
                <MockForm key={exam} exam={exam} custom={customProfiles.find((p) => p.key === exam)}
                  examControl={examControl} onSave={reload} onDone={() => setView("Mock History")}/>
              </>) : (<div className="panel p5-empty-start">
                <h3>Create an exam first</h3>
                <p>
                  Configure sections, questions, marking and duration in
                  Settings.
                </p>
                {examControl}
                <button className="primary" onClick={() => setView("Settings")}>
                  Create an exam
                </button>
              </div>))}{" "}
          {view === "Mock History" && (<HistoryPage mocks={mocks} exam={exam} customProfiles={customProfiles} examControl={examControl} reload={reload}/>)}
          {view === "Exam Countdown" && (<CountdownBoard exams={exams} onChange={reload}/>)}{" "}
          {view === "Study Playlist" && (<PlaylistBoard playlists={playlists} onChange={reload}/>)}
          {view === "Study Planner" && <StudyPlannerPage day={studyDay} onDayChange={setStudyDay} tasks={tasks} sessions={sessions} onChange={reload}/>}
          {view === "Settings" && (<SettingsPage mocks={mocks} customProfiles={customProfiles} reload={reload}/>)}
    </Suspense>
        </section>
      </main>
      </AppDialogsProvider>
    </div>);
}
