
import React, { useState, useMemo } from 'react';
import { Deck, Card, ClassicTestConfig as ClassicTestConfigType } from '../types';

type ClassicTestConfigProps = {
    decks: Deck[];
    cards: Card[];
    onStartTest: (config: ClassicTestConfigType) => void;
    onCancel: () => void;
};

const QUESTION_TYPES: { id: ('mcq' | 'short_answer'), label: string }[] = [
    { id: 'mcq', label: 'Multiple Choice' },
    { id: 'short_answer', label: 'Written' },
];

const ClassicTestConfig: React.FC<ClassicTestConfigProps> = ({ decks, cards, onStartTest, onCancel }) => {
    const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>(decks.map(d => d.id));
    const [questionCount, setQuestionCount] = useState<number>(10);
    const [questionTypes, setQuestionTypes] = useState<('mcq' | 'short_answer')[]>(['mcq', 'short_answer']);
    const [promptWith, setPromptWith] = useState<('front' | 'back')[]>(['front']);
    const [error, setError] = useState<string>('');
    
    const availableCardsCount = useMemo(() => {
        if (selectedDeckIds.length === 0) {
            return 0;
        }
        return cards.filter(c => selectedDeckIds.includes(c.deckId)).length;
    }, [cards, selectedDeckIds]);

    const handleDeckToggle = (deckId: string) => {
        setSelectedDeckIds(prev =>
            prev.includes(deckId) ? prev.filter(id => id !== deckId) : [...prev, deckId]
        );
    };

    const handleSelectAllDecks = () => {
        if (selectedDeckIds.length === decks.length) {
            setSelectedDeckIds([]);
        } else {
            setSelectedDeckIds(decks.map(d => d.id));
        }
    };

    const handleQTypeToggle = (type: 'mcq' | 'short_answer') => {
        setQuestionTypes(prev =>
            prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
        );
    };
    
    const handlePromptWithToggle = (side: 'front' | 'back') => {
        setPromptWith(prev =>
            prev.includes(side) ? prev.filter(s => s !== side) : [...prev, side]
        );
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (selectedDeckIds.length === 0) {
            setError('Please select at least one deck.');
            return;
        }
        if (questionTypes.length === 0) {
            setError('Please select at least one question type.');
            return;
        }
        if (promptWith.length === 0) {
            setError('Please select at least one "Prompt with" option.');
            return;
        }
        if (questionCount > availableCardsCount) {
             setError(`You only have ${availableCardsCount} cards in the selected decks. Please choose a smaller number of questions.`);
            return;
        }
        if (questionTypes.includes('mcq') && availableCardsCount < 4) {
            setError(`You need at least 4 cards in the selected decks for Multiple Choice questions.`);
            return;
        }
        if (questionCount < 1) {
            setError('Number of questions must be at least 1.');
            return;
        }

        onStartTest({
            deckIds: selectedDeckIds,
            questionCount,
            questionTypes,
            promptWith,
        });
    };

    return (
        <div className="max-w-3xl mx-auto p-4 md:p-8">
            <button onClick={onCancel} className="mb-4 text-cyan-400 hover:text-cyan-300">
                &larr; Back to Test Options
            </button>
            <form onSubmit={handleSubmit} className="bg-slate-800 p-6 rounded-lg space-y-8 shadow-xl">
                <h2 className="text-3xl font-bold text-cyan-400 border-b border-slate-700 pb-4">Configure Classic Test</h2>
                
                {error && <p className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</p>}

                {/* Deck Selection */}
                <fieldset className="space-y-3">
                    <legend className="text-xl font-semibold text-slate-200">1. Select Decks</legend>
                    <div className="flex justify-end">
                        <button type="button" onClick={handleSelectAllDecks} className="text-sm text-cyan-400 hover:underline">
                            {selectedDeckIds.length === decks.length ? 'Deselect All' : 'Select All'}
                        </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-2 p-3 bg-slate-900/50 rounded-md">
                        {decks.map(deck => (
                            <label key={deck.id} className="flex items-center p-2 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                <input type="checkbox" checked={selectedDeckIds.includes(deck.id)} onChange={() => handleDeckToggle(deck.id)} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                <span className="ml-3 text-slate-200">{deck.name}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                {/* Question Count */}
                 <fieldset className="space-y-3">
                    <legend className="text-xl font-semibold text-slate-200">2. Number of Questions</legend>
                     <p className="text-sm text-slate-400">Available cards in selected decks: <strong className="text-cyan-400">{availableCardsCount}</strong></p>
                    <input type="number" value={questionCount} onChange={(e) => setQuestionCount(parseInt(e.target.value, 10) || 0)} min="1" max={availableCardsCount} className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"/>
                </fieldset>

                 {/* Config */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <fieldset>
                        <legend className="text-xl font-semibold text-slate-200 mb-3">3. Question Types</legend>
                        <div className="space-y-2">
                            {QUESTION_TYPES.map(qType => (
                                 <label key={qType.id} className="flex items-center p-3 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                    <input type="checkbox" checked={questionTypes.includes(qType.id)} onChange={() => handleQTypeToggle(qType.id)} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                    <span className="ml-3 text-slate-200">{qType.label}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <fieldset>
                        <legend className="text-xl font-semibold text-slate-200 mb-3">4. Prompt With</legend>
                        <div className="space-y-2">
                             <label className="flex items-center p-3 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                <input type="checkbox" checked={promptWith.includes('front')} onChange={() => handlePromptWithToggle('front')} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                <span className="ml-3 text-slate-200">Front (Word)</span>
                            </label>
                            <label className="flex items-center p-3 bg-slate-700 rounded-md cursor-pointer hover:bg-slate-600">
                                <input type="checkbox" checked={promptWith.includes('back')} onChange={() => handlePromptWithToggle('back')} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-cyan-500 focus:ring-cyan-600"/>
                                <span className="ml-3 text-slate-200">Back (Definition)</span>
                            </label>
                        </div>
                    </fieldset>
                </div>
                
                <div className="flex justify-end">
                    <button type="submit" className="px-8 py-3 w-full sm:w-auto bg-green-600 text-white font-bold rounded-md hover:bg-green-500 transition-colors disabled:bg-slate-600 text-lg">
                        Start Test
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ClassicTestConfig;