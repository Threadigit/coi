'use client';

import { useLayoutEffect } from 'react';

/**
 * Wraps every page. Drives the site-wide scroll reveal: any element with a
 * `data-reveal` attribute eases in as it enters the viewport.
 *
 * - Elements already on screen are marked visible *before* the reveal styles
 *   are armed, so there is never a flash of hidden content.
 * - Elements added later (for example the cards that replace each other when
 *   you filter the archive, which changes the page without a reload) are picked
 *   up by a MutationObserver, so they can never be left invisible.
 * - Nothing is hidden at all without JS or for reduced-motion users
 *   (see globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const isHidden = (el: Element) => el.matches('[data-reveal]:not(.is-visible)');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    // Reveal what is on screen now; watch the rest.
    const handle = (el: HTMLElement) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('is-visible');
      else io.observe(el);
    };

    document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)').forEach(handle);
    root.classList.add('reveal-ready');

    // Anything inserted after this point.
    const mo = new MutationObserver((records) => {
      for (const rec of records) {
        rec.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (isHidden(node)) handle(node);
          node.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)').forEach(handle);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return <div className="page-transition">{children}</div>;
}
