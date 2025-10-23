
import React, { useState, useMemo } from 'react';
import { Deck, ClassicPracticeConfig, Card, AiPracticeConfig } from '../types';
import SparklesIcon from './icons/SparklesIcon';
import ClockIcon from './icons/ClockIcon';

type PracticeConfigProps = {
    deck: Deck;
    cards: Card[];
    onStartClassicPractice: (config: ClassicPracticeConfig) => void;
    onStartAiPractice: (config: AiPracticeConfig) => void;
    onBack: () => void;
};

const PracticeConfig: React.FC<PracticeConfigProps> = ({ deck, cards, onStartClassicPractice, onStartAiPractice, onBack }) => {
    const [questionTypes, setQuestionTypes] = useState<('mcq' | 'short_answer')[]>(['mcq', 'short_answer']);
    const [promptWith, setPromptWith] = useState<('front' | 'back')[]>(['front']);
    const [practiceScope, setPracticeScope] = useState<'due' | 'all'>('due');
    const [timedMode, setTimedMode] = useState(false);
    const [error, setError] = useState('');

    const dueCount = useMemo(() => {
        const now = new Date();
        return cards.filter(c => new Date(c.dueDate) <= now).length;
    }, [cards]);
    
    const totalCount = cards.length;
    const practiceSetCardCount = practiceScope === 'due' ? dueCount : totalCount;

    const handleQTypeToggle = (type: 'mcq' | 'short_answer') => {
        setQuestionTypes(prev =>
            prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
        );
        setError('');
    };

    const handlePromptWithToggle = (side: 'front' | 'back') => {
        setPromptWith(prev => {
            const newSelection = prev.includes(side)
                ? prev.filter(s => s !== side)
                : [...prev, side];
            return newSelection;
        });
        setError('');
    };
    
    const handleScopeChange = (scope: 'due' | 'all') => {
        setPracticeScope(scope);
        setError('');
    };

    const validateAndStart = (startFn: () => void, isAi: boolean) => {
        setError('');
        if (practiceSetCardCount === 0) {
            setError(`There are no cards to practice in the selected scope ('${practiceScope}').`);
            return;
        }

        const classicMcqCardRequirement = !isAi && questionTypes.includes('mcq') && practiceSetCardCount < 4;
        const aiCardRequirement = isAi && practiceSetCardCount < 4;

        if (classicMcqCardRequirement) {
             setError(`You need at least 4 cards in the selected scope for multiple choice questions.`);
             return;
        }
        if (aiCardRequirement) {
            setError(`AI-powered practice requires at least 4 cards in the selected scope.`);
            return;
        }
        
        if (!isAi && questionTypes.length === 0) {
            setError('Please select at least one question type for Classic Practice.');
            return;
        }
        
        if (!isAi && promptWith.length === 0) {
            setError('Please select at least one "Prompt with" option.');
            return;
        }

        startFn();
    }

    const handleStartClassic = () => {
        validateAndStart(() => {
            onStartClassicPractice({ questionTypes, promptWith, practiceScope, timedMode });
        }, false);
    };
    
    const handleStartAi = () => {
        validateAndStart(() => {
            onStartAiPractice({ practiceScope, timedMode });
        }, true);
    };

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <button onClick={onBack} className="mb-4 text-cyan-400 hover:text-cyan-300">
                &larr; Back to Decks
            </button>
            <div className="bg-slate-800 p-6 rounded-lg space-y-8 shadow-xl">
                <div>
                    <h2 className="text-3xl font-bold text-cyan-400 border-b border-slate-700 pb-4">Practice Options</h2>
                    <p className="text-slate-400 mt-2">Choose how you want to practice the deck: <strong className="text-white">{deck.name}</strong></p>
                </div>
                
                {error && <p className="text-red-400 bg-red-900/50 p-3 rounded-md animate-shake">{error}</p>}
                
                {/* General Options */}
                <fieldset className="bg-slate-900/50 p-4 rounded-lg border border-slate-700 space-y-4">
                    <legend className="text-xl font-semibold text-slate-200 px-2 -mb-2">General Options</legend>
                    
                    {/* Practice Scope */}
                    <div>
                        <label className="text-sm font-medium text-slate-300">Practice Scope</label>
                        <div className="mt-2 grid sm:grid-cols-2 gap-2">
                            <button type="button" onClick={() => handleScopeChange('due')} disabled={dueCount === 0} className={`p-3 rounded-md text-left transition-colors border-2 ${practiceScope === 'due' ? 'bg-cyan-900/50 border-cyan-500' : 'bg-slate-800 border-transparent hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed'}`}>
                                <p className="font-semibold">Due Cards Only</p>
                                <p className="text-sm text-slate-400">{dueCount} card{dueCount !== 1 && 's'} ready for review.</p>
                            </button>
                             <button type="button" onClick={() => handleScopeChange('all')} className={`p-3 rounded-md text-left transition-colors border-2 ${practiceScope === 'all' ? 'bg-cyan-900/50 border-cyan-500' : 'bg-slate-800 border-transparent hover:bg-slate-700'}`}>
                                <p className="font-semibold">All Cards</p>
                                <p className="text-sm text-slate-400">{totalCount} card{totalCount !== 1 && 's'} in this deck.</p>
                            </button>
                        </div>
                    </div>

                    {/* Timed Mode */}
                    <div>
                        <label className="p-3 bg-slate-800 rounded-md flex items-center justify-between cursor-pointer hover:bg-slate-700 transition-colors">
                             <div className="flex items-center">
                                <ClockIcon className="w-6 h-6 mr-3 text-yellow-400"/>
                                <div>
                                    <span className="font-semibold text-slate-200">Timed Mode</span>
                                    <p className="text-sm text-slate-400">Add a 30-second timer to each question.</p>
                                </div>
                            </div>
                            <div className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" checked={timedMode} onChange={() => setTimedMode(!timedMode)} className="sr-only peer" />
                                <div className="w-11 h-6 bg-slate-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                            </div>
                        </label>
                    </div>

                </fieldset>


                <div className="grid md:grid-cols-2 gap-6">
                    {/* Classic Practice */}
                    <div className="flex flex-col bg-slate-900/50 p-6 rounded-lg border border-slate-700">
                         <h3 className="text-2xl font-semibold text-slate-200">Classic Practice</h3>
                         <p className="text-slate-400 mt-1 flex-grow">Generate a quiz with multiple choice and written questions.</p>
                         
                         <div className="my-6 space-y-4">
                            <fieldset>
                                <legend className="text-sm font-medium text-slate-300 mb-2">Question Types</legend>
                                <div className="space-y-2">
                                    <label className="flex items-center p-2 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                        <input type="checkbox" checked={questionTypes.includes('mcq')} onChange={() => handleQTypeToggle('mcq')} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                        <span className="ml-3 text-slate-200">Multiple Choice</span>
                                    </label>
                                    <label className="flex items-center p-2 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                        <input type="checkbox" checked={questionTypes.includes('short_answer')} onChange={() => handleQTypeToggle('short_answer')} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                        <span className="ml-3 text-slate-200">Written</span>
                                    </label>
                                </div>
                            </fieldset>
                             <fieldset>
                                <legend className="text-sm font-medium text-slate-300 mb-2">Prompt with</legend>
                                <div className="space-y-2">
                                    <label className="flex items-center p-2 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                        <input type="checkbox" checked={promptWith.includes('front')} onChange={() => handlePromptWithToggle('front')} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                        <span className="ml-3 text-slate-200">Front (Word)</span>
                                    </label>
                                    <label className="flex items-center p-2 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                        <input type="checkbox" checked={promptWith.includes('back')} onChange={() => handlePromptWithToggle('back')} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                        <span className="ml-3 text-slate-200">Back (Definition)</span>
                                    </label>
                                </div>
                            </fieldset>
                         </div>
                         <button onClick={handleStartClassic} className="w-full mt-auto px-6 py-3 bg-purple-600 text-white font-bold rounded-md hover:bg-purple-500 transition-colors text-lg">
                            Start Classic
                         </button>
                    </div>

                    {/* AI Practice */}
                    <div className="flex flex-col bg-slate-900/50 p-6 rounded-lg border border-slate-700">
                         <h3 className="text-2xl font-semibold text-slate-200 flex items-center gap-2">
                            <SparklesIcon className="w-6 h-6 text-indigo-400" />
                            AI-Powered
                         </h3>
                         <p className="text-slate-400 mt-1 flex-grow">Let Gemini create a dynamic exercise. (Slower to start)</p>
                         
                         <div className="my-6 space-y-4 flex-grow flex items-center justify-center">
                             <p className="text-center text-slate-400 bg-slate-800/50 p-3 rounded-md">
                                General options (Scope & Timed Mode) will be applied.
                             </p>
                         </div>
                         
                         <button 
                            onClick={handleStartAi} 
                            className="w-full mt-auto px-6 py-3 bg-indigo-600 text-white font-bold rounded-md hover:bg-indigo-500 transition-colors text-lg"
                        >
                            Start with AI
                         </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

// Simple CSS for a shake animation on error
const style = document.createElement('style');
style.innerHTML = `
@keyframes shake {
  10%, 90% { transform: translate3d(-1px, 0, 0); }
  20%, 80% { transform: translate3d(2px, 0, 0); }
  30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
  40%, 60% { transform: translate3d(4px, 0, 0); }
}
.animate-shake {
  animation: shake 0.82s cubic-bezier(.36,.07,.19,.97) both;
}
`;
document.head.appendChild(style);


export default PracticeConfig;
