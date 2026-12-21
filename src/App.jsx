import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import AppShell from './components/AppShell';
import ErrorBoundary from './components/ErrorBoundary';
import MatchingTransitionOverlay from './components/MatchingTransitionOverlay';
import Screen1Onboarding from './components/Screen1Onboarding';
import Screen2Profile from './components/Screen2Profile';
import Screen3BlindBoxes from './components/Screen3BlindBoxes';
import Screen3LiveWaiting from './components/Screen3LiveWaiting';
import Screen4Layer2Chat from './components/Screen4Layer2Chat';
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
  readLiveAccessToken,
  readStoredMode,
  readStoredModeLocked,
  registerLiveParticipantApi,
  writeLiveAccessToken,
  writeStoredMode,
  writeStoredModeLocked,
} from './utils/liveApi';
import { normalizeFtuEmail } from './utils/liveValidation';
import { STEP_PAGE_VARIANTS } from './utils/motion';

const INITIAL_STATE = {
  step: 1,
  email: '',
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
  portraitPath: '',
  portraitPreviewUrl: '',
  consentAccepted: false,
};

// Explicit minimum visible duration (~1,500ms) so users clearly experience the Demo matching transition
const MATCHING_MIN_DURATION_MS = 1500;
const MATCHING_REVEAL_SETTLE_MS = 160;

function runMatchingCalculation(slots, tags) {
  return Promise.resolve().then(() =>
    BLIND_BOXES.map((box) => ({
      ...box,
      overlappingSlots: getOverlappingSlots(slots, box),
      sharedGoals: getSharedGoalLabels(tags, box),
    })).filter((item) => item.overlappingSlots.length > 0)
  );
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  // FR-01: Demo (default) vs. Live Showcase — persisted in sessionStorage, locked once flow begins
  const [mode, setMode] = useState(() => readStoredMode());
  const [modeLocked, setModeLocked] = useState(() => readStoredModeLocked());

  const [step, setStep] = useState(INITIAL_STATE.step);
  // Directional transition state: +1 = forward (1->5), -1 = backward (5->1)
  const [navDirection, setNavDirection] = useState(1);
  // Controls whether Step 3 runs its fresh discovery reveal or restores silently on backward nav
  const [step3RevealMode, setStep3RevealMode] = useState('fresh');
  // Signature full-screen Burgundy matching transition (Demo Step 2 -> Step 3)
  const [isMatchingLoading, setIsMatchingLoading] = useState(false);

  const [email, setEmail] = useState(INITIAL_STATE.email);
  const [adminClass, setAdminClass] = useState(INITIAL_STATE.adminClass);
  const [shieldEnabled, setShieldEnabled] = useState(INITIAL_STATE.shieldEnabled);
  const [hiddenClass, setHiddenClass] = useState(INITIAL_STATE.hiddenClass);
  const [selectedTags, setSelectedTags] = useState(INITIAL_STATE.selectedTags);
  const [selectedSlots, setSelectedSlots] = useState(INITIAL_STATE.selectedSlots);
  const [selectedBox, setSelectedBox] = useState(INITIAL_STATE.selectedBox);
  const [debateAnswers, setDebateAnswers] = useState(INITIAL_STATE.debateAnswers);

  // Live Showcase state (unused & never fetched in Demo Mode)
  const [liveStatus, setLiveStatus] = useState({
    loading: false,
    available: false,
    open: false,
    registrationOpen: false,
    matchingPublished: false,
    status: 'idle',
    cohort: null,
    message: '',
  });
  const [liveForm, setLiveForm] = useState(INITIAL_LIVE_FORM);
  const [liveParticipant, setLiveParticipant] = useState(null);
  const [livePortraitUrl, setLivePortraitUrl] = useState('');
  const [liveCohort, setLiveCohort] = useState(null);
  const [liveSubmitError, setLiveSubmitError] = useState('');
  const [isSubmittingLive, setIsSubmittingLive] = useState(false);

  // Isolated per-box chat history map (Demo only — cleared completely on Reset Demo)
  const [chatSessionsByBox, setChatSessionsByBox] = useState({});
  // Isolated per-box Step 5 meetup draft preferences (Demo only)
  const [meetupDraftByBox, setMeetupDraftByBox] = useState({});
  // Incremented on Reset Demo or switching Blind Boxes so pending API requests cleanly abort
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

  const lockCurrentMode = useCallback(() => {
    setModeLocked(true);
    writeStoredModeLocked(true);
  }, []);

  const hydrateLiveParticipant = useCallback((participant, cohort, portraitUrl) => {
    if (!participant) return;
    setLiveParticipant(participant);
    setLiveCohort(cohort || null);
    if (portraitUrl) setLivePortraitUrl(portraitUrl);
    setAdminClass(participant.adminClass || '');
    setShieldEnabled(Boolean(participant.shieldEnabled));
    if (participant.hiddenClass) setHiddenClass(participant.hiddenClass);
    setSelectedTags(Array.isArray(participant.interestTags) ? participant.interestTags : []);
    setSelectedSlots(Array.isArray(participant.availableSlots) ? participant.availableSlots : []);
    setLiveForm({
      fullName: participant.fullName || '',
      facebook: participant.facebook || '',
      instagram: participant.instagram || '',
      club: participant.club || '',
      noClub: !participant.club,
      portraitPath: 'locked',
      portraitPreviewUrl: portraitUrl || '',
      consentAccepted: true,
    });
    lockCurrentMode();
  }, [lockCurrentMode]);

  const loadLiveStatusAndSession = useCallback(
    async (signal) => {
      setLiveStatus((prev) => ({ ...prev, loading: true }));
      const statusData = await fetchLiveStatus(signal);
      if (signal?.aborted) return;

      setLiveStatus({
        loading: false,
        available: Boolean(statusData.available),
        open: Boolean(statusData.open),
        registrationOpen: Boolean(statusData.registrationOpen),
        matchingPublished: Boolean(statusData.matchingPublished),
        status: statusData.status || 'unavailable',
        cohort: statusData.cohort || null,
        message: statusData.message || 'Live chưa mở',
      });

      const storedToken = readLiveAccessToken();
      if (!storedToken) return;

      const meResult = await fetchLiveMe(storedToken, signal);
      if (signal?.aborted) return;

      if (meResult.ok && meResult.data?.participant) {
        hydrateLiveParticipant(
          meResult.data.participant,
          meResult.data.cohort || statusData.cohort || null,
          meResult.data.portraitUrl || ''
        );
        // Restore recognized registered user directly into Step 3 waiting state on refresh
        setStep((prev) => (prev === 1 ? 3 : prev));
      } else if (meResult.status === 401) {
        writeLiveAccessToken('');
        setLiveParticipant(null);
        setLivePortraitUrl('');
      }
    },
    [hydrateLiveParticipant]
  );

  // Strictly call Live APIs ONLY when mode === 'live' (AT-01: Demo calls zero Live APIs)
  useEffect(() => {
    if (mode !== 'live') return;
    const controller = new AbortController();
    loadLiveStatusAndSession(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [mode, loadLiveStatusAndSession]);

  const handleSelectMode = (nextMode) => {
    if (modeLocked) return;
    const normalized = nextMode === 'live' ? 'live' : 'demo';
    setMode(normalized);
    writeStoredMode(normalized);
    setLiveSubmitError('');
  };

  const handleClearLiveToken = () => {
    writeLiveAccessToken('');
    setLiveParticipant(null);
    setLivePortraitUrl('');
    setLiveCohort(null);
    setLiveForm(INITIAL_LIVE_FORM);
    setModeLocked(false);
    writeStoredModeLocked(false);
    setEmail('');
    setAdminClass('');
    setSelectedTags([]);
    setSelectedSlots([]);
    setStep(1);
  };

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

  // Demo Mode matching transition (unchanged)
  const triggerMatchingSequence = useCallback(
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

      const actualMatchingPromise = runMatchingCalculation(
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

  const handleSubmitLiveRegistration = async () => {
    if (isSubmittingLive || liveParticipant) return;
    setLiveSubmitError('');
    setIsSubmittingLive(true);

    try {
      const result = await registerLiveParticipantApi({
        email: normalizeFtuEmail(email),
        fullName: liveForm.fullName.trim(),
        facebook: liveForm.facebook.trim() || null,
        instagram: liveForm.instagram.trim() || null,
        club: liveForm.noClub ? null : liveForm.club.trim() || null,
        adminClass,
        shieldEnabled,
        hiddenClass: shieldEnabled ? hiddenClass : null,
        interestTags: selectedTags,
        availableSlots: selectedSlots,
        portraitPath: liveForm.portraitPath,
        consentAccepted: Boolean(liveForm.consentAccepted),
      });

      if (!result.ok) {
        setLiveSubmitError(result.message);
        return;
      }

      // Persist one-time cryptographic access token in localStorage for page refreshes
      writeLiveAccessToken(result.data.accessToken);
      hydrateLiveParticipant(
        result.data.participant,
        result.data.cohort || liveStatus.cohort,
        liveForm.portraitPreviewUrl
      );
      setLiveSubmitError('');
    } finally {
      setIsSubmittingLive(false);
    }
  };

  const handleResetDemo = () => {
    cancelMatchingTransition();
    bumpSessionId();
    setNavDirection(-1);
    setStep3RevealMode('fresh');
    setMode('demo');
    writeStoredMode('demo');
    setModeLocked(false);
    writeStoredModeLocked(false);
    setChatSessionsByBox({});
    setMeetupDraftByBox({});
    setStep(INITIAL_STATE.step);
    setEmail(INITIAL_STATE.email);
    setAdminClass(INITIAL_STATE.adminClass);
    setShieldEnabled(INITIAL_STATE.shieldEnabled);
    setHiddenClass(INITIAL_STATE.hiddenClass);
    setSelectedTags(INITIAL_STATE.selectedTags);
    setSelectedSlots(INITIAL_STATE.selectedSlots);
    setSelectedBox(INITIAL_STATE.selectedBox);
    setDebateAnswers(INITIAL_STATE.debateAnswers);
    setLiveForm(INITIAL_LIVE_FORM);
    setLiveParticipant(null);
    setLivePortraitUrl('');
    setLiveCohort(null);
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
                  modeLocked={modeLocked}
                  onSelectMode={handleSelectMode}
                  liveStatus={liveStatus}
                  onRefreshLiveStatus={() => {
                    loadLiveStatusAndSession().catch(() => {});
                  }}
                  liveParticipant={liveParticipant}
                  onClearLiveToken={handleClearLiveToken}
                  onGoToLiveStep3={() => goToStep(3)}
                  email={email}
                  setEmail={setEmail}
                  adminClass={adminClass}
                  setAdminClass={setAdminClass}
                  shieldEnabled={shieldEnabled}
                  setShieldEnabled={setShieldEnabled}
                  hiddenClass={hiddenClass}
                  setHiddenClass={setHiddenClass}
                  onContinue={() => {
                    lockCurrentMode();
                    goToStep(2);
                  }}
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
                  email={email}
                  adminClass={adminClass}
                  shieldEnabled={shieldEnabled}
                  hiddenClass={hiddenClass}
                  liveForm={liveForm}
                  setLiveForm={setLiveForm}
                  liveParticipant={liveParticipant}
                  livePortraitUrl={livePortraitUrl}
                  liveSubmitError={liveSubmitError}
                  isSubmittingLive={isSubmittingLive}
                  onSubmitLiveRegistration={handleSubmitLiveRegistration}
                  onProceedLiveStep3={() => goToStep(3)}
                  selectedTags={selectedTags}
                  setSelectedTags={setSelectedTags}
                  selectedSlots={selectedSlots}
                  setSelectedSlots={setSelectedSlots}
                  isMatchingLoading={isMatchingLoading}
                  onScanBlindBox={() =>
                    triggerMatchingSequence({ switchToStep3: true })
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
                {mode === 'live' ? (
                  <Screen3LiveWaiting
                    participant={liveParticipant}
                    cohort={liveCohort || liveStatus.cohort}
                    portraitUrl={livePortraitUrl || liveForm.portraitPreviewUrl}
                    isRefreshing={liveStatus.loading}
                    onRefreshStatus={() => {
                      loadLiveStatusAndSession().catch(() => {});
                    }}
                    onBackToProfile={() => goToStep(2)}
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
                      triggerMatchingSequence({ applySampleSlots: true })
                    }
                    onUnlockLayer2={handleUnlockLayer2}
                  />
                )}
              </motion.div>
            ) : null}

            {step === 4 && mode === 'demo' ? (
              <motion.div
                key={`step-4-${activeBoxId}-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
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
              </motion.div>
            ) : null}

            {step === 5 && mode === 'demo' ? (
              <motion.div
                key={`step-5-${activeBoxId}-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
                <Screen5Meetup
                  selectedBox={selectedBox}
                  selectedSlots={selectedSlots}
                  sessionId={sessionId}
                  initialDraft={meetupDraftByBox[activeBoxId] || null}
                  onDraftChange={handlePersistMeetupDraft}
                  onReset={handleResetDemo}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Dedicated Full-Screen Burgundy Matching Transition Overlay (Demo Mode) */}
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
