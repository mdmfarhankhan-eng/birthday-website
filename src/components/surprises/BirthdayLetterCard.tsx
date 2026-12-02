import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { soundEngine } from '../../audio/soundEngine';

interface BirthdayLetterCardProps {
  alreadyOpened?: boolean;
  onLetterOpened?: () => void;
  closeLabel?: string;
  onClose: () => void;
}

export function BirthdayLetterCard({
  alreadyOpened = false,
  onLetterOpened,
  closeLabel = 'One last thing 🎂',
  onClose,
}: BirthdayLetterCardProps) {
  const [opened, setOpened] = useState(alreadyOpened);

  const handleOpen = () => {
    soundEngine.playMagic();
    setOpened(true);
    onLetterOpened?.();
  };

  return (
    <div className="relative z-10">
      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="envelope"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="text-center py-2"
          >
            <p className="font-script text-2xl sm:text-[26px] font-bold text-[#f4688f] leading-none">
              a little something ✨
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-1.5 leading-tight">
              There&apos;s <br className="sm:hidden" />
              something <span className="italic text-[#ff6893]">for you</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#6d6272] mt-2">
              A tiny birthday surprise, made just for you.
            </p>

            {/* Cream Parchment Envelope with Lavender Bow, Florals & Heart Wax Seal (Screenshot 5) */}
            <button
              type="button"
              onClick={handleOpen}
              aria-label="Open wax-sealed birthday envelope"
              className="mt-5 mx-auto block w-full max-w-[310px] cursor-pointer group focus:outline-none"
            >
              <svg
                viewBox="0 0 320 220"
                className="w-full h-auto drop-shadow-[0_18px_28px_rgba(128,94,116,0.18)] group-hover:scale-[1.025] transition-transform duration-300"
              >
                <defs>
                  <linearGradient id="env-body" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fbf0de" />
                    <stop offset="100%" stopColor="#edd6b5" />
                  </linearGradient>
                  <linearGradient id="env-flap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff7eb" />
                    <stop offset="100%" stopColor="#f3dfc1" />
                  </linearGradient>
                  <radialGradient id="wax-heart" cx="38%" cy="32%">
                    <stop offset="0%" stopColor="#ffb3c6" />
                    <stop offset="55%" stopColor="#ff7c9d" />
                    <stop offset="100%" stopColor="#e4577d" />
                  </radialGradient>
                </defs>

                {/* Main Cream Envelope Body */}
                <rect x="20" y="34" width="272" height="162" rx="14" fill="url(#env-body)" stroke="#dfc097" strokeWidth="1.8" />

                {/* Bottom Fold */}
                <path d="M22 188 L156 106 L290 188 Q286 196 278 196 L34 196 Q26 196 22 188 Z" fill="#f5e2c4" stroke="#e2c39a" strokeWidth="1.2" />

                {/* Left Floral Sprig Printed on Wing */}
                <g transform="translate(52, 125)" opacity="0.88">
                  <path d="M0 16 Q-4 2 2 -14" fill="none" stroke="#85a675" strokeWidth="1.6" strokeLinecap="round" />
                  <ellipse cx="-5" cy="2" rx="4" ry="2" transform="rotate(-35 -5 2)" fill="#98b885" />
                  <ellipse cx="6" cy="5" rx="4" ry="2" transform="rotate(35 6 5)" fill="#98b885" />
                  <circle cx="-8" cy="-8" r="3" fill="#ff9eb8" />
                  <circle cx="-12" cy="-5" r="2.6" fill="#ff9eb8" />
                  <circle cx="4" cy="-14" r="3.4" fill="#b49be8" />
                  <circle cx="0" cy="-18" r="2.8" fill="#b49be8" />
                  <path d="M-2 -26 C-5 -30, -10 -27, -6 -22 C-4 -20, -2 -19, -2 -19 C-2 -19, 0 -20, 2 -22 C6 -27, 1 -30, -2 -26 Z" fill="#ff96b0" />
                </g>

                {/* Right Floral Sprig Printed on Wing */}
                <g transform="translate(260, 125) scale(-1, 1)" opacity="0.88">
                  <path d="M0 16 Q-4 2 2 -14" fill="none" stroke="#85a675" strokeWidth="1.6" strokeLinecap="round" />
                  <ellipse cx="-5" cy="2" rx="4" ry="2" transform="rotate(-35 -5 2)" fill="#98b885" />
                  <ellipse cx="6" cy="5" rx="4" ry="2" transform="rotate(35 6 5)" fill="#98b885" />
                  <circle cx="-8" cy="-8" r="3" fill="#ff9eb8" />
                  <circle cx="4" cy="-14" r="3.4" fill="#b49be8" />
                  <path d="M-2 -26 C-5 -30, -10 -27, -6 -22 C-4 -20, -2 -19, -2 -19 C-2 -19, 0 -20, 2 -22 C6 -27, 1 -30, -2 -26 Z" fill="#ff96b0" />
                </g>

                {/* Top Envelope Flap */}
                <path d="M22 44 Q24 34 34 34 L278 34 Q288 34 290 44 L164 126 Q156 132 148 126 Z" fill="url(#env-flap)" stroke="#dfc097" strokeWidth="1.5" />

                {/* Delicate Lavender & Baby's-Breath Bouquet Tucked Behind Seal */}
                <g transform="translate(156, 114)">
                  <path d="M0 8 Q14 -28 24 -56" fill="none" stroke="#87a472" strokeWidth="2" strokeLinecap="round" />
                  <path d="M0 8 Q2 -26 4 -52" fill="none" stroke="#87a472" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M0 8 Q22 -18 38 -36" fill="none" stroke="#99b683" strokeWidth="1.6" strokeLinecap="round" />
                  <ellipse cx="22" cy="-54" rx="4" ry="6" transform="rotate(20 22 -54)" fill="#a88be2" />
                  <ellipse cx="18" cy="-44" rx="3.8" ry="5.5" transform="rotate(20 18 -44)" fill="#b99ef0" />
                  <ellipse cx="14" cy="-34" rx="3.5" ry="5" transform="rotate(20 14 -34)" fill="#a88be2" />
                  <ellipse cx="4" cy="-49" rx="3.5" ry="5" fill="#9a7cd6" />
                  <ellipse cx="2" cy="-39" rx="3.5" ry="5" fill="#b99ef0" />
                  <circle cx="38" cy="-36" r="3.5" fill="#fffaf2" stroke="#e5d7be" strokeWidth="0.8" />
                  <circle cx="31" cy="-29" r="3" fill="#fffaf2" stroke="#e5d7be" strokeWidth="0.8" />
                  <circle cx="28" cy="-40" r="2.8" fill="#fffaf2" stroke="#e5d7be" strokeWidth="0.8" />
                  {/* Stems extending below seal */}
                  <line x1="-2" y1="8" x2="-12" y2="38" stroke="#87a472" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="2" y1="8" x2="10" y2="38" stroke="#87a472" strokeWidth="1.8" strokeLinecap="round" />
                </g>

                {/* Lavender Satin Ribbon Bow */}
                <g transform="translate(156, 122)">
                  <path d="M0 0 Q-34 -18 -42 -2 Q-42 18 -4 6 Z" fill="#cfb9f0" stroke="#b398de" strokeWidth="1.2" />
                  <path d="M0 0 Q34 -18 42 -2 Q42 18 4 6 Z" fill="#cfb9f0" stroke="#b398de" strokeWidth="1.2" />
                  <path d="M-4 6 L-30 46 L-18 42 L-12 52 L-2 8 Z" fill="#c3aae8" stroke="#b398de" strokeWidth="1" />
                  <path d="M4 6 L30 46 L18 42 L12 52 L2 8 Z" fill="#c3aae8" stroke="#b398de" strokeWidth="1" />
                </g>

                {/* Glossy Pink Heart Wax Seal */}
                <g transform="translate(156, 118)">
                  <circle cx="0" cy="3" r="22" fill="rgba(140, 82, 108, 0.22)" />
                  <path
                    d="M0 -13 C-10 -24, -26 -16, -20 0 C-15 12, 0 21, 0 21 C0 21, 15 12, 20 0 C26 -16, 10 -24, 0 -13 Z"
                    fill="url(#wax-heart)"
                    stroke="#f79cb4"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M0 -7 C-6 -14, -15 -9, -11 0 C-8 7, 0 12, 0 12 C0 12, 8 7, 11 0 C15 -9, 6 -14, 0 -7 Z"
                    fill="none"
                    stroke="#ffd4e0"
                    strokeWidth="1.4"
                  />
                </g>

                {/* Cute Floating Pink Satin Bow at Bottom-Right */}
                <g transform="translate(292, 184) rotate(12) scale(0.75)">
                  <path d="M0 0 Q-18 -12 -22 0 Q-18 12 0 4 Z" fill="#ffc2d4" stroke="#f09ab6" strokeWidth="1" />
                  <path d="M0 0 Q18 -12 22 0 Q18 12 0 4 Z" fill="#ffc2d4" stroke="#f09ab6" strokeWidth="1" />
                  <path d="M-2 3 L-12 22 L-4 18 Z" fill="#ffb3c9" />
                  <path d="M2 3 L12 22 L4 18 Z" fill="#ffb3c9" />
                  <circle cx="0" cy="1" r="4" fill="#ff9ebb" />
                </g>
              </svg>
            </button>

            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={handleOpen}
                className="surprise-btn-pink min-h-[48px] px-7 py-3 text-sm font-bold inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span className="w-6 h-6 rounded-full bg-white/30 flex items-center justify-center text-xs shadow-inner">
                  ♥
                </span>
                <span>Open your surprise ✨</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="letter"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            {/* Textured Cream Parchment Letter Card (Screenshot 1) */}
            <div className="relative mx-auto max-w-md">
              {/* Decorative Top-Left Pastel Pink Ribbon Bow */}
              <svg
                aria-hidden="true"
                viewBox="0 0 60 60"
                className="pointer-events-none absolute -top-4 -left-4 z-20 w-12 h-12 drop-shadow-sm"
              >
                <path d="M28 24 Q10 10 8 22 Q12 32 26 26 Z" fill="#ffc2d4" stroke="#f09cb5" strokeWidth="1.2" />
                <path d="M28 24 Q46 10 48 22 Q44 32 30 26 Z" fill="#ffc2d4" stroke="#f09cb5" strokeWidth="1.2" />
                <path d="M26 26 Q18 42 12 48 L20 46 Z" fill="#ffb0c7" />
                <path d="M30 26 Q38 42 44 48 L36 46 Z" fill="#ffb0c7" />
                <circle cx="28" cy="24" r="4.5" fill="#ff9cb9" />
              </svg>

              {/* Decorative Top-Right Floral Bouquet */}
              <svg
                aria-hidden="true"
                viewBox="0 0 80 84"
                className="pointer-events-none absolute -top-5 -right-4 z-20 w-16 h-16 drop-shadow-sm"
              >
                {/* Lavender & Leaves */}
                <path d="M38 48 L22 14" stroke="#85a374" strokeWidth="2" strokeLinecap="round" />
                <path d="M40 48 L56 16" stroke="#85a374" strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="22" cy="14" rx="4" ry="7" transform="rotate(-18 22 14)" fill="#a587dc" />
                <ellipse cx="56" cy="16" rx="4" ry="7" transform="rotate(18 56 16)" fill="#a587dc" />
                {/* Cream Wrapping Cone */}
                <polygon points="22,42 58,42 40,74" fill="#f3dfc1" stroke="#dcc099" strokeWidth="1.2" />
                {/* Peach Roses & White Daisies */}
                <circle cx="40" cy="34" r="10" fill="#ffb78e" stroke="#f29768" strokeWidth="1" />
                <circle cx="40" cy="34" r="5" fill="#ffc8a8" />
                <circle cx="27" cy="38" r="7" fill="#ffd29d" />
                <circle cx="53" cy="38" r="6.5" fill="#fffaf2" />
                <circle cx="53" cy="38" r="2.5" fill="#ffd166" />
                {/* Cream Ribbon */}
                <path d="M32 58 L48 58 L44 63 L36 63 Z" fill="#fff5df" stroke="#d9c29c" strokeWidth="0.8" />
              </svg>

              {/* Decorative Bottom-Left Smiling Star */}
              <svg
                aria-hidden="true"
                viewBox="0 0 40 40"
                className="pointer-events-none absolute -bottom-3 -left-3 z-20 w-9 h-9 drop-shadow-sm"
              >
                <path
                  d="M20 3 L24.8 13.4 L36 14.8 L27.6 22.6 L29.8 33.8 L20 28.2 L10.2 33.8 L12.4 22.6 L4 14.8 L15.2 13.4 Z"
                  fill="#ffe073"
                  stroke="#f4be41"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <circle cx="16.5" cy="19" r="1.3" fill="#5e4326" />
                <circle cx="23.5" cy="19" r="1.3" fill="#5e4326" />
                <path d="M17.5 22.5 Q20 24.8 22.5 22.5" fill="none" stroke="#5e4326" strokeWidth="1.3" strokeLinecap="round" />
              </svg>

              <div className="parchment-paper parchment-scroll rounded-2xl p-5 sm:p-8 max-h-[52dvh] sm:max-h-[58dvh] overflow-y-auto text-left">
                <p className="font-script text-xl sm:text-2xl font-bold text-[#f4688f] leading-none">
                  a letter, just for you
                </p>

                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-1 leading-tight">
                  For you, <span className="italic text-[#ff6893]">Arushi</span>
                </h2>

                {/* Yellow Wavy Underline */}
                <svg viewBox="0 0 180 12" className="w-40 h-3 mt-1 text-[#ffe066]" fill="none" aria-hidden="true">
                  <path
                    d="M2 7 Q14 2 26 7 T50 7 T74 7 T98 7 T122 7 T146 7 T170 7"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="mt-4 space-y-4 text-sm sm:text-[15px] leading-relaxed text-[#4b3e4f] font-editorial">
                  <p>
                    <span className="float-left mr-2 mt-0.5 font-editorial italic font-bold text-4xl leading-none text-[#ff6893]">
                      H
                    </span>
                    appy Birthday to my dearest Allu ❤️ i wish you a very very happy birthday
                  </p>
                  <p>
                    You are so important to me that I want to see your smiling face all the time
                    and see my reflection in your eyes. Even in my final moment, the only thing I
                    want is to see you . The only thing I would carry through death is our
                    beautiful memories, Even if I were to forget everything else in the future, i
                    could never forget the way you look at me, but now i can feel it and see it in
                    you . All my love starts with you, and ends with you.
                  </p>
                  <p>
                    As you know, we have seen many ups and downs and faced many problems, but trust
                    me , together we can face much bigger challenges than those. Thank you so much
                    , Arushi for coming into my life , Because of you , I get to experience such
                    wonderful things . Because of you, i know what it feels like to be loved, Thank
                    you so much jannu ☺️💖
                  </p>
                </div>

                <div className="mt-6 text-right">
                  <p className="text-xs sm:text-sm italic text-[#6d6272] font-editorial">with love,</p>
                  <p className="font-script text-2xl sm:text-3xl font-bold text-[#ff6893] leading-tight mt-0.5">
                    Someone Special
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={onClose}
                className="surprise-btn-pink min-h-[48px] px-7 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>{closeLabel}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
