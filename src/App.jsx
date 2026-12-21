import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import AdminDashboard from './components/AdminDashboard';
import AppShell from './components/AppShell';
import ErrorBoundary from './components/ErrorBoundary';
import MatchingTransitionOverlay from './components/MatchingTransitionOverlay';
import Screen1Onboarding from './components/Screen1Onboarding';
import Screen2Profile from './components/Screen2Profile';
import Screen3AdvancedMatch from './components/Screen3AdvancedMatch';
import Screen3BlindBoxes from './components/Screen3BlindBoxes';
import Screen4AdvancedChat from './components/Screen4AdvancedChat';
import Screen4Layer2Chat from './components/Screen4Layer2Chat';
import Screen5AdvancedMeetup from './components/Screen5AdvancedMeetup';
import Screen5Meetup from './components/Screen5Meetup';
import {
  BLIND_BOXES,
  FTU_CLASSES,
  SAMPLE_SCHEDULE_SLOTS,
  getOverlappingSlots,
  getSharedGoalLabels,
} from './data/demoData';
import {
  fetchLiveMe,
  fetchLiveStatus,
  joinBatchApi,
  readLiveAccessToken,
  readStoredMode,
  saveAdvancedProfileApi,
  writeLiveAccessToken,
  writeStoredMode,
} from './utils/liveApi';
import { normalizeBatchCode, normalizeFtuEmail } from './utils/liveValidation';
import { STEP_PAGE_VARIANTS } from './utils/motion';

const INITIAL_STATE = {
  step: 1,
  email: '',
  batchCode: '',
  adminClass: '',
  shieldEnabled: true,
  hiddenClass: FTU_CLASSES[0],
  selectedTags: [],
  selectedSlots: [],
  selectedBox: null,
  debateAnswers: {},
};

const INITIAL_LIVE_FORM = {
  fullName: '',
  facebook: '',
  instagram: '',
  club: '',
  noClub: false,
  portraitPath: null,
  portraitPreviewUrl: '',
  portraitSkipped: false,
};

const MATCHING_MIN_DURATION_MS = 1500;
const MATCHING_REVEAL_SETTLE_MS = 160;

function runDemoMatchingCalculation(slots, tags) {
  return Promise.resolve().then(() =>
    BLIND_BOXES.map((box) => ({
      ...box,
      overlappingSlots: getOverlappingSlots(slots, box),
      sharedGoals: getSharedGoalLabels(tags, box),
    })).filter((item) => item.overlappingSlots.length > 0)
  );
}

export default function App() {
  // Hidden /admin console route (FR-07 — zero public links on homepage)
  const isAdminRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin';

  if (isAdminRoute) {
    return (
      <ErrorBoundary onRecover={() => window.location.reload()}>
        <AdminDashboard />
      </ErrorBoundary>
    );
  }

  return <MainFlowApp />;
}

function MainFlowApp() {
  const prefersReducedMotion = useReducedMotion();

  // FR-01: Default Mode (Demo) vs Advanced Mode (Live Multi-Batch)
  const [mode, setMode] = useState(() => readStoredMode());

  const [step, setStep] = useState(INITIAL_STATE.step);
  const [navDirection, setNavDirection] = useState(1);
  const [step3RevealMode, setStep3RevealMode] = useState('fresh');
  const [isMatchingLoading, setIsMatchingLoading] = useState(false);

  const [email, setEmail] = useState(INITIAL_STATE.email);
  const [batchCode, setBatchCode] = useState(INITIAL_STATE.batchCode);
  const [adminClass, setAdminClass] = useState(INITIAL_STATE.adminClass);
  const [shieldEnabled, setShieldEnabled] = useState(() =>
    mode === 'advanced' ? false : INITIAL_STATE.shieldEnabled
  );
  const [hiddenClass, setHiddenClass] = useState(INITIAL_STATE.hiddenClass);
  const [selectedTags, setSelectedTags] = useState(INITIAL_STATE.selectedTags);
  const [selectedSlots, setSelectedSlots] = useState(INITIAL_STATE.selectedSlots);
  const [selectedBox, setSelectedBox] = useState(INITIAL_STATE.selectedBox);
  const [debateAnswers, setDebateAnswers] = useState(INITIAL_STATE.debateAnswers);

  // Advanced Mode state (strictly dormant in Default Mode)
  const [accessToken, setAccessToken] = useState(() => readLiveAccessToken());
  const [liveStatus, setLiveStatus] = useState({
    loading: false,
    available: false,
    openBatches: 0,
    message: '',
  });
  const [liveBatch, setLiveBatch] = useState(null);
  const [liveParticipant, setLiveParticipant] = useState(null);
  const [liveMatch, setLiveMatch] = useState(null);
  const [livePortraitUrl, setLivePortraitUrl] = useState('');
  const [liveForm, setLiveForm] = useState(INITIAL_LIVE_FORM);
  const [joinError, setJoinError] = useState('');
  const [isJoiningBatch, setIsJoiningBatch] = useState(false);
  const [liveSubmitError, setLiveSubmitError] = useState('');
  const [isSubmittingLive, setIsSubmittingLive] = useState(false);

  // Default Mode state (preserved 100%)
  const [chatSessionsByBox, setChatSessionsByBox] = useState({});
  const [meetupDraftByBox, setMeetupDraftByBox] = useState({});
  const [sessionId, setSessionId] = useState(0);
  const sessionIdRef = useRef(0);

  const matchingMinTimerRef = useRef(null);
  const matchingRevealTimerRef = useRef(null);
  const matchingOpIdRef = useRef(0);
  const isMatchingRef = useRef(false);

  const bumpSessionId = useCallback(() => {
    sessionIdRef.current += 1;
    setSessionId(sessionIdRef.current);
  }, []);

  const cancelMatchingTransition = useCallback(() => {
    matchingOpIdRef.current += 1;
    isMatchingRef.current = false;
    if (matchingMinTimerRef.current) {
      clearTimeout(matchingMinTimerRef.current);
      matchingMinTimerRef.current = null;
    }
    if (matchingRevealTimerRef.current) {
      clearTimeout(matchingRevealTimerRef.current);
      matchingRevealTimerRef.current = null;
    }
    setIsMatchingLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      matchingOpIdRef.current += 1;
      isMatchingRef.current = false;
      if (matchingMinTimerRef.current) clearTimeout(matchingMinTimerRef.current);
      if (matchingRevealTimerRef.current) clearTimeout(matchingRevealTimerRef.current);
    };
  }, []);

  const hydrateAdvancedSession = useCallback((participant, batch, match) => {
    if (!participant) return;
    setLiveParticipant(participant);
    setLiveBatch(batch || null);
    setLiveMatch(match || null);
    if (batch?.code) setBatchCode(batch.code);

    const pd = participant.profileData || {};
    if (pd.adminClass) setAdminClass(pd.adminClass);
    if (typeof pd.shieldEnabled === 'boolean') setShieldEnabled(pd.shieldEnabled);
    if (pd.hiddenClass) setHiddenClass(pd.hiddenClass);
    if (Array.isArray(pd.interestTags)) setSelectedTags(pd.interestTags);
    if (Array.isArray(pd.availableSlots)) setSelectedSlots(pd.availableSlots);
    if (participant.portraitSignedUrl) {
      setLivePortraitUrl(participant.portraitSignedUrl);
    }

    setLiveForm((prev) => ({
      ...prev,
      fullName: pd.fullName || prev.fullName || '',
      facebook: pd.facebook || '',
      instagram: pd.instagram || '',
      club: pd.club || '',
      noClub: pd.profileCompleted ? !pd.club : prev.noClub,
      portraitPath: participant.portraitPath ?? prev.portraitPath,
      portraitPreviewUrl:
        participant.portraitSignedUrl || prev.portraitPreviewUrl || '',
    }));
  }, []);

  const refreshAdvancedSession = useCallback(
    async (silent = false, explicitToken = null, signal = null) => {
      if (!silent) {
        setLiveStatus((prev) => ({ ...prev, loading: true }));
      }
      const statusData = await fetchLiveStatus(signal);
      if (signal?.aborted) return;

      setLiveStatus({
        loading: false,
        available: Boolean(statusData.available),
        openBatches: Number(statusData.openBatches || 0),
        message: statusData.message || '',
      });

      const tok = explicitToken || readLiveAccessToken();
      if (!tok) return;

      const meRes = await fetchLiveMe(tok, signal);
      if (signal?.aborted) return;

      if (meRes.ok && meRes.data?.participant) {
        setAccessToken(tok);
        hydrateAdvancedSession(
          meRes.data.participant,
          meRes.data.batch,
          meRes.data.match
        );

        // On initial refresh restore, take user smoothly to their real current stage
        if (!silent) {
          const b = meRes.data.batch;
          const m = meRes.data.match;
          const p = meRes.data.participant;
          setStep((prev) => {
            if (prev !== 1) return prev;
            if (m?.bothConfirmedMeetup) return 5;
            if (b?.status === 'matching_published') return 3;
            if (p?.profileData?.profileCompleted) return 3;
            return 2;
          });
        }
      } else if (meRes.status === 401) {
        writeLiveAccessToken('');
        setAccessToken('');
        setLiveParticipant(null);
        setLiveBatch(null);
        setLiveMatch(null);
      }
    },
    [hydrateAdvancedSession]
  );

  // Strictly invoke Advanced APIs ONLY when mode === 'advanced' (Default Mode makes 0 backend calls!)
  useEffect(() => {
    if (mode !== 'advanced') return;
    const controller = new AbortController();
    refreshAdvancedSession(false, null, controller.signal).catch(() => {});
    return () => controller.abort();
  }, [mode, refreshAdvancedSession]);

  const goToStep = useCallback(
    (targetStep, { revealMode } = {}) => {
      cancelMatchingTransition();
      setStep((prev) => {
        setNavDirection(targetStep >= prev ? 1 : -1);
        return targetStep;
      });
      if (revealMode) {
        setStep3RevealMode(revealMode);
      }
    },
    [cancelMatchingTransition]
  );

  const handleSelectMode = (nextMode) => {
    const normalized = nextMode === 'advanced' ? 'advanced' : 'default';
    setMode(normalized);
    writeStoredMode(normalized);
    setShieldEnabled(normalized === 'advanced' ? false : INITIAL_STATE.shieldEnabled);
    setJoinError('');
    setLiveSubmitError('');
  };

  const handleClearLiveToken = () => {
    writeLiveAccessToken('');
    setAccessToken('');
    setLiveParticipant(null);
    setLiveBatch(null);
    setLiveMatch(null);
    setLivePortraitUrl('');
    setLiveForm(INITIAL_LIVE_FORM);
    setShieldEnabled(false);
    setSelectedTags([]);
    setSelectedSlots([]);
    setJoinError('');
    setLiveSubmitError('');
    setStep(1);
  };

  // Step 1 Advanced Mode: Join or resume batch with @ftu.edu.vn + Batch Code (FR-02)
  const handleStep1Continue = async () => {
    if (mode === 'default') {
      goToStep(2);
      return;
    }

    if (isJoiningBatch) return;
    setJoinError('');
    setIsJoiningBatch(true);

    try {
      const res = await joinBatchApi({
        email: normalizeFtuEmail(email),
        batchCode: normalizeBatchCode(batchCode),
        adminClass: adminClass || null,
        shieldEnabled,
        hiddenClass: shieldEnabled ? hiddenClass : null,
      });

      if (!res.ok) {
        setJoinError(res.message);
        return;
      }

      const token = res.data.accessToken;
      writeLiveAccessToken(token);
      setAccessToken(token);
      hydrateAdvancedSession(res.data.participant, res.data.batch, null);

      // Refresh full /me immediately to check if resumed user already has a match
      const meRes = await fetchLiveMe(token);
      if (meRes.ok && meRes.data?.participant) {
        hydrateAdvancedSession(
          meRes.data.participant,
          meRes.data.batch,
          meRes.data.match
        );
        if (meRes.data.match?.bothConfirmedMeetup) {
          goToStep(5);
          return;
        }
        if (meRes.data.batch?.status === 'matching_published') {
          goToStep(3);
          return;
        }
      }

      goToStep(2);
    } finally {
      setIsJoiningBatch(false);
    }
  };

  // Step 2 Advanced Mode: Save profile (editable while registration_open; auto-locked once published)
  const handleSaveAdvancedProfile = async () => {
    if (isSubmittingLive || !accessToken) return;
    setLiveSubmitError('');
    setIsSubmittingLive(true);

    try {
      const res = await saveAdvancedProfileApi(
        {
          fullName: liveForm.fullName.trim(),
          facebook: liveForm.facebook.trim() || null,
          instagram: liveForm.instagram.trim() || null,
          club: liveForm.noClub ? null : liveForm.club.trim() || null,
          adminClass: adminClass || null,
          shieldEnabled,
          hiddenClass: shieldEnabled ? hiddenClass : null,
          interestTags: selectedTags,
          availableSlots: selectedSlots,
          portraitUrl: liveForm.portraitSkipped
            ? null
            : liveForm.portraitPath || null,
        },
        accessToken
      );

      if (!res.ok) {
        setLiveSubmitError(res.message);
        return;
      }

      hydrateAdvancedSession(res.data.participant, res.data.batch, liveMatch);
      goToStep(3);
    } finally {
      setIsSubmittingLive(false);
    }
  };

  // Default Mode matching transition (unchanged)
  const triggerDemoMatchingSequence = useCallback(
    ({ switchToStep3 = false, applySampleSlots = false } = {}) => {
      if (isMatchingRef.current) return;

      isMatchingRef.current = true;
      const opId = matchingOpIdRef.current + 1;
      matchingOpIdRef.current = opId;

      const slotsToMatch = applySampleSlots
        ? [...SAMPLE_SCHEDULE_SLOTS]
        : selectedSlots;
      if (applySampleSlots) {
        setSelectedSlots(slotsToMatch);
      }

      setNavDirection(1);
      setStep3RevealMode('fresh');
      setIsMatchingLoading(true);

      const minDurationPromise = new Promise((resolve) => {
        matchingMinTimerRef.current = setTimeout(() => {
          matchingMinTimerRef.current = null;
          resolve();
        }, MATCHING_MIN_DURATION_MS);
      });

      const actualMatchingPromise = runDemoMatchingCalculation(
        slotsToMatch,
        selectedTags
      );

      Promise.all([actualMatchingPromise, minDurationPromise]).then(() => {
        if (matchingOpIdRef.current !== opId) return;

        if (switchToStep3) {
          setStep(3);
          matchingRevealTimerRef.current = setTimeout(() => {
            matchingRevealTimerRef.current = null;
            if (matchingOpIdRef.current !== opId) return;
            isMatchingRef.current = false;
            setIsMatchingLoading(false);
          }, MATCHING_REVEAL_SETTLE_MS);
        } else {
          isMatchingRef.current = false;
          setIsMatchingLoading(false);
        }
      });
    },
    [selectedSlots, selectedTags]
  );

  const handleResetDemo = () => {
    cancelMatchingTransition();
    bumpSessionId();
    setNavDirection(-1);
    setStep3RevealMode('fresh');
    setMode('default');
    writeStoredMode('default');
    setChatSessionsByBox({});
    setMeetupDraftByBox({});
    setStep(INITIAL_STATE.step);
    setEmail(INITIAL_STATE.email);
    setBatchCode(INITIAL_STATE.batchCode);
    setAdminClass(INITIAL_STATE.adminClass);
    setShieldEnabled(INITIAL_STATE.shieldEnabled);
    setHiddenClass(INITIAL_STATE.hiddenClass);
    setSelectedTags(INITIAL_STATE.selectedTags);
    setSelectedSlots(INITIAL_STATE.selectedSlots);
    setSelectedBox(INITIAL_STATE.selectedBox);
    setDebateAnswers(INITIAL_STATE.debateAnswers);
    setJoinError('');
    setLiveSubmitError('');
  };

  const handleBack = () => {
    cancelMatchingTransition();
    setNavDirection(-1);
    setStep((prev) => {
      const next = Math.max(1, prev - 1);
      if (next === 3) {
        setStep3RevealMode('resume');
      }
      return next;
    });
  };

  const handleGoToPreviousStep = (targetStep) => {
    if (targetStep < step && targetStep >= 1) {
      goToStep(targetStep, {
        revealMode: targetStep === 3 ? 'resume' : undefined,
      });
    }
  };

  const handleUnlockLayer2 = (box, answers) => {
    cancelMatchingTransition();
    bumpSessionId();
    setNavDirection(1);
    setSelectedBox(box);
    setDebateAnswers(answers);
    setStep(4);
  };

  const handlePersistBoxChat = useCallback((boxId, sessionData, callerSessionId) => {
    if (
      typeof callerSessionId === 'number' &&
      callerSessionId !== sessionIdRef.current
    ) {
      return;
    }
    setChatSessionsByBox((prev) => ({
      ...prev,
      [boxId]: sessionData,
    }));
  }, []);

  const handlePersistMeetupDraft = useCallback(
    (boxId, draftData, callerSessionId) => {
      if (
        typeof callerSessionId === 'number' &&
        callerSessionId !== sessionIdRef.current
      ) {
        return;
      }
      setMeetupDraftByBox((prev) => ({
        ...prev,
        [boxId]: draftData,
      }));
    },
    []
  );

  const activeBoxId = selectedBox?.id || 'box-01';
  const stepMotionCustom = {
    direction: navDirection,
    reduced: Boolean(prefersReducedMotion),
  };

  return (
    <ErrorBoundary onRecover={handleResetDemo}>
      <AppShell
        step={step}
        mode={mode}
        surface={isMatchingLoading || step === 3 ? 'burgundy' : 'paper'}
        onReset={handleResetDemo}
        onBack={step > 1 ? handleBack : undefined}
        onGoToPreviousStep={handleGoToPreviousStep}
      >
        <div className="relative">
          <AnimatePresence
            mode="popLayout"
            custom={stepMotionCustom}
            initial={false}
          >
            {step === 1 ? (
              <motion.div
                key={`step-1-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
                <Screen1Onboarding
                  mode={mode}
                  onSelectMode={handleSelectMode}
                  liveStatus={liveStatus}
                  onRefreshLiveStatus={() => {
                    refreshAdvancedSession(false).catch(() => {});
                  }}
                  liveParticipant={liveParticipant}
                  liveBatch={liveBatch}
                  joinError={joinError}
                  isJoiningBatch={isJoiningBatch}
                  onClearLiveToken={handleClearLiveToken}
                  onGoToLiveStep3={() => goToStep(3)}
                  email={email}
                  setEmail={setEmail}
                  batchCode={batchCode}
                  setBatchCode={setBatchCode}
                  adminClass={adminClass}
                  setAdminClass={setAdminClass}
                  shieldEnabled={shieldEnabled}
                  setShieldEnabled={setShieldEnabled}
                  hiddenClass={hiddenClass}
                  setHiddenClass={setHiddenClass}
                  onContinue={handleStep1Continue}
                />
              </motion.div>
            ) : null}

            {step === 2 ? (
              <motion.div
                key={`step-2-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
                <Screen2Profile
                  mode={mode}
                  accessToken={accessToken}
                  liveBatch={liveBatch}
                  liveForm={liveForm}
                  setLiveForm={setLiveForm}
                  livePortraitUrl={livePortraitUrl}
                  liveSubmitError={liveSubmitError}
                  isSubmittingLive={isSubmittingLive}
                  onSubmitLiveRegistration={handleSaveAdvancedProfile}
                  onProceedLiveStep3={() => goToStep(3)}
                  selectedTags={selectedTags}
                  setSelectedTags={setSelectedTags}
                  selectedSlots={selectedSlots}
                  setSelectedSlots={setSelectedSlots}
                  isMatchingLoading={isMatchingLoading}
                  onScanBlindBox={() =>
                    triggerDemoMatchingSequence({ switchToStep3: true })
                  }
                />
              </motion.div>
            ) : null}

            {step === 3 ? (
              <motion.div
                key={`step-3-${mode}-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
                {mode === 'advanced' ? (
                  <Screen3AdvancedMatch
                    batch={liveBatch}
                    participant={liveParticipant}
                    match={liveMatch}
                    isRefreshing={liveStatus.loading}
                    onRefreshSession={(silent) =>
                      refreshAdvancedSession(Boolean(silent))
                    }
                    onBackToProfile={() => goToStep(2)}
                    onProceedToChat={() => goToStep(4)}
                    onLeaveBatch={handleClearLiveToken}
                  />
                ) : (
                  <Screen3BlindBoxes
                    shieldEnabled={shieldEnabled}
                    hiddenClass={hiddenClass}
                    selectedTags={selectedTags}
                    selectedSlots={selectedSlots}
                    unlockedBox={selectedBox}
                    unlockedDebateAnswers={debateAnswers}
                    isMatchingPending={isMatchingLoading}
                    skipRevealAnimations={step3RevealMode === 'resume'}
                    onResumeLayer2={() => goToStep(4)}
                    onBackToSchedule={() => goToStep(2)}
                    onApplySampleSchedule={() =>
                      triggerDemoMatchingSequence({ applySampleSlots: true })
                    }
                    onUnlockLayer2={handleUnlockLayer2}
                  />
                )}
              </motion.div>
            ) : null}

            {step === 4 ? (
              <motion.div
                key={`step-4-${mode}-${activeBoxId}-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
                {mode === 'advanced' ? (
                  <Screen4AdvancedChat
                    accessToken={accessToken}
                    batch={liveBatch}
                    match={liveMatch}
                    onSyncSession={(silent) =>
                      refreshAdvancedSession(Boolean(silent))
                    }
                    onProceedToStep5={() => goToStep(5)}
                  />
                ) : (
                  <Screen4Layer2Chat
                    selectedBox={selectedBox}
                    selectedSlots={selectedSlots}
                    debateAnswers={debateAnswers}
                    currentLayer={2}
                    sessionId={sessionId}
                    initialSession={chatSessionsByBox[activeBoxId] || null}
                    onSessionChange={handlePersistBoxChat}
                    onProceedToMeetup={() => goToStep(5)}
                    onReturnToBlindBoxes={() => {
                      cancelMatchingTransition();
                      bumpSessionId();
                      setNavDirection(-1);
                      setStep3RevealMode('resume');
                      setChatSessionsByBox((prev) => {
                        const next = { ...prev };
                        delete next[activeBoxId];
                        return next;
                      });
                      setMeetupDraftByBox((prev) => {
                        const next = { ...prev };
                        delete next[activeBoxId];
                        return next;
                      });
                      setSelectedBox(null);
                      setStep(3);
                    }}
                  />
                )}
              </motion.div>
            ) : null}

            {step === 5 ? (
              <motion.div
                key={`step-5-${mode}-${activeBoxId}-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
                {mode === 'advanced' ? (
                  <Screen5AdvancedMeetup
                    batch={liveBatch}
                    match={liveMatch}
                    onBackToChat={() => goToStep(4)}
                  />
                ) : (
                  <Screen5Meetup
                    selectedBox={selectedBox}
                    selectedSlots={selectedSlots}
                    sessionId={sessionId}
                    initialDraft={meetupDraftByBox[activeBoxId] || null}
                    onDraftChange={handlePersistMeetupDraft}
                    onReset={handleResetDemo}
                  />
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Dedicated Full-Screen Burgundy Matching Transition Overlay (Default Mode) */}
        <MatchingTransitionOverlay
          isVisible={isMatchingLoading}
          durationMs={MATCHING_MIN_DURATION_MS}
          shieldEnabled={shieldEnabled}
          hiddenClass={hiddenClass}
        />
      </AppShell>
    </ErrorBoundary>
  );
}
