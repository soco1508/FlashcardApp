import React, { useState, useEffect, useCallback } from "react";
import { Card, Deck, ReviewRating } from "../types";
import { calculateNextReview } from "../services/srsService";
import SpeakerIcon from "./icons/SpeakerIcon";
import EditIcon from "./icons/EditIcon";
import { createPcmWavUrl } from "../services/audioService";

type StudySessionProps = {
  deck: Deck;
  cardsToStudy: Card[];
  onUpdateCard: (card: Card) => void;
  onFinish: () => void;
  onEditCard: (card: Card) => void;
};

const StudySession: React.FC<StudySessionProps> = ({
  deck,
  cardsToStudy,
  onUpdateCard,
  onFinish,
  onEditCard,
}) => {
  const [showAnswer, setShowAnswer] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [feedback, setFeedback] = useState<ReviewRating | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [sessionQueue, setSessionQueue] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    // Initialize the session queue only on mount.
    // This prevents the parent component's re-renders from interfering
    // with the state of the current study session.
    const sortedCards = [...cardsToStudy].sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );
    setSessionQueue(sortedCards);
    setIsLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentCard = sessionQueue[0];

  useEffect(() => {
    // Reset state for the new card
    setAudio(null);
    setIsPlaying(false);

    if (!currentCard || !currentCard.audioBase64) {
      return;
    }

    let objectUrl: string | null = null;
    let audioEl: HTMLAudioElement | null = null;

    try {
      objectUrl = createPcmWavUrl(currentCard.audioBase64);
      audioEl = new Audio(objectUrl);
      setAudio(audioEl);

      const handlePlay = () => setIsPlaying(true);
      const handleEnd = () => setIsPlaying(false);
      const handleError = (e: Event) => {
        console.error("Audio playback error:", e);
        setIsPlaying(false);
      };

      audioEl.addEventListener("play", handlePlay);
      audioEl.addEventListener("ended", handleEnd);
      audioEl.addEventListener("pause", handleEnd);
      audioEl.addEventListener("error", handleError);

      // Return a cleanup function specific to this effect instance
      return () => {
        if (audioEl) {
          audioEl.removeEventListener("play", handlePlay);
          audioEl.removeEventListener("ended", handleEnd);
          audioEl.removeEventListener("pause", handleEnd);
          audioEl.removeEventListener("error", handleError);
          audioEl.pause(); // Stop any playback
        }
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      };
    } catch (error) {
      console.error("Failed to create audio URL:", error);
      setAudio(null);
    }
  }, [currentCard]);

  const formatIntervalForFeedback = (
    interval: number,
    rating: ReviewRating
  ): string => {
    if (rating === "again") return "Okay, we'll see this again soon.";
    if (interval === 0) return "Got it. We'll review this again shortly.";
    if (interval === 1) return "See you tomorrow!";
    return `Great! See you in ${interval} days.`;
  };

  const handleReview = useCallback(
    (rating: ReviewRating) => {
      if (!currentCard || feedback) return; // Prevent multiple clicks during feedback

      setFeedback(rating); // Trigger visual feedback

      const updates = calculateNextReview(currentCard, rating);
      const updatedCard = { ...currentCard, ...updates };
      const message = formatIntervalForFeedback(updates.interval!, rating);
      setFeedbackMessage(message);

      onUpdateCard(updatedCard);

      const isLastCard = sessionQueue.length === 1 && rating !== "again";

      // After a delay, transition to the next card or the finish screen
      setTimeout(() => {
        if (isLastCard) {
          // It's the last card, so just update the queue to show the finish screen.
          // No need for the flip animation.
          setSessionQueue((prev) => prev.slice(1));
        } else {
          // Start the transition for the next card: hide content and flip card back to front
          setIsTransitioning(true);
          setShowAnswer(false);

          // After the flip animation, update the card content and make it visible again.
          setTimeout(() => {
            if (rating === "again") {
              // Move the *updated* card to the back of the queue to see again soon.
              setSessionQueue((prev) => [...prev.slice(1), updatedCard]);
            } else {
              setSessionQueue((prev) => prev.slice(1));
            }

            // Reset state for the new card
            setFeedback(null);
            setFeedbackMessage(null);
            setIsTransitioning(false); // This makes the new card content visible
          }, 500); // Matches the flip animation duration
        }
      }, 1200); // Delay to show feedback message
    },
    [currentCard, feedback, onUpdateCard, sessionQueue]
  );

  const playAudio = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation(); // Prevent card from flipping when clicking audio button
      if (!audio) return;
      audio.currentTime = 0; // Restart audio if clicked again while playing
      audio.play().catch((err) => console.error("Error playing audio:", err));
    },
    [audio]
  );

  // Autoplay audio when answer is revealed
  useEffect(() => {
    if (showAnswer) {
      // Small delay to let the card flip animation start
      const timer = setTimeout(() => {
        playAudio();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [showAnswer, playAudio]);

  // Keyboard shortcuts effect
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if typing in an input
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (!showAnswer) {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          setShowAnswer(true);
        }
      } else if (!feedback) {
        // Rating phase
        switch (event.key) {
          case "1":
            handleReview("again");
            break;
          case "2":
            handleReview("hard");
            break;
          case "3":
            handleReview("good");
            break;
          case "4":
            handleReview("easy");
            break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showAnswer, feedback, handleReview]);

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card from flipping
    if (currentCard) {
      onEditCard(currentCard);
    }
  };

  const getFeedbackBorderColor = (rating: ReviewRating | null) => {
    if (!rating) return "border-transparent";
    switch (rating) {
      case "again":
        return "border-red-500";
      case "hard":
        return "border-orange-500";
      case "good":
        return "border-green-500";
      case "easy":
        return "border-blue-500";
      default:
        return "border-transparent";
    }
  };

  const handleCardClick = () => {
    if (!showAnswer) {
      setShowAnswer(true);
    }
  };

  if (isLoading) {
    // This state is now only for the initial load of the session.
    return (
      <div className="flex flex-col items-center justify-center p-4 min-h-screen">
        <div className="text-center p-8 max-w-2xl mx-auto">
          <p>Loading session...</p>
        </div>
      </div>
    );
  }

  if (sessionQueue.length === 0) {
    return (
      <div className="text-center p-8 max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-green-400 mb-4">
          Congratulations!
        </h2>
        <p className="text-slate-300 mb-8">
          You have finished all due cards in this deck for now.
        </p>
        <button
          onClick={onFinish}
          className="px-6 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors"
        >
          Back to Decks
        </button>
      </div>
    );
  }

  const audioButtonClass = `absolute bottom-6 right-6 p-2 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-800 ${
    isPlaying
      ? "text-cyan-300 bg-cyan-900/70 scale-110"
      : "text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50"
  }`;

  const contentVisibilityClass = isTransitioning
    ? "opacity-0"
    : "opacity-100 transition-opacity duration-200";

  return (
    <div className="flex flex-col items-center justify-center p-4 min-h-screen">
      <div className="w-full max-w-2xl perspective-1000">
        <button
          onClick={onFinish}
          className="mb-4 text-cyan-400 hover:text-cyan-300"
        >
          &larr; Back to Decks
        </button>
        <div className="relative">
          <div
            onClick={handleCardClick}
            className={`card-flipper bg-slate-800 rounded-lg shadow-2xl min-h-[350px] relative border-4 ${
              !showAnswer ? "cursor-pointer" : ""
            } ${getFeedbackBorderColor(feedback)}`}
            style={{
              transformStyle: "preserve-3d",
              transform: showAnswer ? "rotateX(180deg)" : "rotateX(0deg)",
            }}
          >
            {/* Front of Card */}
            <div className="absolute inset-0 w-full h-full p-8 backface-hidden flex flex-col">
              <div
                className={`w-full h-full flex flex-col ${contentVisibilityClass}`}
              >
                <div className="flex justify-between items-start">
                  <div className="text-slate-400 text-sm">{deck.name}</div>
                  {currentCard && (
                    <button
                      onClick={handleEditClick}
                      className="p-2 -mr-2 -mt-2 text-slate-400 rounded-full hover:bg-slate-700 hover:text-cyan-400 transition-colors"
                      title="Edit this card"
                      aria-label="Edit this card"
                    >
                      <EditIcon className="w-5 h-5" />
                    </button>
                  )}
                </div>
                <div className="flex-grow flex items-center justify-center">
                  <p className="text-4xl font-bold text-center">
                    {currentCard.front}
                  </p>
                </div>
                {audio && (
                  <button
                    onClick={playAudio}
                    className={audioButtonClass}
                    aria-label="Play pronunciation"
                  >
                    <SpeakerIcon className="w-8 h-8" />
                  </button>
                )}
              </div>
            </div>

            {/* Back of Card */}
            <div
              className="absolute inset-0 w-full h-full p-8 backface-hidden flex flex-col"
              style={{ transform: "rotateX(180deg)" }}
            >
              <div
                className={`w-full h-full flex flex-col ${contentVisibilityClass}`}
              >
                <div className="flex justify-between items-start">
                  <div className="text-slate-400 text-sm">{deck.name}</div>
                  {currentCard && (
                    <button
                      onClick={handleEditClick}
                      className="p-2 -mr-2 -mt-2 text-slate-400 rounded-full hover:bg-slate-700 hover:text-cyan-400 transition-colors"
                      title="Edit this card"
                      aria-label="Edit this card"
                    >
                      <EditIcon className="w-5 h-5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-col h-full justify-center space-y-4 overflow-y-auto py-4">
                  {currentCard.imageBase64 && (
                    <div className="flex-shrink-0 mb-2">
                      <img
                        src={`data:image/jpeg;base64,${currentCard.imageBase64}`}
                        alt={`Illustration for ${currentCard.front}`}
                        className="max-h-48 w-auto object-contain rounded-lg mx-auto bg-slate-700"
                      />
                    </div>
                  )}
                  <p className="text-2xl font-bold text-center border-b border-slate-700 pb-3">
                    {currentCard.front}
                  </p>
                  <p className="text-xl text-center text-cyan-300">
                    {currentCard.back}
                  </p>
                  <p className="text-lg text-center text-slate-400 italic">
                    "{currentCard.example}"
                  </p>
                </div>
                {audio && (
                  <button
                    onClick={playAudio}
                    className={audioButtonClass}
                    aria-label="Play pronunciation"
                  >
                    <SpeakerIcon className="w-8 h-8" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 min-h-[72px] flex items-center justify-center">
          {showAnswer ? (
            feedbackMessage ? (
              <div className="p-4 text-center transition-opacity duration-300 animate-fade-in">
                <p className="font-semibold text-lg text-slate-300">
                  {feedbackMessage}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                <button
                  onClick={() => handleReview("again")}
                  disabled={!!feedback}
                  className="p-4 bg-red-800 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 relative"
                >
                  Again
                  <kbd className="absolute bottom-1 right-2 text-xs font-sans font-semibold text-slate-400">
                    1
                  </kbd>
                </button>
                <button
                  onClick={() => handleReview("hard")}
                  disabled={!!feedback}
                  className="p-4 bg-orange-700 rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 relative"
                >
                  Hard
                  <kbd className="absolute bottom-1 right-2 text-xs font-sans font-semibold text-slate-400">
                    2
                  </kbd>
                </button>
                <button
                  onClick={() => handleReview("good")}
                  disabled={!!feedback}
                  className="p-4 bg-green-700 rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 relative"
                >
                  Good
                  <kbd className="absolute bottom-1 right-2 text-xs font-sans font-semibold text-slate-400">
                    3
                  </kbd>
                </button>
                <button
                  onClick={() => handleReview("easy")}
                  disabled={!!feedback}
                  className="p-4 bg-blue-700 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 relative"
                >
                  Easy
                  <kbd className="absolute bottom-1 right-2 text-xs font-sans font-semibold text-slate-400">
                    4
                  </kbd>
                </button>
              </div>
            )
          ) : (
            <div className="text-center text-slate-400 animate-fade-in">
              Press{" "}
              <kbd className="px-2 py-1 text-xs font-semibold text-slate-300 bg-slate-700 border border-slate-600 rounded-md">
                Space
              </kbd>{" "}
              to show answer
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudySession;

// CSS for the flip effect, particles, and other animations
const style = document.createElement("style");
style.innerHTML = `
.perspective-1000 { perspective: 1000px; }
.backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.card-flipper {
  transition: transform 0.6s cubic-bezier(0.645, 0.045, 0.355, 1);
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fadeIn 0.3s ease-out forwards;
}
`;
document.head.appendChild(style);
