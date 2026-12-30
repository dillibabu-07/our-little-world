import { motion } from 'framer-motion';

export default function SectionHeader({ kicker, title, subtitle, align = 'center' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className={`mb-12 ${align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl'}`}
    >
      {kicker && (
        <span className="font-handwriting text-2xl sm:text-3xl text-[var(--accent-pink)] block mb-1">
          {kicker}
        </span>
      )}
      <h2 className="font-serif-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-tight text-[var(--text-primary)]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          {subtitle}
        </p>
      )}
      <div
        className={`mt-5 flex items-center gap-2 ${align === 'center' ? 'justify-center' : 'justify-start'}`}
      >
        <span className="h-[2px] w-10 rounded-full bg-pink-300/70 dark:bg-pink-400/40" />
        <span className="text-pink-400 text-xs">✦</span>
        <span className="h-[2px] w-10 rounded-full bg-purple-300/70 dark:bg-purple-400/40" />
      </div>
    </motion.div>
  );
}
