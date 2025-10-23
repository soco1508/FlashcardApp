
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Deck, Card, CardDifficulty } from '../types';
import EditIcon from './icons/EditIcon';
import DeleteIcon from './icons/DeleteIcon';
import PlusIcon from './icons/PlusIcon';
import SearchIcon from './icons/SearchIcon';
import SwitchVerticalIcon from './icons/SwitchVerticalIcon';
import { fuzzyMatch } from '../services/searchService';
import EmptyDeckIcon from './icons/EmptyDeckIcon';
import NoResultsIcon from './icons/NoResultsIcon';
import RefreshIcon from './icons/RefreshIcon';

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

type DeckDetailProps = {
    deck: Deck;
    cards: Card[];
    onEditCard: (card: Card) => void;
    onDeleteCard: (cardId: string) => void;
    onDeleteSelectedCards: (cardIds: string[]) => void;
    onBack: () => void;
    onAddCard: (deck: Deck) => void;
    onRenameDeck: (deckId: string, newName: string) => void;
    onStartStudy: (deck: Deck) => void;
    onStartPractice: (deck: Deck) => void;
    onStartSpelling: (deck: Deck) => void;
    onResetDeck: (deckId: string) => void;
};

const getDifficultyClass = (difficulty: CardDifficulty | undefined) => {
    switch (difficulty) {
        case 'easy': return 'bg-green-500';
        case 'medium': return 'bg-amber-500';
        case 'hard': return 'bg-red-500';
        default: return 'bg-slate-600';
    }
};

const DeckDetail: React.FC<DeckDetailProps> = ({ deck, cards, onEditCard, onDeleteCard, onDeleteSelectedCards, onBack, onAddCard, onRenameDeck, onStartStudy, onStartPractice, onStartSpelling, onResetDeck }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOrder, setSortOrder] = useState<'default' | 'dueDateAsc' | 'dueDateDesc'>('default');
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(new Set());
    const [isRenaming, setIsRenaming] = useState(false);
    const [newName, setNewName] = useState(deck.name);
    const renameInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setNewName(deck.name);
    }, [deck.name]);
    
    useEffect(() => {
        if (isRenaming) {
            renameInputRef.current?.focus();
            renameInputRef.current?.select();
        }
    }, [isRenaming]);

    const dueCount = useMemo(() => {
        const now = new Date().toISOString();
        return cards.filter(card => card.dueDate <= now).length;
    }, [cards]);
    
    const canPractice = cards.length > 0;
    const canSpell = cards.length > 0;

    const displayCards = useMemo(() => {
        const query = searchQuery.trim();
        
        const filtered = cards.filter(card => {
            if (!query) return true;
            return fuzzyMatch(query, card.front) ||
                   fuzzyMatch(query, card.back) ||
                   fuzzyMatch(query, card.example);
        });

        if (sortOrder === 'default') {
            return filtered;
        }

        const sorted = [...filtered];
        if (sortOrder === 'dueDateAsc') {
            sorted.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
        } else if (sortOrder === 'dueDateDesc') {
            sorted.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
        }
        
        return sorted;
    }, [cards, searchQuery, sortOrder]);

    const handleSingleDelete = (cardId: string, cardFront: string) => {
        if (window.confirm(`Are you sure you want to delete the card "${cardFront}"?`)) {
            onDeleteCard(cardId);
        }
    };
    
    const handleSortToggle = () => {
        setSortOrder(prev => {
            if (prev === 'default') return 'dueDateAsc';
            if (prev === 'dueDateAsc') return 'dueDateDesc';
            return 'default';
        });
    };

    const handleCancelSelection = () => {
        setIsSelectionMode(false);
        setSelectedCardIds(new Set());
    };

    const handleCardSelect = (cardId: string) => {
        setSelectedCardIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(cardId)) {
                newSet.delete(cardId);
            } else {
                newSet.add(cardId);
            }
            return newSet;
        });
    };

    const handleSelectAllToggle = () => {
        const displayedCardIds = displayCards.map(c => c.id);
        const allDisplayedSelected = displayedCardIds.every(id => selectedCardIds.has(id));

        if (allDisplayedSelected) {
            setSelectedCardIds(prev => {
                const newSet = new Set(prev);
                displayedCardIds.forEach(id => newSet.delete(id));
                return newSet;
            });
        } else {
            setSelectedCardIds(prev => new Set([...prev, ...displayedCardIds]));
        }
    };

    const handleBulkDelete = () => {
        if (selectedCardIds.size === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedCardIds.size} selected card(s)? This action cannot be undone.`)) {
            onDeleteSelectedCards(Array.from(selectedCardIds));
            handleCancelSelection();
        }
    };

    const getSortButtonLabel = () => {
        switch (sortOrder) {
            case 'dueDateAsc': return 'Sorted: Oldest First';
            case 'dueDateDesc': return 'Sorted: Newest First';
            default: return 'Sort by Due Date';
        }
    };

    const handleRename = () => {
        if (newName.trim() && newName.trim() !== deck.name) {
            onRenameDeck(deck.id, newName.trim());
        }
        setIsRenaming(false);
    };

    const handleCancelRename = () => {
        setNewName(deck.name);
        setIsRenaming(false);
    };

    const handleReset = () => {
        if (window.confirm(`Are you sure you want to reset all card progress for the deck "${deck.name}"? All study history (due dates, intervals) for this deck will be lost and you will start from the beginning. This action cannot be undone.`)) {
            onResetDeck(deck.id);
        }
    };

    const allDisplayedSelected = useMemo(() => {
        if (displayCards.length === 0) return false;
        return displayCards.every(card => selectedCardIds.has(card.id));
    }, [displayCards, selectedCardIds]);

    return (
        <div className="max-w-4xl mx-auto p-4 md-p-8">
            <button onClick={onBack} className="mb-4 text-cyan-400 hover:text-cyan-300">
                &larr; Back to Decks
            </button>
            <div className="space-y-4 mb-6 border-b border-slate-700 pb-4">
                {/* Title Row */}
                <div className="flex-1 min-w-0">
                    {isRenaming ? (
                        <form onSubmit={(e) => { e.preventDefault(); handleRename(); }} className="flex items-center gap-2">
                            <input
                                ref={renameInputRef}
                                type="text"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Escape' && handleCancelRename()}
                                className="text-4xl font-bold tracking-tight bg-slate-700 rounded-md p-1 -m-1 w-full"
                            />
                            <button type="submit" className="p-2 text-green-400 hover:bg-slate-700 rounded-full"><CheckIcon className="w-6 h-6"/></button>
                            <button type="button" onClick={handleCancelRename} className="p-2 text-red-400 hover:bg-slate-700 rounded-full"><XIcon className="w-6 h-6"/></button>
                        </form>
                    ) : (
                        <div className="flex items-center gap-3">
                            <h1 className="text-4xl font-bold tracking-tight break-words" title={deck.name}>{deck.name}</h1>
                            <button onClick={() => setIsRenaming(true)} className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-700 rounded-full flex-shrink-0"><EditIcon className="w-6 h-6"/></button>
                        </div>
                    )}
                </div>

                {/* Actions and Stats Row */}
                <div className="flex justify-between items-center flex-wrap gap-4">
                    <p className="text-lg font-medium text-slate-400">
                        {dueCount > 0 && ( <> <span className="font-semibold text-cyan-400">{dueCount} due</span> <span className="text-slate-500 mx-1">/</span> </>)}
                        {cards.length} total
                    </p>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                        {isSelectionMode ? (
                            <button onClick={handleCancelSelection} className="px-4 py-2 bg-slate-600 rounded-md hover:bg-slate-500 font-semibold">Cancel</button>
                        ) : (
                            <>
                                <button
                                    onClick={() => onStartSpelling(deck)}
                                    disabled={!canSpell}
                                    title={!canSpell ? "Add at least 1 card to practice spelling" : "Practice your spelling"}
                                    className="px-4 py-2 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                                >
                                    Spell
                                </button>
                                 <button
                                    onClick={() => onStartPractice(deck)}
                                    disabled={!canPractice}
                                    title={!canPractice ? "Add at least 1 card to practice" : "Practice with exercises"}
                                    className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                                >
                                    Practice
                                </button>
                                 <button
                                    onClick={() => onStartStudy(deck)}
                                    disabled={dueCount === 0}
                                    className="px-4 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                                >
                                    Study Now
                                </button>
                                
                                <div className="w-px h-6 bg-slate-600 mx-1"></div>
                                
                                <button
                                    onClick={handleReset}
                                    disabled={cards.length === 0}
                                    className="px-4 py-2 bg-orange-700 text-white rounded-md hover:bg-orange-600 transition-colors flex items-center font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed"
                                    title="Reset all card progress for this deck"
                                >
                                    <RefreshIcon className="w-5 h-5 mr-2" />
                                    Reset Progress
                                </button>

                                <button onClick={() => setIsSelectionMode(true)} disabled={cards.length === 0} className="px-4 py-2 bg-slate-700 rounded-md hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed">Select Cards</button>
                                 <button onClick={() => onAddCard(deck)} className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500 flex items-center font-semibold">
                                    <PlusIcon className="w-6 h-6 mr-2" /> New Card
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>


            {isSelectionMode && (
                <div className="flex justify-between items-center bg-slate-800 p-2 rounded-md mb-4 border border-slate-700 shadow-lg">
                    <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 p-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={allDisplayedSelected}
                                onChange={handleSelectAllToggle}
                                className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-cyan-500 focus:ring-cyan-600"
                            />
                            <span className="font-semibold text-slate-300">Select All</span>
                        </label>
                        <span className="text-slate-400">{selectedCardIds.size} selected</span>
                    </div>
                    <button onClick={handleBulkDelete} disabled={selectedCardIds.size === 0} className="px-4 py-2 bg-red-800 text-white rounded-md hover:bg-red-700 flex items-center font-semibold disabled:bg-red-900/50 disabled:cursor-not-allowed">
                        <DeleteIcon className="w-5 h-5 mr-2" /> Delete Selected
                    </button>
                </div>
            )}

            {!isSelectionMode && cards.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2 mb-4">
                    <div className="relative flex-grow">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                            <SearchIcon className="w-5 h-5 text-slate-400" />
                        </span>
                        <input type="search" placeholder="Search front, back, or example..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-700 p-2 pl-10 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"/>
                    </div>
                    <button onClick={handleSortToggle} className="flex-shrink-0 px-3 py-2 bg-slate-700 text-slate-300 rounded-md hover:bg-slate-600 transition-colors flex items-center justify-center">
                        <SwitchVerticalIcon className="w-5 h-5 mr-2" />
                        {getSortButtonLabel()}
                    </button>
                </div>
            )}
            
            {cards.length === 0 ? (
                <div className="text-center py-16 bg-slate-800 rounded-lg flex flex-col items-center">
                    <EmptyDeckIcon className="w-24 h-24 text-slate-600 mb-4" />
                    <h2 className="text-2xl font-semibold text-slate-300">This deck is empty.</h2>
                    <p className="text-slate-400 mt-2">Add your first card to get started!</p>
                </div>
            ) : displayCards.length === 0 ? (
                 <div className="text-center py-16 bg-slate-800 rounded-lg flex flex-col items-center">
                    <NoResultsIcon className="w-24 h-24 text-slate-600 mb-4" />
                    <h2 className="text-2xl font-semibold text-slate-300">No cards found.</h2>
                    <p className="text-slate-400 mt-2">Try a different search term.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {displayCards.map(card => (
                        <div
                            key={card.id}
                            onClick={() => isSelectionMode && handleCardSelect(card.id)}
                            className={`rounded-lg p-4 flex items-start transition-colors ${isSelectionMode ? 'bg-slate-800 cursor-pointer hover:bg-slate-700/80' : 'bg-slate-800 hover:bg-slate-700/50'} ${selectedCardIds.has(card.id) ? 'bg-cyan-900/50 ring-2 ring-cyan-500' : ''}`}
                        >
                            {isSelectionMode && (
                                <div className="mr-4 pt-1">
                                    <input
                                        type="checkbox"
                                        checked={selectedCardIds.has(card.id)}
                                        onChange={(e) => { e.stopPropagation(); handleCardSelect(card.id); }}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-cyan-500 focus:ring-cyan-600"
                                    />
                                </div>
                            )}
                            <div className="flex-1 mr-4 overflow-hidden">
                                <div className="flex items-center gap-3">
                                    <span className={`w-3 h-3 rounded-full flex-shrink-0 ${getDifficultyClass(card.difficulty)}`} title={`Difficulty: ${card.difficulty}`}></span>
                                    <p className="font-bold text-lg text-slate-200 truncate">{card.front}</p>
                                </div>
                                <p className="text-slate-400 truncate pl-6">{card.back}</p>
                            </div>
                            <div className="flex items-center space-x-1 flex-shrink-0">
                                <div className="text-right text-xs text-slate-500 mr-2">
                                     <p>Due: {new Date(card.dueDate).toLocaleDateString('en-GB')}</p>
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); onEditCard(card); }} title="Edit card" className="p-2 text-slate-400 rounded-full hover:bg-slate-600 hover:text-cyan-400 transition-colors">
                                    <EditIcon className="w-5 h-5" />
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); handleSingleDelete(card.id, card.front); }} title="Delete card" className="p-2 text-slate-400 rounded-full hover:bg-slate-600 hover:text-red-400 transition-colors">
                                    <DeleteIcon className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default DeckDetail;
