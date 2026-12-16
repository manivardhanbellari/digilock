/* eslint-disable react-refresh/only-export-components */
import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from "react";

// One observer for the whole page keeps scrolling cheap
let observer;
const callbacks = new WeakMap();
function observe(element, onShow) {
  if (typeof IntersectionObserver === "undefined") {
    onShow();
    return () => {};
  }
  observer ||= new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      callbacks.get(entry.target)?.();
      observer.unobserve(entry.target);
      callbacks.delete(entry.target);
    }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  callbacks.set(element, onShow);
  observer.observe(element);
  return () => {
    observer.unobserve(element);
    callbacks.delete(element);
  };
}

/** True once the element has scrolled into view (stays true). */
export function useInView() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => (ref.current ? observe(ref.current, () => setShown(true)) : undefined), []);
  return [ref, shown];
}

/**
 * Fades and lifts its content in when it scrolls into view.
 * @param {{ as?: string, delay?: number, className?: string, children: React.ReactNode }} props
 */
export function Reveal({ as: Tag = "div", delay = 0, className = "", style, children, ...props }) {
  const [ref, shown] = useInView();
  return (
    <Tag ref={ref} data-shown={shown} className={`reveal ${className}`} style={{ "--reveal-delay": `${delay}ms`, ...style }} {...props}>
      {children}
    </Tag>
  );
}

/**
 * Reveals each child in turn. Children must accept className/style (plain elements do).
 * @param {{ step?: number, as?: string, className?: string, children: React.ReactNode }} props
 */
export function Stagger({ as: Tag = "div", step = 80, className = "", children, ...props }) {
  const [ref, shown] = useInView();
  let index = 0;
  return (
    <Tag ref={ref} data-shown={shown} className={className} {...props}>
      {Children.map(children, (child) => {
        if (!isValidElement(child)) return child;
        const delay = index++ * step;
        return cloneElement(child, {
          "data-shown": shown,
          className: `reveal ${child.props.className || ""}`,
          style: { ...child.props.style, "--reveal-delay": `${delay}ms` },
        });
      })}
    </Tag>
  );
}
