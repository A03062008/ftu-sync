import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import AppShell from './components/AppShell';
import ErrorBoundary from './components/ErrorBoundary';
import MatchingTransitionOverlay from './components/MatchingTransitionOverlay';
import Screen1Onboarding from './components/Screen1Onboarding';
import Screen2Profile from './components/Screen2Profile';
import Screen3BlindBoxes from './components/Screen3BlindBoxes';
import Screen4Layer2Chat from './components/Screen4Layer2Chat';
import Screen5Meetup from './components/Screen5Meetup';
import { FTU_CLASSES, SAMPLE_SCHEDULE_SLOTS } from './data/demoData';
import { STEP_PAGE_VARIANTS } from './utils/motion';

const INITIAL_STATE = {
  step: 1,
  email: '',
  shieldEnabled: true,
  hiddenClass: FTU_CLASSES[0],
  selectedTags: [],
  selectedSlots: [],
  selectedBox: null,
  debateAnswers: {},
};

const MATCHING_DURATION_MS = 1150;
const MATCHING_REDUCED_DURATION_MS = 380;
const MATCHING_STEP_SWAP_DELAY_MS = 170;

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState(INITIAL_STATE.step);
  // Directional transition state: +1 = forward (1->5), -1 = backward (5->1)
  const [navDirection, setNavDirection] = useState(1);
  // Controls whether Step 3 runs its fresh discovery reveal or restores silently on backward nav
  const [step3RevealMode, setStep3RevealMode] = useState('fresh');
  // Signature full-screen Burgundy matching transition (Step 2 -> Step 3 or Sample Schedule rescan)
  const [isMatchingLoading, setIsMatchingLoading] = useState(false);

  const [email, setEmail] = useState(INITIAL_STATE.email);
  const [shieldEnabled, setShieldEnabled] = useState(INITIAL_STATE.shieldEnabled);
  const [hiddenClass, setHiddenClass] = useState(INITIAL_STATE.hiddenClass);
  const [selectedTags, setSelectedTags] = useState(INITIAL_STATE.selectedTags);
  const [selectedSlots, setSelectedSlots] = useState(INITIAL_STATE.selectedSlots);
  const [selectedBox, setSelectedBox] = useState(INITIAL_STATE.selectedBox);
  const [debateAnswers, setDebateAnswers] = useState(INITIAL_STATE.debateAnswers);
  // Isolated per-box chat history map (cleared completely on Reset Demo)
  const [chatSessionsByBox, setChatSessionsByBox] = useState({});
  // Isolated per-box Step 5 meetup draft preferences (preserved across Step 5 <-> Step 4)
  const [meetupDraftByBox, setMeetupDraftByBox] = useState({});
  // Incremented on Reset Demo or switching Blind Boxes so pending API requests cleanly abort
  const [sessionId, setSessionId] = useState(0);
  const sessionIdRef = useRef(0);

  const matchingSwapTimerRef = useRef(null);
  const matchingDoneTimerRef = useRef(null);

  const bumpSessionId = useCallback(() => {
    sessionIdRef.current += 1;
    setSessionId(sessionIdRef.current);
  }, []);

  const cancelMatchingTransition = useCallback(() => {
    if (matchingSwapTimerRef.current) {
      clearTimeout(matchingSwapTimerRef.current);
      matchingSwapTimerRef.current = null;
    }
    if (matchingDoneTimerRef.current) {
      clearTimeout(matchingDoneTimerRef.current);
      matchingDoneTimerRef.current = null;
    }
    setIsMatchingLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      if (matchingSwapTimerRef.current) clearTimeout(matchingSwapTimerRef.current);
      if (matchingDoneTimerRef.current) clearTimeout(matchingDoneTimerRef.current);
    };
  }, []);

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

  // Trigger the signature full-screen Burgundy matching loading experience cleanly
  const triggerMatchingSequence = useCallback(
    ({ switchToStep3 = false, applySampleSlots = false } = {}) => {
      cancelMatchingTransition();
      setNavDirection(1);
      setStep3RevealMode('fresh');
      setIsMatchingLoading(true);

      const totalDuration = prefersReducedMotion
        ? MATCHING_REDUCED_DURATION_MS
        : MATCHING_DURATION_MS;
      const swapDelay = prefersReducedMotion ? 60 : MATCHING_STEP_SWAP_DELAY_MS;

      if (applySampleSlots) {
        setSelectedSlots([...SAMPLE_SCHEDULE_SLOTS]);
      }

      if (switchToStep3) {
        matchingSwapTimerRef.current = setTimeout(() => {
          matchingSwapTimerRef.current = null;
          setStep(3);
        }, swapDelay);
      }

      matchingDoneTimerRef.current = setTimeout(() => {
        matchingDoneTimerRef.current = null;
        setIsMatchingLoading(false);
      }, totalDuration);
    },
    [cancelMatchingTransition, prefersReducedMotion]
  );

  const handleResetDemo = () => {
    cancelMatchingTransition();
    // Bump sessionIdRef synchronously so exiting Screen4/Screen5 animations cannot write stale state back
    bumpSessionId();
    setNavDirection(-1);
    setStep3RevealMode('fresh');
    setChatSessionsByBox({});
    setMeetupDraftByBox({});
    setStep(INITIAL_STATE.step);
    setEmail(INITIAL_STATE.email);
    setShieldEnabled(INITIAL_STATE.shieldEnabled);
    setHiddenClass(INITIAL_STATE.hiddenClass);
    setSelectedTags(INITIAL_STATE.selectedTags);
    setSelectedSlots(INITIAL_STATE.selectedSlots);
    setSelectedBox(INITIAL_STATE.selectedBox);
    setDebateAnswers(INITIAL_STATE.debateAnswers);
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

  // Allow navigating back only to already-completed steps (never skip ahead)
  const handleGoToPreviousStep = (targetStep) => {
    if (targetStep < step && targetStep >= 1) {
      goToStep(targetStep, {
        revealMode: targetStep === 3 ? 'resume' : undefined,
      });
    }
  };

  const handleUnlockLayer2 = (box, answers) => {
    // Switching to another box aborts any pending request and isolates that box's session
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
        surface={isMatchingLoading || step === 3 ? 'burgundy' : 'paper'}
        onReset={handleResetDemo}
        onBack={step > 1 ? handleBack : undefined}
        onGoToPreviousStep={handleGoToPreviousStep}
      >
        {/* Single owner of global directional 5-step transitions (non-blocking popLayout) */}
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
                  email={email}
                  setEmail={setEmail}
                  shieldEnabled={shieldEnabled}
                  setShieldEnabled={setShieldEnabled}
                  hiddenClass={hiddenClass}
                  setHiddenClass={setHiddenClass}
                  onContinue={() => goToStep(2)}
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
                  selectedTags={selectedTags}
                  setSelectedTags={setSelectedTags}
                  selectedSlots={selectedSlots}
                  setSelectedSlots={setSelectedSlots}
                  onScanBlindBox={() =>
                    triggerMatchingSequence({ switchToStep3: true })
                  }
                />
              </motion.div>
            ) : null}

            {step === 3 ? (
              <motion.div
                key={`step-3-${sessionId}`}
                custom={stepMotionCustom}
                variants={STEP_PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="w-full"
              >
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
              </motion.div>
            ) : null}

            {step === 4 ? (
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

            {step === 5 ? (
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

        {/* Dedicated Full-Screen Burgundy Matching Transition Overlay */}
        <MatchingTransitionOverlay
          isVisible={isMatchingLoading}
          shieldEnabled={shieldEnabled}
          hiddenClass={hiddenClass}
        />
      </AppShell>
    </ErrorBoundary>
  );
}
