"use client";

import { ArrowLeft, ArrowRight, Mic, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { DiscoveryAnswers } from "@/db/repository";
import { cn } from "@/lib/cn";
import {
  getSpeechRecognitionConstructor,
  SPEECH_LOCALE_MAP,
  type SpeechRecognitionInstance,
} from "@/lib/speech";

const QUESTION_KEYS = [
  "problem",
  "users",
  "features",
  "styleOrGoal",
] as const satisfies readonly (keyof DiscoveryAnswers)[];

type QuestionKey = (typeof QUESTION_KEYS)[number];

export interface DiscoveryQAProps {
  answers: DiscoveryAnswers;
  onChange: (next: DiscoveryAnswers) => void;
  disabled?: boolean;
  error?: string;
}

export function DiscoveryQA({
  answers,
  onChange,
  disabled = false,
  error,
}: DiscoveryQAProps) {
  const { locale, dict } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const answersRef = useRef(answers);
  const baseTextRef = useRef("");

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    setSpeechSupported(getSpeechRecognitionConstructor() !== null);
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition instances.
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  // Always release the microphone when unmounting or switching questions/locale.
  useEffect(() => {
    return () => stopRecognition();
  }, [activeIndex, locale, stopRecognition]);

  const activeKey: QuestionKey = QUESTION_KEYS[activeIndex]!;
  const activeCopy = dict.intake.discovery.questions[activeKey];
  const isOptional = activeKey === "styleOrGoal";

  function toggleListening() {
    setMicError(null);

    if (isListening) {
      stopRecognition();
      return;
    }

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = SPEECH_LOCALE_MAP[locale];
      recognition.continuous = true;
      recognition.interimResults = true;

      const currentVal = answersRef.current[activeKey].trim();
      baseTextRef.current = currentVal ? `${currentVal} ` : "";

      recognition.onresult = (event) => {
        let spoken = "";
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result && result[0]) {
            spoken += result[0].transcript;
          }
        }
        onChange({
          ...answersRef.current,
          [activeKey]: `${baseTextRef.current}${spoken.trim()}`,
        });
      };

      recognition.onerror = () => {
        setMicError(dict.intake.discovery.micError);
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setMicError(dict.intake.discovery.micError);
      setIsListening(false);
      recognitionRef.current = null;
    }
  }

  function handleStepChange(nextIndex: number) {
    stopRecognition();
    setMicError(null);
    setActiveIndex(nextIndex);
  }

  const stepLabel = dict.intake.discovery.stepLabel
    .replace("{current}", String(activeIndex + 1))
    .replace("{total}", String(QUESTION_KEYS.length));

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-medium leading-[1.3] tracking-[0.4px] text-ink-subtle">
            {dict.intake.discovery.eyebrow}
          </p>
          <h2 className="mt-1 text-[18px] font-medium leading-[1.3] tracking-[-0.2px] text-ink">
            {dict.intake.discovery.heading}
          </h2>
        </div>
        <span className="font-mono text-[12px] text-ink-tertiary tabular-nums">
          {stepLabel}
        </span>
      </div>

      {/* Step selector pills */}
      <div className="flex flex-wrap items-center gap-2" role="tablist">
        {QUESTION_KEYS.map((key, idx) => {
          const answered = answers[key].trim().length > 0;
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              disabled={disabled}
              onClick={() => handleStepChange(idx)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-pill border px-3 font-mono text-[12px] tabular-nums transition-[background-color,border-color,color] duration-150 ease-out cursor-pointer disabled:opacity-50",
                isCurrent
                  ? "border-primary bg-surface-2 text-ink"
                  : answered
                    ? "border-hairline-strong bg-surface-1 text-ink-muted hover:bg-surface-2"
                    : "border-hairline bg-canvas text-ink-subtle hover:border-hairline-strong hover:text-ink",
              )}
            >
              {answered && !isCurrent ? (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-semantic-success"
                  aria-hidden="true"
                />
              ) : null}
              <span>0{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Active question + hybrid voice/text input */}
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <label
            htmlFor={`discovery-${activeKey}`}
            className="text-[14px] font-medium leading-[1.45] text-ink"
          >
            {activeCopy.label}
          </label>
          {isOptional ? (
            <span className="shrink-0 text-[12px] text-ink-tertiary">
              {dict.intake.optional}
            </span>
          ) : null}
        </div>

        <Textarea
          id={`discovery-${activeKey}`}
          value={answers[activeKey]}
          disabled={disabled}
          placeholder={activeCopy.placeholder}
          aria-invalid={Boolean(error)}
          onChange={(event) =>
            onChange({
              ...answers,
              [activeKey]: event.target.value,
            })
          }
          className={cn(
            "min-h-[112px]",
            isListening && "border-primary",
          )}
        />

        {/* Microphone bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            {speechSupported ? (
              <button
                type="button"
                disabled={disabled}
                onClick={toggleListening}
                aria-pressed={isListening}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 rounded-md border px-3 py-1.5 text-[13px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] cursor-pointer disabled:opacity-50",
                  isListening
                    ? "border-primary bg-surface-2 text-ink"
                    : "border-hairline bg-surface-1 text-ink-muted hover:border-hairline-strong hover:bg-surface-2 hover:text-ink",
                )}
              >
                {isListening ? (
                  <>
                    <span
                      className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse"
                      aria-hidden="true"
                    />
                    <Square className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{dict.intake.discovery.micStop}</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{dict.intake.discovery.micStart}</span>
                  </>
                )}
              </button>
            ) : (
              <span className="text-[12px] text-ink-tertiary">
                {dict.intake.discovery.micUnsupported}
              </span>
            )}

            {isListening ? (
              <span className="text-[12px] text-primary">
                {dict.intake.discovery.micListening}
              </span>
            ) : null}
          </div>

          {/* Step navigation */}
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              disabled={disabled || activeIndex === 0}
              onClick={() => handleStepChange(activeIndex - 1)}
              className="min-h-9 px-3 text-[13px]"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.75}
              />
              <span>{dict.intake.discovery.back}</span>
            </Button>

            {activeIndex < QUESTION_KEYS.length - 1 ? (
              <Button
                variant="secondary"
                disabled={disabled}
                onClick={() => handleStepChange(activeIndex + 1)}
                className="min-h-9 px-3 text-[13px]"
              >
                <span>{dict.intake.discovery.next}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={1.75}
                />
              </Button>
            ) : null}
          </div>
        </div>

        {micError ? (
          <p className="text-[12px] text-ink-muted" role="status">
            {micError}
          </p>
        ) : null}

        {error ? (
          <p className="text-[12px] text-ink-muted" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
