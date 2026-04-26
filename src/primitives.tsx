import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { Slot } from '@radix-ui/react-slot';
import {
  TourActiveContext,
  useTourActive,
  useTourContext,
  type TourActiveContextValue,
} from './context';
import { computePosition } from './positioning';

function composeRefs<T>(...refs: Array<Ref<T> | undefined | null>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as MutableRefObject<T | null>).current = node;
    }
  };
}

function useTargetRect(target: HTMLElement | null): DOMRect | null {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useLayoutEffect(() => {
    if (!target) {
      setRect(null);
      return;
    }
    const update = () => setRect(target.getBoundingClientRect());
    update();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(target);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [target]);

  return rect;
}

export type TourPortalProps = {
  children: ReactNode;
  container?: HTMLElement | null;
  scrollIntoView?: boolean | ScrollIntoViewOptions;
};

export function TourPortal({
  children,
  container,
  scrollIntoView = { block: 'center', inline: 'center' },
}: TourPortalProps) {
  const { active, currentStep } = useTourContext();
  const target = currentStep?.element ?? null;
  const rect = useTargetRect(target);

  useEffect(() => {
    if (!active || !target || !scrollIntoView) return;
    target.scrollIntoView(
      typeof scrollIntoView === 'boolean' ? undefined : scrollIntoView,
    );
  }, [active, target, scrollIntoView]);

  const value = useMemo<TourActiveContextValue | null>(
    () => (currentStep && rect ? { step: currentStep, rect } : null),
    [currentStep, rect],
  );

  if (!active || !value || typeof document === 'undefined') return null;

  const mount = container ?? document.body;
  return createPortal(
    <TourActiveContext.Provider value={value}>{children}</TourActiveContext.Provider>,
    mount,
  );
}

type AsChildProps = { asChild?: boolean };

export type TourHighlightProps = HTMLAttributes<HTMLDivElement> & AsChildProps;

export const TourHighlight = forwardRef<HTMLDivElement, TourHighlightProps>(
  ({ asChild, style, ...props }, ref) => {
    const { rect } = useTourActive();
    const Comp = asChild ? Slot : 'div';
    return (
      <Comp
        ref={ref}
        data-tour-highlight=""
        {...props}
        style={{
          position: 'fixed',
          top: `calc(${rect.top}px - var(--tour-pad, 0px))`,
          left: `calc(${rect.left}px - var(--tour-pad, 0px))`,
          width: `calc(${rect.width}px + var(--tour-pad, 0px) * 2)`,
          height: `calc(${rect.height}px + var(--tour-pad, 0px) * 2)`,
          pointerEvents: 'none',
          ...style,
        }}
      />
    );
  },
);
TourHighlight.displayName = 'TourHighlight';

export type TourContentProps = HTMLAttributes<HTMLDivElement> &
  AsChildProps & {
    sideOffset?: number;
    collisionPadding?: number;
  };

export const TourContent = forwardRef<HTMLDivElement, TourContentProps>(
  ({ asChild, sideOffset, collisionPadding, style, ...props }, forwardedRef) => {
    const { rect, step } = useTourActive();
    const innerRef = useRef<HTMLDivElement>(null);
    const ref = composeRefs(innerRef, forwardedRef);
    const [pos, setPos] = useState<{ top: number; left: number; placement: string } | null>(
      null,
    );

    useLayoutEffect(() => {
      const node = innerRef.current;
      if (!node) return;
      const size = { width: node.offsetWidth, height: node.offsetHeight };
      setPos(
        computePosition(rect, size, step.placement ?? 'bottom', {
          gap: sideOffset,
          padding: collisionPadding,
        }),
      );
    }, [rect, step.placement, sideOffset, collisionPadding]);

    const Comp = asChild ? Slot : 'div';
    return (
      <Comp
        ref={ref}
        role="dialog"
        data-tour-content=""
        data-placement={pos?.placement}
        {...props}
        style={{
          position: 'fixed',
          top: pos?.top ?? 0,
          left: pos?.left ?? 0,
          visibility: pos ? 'visible' : 'hidden',
          ...style,
        }}
      />
    );
  },
);
TourContent.displayName = 'TourContent';

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & AsChildProps;

function chain<E extends { defaultPrevented: boolean }>(
  user: ((event: E) => void) | undefined,
  fallback: () => void,
) {
  return (event: E) => {
    user?.(event);
    if (!event.defaultPrevented) fallback();
  };
}

export const TourNext = forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ asChild, onClick, ...props }, ref) => {
    const { next, isLast } = useTourContext();
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type="button"
        data-tour-last={isLast || undefined}
        onClick={chain(onClick, next)}
        {...props}
      />
    );
  },
);
TourNext.displayName = 'TourNext';

export const TourPrevious = forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ asChild, onClick, disabled, ...props }, ref) => {
    const { previous, isFirst } = useTourContext();
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type="button"
        disabled={disabled ?? isFirst}
        data-tour-first={isFirst || undefined}
        onClick={chain(onClick, previous)}
        {...props}
      />
    );
  },
);
TourPrevious.displayName = 'TourPrevious';

export const TourSkip = forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ asChild, onClick, ...props }, ref) => {
    const { end } = useTourContext();
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp ref={ref} type="button" onClick={chain(onClick, end)} {...props} />
    );
  },
);
TourSkip.displayName = 'TourSkip';

export const TourTrigger = forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ asChild, onClick, ...props }, ref) => {
    const { start } = useTourContext();
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp ref={ref} type="button" onClick={chain(onClick, start)} {...props} />
    );
  },
);
TourTrigger.displayName = 'TourTrigger';
