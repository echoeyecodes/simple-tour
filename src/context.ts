import { createContext, useContext } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import type { Placement, RegisteredStep, TourControls } from './types';

export type RegisterPayload = {
  id: string;
  order: number;
  placement?: Placement;
  contentRef: MutableRefObject<ReactNode>;
};

export type TourContextValue = TourControls & {
  steps: Record<string, RegisteredStep>;
  currentStep: RegisteredStep | null;
  registerStep: (payload: RegisterPayload) => void;
  unregisterStep: (id: string) => void;
  setStepElement: (id: string, element: HTMLElement | null) => void;
};

export const TourContext = createContext<TourContextValue | null>(null);

export function useTourContext(): TourContextValue {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error('Tour components must be used within <TourProvider>.');
  return ctx;
}

export function useTour(): TourControls {
  const ctx = useTourContext();
  return {
    active: ctx.active,
    currentStepIndex: ctx.currentStepIndex,
    totalSteps: ctx.totalSteps,
    isFirst: ctx.isFirst,
    isLast: ctx.isLast,
    start: ctx.start,
    next: ctx.next,
    previous: ctx.previous,
    end: ctx.end,
    goTo: ctx.goTo,
  };
}

export type TourActiveContextValue = {
  step: RegisteredStep;
  rect: DOMRect;
};

export const TourActiveContext = createContext<TourActiveContextValue | null>(null);

export function useTourActive(): TourActiveContextValue {
  const ctx = useContext(TourActiveContext);
  if (!ctx) throw new Error('useTourActive must be used inside <TourPortal>.');
  return ctx;
}
