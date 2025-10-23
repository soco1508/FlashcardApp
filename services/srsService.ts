
import { Card, ReviewRating } from '../types';

const MIN_EASE_FACTOR = 1.3;

export function calculateNextReview(card: Card, rating: ReviewRating): Partial<Card> {
  const now = new Date();
  let newInterval: number;
  let newEaseFactor = card.easeFactor;

  if (rating === 'again') {
    newInterval = 0; // Special value, handled in study session to re-queue immediately.
    newEaseFactor = Math.max(MIN_EASE_FACTOR, card.easeFactor - 0.2);
  } else {
    // Handling first-time reviews (or cards reset with 'again')
    if (card.interval === 0) {
        switch (rating) {
            case 'hard':
                newInterval = 1; // See tomorrow
                break;
            case 'good':
                newInterval = 1; // See tomorrow
                break;
            case 'easy':
                newInterval = 4; // See in 4 days
                break;
        }
    } 
    // Handling subsequent reviews
    else {
        switch (rating) {
            case 'hard':
                newInterval = card.interval * 1.2;
                newEaseFactor = Math.max(MIN_EASE_FACTOR, card.easeFactor - 0.15);
                break;
            case 'good':
                newInterval = card.interval * card.easeFactor;
                break;
            case 'easy':
                newInterval = card.interval * card.easeFactor * 1.3;
                newEaseFactor = card.easeFactor + 0.15;
                break;
        }
    }
  }

  // Ensure interval doesn't get stuck at 0 or become fractional for non-'again' ratings
  if (rating !== 'again' && newInterval < 1) {
    newInterval = 1;
  }

  // Cap interval to a reasonable max, e.g., 10 years, and round it.
  newInterval = Math.min(Math.round(newInterval), 3650);

  const newDueDate = new Date();
  // Add interval days, but only if interval is > 0. 
  // If interval is 0 ('again'), it's due now.
  if (newInterval > 0) {
    newDueDate.setDate(newDueDate.getDate() + newInterval);
  }

  return {
    dueDate: newDueDate.toISOString(),
    interval: newInterval,
    easeFactor: newEaseFactor,
  };
}
