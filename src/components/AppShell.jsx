import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { RotateCcw, ArrowLeft } from 'lucide-react';
import { TOTAL_STEPS } from '../data/demoData';
import BrandLogo from './ui/BrandLogo';
import Button from './ui/Button';
import Badge from './ui/Badge';
import StepTimeline, { STEP_ITEMS } from './ui/StepTimeline';
import { OrbitBackdrop } from './ui/SignalMotif';

export default function AppShell({
  step,
  onReset,
  onBack,
  onGoToPreviousStep,
  surface = 'paper',
  children,
}) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  const isBurgundyStage = surface === 'burgundy';
  const activeStepMeta =
    STEP_ITEMS.find((item) => item.id === step) || STEP_ITEMS[0];

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative min-h-dvh w-full flex flex-col overflow-x-clip transition-colors duration-300 ${
          isBurgundyStage
            ? 'bg-stage-burgundy text-white'
            : 'bg-stage-paper text-[#24212D]'
        }`}
      >
        {/* Subtle decorative orbital layer for Burgundy matching stage */}
        {isBurgundyStage ? (
          <OrbitBackdrop
            tone="burgundy"
            className="fixed inset-0 w-full h-full opacity-75 z-0"
          />
        ) : null}

        {/* Two-Tier Sticky Brand Header + Connected Step Timeline */}
        <header
          className={`sticky top-0 z-30 w-full backdrop-blur-md border-b transition-colors ${
            isBurgundyStage
              ? 'bg-[#7A1532]/82 border-white/15'
              : 'bg-[#F7F2EC]/88 border-[#E8E0D9]'
          }`}
        >
          {/* Tier 1: Brand Lockup + Step Status Pill + Reset Demo */}
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
            <BrandLogo
              variant="compact"
              surface={isBurgundyStage ? 'burgundy' : 'paper'}
              showWordmark
              showTagline
            />

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <Badge
                variant={isBurgundyStage ? 'glass' : 'burgundy'}
                size="sm"
                className="font-display font-bold"
              >
                <span>
                  Bước {step}/{TOTAL_STEPS}
                </span>
                <span className="hidden xs:inline sm:inline opacity-75">·</span>
                <span className="hidden xs:inline sm:inline">
                  {activeStepMeta.title}
                </span>
              </Badge>

              <Button
                variant={isBurgundyStage ? 'ghostLight' : 'outline'}
                size="xs"
                radius="pill"
                onClick={onReset}
                title="Đặt lại toàn bộ dữ liệu demo về Bước 1"
                className="min-h-[34px] text-[12px]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Đặt lại demo</span>
                <span className="sm:hidden">Đặt lại</span>
              </Button>
            </div>
          </div>

          {/* Tier 2: Connected 5-Step Circular Timeline (Desktop/Tablet) / Progress Bar (Mobile) */}
          <div
            className={`w-full border-t ${
              isBurgundyStage
                ? 'border-white/10 bg-[#631028]/35'
                : 'border-[#E8E0D9]/75 bg-white/55'
            }`}
          >
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-2 sm:py-2.5">
              <StepTimeline
                step={step}
                onGoToPreviousStep={onGoToPreviousStep}
                surface={isBurgundyStage ? 'burgundy' : 'paper'}
              />
            </div>
          </div>
        </header>

        {/* Centered Web-App Content Container */}
        <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {step > 1 && onBack ? (
            <div className="mb-4">
              <Button
                variant={isBurgundyStage ? 'ghostLight' : 'ghost'}
                size="xs"
                radius="pill"
                onClick={onBack}
                className="-ml-2"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Quay lại Bước {step - 1}</span>
              </Button>
            </div>
          ) : null}

          {children}
        </main>
      </div>
    </MotionConfig>
  );
}
