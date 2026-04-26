import { useCallback, useEffect, useRef, type RefCallback } from 'react';
import { useTourContext } from './context';
import type { StepDefinition } from './types';

export function useTourStep(step: StepDefinition): RefCallback<HTMLElement> {
  const { registerStep, unregisterStep, setStepElement } = useTourContext();
  const { id, order, content, placement } = step;

  const contentRef = useRef(content);
  contentRef.current = content;

  const elementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    registerStep({ id, order, placement, contentRef });
    if (elementRef.current) setStepElement(id, elementRef.current);
    return () => unregisterStep(id);
  }, [id, order, placement, registerStep, unregisterStep, setStepElement]);

  return useCallback(
    (node: HTMLElement | null) => {
      elementRef.current = node;
      setStepElement(id, node);
    },
    [id, setStepElement],
  );
}
