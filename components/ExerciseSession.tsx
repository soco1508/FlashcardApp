

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Deck, Card, Question, AiPracticeConfig } from '../types';
import { generatePracticeQuiz } from '../services/geminiService';
import SpinnerIcon from './icons/SpinnerIcon';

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

type ExerciseSessionProps = {
  deck: Deck;
  cards: Card[];
  config: AiPracticeConfig;
  onFinish: () => void;
};

type AnswerState = 'unanswered' | 'correct' | 'incorrect';
const TIMER_SECONDS = 30;
const ROUND_SIZE = 7;

// FIX: Changed to a const arrow function to resolve generic type inference issues in TSX.
const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

const ExerciseSession: React.FC<ExerciseSessionProps> = ({ deck, cards, config, onFinish }) => {
    const [cardRounds, setCardRounds] = useState<Card[][]>([]);
    const [currentRoundIndex, setCurrentRoundIndex] = useState(0);

    const [questions, setQuestions] = useState<Question[]>([]);
    const [questionsToRetry, setQuestionsToRetry] = useState<Question[]>([]);
    const [originalQuestionCount, setOriginalQuestionCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [userAnswer, setUserAnswer] = useState('');
    const [answerState, setAnswerState] = useState<AnswerState>('unanswered');
    const [roundScore, setRoundScore] = useState(0);
    const [totalScore, setTotalScore] = useState(0);

    const [showContinuePrompt, setShowContinuePrompt] = useState(false);
    const [isSessionFinished, setIsSessionFinished] = useState(false);

    const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
    const fillInBlankInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (cards.length > 0) {
            // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
            const shuffled = shuffleArray<Card>(cards);
            const chunks: Card[][] = [];
            if (shuffled.length <= ROUND_SIZE) {
                 chunks.push(shuffled);
            } else {
                for (let i = 0; i < shuffled.length; i += ROUND_SIZE) {
                    chunks.push(shuffled.slice(i, i + ROUND_SIZE));
                }
                // If the last chunk is too small for the AI, merge it with the previous one.
                if (chunks.length > 1 && chunks[chunks.length - 1].length < 4) {
                    const lastChunk = chunks.pop()!;
                    chunks[chunks.length - 1].push(...lastChunk);
                }
            }
            setCardRounds(chunks);
            setCurrentRoundIndex(0);
            setIsSessionFinished(false);
            setTotalScore(0);
        } else {
            setIsLoading(false);
        }
    }, [cards]);


    const startNewRound = useCallback(async (roundCards: Card[]) => {
        if (roundCards.length === 0) {
            setError("There are no cards to practice in this round.");
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const generatedQuestions = await generatePracticeQuiz(roundCards);
            if (generatedQuestions.length === 0) {
                setError("The AI couldn't generate an exercise for this round.");
            } else {
                 setQuestions(generatedQuestions);
                 setOriginalQuestionCount(generatedQuestions.length);
                 setCurrentQIndex(0);
                 setRoundScore(0);
                 setAnswerState('unanswered');
                 setUserAnswer('');
                 setShowContinuePrompt(false);
                 setQuestionsToRetry([]);
            }
        } catch (err: any) {
            setError(err.message || 'An unknown error occurred while generating the exercise.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (cardRounds.length > 0 && currentRoundIndex < cardRounds.length) {
            startNewRound(cardRounds[currentRoundIndex]);
        }
    }, [currentRoundIndex, cardRounds, startNewRound]);

    const isRoundFinished = useMemo(() => questions.length > 0 && currentQIndex >= questions.length, [questions, currentQIndex]);

    useEffect(() => {
        if (!isRoundFinished) return;

        if (questionsToRetry.length > 0) {
            // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
            setQuestions(shuffleArray<Question>(questionsToRetry));
            setQuestionsToRetry([]);
            setCurrentQIndex(0);
            setAnswerState('unanswered');
            setUserAnswer('');
        } else {
            if (!showContinuePrompt && !isSessionFinished) {
                setTotalScore(prev => prev + roundScore);

                const isLastRound = currentRoundIndex >= cardRounds.length - 1;
                if (isLastRound) {
                    setIsSessionFinished(true);
                } else {
                    setShowContinuePrompt(true);
                }
            }
        }
    }, [isRoundFinished, roundScore, currentRoundIndex, cardRounds.length, showContinuePrompt, isSessionFinished, questionsToRetry]);

    const handleNextQuestion = useCallback(() => {
        setAnswerState('unanswered');
        setUserAnswer('');
        setCurrentQIndex(i => i + 1);
    }, []);

    const handleAnswerSubmit = useCallback((answer: string) => {
        if (answerState !== 'unanswered' || !answer.trim()) return;
        const currentQuestion = questions[currentQIndex];
        const isCorrect = answer.trim().toLowerCase() === currentQuestion.answer.toLowerCase();
        setUserAnswer(answer);
        if (isCorrect) {
            setAnswerState('correct');
            setRoundScore(s => s + 1);
            setTimeout(handleNextQuestion, 1000);
        } else {
            setAnswerState('incorrect');
            setQuestionsToRetry(prev => [...prev, currentQuestion]);
        }
    }, [answerState, questions, currentQIndex, handleNextQuestion]);

    const handleTimeout = useCallback(() => {
        if (answerState !== 'unanswered' || isRoundFinished) return;
        setUserAnswer('(Out of time)');
        setAnswerState('incorrect');
        setQuestionsToRetry(prev => [...prev, questions[currentQIndex]]);
        setTimeout(handleNextQuestion, 1500);
    }, [answerState, isRoundFinished, handleNextQuestion, questions, currentQIndex]);

    useEffect(() => {
        if (config.timedMode && answerState === 'unanswered' && !isRoundFinished && !isSessionFinished) {
            setTimeLeft(TIMER_SECONDS);
            const timerId = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerId);
                        handleTimeout();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timerId);
        }
    }, [currentQIndex, config.timedMode, answerState, isRoundFinished, isSessionFinished, handleTimeout]);

    useEffect(() => {
        if (answerState === 'unanswered' && questions[currentQIndex]?.type === 'fill_in_the_blank') {
            fillInBlankInputRef.current?.focus();
        }
    }, [currentQIndex, questions, answerState]);
    
    const currentQuestion = useMemo(() => questions[currentQIndex], [questions, currentQIndex]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
                return;
            }
            if (answerState !== 'unanswered' || isRoundFinished || showContinuePrompt || isSessionFinished) {
                return;
            }
            if (currentQuestion?.type === 'mcq' && currentQuestion.options) {
                const key = parseInt(event.key, 10);
                if (key >= 1 && key <= 4) {
                    const selectedOption = currentQuestion.options[key - 1];
                    if (selectedOption) {
                        event.preventDefault();
                        handleAnswerSubmit(selectedOption);
                    }
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [answerState, isRoundFinished, showContinuePrompt, isSessionFinished, currentQuestion, handleAnswerSubmit]);

    const restartSession = () => {
        setIsLoading(true);
        // Re-shuffle and create new rounds
        // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
        const shuffled = shuffleArray<Card>(cards);
        const chunks: Card[][] = [];
        if (shuffled.length <= ROUND_SIZE) {
                chunks.push(shuffled);
        } else {
            for (let i = 0; i < shuffled.length; i += ROUND_SIZE) {
                chunks.push(shuffled.slice(i, i + ROUND_SIZE));
            }
            // If the last chunk is too small for the AI, merge it with the previous one.
            if (chunks.length > 1 && chunks[chunks.length - 1].length < 4) {
                const lastChunk = chunks.pop()!;
                chunks[chunks.length - 1].push(...lastChunk);
            }
        }
        setCardRounds(chunks);
        setCurrentRoundIndex(0);
        setIsSessionFinished(false);
        setTotalScore(0);
    };
    
    const handleContinue = () => {
        setCurrentRoundIndex(prev => prev + 1);
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <SpinnerIcon className="w-16 h-16 animate-spin text-cyan-400" />
                <h2 className="mt-4 text-2xl font-bold">Generating Your Practice...</h2>
                <p className="text-slate-400">The AI is preparing some questions for your next round.</p>
            </div>
        );
    }
    
    if (error) {
        return (
             <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <h2 className="text-2xl font-bold text-red-400">Oops! Something went wrong.</h2>
                <p className="text-slate-400 mt-2">{error}</p>
                 <button onClick={onFinish} className="mt-6 px-6 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Back to Decks</button>
            </div>
        )
    }
    
    if (cards.length === 0) {
        return (
             <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <h2 className="text-2xl font-bold text-slate-400">No cards to practice.</h2>
                <p className="text-slate-500 mt-2">There are no cards in the selected scope for this deck.</p>
                 <button onClick={onFinish} className="mt-6 px-6 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Back to Decks</button>
            </div>
        )
    }

     if (showContinuePrompt) {
        return (
            <div className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4">
                <div className="bg-slate-800 rounded-lg shadow-xl text-center p-8 max-w-md w-full">
                    <h2 className="text-3xl font-bold text-green-400">Round Complete!</h2>
                    <p className="text-slate-300 mt-4">
                        You scored {roundScore} / {originalQuestionCount} in this round.
                        Your total score is {totalScore}.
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
                <h2 className="text-4xl font-bold text-green-400">Practice Complete!</h2>
                <p className="text-2xl mt-4 text-slate-300">Your final score is <span className="font-bold text-cyan-400">{totalScore}</span> out of <span className="font-bold text-cyan-400">{cards.length}</span></p>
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

    const progress = questions.length > 0 ? (currentQIndex / questions.length) * 100 : 0;
    
    if (!currentQuestion) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <SpinnerIcon className="w-16 h-16 animate-spin text-cyan-400" />
                <h2 className="mt-4 text-2xl font-bold">Loading...</h2>
            </div>
        );
    }

    const renderMCQOptions = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {currentQuestion.options?.map((option, index) => {
                const isSelected = userAnswer === option;
                let buttonClass = "p-4 w-full text-left rounded-lg transition-colors bg-slate-700 hover:bg-slate-600 disabled:opacity-50 relative";
                if (answerState !== 'unanswered') {
                    if (option === currentQuestion.answer) buttonClass += " bg-green-700/50 border-2 border-green-500";
                    if (isSelected && answerState === 'incorrect') buttonClass += " bg-red-800/50 border-2 border-red-600";
                }
                return ( <button key={option} onClick={() => handleAnswerSubmit(option)} disabled={answerState !== 'unanswered'} className={buttonClass}>{option}<kbd className="absolute bottom-2 right-3 text-xs font-sans font-semibold text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded-sm">{index + 1}</kbd></button> )
            })}
        </div>
    );
    
    const renderFillInBlankInput = () => (
        <form onSubmit={(e) => { e.preventDefault(); handleAnswerSubmit(userAnswer); }} className="mt-6 flex flex-col sm:flex-row gap-4">
             <input ref={fillInBlankInputRef} type="text" value={userAnswer} onChange={(e) => setUserAnswer(e.target.value)} placeholder="Your answer..." disabled={answerState !== 'unanswered'} className="flex-grow bg-slate-700 p-3 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none disabled:bg-slate-800"/>
             <button type="submit" disabled={answerState !== 'unanswered' || !userAnswer.trim()} className="px-6 py-3 bg-cyan-600 rounded-md hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed">Check</button>
        </form>
    );

    return (
        <div className="flex flex-col items-center p-4 min-h-screen">
             <div className="w-full max-w-3xl mt-8">
                <div className="flex justify-between items-center mb-2">
                    <button onClick={onFinish} className="text-cyan-400 hover:text-cyan-300">
                      &larr; Back to Decks
                    </button>
                    <div className="text-right">
                        <p className="font-bold text-lg text-cyan-400">Question {currentQIndex + 1} / {questions.length}</p>
                        <p className="text-sm text-slate-400">Round {currentRoundIndex + 1} / {cardRounds.length}</p>
                    </div>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2.5">
                    <div className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}/>
                </div>
                {config.timedMode && answerState === 'unanswered' && (
                    <div className="mt-2 h-2 w-full bg-slate-600 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${(timeLeft / TIMER_SECONDS) * 100}%`, transition: 'width 1s linear' }}/>
                    </div>
                )}
                <div className="bg-slate-800 rounded-lg shadow-xl p-6 md:p-8 mt-4">
                    <p className="text-xl md:text-2xl font-semibold leading-relaxed">{currentQuestion.question}</p>
                    {currentQuestion.type === 'mcq' ? renderMCQOptions() : renderFillInBlankInput()}
                    {answerState !== 'unanswered' && (
                        <div className={`mt-6 p-4 rounded-lg flex items-center ${answerState === 'correct' ? 'bg-green-900/50' : 'bg-red-900/50'}`}>
                           {answerState === 'correct' ? <CheckIcon className="w-6 h-6 mr-3 text-green-400 flex-shrink-0" /> : <XIcon className="w-6 h-6 mr-3 text-red-400 flex-shrink-0" />}
                           <div className="flex-grow">
                                <p className={`font-bold ${answerState === 'correct' ? 'text-green-300' : 'text-red-300'}`}>
                                    {answerState === 'correct' ? 'Correct!' : (userAnswer === '(Out of time)' ? 'Out of time!' : 'Incorrect')}
                                </p>
                                {answerState === 'incorrect' && <p className="text-slate-300">The correct answer is: <strong className="text-white">{currentQuestion.answer}</strong></p>}
                           </div>
                           {answerState === 'incorrect' && (
                                <button onClick={handleNextQuestion} className="ml-4 px-5 py-2 bg-slate-600 rounded-md hover:bg-slate-500 flex-shrink-0">Next</button>
                           )}
                        </div>
                    )}
                </div>
             </div>
        </div>
    )
}

export default ExerciseSession;