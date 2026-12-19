import { useCallback, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AppShell from './components/AppShell';
import ErrorBoundary from './components/ErrorBoundary';
import Screen1Onboarding from './components/Screen1Onboarding';
import Screen2Profile from './components/Screen2Profile';
import Screen3BlindBoxes from './components/Screen3BlindBoxes';
import Screen4Layer2Chat from './components/Screen4Layer2Chat';
import Screen5Meetup from './components/Screen5Meetup';
import { FTU_CLASSES, SAMPLE_SCHEDULE_SLOTS } from './data/demoData';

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

export default function App() {
  const [step, setStep] = useState(INITIAL_STATE.step);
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

  const handleResetDemo = () => {
    setSessionId((prev) => prev + 1);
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
    setStep((prev) => Math.max(1, prev - 1));
  };

  // Allow navigating back only to already-completed steps (never skip ahead)
  const handleGoToPreviousStep = (targetStep) => {
    if (targetStep < step && targetStep >= 1) {
      setStep(targetStep);
    }
  };

  const handleUnlockLayer2 = (box, answers) => {
    // Switching to another box aborts any pending request and isolates that box's session
    setSessionId((prev) => prev + 1);
    setSelectedBox(box);
    setDebateAnswers(answers);
    setStep(4);
  };

  const handlePersistBoxChat = useCallback((boxId, sessionData) => {
    setChatSessionsByBox((prev) => ({
      ...prev,
      [boxId]: sessionData,
    }));
  }, []);

  const handlePersistMeetupDraft = useCallback((boxId, draftData) => {
    setMeetupDraftByBox((prev) => ({
      ...prev,
      [boxId]: draftData,
    }));
  }, []);

  const activeBoxId = selectedBox?.id || 'box-01';

  return (
    <ErrorBoundary onRecover={handleResetDemo}>
      <AppShell
        step={step}
        onReset={handleResetDemo}
        onBack={step > 1 ? handleBack : undefined}
        onGoToPreviousStep={handleGoToPreviousStep}
      >
      <AnimatePresence mode="wait">
        {step === 1 && (
          <Screen1Onboarding
            key={`step-1-${sessionId}`}
            email={email}
            setEmail={setEmail}
            shieldEnabled={shieldEnabled}
            setShieldEnabled={setShieldEnabled}
            hiddenClass={hiddenClass}
            setHiddenClass={setHiddenClass}
            onContinue={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <Screen2Profile
            key={`step-2-${sessionId}`}
            selectedTags={selectedTags}
            setSelectedTags={setSelectedTags}
            selectedSlots={selectedSlots}
            setSelectedSlots={setSelectedSlots}
            onScanBlindBox={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <Screen3BlindBoxes
            key={`step-3-${sessionId}`}
            shieldEnabled={shieldEnabled}
            hiddenClass={hiddenClass}
            selectedTags={selectedTags}
            selectedSlots={selectedSlots}
            unlockedBox={selectedBox}
            unlockedDebateAnswers={debateAnswers}
            onResumeLayer2={() => setStep(4)}
            onBackToSchedule={() => setStep(2)}
            onApplySampleSchedule={() =>
              setSelectedSlots([...SAMPLE_SCHEDULE_SLOTS])
            }
            onUnlockLayer2={handleUnlockLayer2}
          />
        )}

        {step === 4 && (
          <Screen4Layer2Chat
            key={`step-4-${activeBoxId}-${sessionId}`}
            selectedBox={selectedBox}
            selectedSlots={selectedSlots}
            debateAnswers={debateAnswers}
            currentLayer={2}
            initialSession={chatSessionsByBox[activeBoxId] || null}
            onSessionChange={handlePersistBoxChat}
            onProceedToMeetup={() => setStep(5)}
            onReturnToBlindBoxes={() => {
              setSessionId((prev) => prev + 1);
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

        {step === 5 && (
          <Screen5Meetup
            key={`step-5-${activeBoxId}-${sessionId}`}
            selectedBox={selectedBox}
            selectedSlots={selectedSlots}
            initialDraft={meetupDraftByBox[activeBoxId] || null}
            onDraftChange={handlePersistMeetupDraft}
            onReset={handleResetDemo}
          />
        )}
      </AnimatePresence>
      </AppShell>
    </ErrorBoundary>
  );
}
