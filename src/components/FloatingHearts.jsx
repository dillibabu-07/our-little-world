import { useMemo } from 'react';

export default function FloatingHearts() {
  const hearts = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${(i * 7.3 + 4) % 94}%`,
        size: 12 + (i % 4) * 5,
        duration: 18 + (i % 5) * 4.5,
        delay: -(i * 2.7),
        glyph: i % 4 === 0 ? '💗' : i % 4 === 1 ? '🌸' : i % 4 === 2 ? '🤍' : '💕',
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {hearts.map((h) => (
        <span
          key={h.id}
          className="floating-heart absolute -bottom-10 select-none opacity-30 dark:opacity-20"
          style={{
            left: h.left,
            fontSize: `${h.size}px`,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
          }}
        >
          {h.glyph}
        </span>
      ))}
    </div>
  );
}
