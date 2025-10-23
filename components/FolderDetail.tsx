
import React, { useState, useMemo } from 'react';
import { Deck, Card, Folder } from '../types';
import PlusIcon from './icons/PlusIcon';
import DeleteIcon from './icons/DeleteIcon';
import SearchIcon from './icons/SearchIcon';
import { fuzzyMatch } from '../services/searchService';
import NoDecksIcon from './icons/NoDecksIcon';
import NoResultsIcon from './icons/NoResultsIcon';
import ImportIcon from './icons/ImportIcon';
import RefreshIcon from './icons/RefreshIcon';
import SwitchVerticalIcon from './icons/SwitchVerticalIcon';
import RectangleStackIcon from './icons/RectangleStackIcon';

type FolderDetailProps = {
  folder: Folder;
  decks: Deck[];
  allFolders: Folder[];
  cards: Card[];
  onBack: () => void;
  onAddDeck: (name: string, folderId: string) => void;
  onStartImport: () => void;
  onSelectDeck: (deck: Deck) => void;
  onAddCard: (deck: Deck) => void;
  onStartPractice: (deck: Deck) => void;
  onStartSpelling: (deck: Deck) => void;
  onViewDeck: (deck: Deck) => void;
  onDeleteDeck: (deckId: string) => void;
  onDeleteDecks: (deckIds: string[]) => void;
  onMergeDecks: (deckIds: string[], newName: string) => void;
  onMoveDecksToFolder: (deckIds: string[], folderId: string | null) => void;
  onResetDeck: (deckId: string) => void;
};

const DeckItem: React.FC<{ 
    deck: Deck, 
    cardCount: number,
    dueCount: number, 
    onSelectDeck: () => void, 
    onAddCard: () => void,
    onStartPractice: () => void,
    onStartSpelling: () => void,
    onViewDeck: () => void,
    onDeleteDeck: () => void,
    onResetDeck: () => void,
    isSelectable?: boolean,
    isSelected?: boolean,
    onToggleSelect?: () => void,
}> = ({ deck, cardCount, dueCount, onSelectDeck, onAddCard, onStartPractice, onStartSpelling, onViewDeck, onDeleteDeck, onResetDeck, isSelectable, isSelected, onToggleSelect }) => {
    const canPractice = cardCount > 0;
    const canSpell = cardCount > 0;

    const handleViewClick = (e: React.MouseEvent) => {
        if (isSelectable) {
            e.preventDefault();
            onToggleSelect?.();
        } else {
            onViewDeck();
        }
    };

    const handleResetClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onResetDeck();
    };

    return (
        <div 
            onClick={isSelectable ? onToggleSelect : undefined}
            className={`bg-slate-800/80 rounded-lg p-4 shadow-lg transition-all duration-300 flex flex-col
                ${isSelectable ? 'cursor-pointer hover:bg-slate-700/80' : 'hover:shadow-cyan-500/20'}
                ${isSelected ? 'ring-2 ring-cyan-500 bg-cyan-900/30' : ''}
            `}
        >
             <div className="flex-1 min-w-0 w-full">
                <div className="flex items-start">
                    {isSelectable && (
                        <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={onToggleSelect}
                            onClick={(e) => e.stopPropagation()}
                            className="w-6 h-6 rounded bg-slate-700 border-slate-600 text-cyan-500 focus:ring-cyan-600 flex-shrink-0 mr-4 mt-1"
                        />
                    )}
                    <div className="flex-1 min-w-0">
                        <button onClick={handleViewClick} className="text-left w-full group">
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-bold text-cyan-400 group-hover:text-cyan-300 transition-colors break-words">{deck.name}</h3>
                                {dueCount > 0 && (
                                    <span 
                                        className="flex items-center justify-center bg-cyan-500 text-slate-900 text-sm font-bold rounded-full h-7 w-7 animate-pulse flex-shrink-0"
                                        title={`${dueCount} cards due for review`}
                                    >
                                        {dueCount}
                                    </span>
                                )}
                            </div>
                        </button>
                        <p className="text-slate-400 mt-1">
                            {dueCount > 0 ? <span className="text-cyan-400 font-semibold">{dueCount} due</span> : 'No cards due'} / {cardCount} total
                        </p>
                    </div>
                </div>
            </div>

            <div className="w-full mt-4 pt-4 border-t border-slate-700/60 flex flex-wrap justify-end items-center gap-2">
                <button
                    onClick={(e) => { e.stopPropagation(); onAddCard(); }}
                    className="px-4 py-2 bg-slate-700 text-white rounded-md hover:bg-slate-600 transition-colors flex items-center"
                >
                    <PlusIcon className="w-5 h-5 mr-2" /> Add Card
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onStartSpelling(); }}
                    disabled={!canSpell}
                    title={!canSpell ? "Add at least 1 card to practice spelling" : "Practice your spelling"}
                    className="px-4 py-2 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                    Spell
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onStartPractice(); }}
                    disabled={!canPractice}
                    title={!canPractice ? "Add at least 1 card to practice" : "Practice with exercises"}
                    className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                    Practice
                </button>
                <button
                    onClick={handleResetClick}
                    disabled={cardCount === 0}
                    title={cardCount === 0 ? "No cards to reset" : "Reset study progress"}
                    className="px-4 py-2 bg-orange-700 text-white font-semibold rounded-md hover:bg-orange-600 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center"
                >
                    <RefreshIcon className="w-5 h-5 mr-2" /> Reset
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onSelectDeck(); }}
                    disabled={dueCount === 0}
                    className="px-4 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                    Study Now
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onDeleteDeck(); }}
                    title="Delete Deck"
                    aria-label={`Delete deck ${deck.name}`}
                    className="p-2 text-slate-400 rounded-full hover:bg-slate-700 hover:text-red-400 transition-colors"
                >
                    <DeleteIcon className="w-6 h-6" />
                </button>
            </div>
        </div>
    );
};

const CreateDeckForm: React.FC<{ onAddDeck: (name: string) => void, onCancel: () => void }> = ({ onAddDeck, onCancel }) => {
    const [name, setName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onAddDeck(name.trim());
            setName('');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="bg-slate-800 p-6 rounded-lg space-y-4 shadow-lg">
            <h3 className="text-lg font-bold">Create New Deck</h3>
            <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Deck Name (e.g., 'Business English')"
                className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                autoFocus
            />
            <div className="flex justify-end space-x-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 bg-slate-600 rounded-md hover:bg-slate-500">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Create</button>
            </div>
        </form>
    );
};


const FolderDetail: React.FC<FolderDetailProps> = (props) => {
    const { folder, decks, allFolders, cards, onBack, onAddDeck, onStartImport, onSelectDeck, onAddCard, onStartPractice, onStartSpelling, onViewDeck, onDeleteDeck, onDeleteDecks, onMergeDecks, onMoveDecksToFolder, onResetDeck } = props;
    const [searchQuery, setSearchQuery] = useState('');
    const [showCreateDeckForm, setShowCreateDeckForm] = useState(false);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedDeckIds, setSelectedDeckIds] = useState<Set<string>>(new Set());
    const [isMerging, setIsMerging] = useState(false);
    const [newDeckName, setNewDeckName] = useState('');
    const [mergeError, setMergeError] = useState('');
    const [isMoving, setIsMoving] = useState(false);
    const [moveError, setMoveError] = useState('');
    const [targetFolderId, setTargetFolderId] = useState<string | 'none'>('none');

    const decksInFolder = useMemo(() => {
        return decks.filter(d => d.folderId === folder.id);
    }, [decks, folder.id]);

    const countsByDeck = useMemo(() => {
        const now = new Date().toISOString();
        const counts: { [deckId: string]: { total: number, due: number } } = {};
        decksInFolder.forEach(deck => {
            counts[deck.id] = { total: 0, due: 0 };
        });
        cards.forEach(card => {
            if (counts[card.deckId]) {
                counts[card.deckId].total++;
                if (card.dueDate <= now) {
                    counts[card.deckId].due++;
                }
            }
        });
        return counts;
    }, [cards, decksInFolder]);

    const handleAddDeck = (name: string) => {
        onAddDeck(name, folder.id);
        setShowCreateDeckForm(false);
    };

    const handleDeleteDeck = (deck: Deck) => {
        if (window.confirm(`Are you sure you want to delete the deck "${deck.name}" and all of its cards? This action cannot be undone.`)) {
            onDeleteDeck(deck.id);
        }
    };

    const handleResetDeck = (deck: Deck) => {
        if (window.confirm(`Are you sure you want to reset all card progress for the deck "${deck.name}"? All study history (due dates, intervals) for this deck will be lost and you will start from the beginning. This action cannot be undone.`)) {
            onResetDeck(deck.id);
        }
    };
    
    const handleDeckSelect = (deckId: string) => {
        setSelectedDeckIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(deckId)) {
                newSet.delete(deckId);
            } else {
                newSet.add(deckId);
            }
            return newSet;
        });
    };

    const handleCancelSelection = () => {
        setIsSelectionMode(false);
        setSelectedDeckIds(new Set());
        setIsMerging(false);
        setIsMoving(false);
        setNewDeckName('');
        setMergeError('');
        setMoveError('');
    };

    const handleStartMerge = () => {
        setMergeError('');
        if (selectedDeckIds.size < 2) {
            setMergeError('Please select at least two decks to merge.');
            return;
        }
        setIsMerging(true);
        setIsMoving(false);
    };

    const handleConfirmMerge = (e: React.FormEvent) => {
        e.preventDefault();
        setMergeError('');
        if (!newDeckName.trim()) {
            setMergeError('Please enter a name for the new merged deck.');
            return;
        }
        onMergeDecks(Array.from(selectedDeckIds), newDeckName.trim());
        handleCancelSelection();
    };
    
    const handleStartMove = () => {
        setMoveError('');
        if (selectedDeckIds.size < 1) {
            setMoveError('Please select at least one deck to move.');
            return;
        }
        setIsMoving(true);
        setIsMerging(false);
    };
    
    const handleConfirmMove = (e: React.FormEvent) => {
        e.preventDefault();
        setMoveError('');
        onMoveDecksToFolder(Array.from(selectedDeckIds), targetFolderId === 'none' ? null : targetFolderId);
        handleCancelSelection();
    };
    
    const handleBulkDelete = () => {
        if (selectedDeckIds.size === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedDeckIds.size} selected deck(s) and all their cards? This action cannot be undone.`)) {
            onDeleteDecks(Array.from(selectedDeckIds));
            handleCancelSelection();
        }
    };


    const filteredDecks = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) {
            return decksInFolder;
        }
        const matchingDeckIds = new Set<string>();
        decksInFolder.forEach(deck => {
            if (fuzzyMatch(query, deck.name)) {
                matchingDeckIds.add(deck.id);
            }
            const deckCards = cards.filter(card => card.deckId === deck.id);
            if (deckCards.some(card => fuzzyMatch(query, card.front) || fuzzyMatch(query, card.back) || fuzzyMatch(query, card.example))) {
                matchingDeckIds.add(deck.id);
            }
        });
        return decksInFolder.filter(d => matchingDeckIds.has(d.id));
    }, [decksInFolder, cards, searchQuery]);

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
            <div className="space-y-4">
                {/* Title Row */}
                <div className="flex-1 min-w-0">
                    <button onClick={onBack} className="text-sm text-cyan-400 hover:text-cyan-300 mb-1">
                        &larr; Back to All Decks
                    </button>
                    <h1 className="text-4xl font-bold tracking-tight text-amber-400 break-words">{folder.name}</h1>
                </div>
                {/* Buttons Row */}
                <div className="flex justify-end">
                    <div className="flex gap-2 flex-wrap">
                        {!isSelectionMode && (
                            <>
                                <button onClick={onStartImport} className="px-4 py-2 bg-purple-600 rounded-md hover:bg-purple-500 flex items-center font-semibold">
                                    <ImportIcon className="w-6 h-6 mr-2" /> Import
                                </button>
                                <button onClick={() => setShowCreateDeckForm(!showCreateDeckForm)} className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500 flex items-center font-semibold">
                                    <PlusIcon className="w-6 h-6 mr-2" /> {showCreateDeckForm ? 'Cancel' : 'New Deck'}
                                </button>
                                <button onClick={() => setIsSelectionMode(true)} disabled={decksInFolder.length === 0} className="px-4 py-2 bg-slate-700 rounded-md hover:bg-slate-600 font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                                    Select
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {showCreateDeckForm && <CreateDeckForm onAddDeck={handleAddDeck} onCancel={() => setShowCreateDeckForm(false)} />}
            
            {isSelectionMode && (
                <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 shadow-lg space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-300">{selectedDeckIds.size} selected</span>
                        <div className="flex items-center gap-2">
                            <button onClick={handleBulkDelete} disabled={selectedDeckIds.size < 1} className="px-4 py-2 bg-red-800 text-white rounded-md hover:bg-red-700 font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center">
                                <DeleteIcon className="w-5 h-5 mr-2" /> Delete
                            </button>
                            <button onClick={handleStartMove} disabled={selectedDeckIds.size < 1} className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-500 font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center">
                                <SwitchVerticalIcon className="w-5 h-5 mr-2" /> Move
                            </button>
                            <button onClick={handleStartMerge} disabled={selectedDeckIds.size < 2} className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-500 font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center">
                                <RectangleStackIcon className="w-5 h-5 mr-2" /> Merge
                            </button>
                            <button onClick={handleCancelSelection} className="px-4 py-2 bg-slate-600 rounded-md hover:bg-slate-500 font-semibold">Cancel</button>
                        </div>
                    </div>
                    {isMerging && (
                        <form onSubmit={handleConfirmMerge} className="bg-slate-900/50 p-4 rounded-md space-y-3">
                            <h4 className="font-semibold">Name for merged deck</h4>
                            <input
                                type="text"
                                value={newDeckName}
                                onChange={(e) => setNewDeckName(e.target.value)}
                                placeholder="e.g., 'All Vocabulary'"
                                className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                autoFocus
                            />
                            {mergeError && <p className="text-sm text-red-400">{mergeError}</p>}
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsMerging(false)} className="px-4 py-2 bg-slate-600 rounded-md hover:bg-slate-500">Back</button>
                                <button type="submit" className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Confirm Merge</button>
                            </div>
                        </form>
                    )}
                    {isMoving && (
                        <form onSubmit={handleConfirmMove} className="bg-slate-900/50 p-4 rounded-md space-y-3">
                            <h4 className="font-semibold">Move selected deck(s) to folder</h4>
                            <select 
                                value={targetFolderId} 
                                onChange={e => setTargetFolderId(e.target.value)}
                                className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            >
                                <option value="none">-- No Folder (Top Level) --</option>
                                {allFolders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                            {moveError && <p className="text-sm text-red-400">{moveError}</p>}
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsMoving(false)} className="px-4 py-2 bg-slate-600 rounded-md hover:bg-slate-500">Back</button>
                                <button type="submit" className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Confirm Move</button>
                            </div>
                        </form>
                    )}
                </div>
            )}


            {decksInFolder.length > 0 && !showCreateDeckForm && (
                <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                        <SearchIcon className="w-5 h-5 text-slate-400" />
                    </span>
                    <input
                        type="search"
                        placeholder="Search decks in this folder..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-700 p-2 pl-10 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                </div>
            )}

            {decksInFolder.length === 0 && !showCreateDeckForm ? (
                <div className="text-center py-16 bg-slate-800 rounded-lg flex flex-col items-center">
                    <NoDecksIcon className="w-24 h-24 text-slate-600 mb-4" />
                    <h2 className="text-2xl font-semibold text-slate-300">This folder is empty.</h2>
                    <p className="text-slate-400 mt-2">Create a new deck to get started!</p>
                </div>
            ) : filteredDecks.length === 0 && searchQuery ? (
                <div className="text-center py-16 bg-slate-800 rounded-lg flex flex-col items-center">
                    <NoResultsIcon className="w-24 h-24 text-slate-600 mb-4" />
                    <h2 className="text-2xl font-semibold text-slate-300">No matching decks found.</h2>
                    <p className="text-slate-400 mt-2">Try a different search term.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredDecks.map(deck => {
                        const deckCounts = countsByDeck[deck.id] || { total: 0, due: 0 };
                        return (
                             <DeckItem 
                                key={deck.id}
                                deck={deck}
                                cardCount={deckCounts.total}
                                dueCount={deckCounts.due}
                                onSelectDeck={() => onSelectDeck(deck)}
                                onAddCard={() => onAddCard(deck)}
                                onStartPractice={() => onStartPractice(deck)}
                                onStartSpelling={() => onStartSpelling(deck)}
                                onViewDeck={() => onViewDeck(deck)}
                                onDeleteDeck={() => handleDeleteDeck(deck)}
                                onResetDeck={() => handleResetDeck(deck)}
                                isSelectable={isSelectionMode}
                                isSelected={selectedDeckIds.has(deck.id)}
                                onToggleSelect={() => handleDeckSelect(deck.id)}
                            />
                        )
                    })}
                </div>
            )}
        </div>
    );
};

export default FolderDetail;
