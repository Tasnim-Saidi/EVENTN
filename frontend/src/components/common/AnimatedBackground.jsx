import { useEffect, useRef } from 'react';

// Fond vivant : blobs flous en mouvement, grille de points et halo qui suit la souris.
export default function AnimatedBackground() {
  const glow = useRef(null);

  useEffect(() => {
    const move = (e) => {
      if (!glow.current) return;
      glow.current.style.setProperty('--mx', `${e.clientX}px`);
      glow.current.style.setProperty('--my', `${e.clientY}px`);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <div className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full bg-tertiary-container/35 blur-[120px] animate-blob1" />
      <div className="absolute top-1/4 -right-32 w-[38rem] h-[38rem] rounded-full bg-secondary-container/35 blur-[140px] animate-blob2" />
      <div className="absolute -bottom-40 left-1/4 w-[32rem] h-[32rem] rounded-full bg-primary-container/25 blur-[130px] animate-blob3" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(rgba(231,222,250,0.14) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%)',
        }}
      />
      <div ref={glow} className="cursor-glow absolute inset-0" />
    </div>
  );
}
