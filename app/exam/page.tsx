'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  EyeOff,
  HelpCircle,
  Loader2,
  PlayCircle,
  RotateCcw,
  RotateCw,
  Save,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import GradingReport from '@/components/GradingReport';
import StudentHeader from '@/components/StudentHeader';
import StepGuideShowcase from '@/components/guide/StepGuideShowcase';
import SimulatorRenderer from '@/components/simulators/SimulatorRenderer';
import {
  clearPortalToken,
  getCachedPortalUser,
  getPortalToken,
  portalFetch,
  setCachedPortalUser,
} from '@/lib/api';
import { deepClone } from '@/lib/clone';
import {
  TYPE_LABELS,
  type CheckpointResult,
  type ClientQuestion,
  type PortalUser,
  type SimulatorState,
  type StepCheckResultItem,
} from '@/lib/types';

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ResultItem {
  questionId: string;
  title: string;
  type: ClientQuestion['type'];
  autoScore: number;
  finalScore: number;
  maxScore: number;
  checkpointResults: CheckpointResult[];
  studentAnswer?: SimulatorState | null;
  referenceAnswer?: SimulatorState;
  analysis?: string[];
  commonMistakes?: string[];
}

function ExamContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const examIdParam = searchParams.get('examId');
  const modeParam = searchParams.get('mode');
  const subIdParam = searchParams.get('submissionId');
  const questionIdParam = searchParams.get('questionId');
  const isPracticeMode = modeParam === 'practice';

  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [examInfo, setExamInfo] = useState<{
    id: string;
    title: string;
    description?: string;
    duration?: number;
    endTime?: string;
    antiCheatSwitch: boolean;
    showScoreImmediately: boolean;
    showAnswerPolicy: 'immediate' | 'after_end' | 'never';
    allowPracticeRedo?: boolean;
    allowStepHints?: boolean;
    answerVisible?: boolean;
  } | null>(null);
  const [canPracticeRedo, setCanPracticeRedo] = useState(true);

  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, SimulatorState>>({});
  const [touchedIds, setTouchedIds] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [switchCount, setSwitchCount] = useState(0);
  const [switchWarning, setSwitchWarning] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');

  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetEpochByQ, setResetEpochByQ] = useState<Record<string, number>>({});
  const [resetToast, setResetToast] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Per-step checking & beginner guidance state
  const [activeStepByQ, setActiveStepByQ] = useState<Record<string, number>>({});
  const [stepCheckByQ, setStepCheckByQ] = useState<
    Record<string, Record<number, StepCheckResultItem>>
  >({});
  const [triggeredStepsByQ, setTriggeredStepsByQ] = useState<
    Record<string, Record<number, boolean>>
  >({});
  const [checkingStep, setCheckingStep] = useState(false);
  const [demoModalData, setDemoModalData] = useState<{
    topic: string;
    questionType?: ClientQuestion['type'];
    stepIndex: number;
    questionTitle: string;
    instruction: string;
    concreteSteps?: string[];
    pitfallTip?: string;
  } | null>(null);

  const [resultView, setResultView] = useState<{
    isPracticeResult?: boolean;
    scoreVisible: boolean;
    answerVisible: boolean;
    totalScore: number | null;
    maxScore: number;
    isLate: boolean;
    teacherComment?: string;
    results: ResultItem[];
    attempts?: Array<{
      id: string;
      attemptNo: number;
      finalScore: number | null;
      maxScore: number;
      submittedAt: string;
    }>;
  } | null>(null);

  const answersRef = useRef(answers);
  const elapsedRef = useRef(elapsedSeconds);
  const switchRef = useRef(switchCount);
  const submittedOnceRef = useRef(false);
  const stepCheckDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);
  useEffect(() => {
    switchRef.current = switchCount;
  }, [switchCount]);

  useEffect(() => {
    return () => {
      if (stepCheckDebounceRef.current) {
        clearTimeout(stepCheckDebounceRef.current);
      }
      if (resetToastTimerRef.current) {
        clearTimeout(resetToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!getPortalToken()) {
      router.replace('/login');
      return;
    }
    if (!examIdParam) {
      router.replace('/');
      return;
    }

    let cancelled = false;
    submittedOnceRef.current = false;

    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError('');
      setResultView(null);
      setActiveIdx(0);
      setStepCheckByQ({});
      setTriggeredStepsByQ({});
      setActiveStepByQ({});
      setSwitchCount(0);
      setSwitchWarning('');
      const cached = getCachedPortalUser();
      if (cached?.role === 'student') {
        setUser((prev) => prev ?? cached);
      }

      try {
        const mePromise = portalFetch<{ user: PortalUser }>('/api/auth/me');

        if (modeParam === 'result') {
          const qs = subIdParam ? `?submissionId=${subIdParam}` : '';
          const [me, res] = await Promise.all([
            mePromise,
            portalFetch<{
              exam: {
                id: string;
                title: string;
                endTime: string;
                showScoreImmediately: boolean;
                showAnswerPolicy: 'immediate' | 'after_end' | 'never';
                allowPracticeRedo?: boolean;
                allowStepHints?: boolean;
              };
              canPracticeRedo?: boolean;
              scoreVisible: boolean;
              answerVisible: boolean;
              submission: {
                finalScore: number | null;
                maxScore: number;
                isLate: boolean;
                teacherComment: string;
              };
              results: ResultItem[];
              attempts: Array<{
                id: string;
                attemptNo: number;
                finalScore: number | null;
                maxScore: number;
                submittedAt: string;
              }>;
            }>(`/api/exams/${examIdParam}/result${qs}`),
          ]);
          if (cancelled) return;
          if (me.user.role === 'teacher') {
            setCachedPortalUser(me.user);
            router.replace('/teacher');
            return;
          }
          setCachedPortalUser(me.user);
          setUser(me.user);
          setExamInfo({
            ...res.exam,
            antiCheatSwitch: false,
          });
          setCanPracticeRedo(
            res.canPracticeRedo ?? res.exam.allowPracticeRedo ?? true
          );
          setResultView({
            isPracticeResult: false,
            scoreVisible: res.scoreVisible,
            answerVisible: res.answerVisible,
            totalScore: res.submission.finalScore,
            maxScore: res.submission.maxScore,
            isLate: res.submission.isLate,
            teacherComment: res.submission.teacherComment,
            results: res.results,
            attempts: res.attempts,
          });
        } else if (modeParam === 'practice') {
          const [me, started] = await Promise.all([
            mePromise,
            portalFetch<{
              exam: {
                id: string;
                title: string;
                description: string;
                duration: number;
                endTime: string;
                antiCheatSwitch: boolean;
                showScoreImmediately: boolean;
                showAnswerPolicy: 'immediate' | 'after_end' | 'never';
                allowPracticeRedo?: boolean;
                allowStepHints?: boolean;
                answerVisible?: boolean;
              };
              questions: ClientQuestion[];
              answers: Record<string, SimulatorState>;
            }>(`/api/exams/${examIdParam}/practice-start`, {
              method: 'POST',
              body: JSON.stringify(
                questionIdParam ? { questionId: questionIdParam } : {}
              ),
            }),
          ]);
          if (cancelled) return;
          if (me.user.role === 'teacher') {
            setCachedPortalUser(me.user);
            router.replace('/teacher');
            return;
          }
          setCachedPortalUser(me.user);
          setUser(me.user);
          setExamInfo(started.exam);
          setCanPracticeRedo(true);
          setQuestions(started.questions);
          const initAns: Record<string, SimulatorState> = {};
          for (const q of started.questions) {
            initAns[q.id] = deepClone(q.materials.initialState);
          }
          setAnswers(initAns);
          setTouchedIds({});
          setElapsedSeconds(0);
          setSwitchCount(0);
          setRemaining(0);
        } else {
          const [me, started] = await Promise.all([
            mePromise,
            portalFetch<{
              exam: {
                id: string;
                title: string;
                description: string;
                duration: number;
                endTime: string;
                antiCheatSwitch: boolean;
                showScoreImmediately: boolean;
                showAnswerPolicy: 'immediate' | 'after_end' | 'never';
                allowPracticeRedo?: boolean;
                allowStepHints?: boolean;
              };
              questions: ClientQuestion[];
              answers: Record<string, SimulatorState>;
              durationSeconds: number;
              switchCount: number;
              remainingSeconds: number;
            }>(`/api/exams/${examIdParam}/start`, { method: 'POST' }),
          ]);

          if (cancelled) return;
          if (me.user.role === 'teacher') {
            setCachedPortalUser(me.user);
            router.replace('/teacher');
            return;
          }
          setCachedPortalUser(me.user);
          setUser(me.user);
          setExamInfo(started.exam);
          setCanPracticeRedo(started.exam.allowPracticeRedo ?? true);
          setQuestions(started.questions);
          const initAns: Record<string, SimulatorState> = {};
          const touched: Record<string, boolean> = {};
          for (const q of started.questions) {
            const restored = started.answers?.[q.id];
            initAns[q.id] = deepClone(restored || q.materials.initialState);
            if (
              restored &&
              JSON.stringify(restored) !==
                JSON.stringify(q.materials.initialState)
            ) {
              touched[q.id] = true;
            }
          }
          setAnswers(initAns);
          setTouchedIds(touched);
          setElapsedSeconds(started.durationSeconds || 0);
          setSwitchCount(started.switchCount || 0);
          setRemaining(started.remainingSeconds);
        }
      } catch (e) {
        if (!cancelled) {
          if (!getPortalToken()) {
            router.replace('/login');
            return;
          }
          setError(e instanceof Error ? e.message : '加载模拟考试失败');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [examIdParam, modeParam, subIdParam, questionIdParam, router]);

  const saveDraft = useCallback(
    async (silent = true, withToast = false) => {
      if (!examInfo || resultView || submittedOnceRef.current || isPracticeMode) {
        return;
      }
      if (!silent) setSavingDraft(true);
      try {
        await portalFetch(`/api/exams/${examInfo.id}/draft`, {
          method: 'PUT',
          body: JSON.stringify({
            answers: answersRef.current,
            durationSeconds: elapsedRef.current,
            switchCount: switchRef.current,
          }),
        });
        if (!silent) {
          setDraftMsg('已保存草稿');
          setTimeout(() => setDraftMsg(''), 2000);
          if (withToast) {
            if (resetToastTimerRef.current) {
              clearTimeout(resetToastTimerRef.current);
            }
            setResetToast('已手动暂存当前作答草稿');
            resetToastTimerRef.current = setTimeout(() => {
              setResetToast('');
              resetToastTimerRef.current = null;
            }, 2500);
          }
        }
      } catch {
        // silent autosave
      } finally {
        if (!silent) setSavingDraft(false);
      }
    },
    [examInfo, resultView, isPracticeMode]
  );

  const checkQuestionSteps = useCallback(
    async (
      questionId: string,
      answerSnapshot: SimulatorState,
      options?: {
        revealStepIndexes?: number[];
        advanceFromStep?: number;
        totalSteps?: number;
        silent?: boolean;
      }
    ) => {
      if (
        !examInfo ||
        examInfo.allowStepHints === false ||
        resultView ||
        submittedOnceRef.current
      ) {
        return;
      }
      if (!options?.silent) setCheckingStep(true);
      try {
        const res = await portalFetch<{
          questionId: string;
          steps: StepCheckResultItem[];
          passedCount: number;
          totalSteps: number;
        }>(`/api/exams/${examInfo.id}/check-step`, {
          method: 'POST',
          body: JSON.stringify({
            questionId,
            answer: answerSnapshot,
            practiceMode: isPracticeMode || undefined,
          }),
        });

        const byStep: Record<number, StepCheckResultItem> = {};
        let highestPassed = 0;
        for (const item of res.steps) {
          byStep[item.stepIndex] = item;
          if (item.passed && item.stepIndex > highestPassed) {
            highestPassed = item.stepIndex;
          }
        }

        setStepCheckByQ((prev) => ({
          ...prev,
          [questionId]: byStep,
        }));

        // Reveal explicitly checked steps AND any prior unpassed steps if student already progressed to a later step
        setTriggeredStepsByQ((prev) => {
          const prevForQ = prev[questionId] || {};
          const nextForQ = { ...prevForQ };
          if (options?.revealStepIndexes) {
            for (const idx of options.revealStepIndexes) {
              nextForQ[idx] = true;
            }
          }
          for (const item of res.steps) {
            if (!item.passed && item.stepIndex < highestPassed) {
              nextForQ[item.stepIndex] = true;
            }
          }
          return {
            ...prev,
            [questionId]: nextForQ,
          };
        });

        if (
          typeof options?.advanceFromStep === 'number' &&
          byStep[options.advanceFromStep]?.passed
        ) {
          const maxStep = options.totalSteps || res.totalSteps;
          if (options.advanceFromStep < maxStep) {
            setActiveStepByQ((prev) => ({
              ...prev,
              [questionId]: options.advanceFromStep! + 1,
            }));
          }
        }
      } catch {
        // Do not interrupt exam flow on transient step check errors
      } finally {
        if (!options?.silent) setCheckingStep(false);
      }
    },
    [examInfo, resultView, isPracticeMode]
  );

  const handleSubmitExam = useCallback(async () => {
    if (!examInfo || submittedOnceRef.current) return;
    submittedOnceRef.current = true;
    setConfirmSubmitOpen(false);
    setSubmitting(true);
    setError('');
    try {
      if (isPracticeMode) {
        const res = await portalFetch<{
          answerVisible: boolean;
          totalScore: number;
          maxScore: number;
          results: ResultItem[];
        }>(`/api/exams/${examInfo.id}/practice-submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: answersRef.current,
            durationSeconds: elapsedRef.current,
            questionId: questionIdParam || undefined,
          }),
        });
        setResultView({
          isPracticeResult: true,
          scoreVisible: true,
          answerVisible: res.answerVisible,
          totalScore: res.totalScore,
          maxScore: res.maxScore,
          isLate: false,
          results: res.results,
        });
      } else {
        const res = await portalFetch<{
          showScoreImmediately: boolean;
          allowPracticeRedo?: boolean;
          answerVisible: boolean;
          totalScore: number | null;
          maxScore: number;
          isLate: boolean;
          results: ResultItem[];
        }>(`/api/exams/${examInfo.id}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: answersRef.current,
            durationSeconds: elapsedRef.current,
            switchCount: switchRef.current,
          }),
        });
        setCanPracticeRedo(
          res.allowPracticeRedo ?? examInfo.allowPracticeRedo ?? true
        );
        setResultView({
          isPracticeResult: false,
          scoreVisible: res.showScoreImmediately,
          answerVisible: res.answerVisible,
          totalScore: res.totalScore,
          maxScore: res.maxScore,
          isLate: res.isLate,
          results: res.results,
        });
      }
    } catch (e) {
      submittedOnceRef.current = false;
      setError(e instanceof Error ? e.message : '交卷失败，请重试');
    } finally {
      setSubmitting(false);
    }
  }, [examInfo, isPracticeMode, questionIdParam]);

  const handleRestartPractice = () => {
    if (!isPracticeMode || questions.length === 0) return;
    submittedOnceRef.current = false;
    const initAns: Record<string, SimulatorState> = {};
    for (const q of questions) {
      initAns[q.id] = deepClone(q.materials.initialState);
    }
    setAnswers(initAns);
    setTouchedIds({});
    setStepCheckByQ({});
    setTriggeredStepsByQ({});
    setActiveStepByQ({});
    setResetEpochByQ({});
    setResetToast('');
    setElapsedSeconds(0);
    setActiveIdx(0);
    setResultView(null);
    setError('');
  };

  const showResetToast = useCallback((message: string) => {
    if (resetToastTimerRef.current) {
      clearTimeout(resetToastTimerRef.current);
    }
    setResetToast(message);
    resetToastTimerRef.current = setTimeout(() => {
      setResetToast('');
      resetToastTimerRef.current = null;
    }, 3500);
  }, []);

  // Countdown + elapsed timer with auto-submit on timeout (practice mode counts elapsed up only)
  useEffect(() => {
    if (!examInfo || resultView || questions.length === 0) return;
    const timer = setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      if (!isPracticeMode) {
        setRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            void handleSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [examInfo, resultView, questions.length, isPracticeMode, handleSubmitExam]);

  // Auto-save draft every 10 seconds (formal exam only)
  useEffect(() => {
    if (!examInfo || resultView || questions.length === 0 || isPracticeMode) {
      return;
    }
    const timer = setInterval(() => {
      void saveDraft(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [examInfo, resultView, questions.length, isPracticeMode, saveDraft]);

  // 关闭/刷新页面前的兜底草稿保存（keepalive 保证请求不被页面卸载中断）
  useEffect(() => {
    if (!examInfo || resultView || questions.length === 0 || isPracticeMode) {
      return;
    }
    const onHide = () => {
      try {
        const token = getPortalToken();
        void fetch(`/api/exams/${examInfo.id}/draft`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            answers: answersRef.current,
            durationSeconds: elapsedRef.current,
            switchCount: switchRef.current,
          }),
          keepalive: true,
        });
      } catch {
        // 卸载阶段无法上报时忽略，定时草稿已兜底
      }
    };
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, [examInfo, resultView, questions.length, isPracticeMode]);

  const handleSelectQuestion = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= questions.length || targetIdx === activeIdx) {
        return;
      }
      if (!isPracticeMode) void saveDraft(true);
      setActiveIdx(targetIdx);
    },
    [questions.length, activeIdx, isPracticeMode, saveDraft]
  );

  // Global keyboard shortcuts for exam efficiency:
  // - Esc: close active modal
  // - Ctrl/Cmd + S: manual draft save (prevents browser Save dialog)
  // - Ctrl/Cmd + Arrow keys: switch between questions
  const hasDemoModal = Boolean(demoModalData);
  const hasResultView = Boolean(resultView);
  const questionCount = questions.length;
  useEffect(() => {
    if (loading || hasResultView || questionCount === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;

      if (e.key === 'Escape') {
        if (hasDemoModal) {
          e.preventDefault();
          setDemoModalData(null);
        } else if (resetConfirmOpen) {
          e.preventDefault();
          setResetConfirmOpen(false);
        } else if (confirmSubmitOpen) {
          e.preventDefault();
          setConfirmSubmitOpen(false);
        }
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;

      const lowerKey = e.key.toLowerCase();
      if (!e.shiftKey && lowerKey === 's') {
        e.preventDefault();
        if (!isPracticeMode && !savingDraft && !submittedOnceRef.current) {
          void saveDraft(false, true);
        }
        return;
      }

      if (hasDemoModal || resetConfirmOpen || confirmSubmitOpen) return;

      if (!e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        e.preventDefault();
        if (activeIdx > 0) {
          handleSelectQuestion(activeIdx - 1);
        }
      } else if (
        !e.shiftKey &&
        (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      ) {
        e.preventDefault();
        if (activeIdx < questionCount - 1) {
          handleSelectQuestion(activeIdx + 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    loading,
    hasResultView,
    questionCount,
    hasDemoModal,
    resetConfirmOpen,
    confirmSubmitOpen,
    isPracticeMode,
    savingDraft,
    activeIdx,
    saveDraft,
    handleSelectQuestion,
  ]);

  // Anti-tab-switch warning (formal exam only)
  useEffect(() => {
    if (
      !examInfo?.antiCheatSwitch ||
      resultView ||
      questions.length === 0 ||
      isPracticeMode
    ) {
      return;
    }
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        setSwitchCount((prev) => {
          const next = prev + 1;
          setSwitchWarning(
            `系统检测到您离开了考试界面（累计切屏 ${next} 次），请专注作答！`
          );
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [
    examInfo?.antiCheatSwitch,
    resultView,
    questions.length,
    isPracticeMode,
  ]);

  if (error && !examInfo) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {user && <StudentHeader user={user} />}
        <main className="flex-1 flex flex-col items-center justify-center p-6 space-y-4">
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 max-w-md text-center">
            {error}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium"
            >
              返回模拟考试列表
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => {
                  clearPortalToken();
                  router.replace('/login');
                }}
                className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm font-medium"
              >
                重新登录
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 gap-3">
        <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
        <p className="text-sm text-slate-600">正在加载模拟试卷...</p>
      </div>
    );
  }

  // Submitted / Result View
  if (resultView && examInfo) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <StudentHeader user={user} />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">
                {resultView.isPracticeResult
                  ? '原题重做练习自检报告 · 不计入教师正式成绩'
                  : `模拟考试交卷回执${resultView.isLate ? ' · 迟交记录' : ''}`}
              </div>
              <h1 className="text-xl font-bold text-slate-900 mt-1">
                {examInfo.title}
              </h1>
              {resultView.teacherComment && (
                <p className="mt-2 text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
                  教师评语：{resultView.teacherComment}
                </p>
              )}
            </div>

            {resultView.scoreVisible && resultView.totalScore !== null ? (
              <div className="text-right tabular-nums">
                <div className="text-xs text-slate-500">
                  {resultView.isPracticeResult ? '本次练习得分' : '本场得分'}
                </div>
                <div className="text-3xl font-bold text-teal-700">
                  {resultView.totalScore}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    / {resultView.maxScore} 分
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl">
                <EyeOff className="w-4 h-4 text-slate-500" />
                <span>试卷已提交，教师暂未开放成绩查看</span>
              </div>
            )}
          </div>

          {!resultView.isPracticeResult &&
            resultView.attempts &&
            resultView.attempts.length > 1 && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">历次作答记录：</span>
                {resultView.attempts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      router.replace(
                        `/exam?examId=${examInfo.id}&mode=result&submissionId=${a.id}`
                      )
                    }
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 tabular-nums"
                  >
                    第 {a.attemptNo} 次
                    {a.finalScore !== null ? ` (${a.finalScore}分)` : ''}
                  </button>
                ))}
              </div>
            )}

          {resultView.scoreVisible ? (
            <div className="space-y-4">
              {!resultView.answerVisible && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  教师设置为「
                  {examInfo.showAnswerPolicy === 'after_end'
                    ? '考试结束后公布答案与解析'
                    : '不公开参考答案'}
                  」，当前仅展示得分点明细。
                </div>
              )}

              {resultView.results.map((r, idx) => (
                <div
                  key={r.questionId}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        第 {idx + 1} 题 · {TYPE_LABELS[r.type]}
                      </div>
                      <h2 className="text-base font-bold text-slate-900">
                        {r.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-lg font-bold text-sky-700 tabular-nums">
                        {r.finalScore} / {r.maxScore} 分
                      </div>
                      {canPracticeRedo && (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/exam?examId=${examInfo.id}&mode=practice&questionId=${r.questionId}`
                            )
                          }
                          className="h-8 px-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>重做此题</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {resultView.answerVisible &&
                  r.referenceAnswer &&
                  r.studentAnswer ? (
                    <GradingReport
                      type={r.type}
                      studentAnswer={r.studentAnswer}
                      result={{
                        submissionId: '',
                        autoScore: r.autoScore,
                        hintPenalty: 0,
                        hintsUsedCount: 0,
                        finalScore: r.finalScore,
                        maxScore: r.maxScore,
                        checkpointResults: r.checkpointResults,
                        gradedByAi: false,
                        answerVisible: true,
                        referenceAnswer: r.referenceAnswer,
                        analysis: r.analysis || [],
                        commonMistakes: r.commonMistakes || [],
                      }}
                    />
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {r.checkpointResults.map((cp) => (
                        <div
                          key={cp.checkpointId}
                          className="py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            {cp.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                            )}
                            <span className="text-slate-800">
                              {cp.description}
                            </span>
                            <span className="text-slate-500">
                              — {cp.feedback}
                            </span>
                          </div>
                          <span className="font-semibold tabular-nums">
                            {cp.earnedScore}/{cp.maxScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {resultView.isPracticeResult ? (
              <>
                <button
                  type="button"
                  onClick={handleRestartPractice}
                  className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 inline-flex items-center gap-1.5"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>再练一次</span>
                </button>
                {questionIdParam && (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/exam?examId=${examInfo.id}&mode=practice`)
                    }
                    className="px-5 py-2.5 bg-sky-600 text-white rounded-xl text-sm font-medium hover:bg-sky-700"
                  >
                    重做整卷原题
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/exam?examId=${examInfo.id}&mode=result`)
                  }
                  className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50"
                >
                  查看正式考卷
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50"
                >
                  返回模拟考试列表
                </button>
              </>
            ) : (
              <>
                {canPracticeRedo && (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/exam?examId=${examInfo.id}&mode=practice`)
                    }
                    className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 inline-flex items-center gap-1.5"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>重做原题</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="px-5 py-2.5 bg-sky-600 text-white rounded-xl text-sm font-medium hover:bg-sky-700"
                >
                  返回模拟考试列表
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/profile')}
                  className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50"
                >
                  前往个人中心
                </button>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  const currentQ = questions[activeIdx];
  const currentState = currentQ ? answers[currentQ.id] : null;
  const untouchedCount = questions.filter((q) => !touchedIds[q.id]).length;

  const stepHintsEnabled = examInfo?.allowStepHints !== false;

  const sortedSteps = currentQ
    ? [...currentQ.steps].sort((a, b) => a.index - b.index)
    : [];
  const firstStepIndex = sortedSteps[0]?.index ?? 1;
  const lastStepIndex =
    sortedSteps[sortedSteps.length - 1]?.index ?? sortedSteps.length;
  const activeStep = currentQ
    ? (activeStepByQ[currentQ.id] ?? firstStepIndex)
    : 1;
  const stepResults =
    stepHintsEnabled && currentQ ? stepCheckByQ[currentQ.id] || {} : {};
  const triggeredSteps =
    stepHintsEnabled && currentQ ? triggeredStepsByQ[currentQ.id] || {} : {};
  const passedStepCount = stepHintsEnabled
    ? sortedSteps.filter((s) => stepResults[s.index]?.passed).length
    : 0;

  const handleSelectStep = (targetStepIndex: number) => {
    if (!currentQ || !currentState) return;
    const prevStepIndex = activeStep;
    setActiveStepByQ((prev) => ({
      ...prev,
      [currentQ.id]: targetStepIndex,
    }));
    if (stepHintsEnabled && targetStepIndex > prevStepIndex) {
      void checkQuestionSteps(currentQ.id, currentState, {
        revealStepIndexes: [prevStepIndex],
        silent: false,
      });
    }
  };

  const handleSimulatorChange = (next: SimulatorState) => {
    if (!currentQ) return;
    const qIdSnapshot = currentQ.id;
    setAnswers((prev) => ({ ...prev, [qIdSnapshot]: next }));
    setTouchedIds((prev) => ({ ...prev, [qIdSnapshot]: true }));
    if (stepCheckDebounceRef.current) {
      clearTimeout(stepCheckDebounceRef.current);
      stepCheckDebounceRef.current = null;
    }
    if (!stepHintsEnabled) return;
    stepCheckDebounceRef.current = setTimeout(() => {
      void checkQuestionSteps(qIdSnapshot, next, {
        silent: true,
      });
    }, 750);
  };

  // 重置本题：先清理异步检查、错误信息与残留状态，再重建干净初始状态并清空历史堆栈
  const handleResetCurrentQuestion = () => {
    if (!currentQ) return;
    // 1. 重置前置清理：中止未执行的防抖检查并清除错误提示
    if (stepCheckDebounceRef.current) {
      clearTimeout(stepCheckDebounceRef.current);
      stepCheckDebounceRef.current = null;
    }
    setCheckingStep(false);
    setError('');

    const qIdSnapshot = currentQ.id;
    const questionNo = activeIdx + 1;
    const initial = currentQ.materials?.initialState;

    // 2. 校验并深拷贝初始题目状态，防止残留异常对象或浏览器兼容问题
    if (!initial || typeof initial !== 'object') {
      setResetConfirmOpen(false);
      setError('当前题目初始素材异常，无法执行重置，请刷新页面后重试。');
      return;
    }

    let freshInitialState: SimulatorState;
    try {
      freshInitialState = deepClone(initial);
    } catch {
      setResetConfirmOpen(false);
      setError('重置题目状态失败，请刷新页面后重试。');
      return;
    }

    // 3. 正式恢复初始答案并递增重置版本号（触发历史堆栈清空 + 模拟器重新挂载）
    setAnswers((prev) => ({
      ...prev,
      [qIdSnapshot]: freshInitialState,
    }));
    setResetEpochByQ((prev) => ({
      ...prev,
      [qIdSnapshot]: (prev[qIdSnapshot] || 0) + 1,
    }));
    setTouchedIds((prev) => ({
      ...prev,
      [qIdSnapshot]: false,
    }));
    setStepCheckByQ((prev) => {
      const next = { ...prev };
      delete next[qIdSnapshot];
      return next;
    });
    setTriggeredStepsByQ((prev) => {
      const next = { ...prev };
      delete next[qIdSnapshot];
      return next;
    });
    setActiveStepByQ((prev) => ({
      ...prev,
      [qIdSnapshot]: firstStepIndex,
    }));
    setResetConfirmOpen(false);

    // 4. 即时 UI 反馈：提示当前题目已成功重置
    showResetToast(`第 ${questionNo} 题已重置成功，已恢复初始题目内容`);
  };

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      {/* Exam Top Bar */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto min-w-0">
          <button
            type="button"
            onClick={() => {
              if (!isPracticeMode) void saveDraft(true);
              router.push(
                isPracticeMode && examInfo
                  ? `/exam?examId=${examInfo.id}&mode=result`
                  : '/'
              );
            }}
            className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isPracticeMode ? '返回' : '暂离'}</span>
          </button>

          {isPracticeMode && (
            <span className="h-8 px-2.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium inline-flex items-center whitespace-nowrap shrink-0">
              原题重做 · 不计入正式成绩
            </span>
          )}

          {questions.map((q, idx) => {
            const touched = Boolean(touchedIds[q.id]);
            const isCurrent = activeIdx === idx;
            return (
              <button
                key={q.id}
                type="button"
                title={`切换到第 ${idx + 1} 题 (Ctrl + ← / →)`}
                onClick={() => handleSelectQuestion(idx)}
                className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                  isCurrent
                    ? 'bg-sky-600 text-white'
                    : touched
                      ? 'bg-teal-50 text-teal-800 border border-teal-200'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>
                  第 {idx + 1} 题 · {TYPE_LABELS[q.type].split(' ')[0]}
                </span>
                <span className="text-[10px] opacity-80">
                  {touched ? '已作答' : '未操作'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {draftMsg && !isPracticeMode && (
            <span className="text-xs text-teal-700 hidden sm:inline">
              {draftMsg}
            </span>
          )}
          {!isPracticeMode && (
            <button
              type="button"
              title="手动暂存草稿 (Ctrl + S)"
              disabled={savingDraft}
              onClick={() => void saveDraft(false, true)}
              className="h-8 px-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium hidden sm:flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              <span>暂存</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="h-8 px-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置本题</span>
          </button>

          {isPracticeMode ? (
            <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg tabular-nums bg-slate-100 text-slate-700">
              <Clock className="w-3.5 h-3.5 text-teal-700" />
              <span>练习用时 {formatCountdown(elapsedSeconds)}</span>
            </div>
          ) : (
            <div
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg tabular-nums ${
                remaining < 300
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>剩余 {formatCountdown(remaining)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            disabled={submitting}
            className="h-9 px-4 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>
              {submitting
                ? '正在判分...'
                : isPracticeMode
                  ? '提交自检判分'
                  : '统一交卷'}
            </span>
          </button>
        </div>
      </header>

      {switchWarning && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{switchWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setSwitchWarning('')}
            className="text-amber-700 hover:underline shrink-0"
          >
            知道了
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {currentQ && currentState && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            <aside className="w-full lg:w-[400px] bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto p-4 space-y-4 shrink-0">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="text-xs text-sky-700 font-medium">
                  {TYPE_LABELS[currentQ.type]} · 本题 {currentQ.totalScore} 分
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {currentQ.title}
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {currentQ.scenario}
                </p>
                <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                  素材说明：{currentQ.materials.description}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">
                      {stepHintsEnabled ? '分步任务与实时检查' : '分步任务要求'}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {stepHintsEnabled
                        ? '做完一步点「完成并检查」，做错会在对应步骤给出教程与演示'
                        : '本场考试未开启步骤提示，请按以下要求在右侧独立完成操作并交卷'}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-teal-700 tabular-nums shrink-0">
                    {stepHintsEnabled
                      ? `已完成 ${passedStepCount}/${sortedSteps.length}`
                      : `共 ${sortedSteps.length} 步`}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {sortedSteps.map((s) => {
                    const isCurrent = activeStep === s.index;
                    const res = stepHintsEnabled ? stepResults[s.index] : undefined;
                    const isPassed = stepHintsEnabled && Boolean(res?.passed);
                    const shouldShowError =
                      stepHintsEnabled &&
                      Boolean(res && !res.passed) &&
                      (Boolean(triggeredSteps[s.index]) || activeStep > s.index);

                    const guideQuery = res?.demoTopic
                      ? `/guide?topic=${encodeURIComponent(
                          res.demoTopic
                        )}&type=${encodeURIComponent(
                          currentQ.type
                        )}&step=${s.index}&title=${encodeURIComponent(
                          currentQ.title
                        )}&instruction=${encodeURIComponent(s.instruction)}`
                      : '/guide';

                    return (
                      <div
                        key={s.index}
                        className={`rounded-xl border transition-colors text-xs ${
                          isPassed
                            ? 'border-teal-200 bg-teal-50/40'
                            : shouldShowError
                              ? 'border-amber-300 bg-amber-50/50'
                              : isCurrent
                                ? 'border-sky-300 bg-sky-50/50'
                                : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectStep(s.index)}
                          className="w-full text-left p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold">
                              {isPassed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                              ) : shouldShowError ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              ) : (
                                <span
                                  className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center tabular-nums ${
                                    isCurrent
                                      ? 'bg-sky-600 text-white'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {s.index}
                                </span>
                              )}
                              <span
                                className={
                                  isPassed
                                    ? 'text-teal-800'
                                    : shouldShowError
                                      ? 'text-amber-900'
                                      : 'text-sky-800'
                                }
                              >
                                第 {s.index} 步
                              </span>
                              <span className="text-[11px] font-medium">
                                {isPassed
                                  ? '· 已通过'
                                  : shouldShowError
                                    ? '· 上一步检查需修正'
                                    : isCurrent
                                      ? stepHintsEnabled
                                        ? '· 当前操作中'
                                        : '· 当前步骤'
                                      : ''}
                              </span>
                            </div>
                            <span className="tabular-nums text-slate-500 shrink-0">
                              {s.score} 分
                            </span>
                          </div>

                          <p className="text-slate-800 leading-relaxed">
                            {s.instruction}
                          </p>
                        </button>

                        {/* Action bar on active step (only rendered when stepHintsEnabled is true) */}
                        {stepHintsEnabled && isCurrent && !isPassed && (
                          <div className="px-2.5 pb-2.5 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={checkingStep}
                              onClick={() =>
                                void checkQuestionSteps(
                                  currentQ.id,
                                  currentState,
                                  {
                                    revealStepIndexes: [s.index],
                                    advanceFromStep: s.index,
                                    totalSteps: lastStepIndex,
                                    silent: false,
                                  }
                                )
                              }
                              className="h-7 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-[11px] font-medium flex items-center gap-1"
                            >
                              {checkingStep ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <ChevronRight className="w-3 h-3" />
                              )}
                              <span>
                                {s.index < lastStepIndex
                                  ? `完成第 ${s.index} 步，检查并进入下一步`
                                  : `完成并检查第 ${s.index} 步`}
                              </span>
                            </button>
                          </div>
                        )}

                        {/* Inline concrete guidance when this step failed check (only when stepHintsEnabled is true) */}
                        {stepHintsEnabled && shouldShowError && res && (
                          <div className="mx-2.5 mb-2.5 p-2.5 rounded-lg bg-white border border-amber-200 space-y-2 text-[11px]">
                            <div className="flex items-start gap-1.5 text-amber-900 font-semibold">
                              <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>检查发现问题：{res.feedback}</span>
                            </div>

                            {res.concreteSteps.length > 0 && (
                              <div className="space-y-1 text-slate-700">
                                <div className="font-semibold text-slate-900">
                                  具体操作步骤（按下面顺序做）：
                                </div>
                                <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                                  {res.concreteSteps.map((line, i) => (
                                    <li key={i}>{line}</li>
                                  ))}
                                </ol>
                              </div>
                            )}

                            {res.pitfallTip && (
                              <div className="p-2 rounded bg-amber-50 text-amber-900 leading-relaxed">
                                注意：{res.pitfallTip}
                              </div>
                            )}

                            <div className="pt-1 flex flex-wrap items-center gap-2">
                              {isPracticeMode &&
                              examInfo?.answerVisible === false ? (
                                <span className="text-[11px] text-amber-800">
                                  考试尚未到答案公布时间，当前仅核对得分点正误，暂不展示操作演示。
                                </span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDemoModalData({
                                        topic: res.demoTopic,
                                        questionType: currentQ.type,
                                        stepIndex: s.index,
                                        questionTitle: currentQ.title,
                                        instruction: s.instruction,
                                        concreteSteps: res.concreteSteps,
                                        pitfallTip: res.pitfallTip,
                                      })
                                    }
                                    className="h-7 px-2.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 hover:bg-sky-100 font-medium flex items-center gap-1"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" />
                                    <span>页内看动画演示</span>
                                  </button>

                                  <Link
                                    href={guideQuery}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="h-7 px-2.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-1"
                                  >
                                    <span>打开独立演示页面</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 px-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>快捷键：Ctrl + 方向键 切换题目</span>
                {!isPracticeMode && <span>Ctrl + S 手动暂存</span>}
                <span>Esc 关闭弹窗</span>
              </div>
            </aside>

            <section className="flex-1 p-3 sm:p-4 overflow-hidden flex flex-col min-h-[420px]">
              <SimulatorRenderer
                type={currentQ.type}
                value={currentState}
                onChange={handleSimulatorChange}
                assets={currentQ.materials.assets}
                historyKey={currentQ.id}
                resetVersion={resetEpochByQ[currentQ.id] || 0}
              />
            </section>
          </div>
      )}

      {/* In-Page Beginner Demo Modal (avoids triggering anti-cheat tab switch) */}
      {stepHintsEnabled && demoModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="text-sm font-bold text-slate-900">
                第 {demoModalData.stepIndex} 步操作动画演示（页内预览，不计入切屏）
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/guide?topic=${encodeURIComponent(
                    demoModalData.topic
                  )}${
                    demoModalData.questionType
                      ? `&type=${encodeURIComponent(demoModalData.questionType)}`
                      : ''
                  }&step=${demoModalData.stepIndex}&title=${encodeURIComponent(
                    demoModalData.questionTitle
                  )}&instruction=${encodeURIComponent(demoModalData.instruction)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-700 flex items-center gap-1"
                >
                  <span>新标签页打开</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  title="关闭弹窗 (Esc)"
                  onClick={() => setDemoModalData(null)}
                  className="h-8 px-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>关闭返回做题</span>
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto">
              <StepGuideShowcase
                topicId={demoModalData.topic}
                questionType={demoModalData.questionType}
                stepNumber={demoModalData.stepIndex}
                questionTitle={demoModalData.questionTitle}
                stepInstruction={demoModalData.instruction}
                concreteSteps={demoModalData.concreteSteps}
                pitfallTip={demoModalData.pitfallTip}
                allowTopicSwitch={false}
              />
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 w-full max-w-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {isPracticeMode
                ? '确认提交本次原题重做？'
                : '确认提交整套模拟试卷？'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isPracticeMode
                ? untouchedCount > 0
                  ? `还有 ${untouchedCount} 道题未操作，提交后将立即为您自检判分，不会影响教师正式考试成绩。`
                  : '提交后系统将立即为您自检判分，不会影响教师正式考试成绩。'
                : untouchedCount > 0
                  ? `您还有 ${untouchedCount} 道题目未在模拟器中进行修改操作，交卷后本次作答将立即锁定并判分。`
                  : '所有题目均已操作，确认交卷后系统将自动判分并提交成绩。'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                继续作答
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitExam()}
                className="px-4 py-2 text-xs bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold"
              >
                {isPracticeMode ? '确认判分' : '确认交卷'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Question Confirmation Modal */}
      {resetConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 w-full max-w-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              重置本题？
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              本题的模拟器内容、步骤检查结果及历史操作记录将被清空并恢复到初始状态，以彻底清理可能残留的异常操作。
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                继续作答
              </button>
              <button
                type="button"
                onClick={handleResetCurrentQuestion}
                className="px-4 py-2 text-xs bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-semibold"
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Immediate Reset Success Toast */}
      {resetToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-teal-700 text-white text-xs font-medium pl-3.5 pr-2 py-2 rounded-xl shadow-lg flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-200 shrink-0" />
          <span className="whitespace-nowrap">{resetToast}</span>
          <button
            type="button"
            title="关闭提示"
            onClick={() => setResetToast('')}
            className="p-1 rounded hover:bg-white/15 text-white/80"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function ExamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
        </div>
      }
    >
      <ExamContent />
    </Suspense>
  );
}
