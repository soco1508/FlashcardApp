import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Deck, Card, Question, ClassicTestConfig } from '../types';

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

type ClassicTestSessionProps = {
    decks: Deck[];
    cards: Card[];
    config: ClassicTestConfig;
    onFinish: () => void;
    onRetry: () => void;
};

// FIX: Changed to a const arrow function to resolve generic type inference issues in TSX.
const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

const ClassicTestSession: React.FC<ClassicTestSessionProps> = ({ decks, cards, config, onFinish, onRetry }) => {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
    const [isFinished, setIsFinished] = useState(false);
    const [isAwaitingNext, setIsAwaitingNext] = useState(false);
    const shortAnswerInputRef = useRef<HTMLTextAreaElement>(null);

    const generateQuestions = useCallback(() => {
        const eligibleCards = cards.filter(c => config.deckIds.includes(c.deckId));
        // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
        const testCards = shuffleArray<Card>(eligibleCards).slice(0, config.questionCount);
        
        // Create a pool of all possible answers from ALL eligible cards
        // FIX: Explicitly set the return type of getAnswerPool to string[] to resolve type inference issues.
        const getAnswerPool = (side: 'front' | 'back'): string[] => {
            const answerSide = side === 'front' ? 'back' : 'front';
            const allAnswers = eligibleCards.map(c => c[answerSide]);
            // FIX: Use Array.from(new Set(...)) for more robust type inference than the spread operator.
            return Array.from(new Set(allAnswers));
        };
        
        const frontAnswerPool = getAnswerPool('front');
        const backAnswerPool = getAnswerPool('back');

        const newQuestions: Question[] = testCards.map((card: Card) => {
            // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
            let questionType = shuffleArray<('mcq' | 'short_answer')>(config.questionTypes)[0]; // Pick a random type if multiple are selected
            
            const promptSide = config.promptWith.length > 1
                ? (Math.random() < 0.5 ? 'front' : 'back')
                : config.promptWith[0];

            const prompt = promptSide === 'front' ? card.front : card.back;
            const answer = promptSide === 'front' ? card.back : card.front;

            if (questionType === 'mcq') {
                const answerPool = promptSide === 'front' ? frontAnswerPool : backAnswerPool;

                const potentialDistractors = answerPool.filter(
                    poolAnswer => poolAnswer && poolAnswer.trim().toLowerCase() !== answer.trim().toLowerCase()
                );
                
                if (potentialDistractors.length >= 3) {
                    // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
                    const distractors = shuffleArray<string>(potentialDistractors).slice(0, 3);
                    return {
                        type: 'mcq',
                        question: prompt,
                        answer: answer,
                        // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
                        options: shuffleArray<string>([answer, ...distractors])
                    };
                } else if (config.questionTypes.includes('short_answer') && config.questionTypes.length > 1) {
                    // Fallback to short_answer if it's an option
                    questionType = 'short_answer';
                } else {
                    // If only MCQ was selected but we can't generate it, we must still provide a question.
                    // A short_answer is the most reasonable fallback.
                    questionType = 'short_answer';
                }
            }
            
            // Default to short_answer (or fallback)
            return {
                type: 'short_answer',
                question: prompt,
                answer: answer
            };
        });

        // FIX: Explicitly specify the generic type for shuffleArray to resolve TSX parsing ambiguity.
        setQuestions(shuffleArray<Question>(newQuestions));
    }, [cards, config]);

    useEffect(() => {
        generateQuestions();
    }, [generateQuestions]);
    
    useEffect(() => {
        if (questions[currentIndex]?.type === 'short_answer') {
            setTimeout(() => {
                shortAnswerInputRef.current?.focus();
            }, 50);
        }
    }, [currentIndex, questions]);

    const currentQuestion = questions[currentIndex];
    const progress = questions.length > 0 ? (currentIndex / questions.length) * 100 : 0;

    const handleAnswerChange = (answer: string) => {
        setUserAnswers(prev => ({...prev, [currentIndex]: answer }));
    };

    const handleMcqAnswer = useCallback((answer: string) => {
        if (isAwaitingNext) return; // Prevent multiple clicks during the delay

        setUserAnswers(prev => ({ ...prev, [currentIndex]: answer }));
        setIsAwaitingNext(true);
        
        setTimeout(() => {
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(i => i + 1);
                setIsAwaitingNext(false);
            } else {
                setIsFinished(true);
            }
        }, 500); // 0.5s delay
    }, [isAwaitingNext, currentIndex, questions.length]);
    
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
                return;
            }
            if (isAwaitingNext || isFinished) {
                return;
            }
            if (currentQuestion?.type === 'mcq' && currentQuestion.options) {
                const key = parseInt(event.key, 10);
                if (key >= 1 && key <= 4) {
                    const selectedOption = currentQuestion.options[key - 1];
                    if (selectedOption) {
                        event.preventDefault();
                        handleMcqAnswer(selectedOption);
                    }
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isAwaitingNext, isFinished, currentQuestion, handleMcqAnswer]);

    const score = useMemo(() => {
        if (!isFinished || questions.length === 0) return 0;
        return questions.reduce((acc, question, index) => {
            const userAnswer = userAnswers[index]?.trim().toLowerCase();
            const correctAnswer = question.answer.trim().toLowerCase();
            return userAnswer === correctAnswer ? acc + 1 : acc;
        }, 0);
    }, [questions, userAnswers, isFinished]);

    if (isFinished) {
        return (
             <div className="max-w-4xl mx-auto p-4 md:p-8">
                <h2 className="text-4xl font-bold text-center text-green-400">Test Complete!</h2>
                <p className="text-2xl mt-4 text-slate-300 text-center">You scored <span className="font-bold text-cyan-400">{score}</span> out of <span className="font-bold text-cyan-400">{questions.length}</span></p>
                <div className="flex justify-center space-x-4 my-8">
                     <button onClick={onRetry} className="px-6 py-3 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 transition-colors">
                        New Test
                    </button>
                    <button onClick={onFinish} className="px-6 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors">
                        Back to Decks
                    </button>
                </div>
                <div className="space-y-4">
                    {questions.map((q, index) => {
                        const isCorrect = userAnswers[index]?.trim().toLowerCase() === q.answer.trim().toLowerCase();
                        return (
                            <div key={index} className={`p-4 rounded-lg ${isCorrect ? 'bg-green-900/40' : 'bg-red-900/40'}`}>
                                <p className="font-semibold text-slate-300">Q{index+1}: {q.question}</p>
                                <div className="mt-2 flex items-center">
                                    {isCorrect ? <CheckIcon className="w-5 h-5 mr-2 text-green-400" /> : <XIcon className="w-5 h-5 mr-2 text-red-400" />}
                                    <p className="text-slate-200">Your answer: <span className={isCorrect ? 'text-white' : 'line-through text-red-300'}>{userAnswers[index] || '(No answer)'}</span></p>
                                </div>
                                {!isCorrect && <p className="mt-1 ml-7 text-slate-300">Correct answer: <strong className="text-green-300">{q.answer}</strong></p>}
                            </div>
                        )
                    })}
                </div>
            </div>
        );
    }
    
    const renderQuestionInput = () => {
        if (!currentQuestion) return null;
        switch (currentQuestion.type) {
            case 'mcq':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                        {currentQuestion.options?.map((option, index) => (
                            <button 
                                key={option} 
                                onClick={() => handleMcqAnswer(option)} 
                                disabled={isAwaitingNext}
                                className={`p-4 w-full text-left rounded-lg transition-colors border-2 relative ${userAnswers[currentIndex] === option ? 'bg-cyan-800 border-cyan-500' : 'bg-slate-700 border-transparent hover:bg-slate-600'} disabled:opacity-70 disabled:cursor-not-allowed`}>
                                {option}
                                <kbd className="absolute bottom-2 right-3 text-xs font-sans font-semibold text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded-sm">{index + 1}</kbd>
                            </button>
                        ))}
                    </div>
                );
            case 'short_answer':
                 return (
                    <textarea ref={shortAnswerInputRef} value={userAnswers[currentIndex] || ''} onChange={(e) => handleAnswerChange(e.target.value)} rows={4} placeholder="Type your answer here..." className="mt-6 w-full bg-slate-700 p-3 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"/>
                );
        }
    }

    if (!currentQuestion) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                 <h2 className="text-2xl font-bold text-slate-400">No questions generated.</h2>
                 <p className="text-slate-400 mt-2">Please check your test configuration.</p>
                 <button onClick={onRetry} className="mt-6 px-6 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Back to Config</button>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center p-4 min-h-screen">
             <div className="w-full max-w-3xl mt-8">
                 <div className="flex justify-between items-center mb-2">
                    <p className="text-slate-400">Classic Test</p>
                    <p className="font-bold text-lg text-cyan-400">Question {currentIndex + 1} / {questions.length}</p>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2.5 mb-4">
                    <div 
                        className="bg-purple-600 h-2.5 rounded-full transition-all duration-500" 
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
                
                 <div className="bg-slate-800 rounded-lg shadow-xl p-6 md:p-8">
                    <p className="text-xl md:text-2xl font-semibold leading-relaxed">{currentQuestion.question}</p>
                    {renderQuestionInput()}
                 </div>

                 <div className="mt-8 flex justify-between items-center">
                    <button onClick={() => setCurrentIndex(i => i-1)} disabled={currentIndex === 0} className="px-6 py-2 bg-slate-600 rounded-md hover:bg-slate-500 disabled:opacity-50">
                        Previous
                    </button>
                    {currentIndex === questions.length - 1 ? (
                         <button onClick={() => setIsFinished(true)} className="px-6 py-2 bg-green-600 font-semibold text-white rounded-md hover:bg-green-500">
                            Finish Test
                        </button>
                    ) : (
                        <button onClick={() => setCurrentIndex(i => i+1)} disabled={currentIndex === questions.length - 1} className="px-6 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500 disabled:opacity-50">
                            Next
                        </button>
                    )}
                 </div>
             </div>
        </div>
    );
};

export default ClassicTestSession;