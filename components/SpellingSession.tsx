
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Deck, Card } from '../types';
import { generateAudio } from '../services/geminiService';
import { createPcmWavUrl } from '../services/audioService';
import SpinnerIcon from './icons/SpinnerIcon';

const SpeakerIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
    </svg>
);

const CheckIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
);

const XIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

type SpellingSessionProps = {
  deck: Deck;
  cards: Card[];
  onFinish: () => void;
};

type AnswerState = 'unanswered' | 'correct' | 'incorrect';
const ROUND_SIZE = 7;
const MIN_ROUND_SIZE = 3;

// FIX: Changed to a const arrow function to resolve generic type inference issues in TSX.
const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

const SpellingSession: React.FC<SpellingSessionProps> = ({ deck, cards, onFinish }) => {
    const [cardRounds, setCardRounds] = useState<Card[][]>([]);
    const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
    const [roundQueue, setRoundQueue] = useState<Card[]>([]);
    const [currentCardIndexInRound, setCurrentCardIndexInRound] = useState(0);
    
    const [userInput, setUserInput] = useState('');
    const [answerState, setAnswerState] = useState<AnswerState>('unanswered');
    const [score, setScore] = useState(0);
    const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
    const [isLoadingAudio, setIsLoadingAudio] = useState(false);
    const [showContinuePrompt, setShowContinuePrompt] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
        const shuffled = shuffleArray<Card>(cards);
        const chunks: Card[][] = [];
        if (shuffled.length <= ROUND_SIZE) {
            chunks.push(shuffled);
        } else {
            for (let i = 0; i < shuffled.length; i += ROUND_SIZE) {
                chunks.push(shuffled.slice(i, i + ROUND_SIZE));
            }
            if (chunks.length > 1 && chunks[chunks.length - 1].length < MIN_ROUND_SIZE) {
                const lastChunk = chunks.pop()!;
                chunks[chunks.length - 1].push(...lastChunk);
            }
        }
        setCardRounds(chunks);
        setCurrentRoundIndex(0);
        setScore(0);
    }, [cards]);
    
    useEffect(() => {
        if (cardRounds.length > 0 && currentRoundIndex < cardRounds.length) {
            setRoundQueue(cardRounds[currentRoundIndex]);
            setCurrentCardIndexInRound(0);
            setAnswerState('unanswered');
            setUserInput('');
            setShowContinuePrompt(false);
        }
    }, [cardRounds, currentRoundIndex]);

    const currentCard = useMemo(() => roundQueue[currentCardIndexInRound], [roundQueue, currentCardIndexInRound]);
    const isSessionFinished = currentRoundIndex >= cardRounds.length && cardRounds.length > 0;
    const isRoundFinished = useMemo(() => roundQueue.length > 0 && currentCardIndexInRound >= roundQueue.length, [roundQueue, currentCardIndexInRound]);

    useEffect(() => {
        if (isRoundFinished) {
            const isLastRound = currentRoundIndex >= cardRounds.length - 1;
            if (isLastRound) {
                setCurrentRoundIndex(prev => prev + 1); // Triggers isSessionFinished
            } else {
                setShowContinuePrompt(true);
            }
        }
    }, [isRoundFinished, currentRoundIndex, cardRounds.length]);

    
    useEffect(() => {
        if (!currentCard || isSessionFinished) return;
        let objectUrl: string | null = null;
        const setupAudio = async () => {
            setIsLoadingAudio(true);
            setAudio(null);
            try {
                let audioB64 = currentCard.audioBase64 || await generateAudio(currentCard.front);
                if (audioB64) {
                    objectUrl = createPcmWavUrl(audioB64);
                    const audioEl = new Audio(objectUrl);
                    setAudio(audioEl);
                    audioEl.play().catch(e => console.warn("Audio autoplay prevented by browser.", e));
                }
            } catch (error) {
                console.error("Failed to load or generate audio", error);
            } finally {
                setIsLoadingAudio(false);
            }
        };
        setupAudio();
        return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [currentCard, isSessionFinished]);

    const playAudio = useCallback(() => {
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.error("Error playing audio:", e));
        }
    }, [audio]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Control' && !event.repeat) {
                event.preventDefault();
                playAudio();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [playAudio]);

    useEffect(() => {
        if (!isRoundFinished && answerState === 'unanswered') {
            inputRef.current?.focus();
        }
    }, [currentCardIndexInRound, isRoundFinished, answerState]);

    const advanceToNextCard = useCallback(() => {
        setAnswerState('unanswered');
        setUserInput('');
        setCurrentCardIndexInRound(i => i + 1);
    }, []);

    const handleCheckAnswer = () => {
        if (answerState !== 'unanswered' || !userInput.trim() || !currentCard) return;
        const isCorrect = userInput.trim().toLowerCase() === currentCard.front.toLowerCase();
        if (isCorrect) {
            setAnswerState('correct');
            setScore(s => s + 1);
            setTimeout(advanceToNextCard, 1000);
        } else {
            setAnswerState('incorrect');
        }
    };

    const handleContinue = () => {
        setShowContinuePrompt(false);
        setCurrentRoundIndex(prev => prev + 1);
    };
    
    const restartSession = () => {
        // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
        const shuffled = shuffleArray<Card>(cards);
        const chunks: Card[][] = [];
        if (shuffled.length <= ROUND_SIZE) {
            chunks.push(shuffled);
        } else {
            for (let i = 0; i < shuffled.length; i += ROUND_SIZE) {
                chunks.push(shuffled.slice(i, i + ROUND_SIZE));
            }
            if (chunks.length > 1 && chunks[chunks.length - 1].length < MIN_ROUND_SIZE) {
                const lastChunk = chunks.pop()!;
                chunks[chunks.length - 1].push(...lastChunk);
            }
        }
        setCardRounds(chunks);
        setCurrentRoundIndex(0);
        setScore(0);
        setShowContinuePrompt(false);
    };

    if (cards.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <h2 className="text-2xl font-bold text-slate-400">No cards in this deck to practice spelling.</h2>
                <button onClick={onFinish} className="mt-6 px-6 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Back to Decks</button>
            </div>
        );
    }

    if (showContinuePrompt) {
        return (
            <div className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4">
                <div className="bg-slate-800 rounded-lg shadow-xl text-center p-8 max-w-md w-full">
                    <h2 className="text-3xl font-bold text-green-400">Round Complete!</h2>
                    <p className="text-slate-300 mt-4">
                       Keep up the great work! Ready for the next set of cards?
                    </p>
                    <div className="flex justify-center space-x-4 mt-8">
                        <button onClick={onFinish} className="px-6 py-3 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 transition-colors">
                            End Session
                        </button>
                        <button onClick={handleContinue} className="px-6 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors">
                            Continue
                        </button>
                    </div>
                </div>
            </div>
        );
    }
    
    if (isSessionFinished) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <h2 className="text-4xl font-bold text-green-400">Spelling Practice Complete!</h2>
                <p className="text-2xl mt-4 text-slate-300">You scored <span className="font-bold text-cyan-400">{score}</span> out of <span className="font-bold text-cyan-400">{cards.length}</span></p>
                <div className="flex space-x-4 mt-8">
                     <button onClick={restartSession} className="px-6 py-3 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 transition-colors">
                        Try Again
                    </button>
                    <button onClick={onFinish} className="px-6 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors">
                        Back to Decks
                    </button>
                </div>
            </div>
        );
    }

    if (!currentCard) {
        // This can happen briefly between rounds
         return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <SpinnerIcon className="w-12 h-12 animate-spin text-cyan-400" />
                <h2 className="mt-4 text-2xl font-bold">Loading...</h2>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center p-4 min-h-screen">
             <div className="w-full max-w-2xl mt-8">
                <div className="flex justify-between items-center mb-4">
                    <button onClick={onFinish} className="text-cyan-400 hover:text-cyan-300">
                      &larr; Back to Decks
                    </button>
                    <p className="font-bold text-lg text-cyan-400">Card {currentCardIndexInRound + 1} / {roundQueue.length}</p>
                </div>
                <div className="bg-slate-800 rounded-lg shadow-xl p-6 md:p-8 text-center">
                    <h3 className="text-2xl font-semibold text-slate-300">Type what you hear</h3>
                    <div className="my-8">
                        <button onClick={playAudio} disabled={isLoadingAudio || !audio} className="p-6 bg-cyan-600 rounded-full hover:bg-cyan-500 transition-all duration-300 disabled:bg-slate-600 disabled:scale-95 disabled:cursor-wait" aria-label="Play audio">
                            {isLoadingAudio ? <SpinnerIcon className="w-12 h-12 animate-spin" /> : <SpeakerIcon className="w-12 h-12 text-white" />}
                        </button>
                    </div>
                    <form onSubmit={(e) => { e.preventDefault(); handleCheckAnswer(); }} className="flex flex-col sm:flex-row gap-4">
                        <input ref={inputRef} type="text" value={userInput} onChange={(e) => setUserInput(e.target.value)} placeholder="Your answer..." disabled={answerState !== 'unanswered'} className="flex-grow bg-slate-700 p-3 rounded-md border border-slate-600 text-center text-xl focus:ring-2 focus:ring-cyan-500 focus:outline-none disabled:bg-slate-800"/>
                        <button type="submit" disabled={answerState !== 'unanswered' || !userInput.trim()} className="px-6 py-3 bg-cyan-600 rounded-md hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed">Check</button>
                    </form>
                    {answerState !== 'unanswered' && (
                        <div className={`mt-6 p-4 rounded-lg ${answerState === 'correct' ? 'bg-green-900/50' : 'bg-red-900/50'}`}>
                            {answerState === 'correct' ? (
                                <div className="flex items-start">
                                    <CheckIcon className="w-6 h-6 mr-3 text-green-400 flex-shrink-0 mt-1" />
                                    <div className="flex-grow text-left">
                                        <p className="font-bold text-green-300">Correct!</p>
                                        <p className="font-mono text-xl text-white mt-2">{currentCard?.front}</p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="flex items-start">
                                        <XIcon className="w-6 h-6 mr-3 text-red-400 flex-shrink-0 mt-1" />
                                        <div className="flex-grow text-left">
                                            <p className="font-bold text-red-300">Not quite!</p>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 mt-4 bg-slate-900/50 p-3 rounded-md">
                                                <div>
                                                    <p className="text-sm font-semibold text-green-400">Correct Answer</p>
                                                    <p className="font-mono text-xl text-green-300 break-all">{currentCard?.front}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-red-400">Your Answer</p>
                                                    <p className="font-mono text-xl text-red-300 break-all">{userInput}</p>
                                                    {(() => {
                                                        if (!currentCard) return null;
                                                        const firstErrorIndex = [...userInput].findIndex((char, i) => i >= currentCard.front.length || char.toLowerCase() !== currentCard.front[i].toLowerCase());
                                                        if (firstErrorIndex !== -1) {
                                                            return ( <p className="font-mono text-red-400 leading-none select-none text-xl" aria-hidden="true">{' '.repeat(firstErrorIndex)}↑</p> );
                                                        }
                                                        return null;
                                                    })()}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex justify-end items-center gap-4">
                                         <button onClick={playAudio} disabled={!audio} title="Replay audio" className="p-2 bg-slate-700 rounded-full hover:bg-slate-600 disabled:opacity-50">
                                            <SpeakerIcon className="w-6 h-6 text-cyan-400" />
                                        </button>
                                        <button onClick={advanceToNextCard} className="px-5 py-2 bg-slate-600 rounded-md hover:bg-slate-500">
                                            Next
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
             </div>
        </div>
    );
};

export default SpellingSession;
