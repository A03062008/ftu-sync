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
import {
  BLIND_BOXES,
  FTU_CLASSES,
  SAMPLE_SCHEDULE_SLOTS,
  getOverlappingSlots,
  getSharedGoalLabels,
} from './data/demoData';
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

// Explicit minimum visible duration (~1,500ms) so users clearly experience the matching transition
const MATCHING_MIN_DURATION_MS = 1500;
// Short behind-overlay settle so Step 2 finishes unmounting and Step 3 is mounted before dissolve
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

  // Trigger the dedicated full-screen Burgundy matching loading experience cleanly.
  // Enforces double-click lock + waits for BOTH actual matching calculation AND >= 1,500ms min duration.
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
      // Show full-screen Burgundy loading overlay BEFORE Step 3 becomes visible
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
          // Mount Step 3 while the opaque Burgundy overlay is still covering the viewport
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
                  isMatchingLoading={isMatchingLoading}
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
          durationMs={MATCHING_MIN_DURATION_MS}
          shieldEnabled={shieldEnabled}
          hiddenClass={hiddenClass}
        />
      </AppShell>
    </ErrorBoundary>
  );
}
