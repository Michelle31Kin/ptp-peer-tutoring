// PTP payout rules. Change them here and every page updates.
export const TUTOR_SHARE = 0.7; // tutor gets 70% of what each completed session cost
export const RATING_BONUS = 0.05; // +5% of the session cost...
export const BONUS_MIN_RATING = 4.5; // ...when the tutor's average rating is at least this

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// What one completed booking is worth after the timer (falls back to full price).
export const sessionValue = (b) => round2(b.chargedAmount ?? b.amount);

export function payoutFor(bookings, ratingAvg = 0, ratingCount = 0) {
  const collected = round2(bookings.reduce((s, b) => s + sessionValue(b), 0));
  const bonusApplies = ratingCount > 0 && ratingAvg >= BONUS_MIN_RATING;
  const share = round2(collected * TUTOR_SHARE);
  const bonus = bonusApplies ? round2(collected * RATING_BONUS) : 0;
  return { sessions: bookings.length, collected, share, bonus, bonusApplies, total: round2(share + bonus) };
}

export const RULES = { tutorShare: TUTOR_SHARE, ratingBonus: RATING_BONUS, bonusMinRating: BONUS_MIN_RATING };
