export const motion = {
  ease: { out: [0.22, 1, 0.36, 1], inOut: [0.65, 0, 0.35, 1], expo: 'expo.out' },
  duration: { micro: 0.18, small: 0.35, medium: 0.6, large: 0.9, cinematic: 1.4, reduced: 0.2 },
  stagger: { chars: 0.018, words: 0.04, lines: 0.08 },
} as const
