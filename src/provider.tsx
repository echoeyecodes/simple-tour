import { useCallback, useMemo, useReducer, type ReactNode } from 'react';
import { TourContext, type RegisterPayload, type TourContextValue } from './context';
import type { RegisteredStep } from './types';

type State = {
  steps: Record<string, RegisteredStep>;
  active: boolean;
  currentStepId: string | null;
};

type Action =
  | { type: 'register'; payload: RegisterPayload }
  | { type: 'unregister'; id: string }
  | { type: 'setElement'; id: string; element: HTMLElement | null }
  | { type: 'start' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'end' }
  | { type: 'goTo'; id: string };

const sortByOrder = (steps: Record<string, RegisteredStep>) =>
  Object.values(steps).sort((a, b) => a.order - b.order);

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'register': {
      const { id, order, placement, contentRef } = action.payload;
      const existing = state.steps[id];
      if (
        existing &&
        existing.order === order &&
        existing.placement === placement &&
        existing.contentRef === contentRef
      ) {
        return state;
      }
      const next: RegisteredStep = {
        id,
        order,
        placement,
        contentRef,
        element: existing?.element ?? null,
      };
      return { ...state, steps: { ...state.steps, [id]: next } };
    }

    case 'unregister': {
      if (!state.steps[action.id]) return state;
      const { [action.id]: _, ...rest } = state.steps;
      return { ...state, steps: rest };
    }

    case 'setElement': {
      const step = state.steps[action.id];
      if (!step || step.element === action.element) return state;
      return {
        ...state,
        steps: { ...state.steps, [action.id]: { ...step, element: action.element } },
      };
    }

    case 'start': {
      const first = sortByOrder(state.steps)[0];
      if (!first) return state;
      return { ...state, active: true, currentStepId: first.id };
    }

    case 'next': {
      const sorted = sortByOrder(state.steps);
      const idx = sorted.findIndex((s) => s.id === state.currentStepId);
      const next = idx >= 0 ? sorted[idx + 1] : sorted[0];
      if (!next) return { ...state, active: false, currentStepId: null };
      return { ...state, active: true, currentStepId: next.id };
    }

    case 'previous': {
      const sorted = sortByOrder(state.steps);
      const idx = sorted.findIndex((s) => s.id === state.currentStepId);
      const prev = sorted[idx - 1];
      if (!prev) return state;
      return { ...state, currentStepId: prev.id };
    }

    case 'end':
      return { ...state, active: false, currentStepId: null };

    case 'goTo':
      if (!state.steps[action.id]) return state;
      return { ...state, active: true, currentStepId: action.id };
  }
}

const initialState: State = {
  steps: {},
  active: false,
  currentStepId: null,
};

export type TourProviderProps = {
  children: ReactNode;
};

export function TourProvider({ children }: TourProviderProps) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const registerStep = useCallback((payload: RegisterPayload) => {
    dispatch({ type: 'register', payload });
  }, []);
  const unregisterStep = useCallback((id: string) => {
    dispatch({ type: 'unregister', id });
  }, []);
  const setStepElement = useCallback((id: string, element: HTMLElement | null) => {
    dispatch({ type: 'setElement', id, element });
  }, []);
  const start = useCallback(() => dispatch({ type: 'start' }), []);
  const next = useCallback(() => dispatch({ type: 'next' }), []);
  const previous = useCallback(() => dispatch({ type: 'previous' }), []);
  const end = useCallback(() => dispatch({ type: 'end' }), []);
  const goTo = useCallback((id: string) => dispatch({ type: 'goTo', id }), []);

  const sorted = useMemo(() => sortByOrder(state.steps), [state.steps]);
  const currentStep = state.currentStepId
    ? state.steps[state.currentStepId] ?? null
    : null;
  const currentStepIndex = currentStep
    ? sorted.findIndex((s) => s.id === currentStep.id)
    : -1;

  const value: TourContextValue = useMemo(
    () => ({
      steps: state.steps,
      active: state.active,
      currentStep,
      currentStepIndex,
      totalSteps: sorted.length,
      isFirst: currentStepIndex === 0,
      isLast: currentStepIndex >= 0 && currentStepIndex === sorted.length - 1,
      start,
      next,
      previous,
      end,
      goTo,
      registerStep,
      unregisterStep,
      setStepElement,
    }),
    [
      state.steps,
      state.active,
      currentStep,
      currentStepIndex,
      sorted.length,
      start,
      next,
      previous,
      end,
      goTo,
      registerStep,
      unregisterStep,
      setStepElement,
    ],
  );

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}
