import type { VoiceProfile } from "./document";

const PROFILE_HINTS: Record<VoiceProfile, RegExp[]> = {
  male: [
    /\b(daniel|david|mark|alex|george|oliver|arthur|ryan|guy|aaron|fred|lee|rishi)\b/i,
    /\bmale\b/i,
  ],
  female: [
    /\b(samantha|victoria|karen|moira|tessa|zira|hazel|susan|aria|jenny|libby|sonia|veena)\b/i,
    /\bfemale\b/i,
  ],
  professional: [
    /\b(natural|neural|online|enhanced|premium|google us english|google uk english)\b/i,
    /\b(samantha|daniel|aria|guy|serena)\b/i,
  ],
};

export function selectVoice(
  voices: SpeechSynthesisVoice[],
  profile: VoiceProfile
): { voice: SpeechSynthesisVoice | null; fallbackUsed: boolean } {
  if (voices.length === 0) {
    return { voice: null, fallbackUsed: true };
  }

  const englishVoices = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  for (const pattern of PROFILE_HINTS[profile]) {
    const match = pool.find((v) => pattern.test(v.name));
    if (match) {
      return { voice: match, fallbackUsed: false };
    }
  }

  const defaultVoice = pool.find((v) => v.default) ?? pool[0];
  return { voice: defaultVoice, fallbackUsed: true };
}
