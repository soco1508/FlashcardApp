import React from 'react';
import { Deck, Card } from '../types';
import SparklesIcon from './icons/SparklesIcon';

type TestConfigProps = {
    decks: Deck[];
    cards: Card[];
    onStartClassicTestConfig: () => void;
    onStartAiTestConfig: () => void;
    onBack: () => void;
};

const TestConfig: React.FC<TestConfigProps> = ({ decks, cards, onStartClassicTestConfig, onStartAiTestConfig, onBack }) => {
    const totalCardCount = cards.length;
    const canTest = totalCardCount >= 4;

    return (
        <div className="max-w-3xl mx-auto p-4 md:p-8">
            <button onClick={onBack} className="mb-4 text-cyan-400 hover:text-cyan-300">
                &larr; Back to Decks
            </button>
            <div className="bg-slate-800 p-6 rounded-lg space-y-8 shadow-xl">
                <div>
                    <h2 className="text-3xl font-bold text-cyan-400 border-b border-slate-700 pb-4">Test Options</h2>
                    <p className="text-slate-400 mt-2">Choose how you want to test your knowledge.</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Classic Test */}
                    <div className={`flex flex-col bg-slate-900/50 p-6 rounded-lg border border-slate-700 transition-opacity ${!canTest ? 'opacity-50' : ''}`}>
                         <h3 className="text-2xl font-semibold text-slate-200">Classic Test</h3>
                         <p className="text-slate-400 mt-1 flex-grow">Instantly generate a test from your cards with configurable options.</p>
                         
                         {!canTest && (
                             <p className="my-6 text-center text-amber-400 bg-amber-900/50 p-3 rounded-md">
                                 Requires at least 4 cards in total.
                             </p>
                         )}
                         
                         <button 
                            onClick={onStartClassicTestConfig} 
                            disabled={!canTest}
                            className="w-full mt-auto px-6 py-3 bg-purple-600 text-white font-bold rounded-md hover:bg-purple-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed text-lg"
                         >
                            Configure Classic Test
                         </button>
                    </div>

                    {/* AI-Powered Test */}
                    <div className={`flex flex-col bg-slate-900/50 p-6 rounded-lg border border-slate-700 transition-opacity ${!canTest ? 'opacity-50' : ''}`}>
                         <h3 className="text-2xl font-semibold text-slate-200 flex items-center gap-2">
                            <SparklesIcon className="w-6 h-6 text-indigo-400" />
                            AI-Powered
                         </h3>
                         <p className="text-slate-400 mt-1 flex-grow">Let Gemini create a dynamic, comprehensive test based on your decks. (Slower to start)</p>
                         
                         {!canTest && (
                             <p className="my-6 text-center text-amber-400 bg-amber-900/50 p-3 rounded-md">
                                 Requires at least 4 cards in total.
                             </p>
                         )}

                         <button 
                            onClick={onStartAiTestConfig} 
                            disabled={!canTest}
                            className="w-full mt-auto px-6 py-3 bg-indigo-600 text-white font-bold rounded-md hover:bg-indigo-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed text-lg"
                        >
                            Configure AI Test
                         </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default TestConfig;
