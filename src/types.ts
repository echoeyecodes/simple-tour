import type { MutableRefObject, ReactNode } from 'react';

export type Placement = 'top' | 'right' | 'bottom' | 'left';

export type StepDefinition = {
  id: string;
  order: number;
  placement?: Placement;
  content: ReactNode;
};

export type RegisteredStep = {
  id: string;
  order: number;
  placement?: Placement;
  element: HTMLElement | null;
  contentRef: MutableRefObject<ReactNode>;
};

export type TourControls = {
  active: boolean;
  currentStepIndex: number;
  totalSteps: number;
  isFirst: boolean;
  isLast: boolean;
  start: () => void;
  next: () => void;
  previous: () => void;
  end: () => void;
  goTo: (id: string) => void;
};
