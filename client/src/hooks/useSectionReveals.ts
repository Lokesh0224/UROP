import { useEffect, useRef } from 'react';

/** Content stays visible if observation, JavaScript or motion preferences prevent animation. */
export function useSectionReveals() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-revealed', 'true');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    root.current.querySelectorAll('[data-motion-reveal]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return root;
}
