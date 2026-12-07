import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AppShell from './components/AppShell';
import Screen1Onboarding from './components/Screen1Onboarding';
import Screen2Profile from './components/Screen2Profile';
import Screen3BlindBoxes from './components/Screen3BlindBoxes';
import Screen4Layer2Chat from './components/Screen4Layer2Chat';
import Screen5Meetup from './components/Screen5Meetup';
import { FTU_CLASSES } from './data/demoData';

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

  const handleResetDemo = () => {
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

  const handleUnlockLayer2 = (box, answers) => {
    setSelectedBox(box);
    setDebateAnswers(answers);
    setStep(4);
  };

  return (
    <AppShell
      step={step}
      onReset={handleResetDemo}
      onBack={step > 1 ? handleBack : undefined}
    >
      <AnimatePresence mode="wait">
        {step === 1 && (
          <Screen1Onboarding
            key="step-1"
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
            key="step-2"
            selectedTags={selectedTags}
            setSelectedTags={setSelectedTags}
            selectedSlots={selectedSlots}
            setSelectedSlots={setSelectedSlots}
            onScanBlindBox={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <Screen3BlindBoxes
            key="step-3"
            shieldEnabled={shieldEnabled}
            hiddenClass={hiddenClass}
            onUnlockLayer2={handleUnlockLayer2}
          />
        )}

        {step === 4 && (
          <Screen4Layer2Chat
            key="step-4"
            selectedBox={selectedBox}
            debateAnswers={debateAnswers}
            onProceedToMeetup={() => setStep(5)}
          />
        )}

        {step === 5 && (
          <Screen5Meetup
            key="step-5"
            selectedBox={selectedBox}
            onReset={handleResetDemo}
          />
        )}
      </AnimatePresence>
    </AppShell>
  );
}
