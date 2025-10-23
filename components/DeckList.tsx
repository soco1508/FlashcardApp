
import React, { useState, useMemo } from 'react';
import { Deck, Card, Folder } from '../types';
import PlusIcon from './icons/PlusIcon';
import DeleteIcon from './icons/DeleteIcon';
import SearchIcon from './icons/SearchIcon';
import { fuzzyMatch } from '../services/searchService';
import BellIcon from './icons/BellIcon';
import XIcon from './icons/XIcon';
import NoDecksIcon from './icons/NoDecksIcon';
import NoResultsIcon from './icons/NoResultsIcon';
import ImportIcon from './icons/ImportIcon';
import FolderItem from './FolderItem';
import SwitchVerticalIcon from './icons/SwitchVerticalIcon';
import FolderIcon from './icons/FolderIcon';
import RefreshIcon from './icons/RefreshIcon';
import RectangleStackIcon from './icons/RectangleStackIcon';

type DeckListProps = {
  decks: Deck[];
  cards: Card[];
  folders: Folder[];
  onAddDeck: (name: string) => Deck;
  onAddFolder: (name: string) => Folder;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onSelectDeck: (deck: Deck) => void;
  onSelectFolder: (folder: Folder) => void;
  onStartGlobalStudy: () => void;
  onAddCard: (deck: Deck) => void;
  onStartPractice: (deck: Deck) => void;
  onStartSpelling: (deck: Deck) => void;
  onStartTest: () => void;
  onViewDeck: (deck: Deck) => void;
  onDeleteDeck: (deckId: string) => void;
  onDeleteDecks: (deckIds: string[]) => void;
  onStartImport: () => void;
  onMergeDecks: (deckIds: string[], newName: string) => void;
  onMoveDecksToFolder: (deckIds: string[], folderId: string | null) => void;
  onResetDeck: (deckId: string) => void;
  onReorderDecks: (reorderedDecks: Deck[]) => void;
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
    // DnD props
    isBeingDragged?: boolean,
    isDragOver?: boolean,
    onDragStart?: (e: React.DragEvent) => void,
    onDragEnd?: (e: React.DragEvent) => void,
    onDragOver?: (e: React.DragEvent) => void,
    onDragEnter?: (e: React.DragEvent) => void,
    onDragLeave?: (e: React.DragEvent) => void,
    onDrop?: (e: React.DragEvent) => void,
}> = ({ 
    deck, cardCount, dueCount, onSelectDeck, onAddCard, onStartPractice, onStartSpelling, 
    onViewDeck, onDeleteDeck, onResetDeck, isSelectable, isSelected, onToggleSelect,
    isBeingDragged, isDragOver, onDragStart, onDragEnd, onDragOver, onDragEnter, onDragLeave, onDrop 
}) => {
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
            draggable={!isSelectable}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragOver={onDragOver}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={isSelectable ? onToggleSelect : undefined}
            className={`bg-slate-800/80 rounded-lg p-4 shadow-lg transition-all duration-300 relative flex flex-col
                ${isSelectable ? 'cursor-pointer hover:bg-slate-700/80' : 'hover:shadow-cyan-500/20 cursor-grab active:cursor-grabbing'}
                ${isSelected ? 'ring-2 ring-cyan-500 bg-cyan-900/30' : ''}
                ${isBeingDragged ? 'opacity-30' : ''}
            `}
        >
            {isDragOver && <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-400 rounded-full animate-pulse" />}
            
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
                    onClick={onAddCard}
                    className="px-4 py-2 bg-slate-700 text-white rounded-md hover:bg-slate-600 transition-colors flex items-center"
                >
                    <PlusIcon className="w-5 h-5 mr-2" /> Add Card
                </button>
                <button
                    onClick={onStartSpelling}
                    disabled={!canSpell}
                    title={!canSpell ? "Add at least 1 card to practice spelling" : "Practice your spelling"}
                    className="px-4 py-2 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                    Spell
                </button>
                <button
                    onClick={onStartPractice}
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
                    onClick={onSelectDeck}
                    disabled={dueCount === 0}
                    className="px-4 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                >
                    Study Now
                </button>
                <button 
                    onClick={onDeleteDeck} 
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

const CreateFolderForm: React.FC<{ onAddFolder: (name: string) => void, onCancel: () => void }> = ({ onAddFolder, onCancel }) => {
    const [name, setName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onAddFolder(name.trim());
            setName('');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="bg-slate-800 p-6 rounded-lg space-y-4 shadow-lg">
            <h3 className="text-lg font-bold">Create New Folder</h3>
            <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Folder Name (e.g., 'Vocabulary')"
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


const DeckList: React.FC<DeckListProps> = ({ decks, cards, folders, onAddDeck, onAddFolder, onRenameFolder, onDeleteFolder, onSelectDeck, onSelectFolder, onStartGlobalStudy, onAddCard, onStartPractice, onStartSpelling, onStartTest, onViewDeck, onDeleteDeck, onDeleteDecks, onStartImport, onMergeDecks, onMoveDecksToFolder, onResetDeck, onReorderDecks }) => {
  const [showCreateDeckForm, setShowCreateDeckForm] = useState(false);
  const [showCreateFolderForm, setShowCreateFolderForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedDeckIds, setSelectedDeckIds] = useState<Set<string>>(new Set());
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<string>>(new Set());
  const [showDueNotification, setShowDueNotification] = useState(true);
  
  // Drag and Drop State
  const [draggedDeckId, setDraggedDeckId] = useState<string | null>(null);
  const [dragOverDeckId, setDragOverDeckId] = useState<string | null>(null);

  // Selection Mode Actions State
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState('');
  const [targetFolderId, setTargetFolderId] = useState<string>('');
  const [isMerging, setIsMerging] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [mergeError, setMergeError] = useState('');


  const countsByDeck = useMemo(() => {
    const now = new Date().toISOString();
    const counts: { [deckId: string]: { total: number, due: number } } = {};

    decks.forEach(deck => {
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
  }, [cards, decks]);

  const { totalDueCount, decksWithDue } = useMemo(() => {
    let totalDue = 0;
    const dueDecks = new Set<string>();
    const now = new Date().toISOString();

    cards.forEach(card => {
        if (card.dueDate <= now) {
            totalDue++;
            dueDecks.add(card.deckId);
        }
    });
    return { totalDueCount: totalDue, decksWithDue: dueDecks.size };
  }, [cards]);

  const handleAddDeck = (name: string) => {
    onAddDeck(name);
    setShowCreateDeckForm(false);
  };
  
  const handleAddFolder = (name: string) => {
    onAddFolder(name);
    setShowCreateFolderForm(false);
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
  
  const handleDeleteFolder = (folder: Folder) => {
    if (window.confirm(`Are you sure you want to delete the folder "${folder.name}"? The decks inside will NOT be deleted.`)) {
        onDeleteFolder(folder.id);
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

  const handleFolderSelect = (folderId: string) => {
    setSelectedFolderIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(folderId)) {
            newSet.delete(folderId);
        } else {
            newSet.add(folderId);
        }
        return newSet;
    });
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedDeckIds(new Set());
    setSelectedFolderIds(new Set());
    setIsMoving(false);
    setMoveError('');
    setIsMerging(false);
    setMergeError('');
    setNewDeckName('');
  };

  const handleBulkDelete = () => {
    const selectedDecksCount = selectedDeckIds.size;
    const selectedFoldersCount = selectedFolderIds.size;
    if (selectedDecksCount === 0 && selectedFoldersCount === 0) return;

    let confirmationMessage = "Are you sure you want to delete the selected items? This action cannot be undone.\n\n";
    if (selectedDecksCount > 0) {
        confirmationMessage += `- ${selectedDecksCount} deck(s) and all their cards will be permanently deleted.\n`;
    }
    if (selectedFoldersCount > 0) {
        confirmationMessage += `- ${selectedFoldersCount} folder(s) will be deleted (decks inside will not be deleted).\n`;
    }

    if (window.confirm(confirmationMessage)) {
        if (selectedDecksCount > 0) {
            onDeleteDecks(Array.from(selectedDeckIds));
        }
        if (selectedFoldersCount > 0) {
            Array.from(selectedFolderIds).forEach(folderId => onDeleteFolder(folderId));
        }
        handleCancelSelection();
    }
  };

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return { folders, decks };
    }
    const matchingDeckIds = new Set<string>();
    
    // Find decks with matching name or cards
    decks.forEach(deck => {
        if (fuzzyMatch(query, deck.name)) {
            matchingDeckIds.add(deck.id);
        }
        const deckCards = cards.filter(card => card.deckId === deck.id);
        if (deckCards.some(card => fuzzyMatch(query, card.front) || fuzzyMatch(query, card.back) || fuzzyMatch(query, card.example))) {
            matchingDeckIds.add(deck.id);
        }
    });
  
    const filteredDecks = decks.filter(d => matchingDeckIds.has(d.id));
    const folderIdsWithMatchingDecks = new Set(filteredDecks.map(d => d.folderId));
    
    const filteredFolders = folders.filter(f => 
        fuzzyMatch(query, f.name) || folderIdsWithMatchingDecks.has(f.id)
    );

    return { folders: filteredFolders, decks: filteredDecks };
  }, [decks, cards, folders, searchQuery]);

  const { decksInFolders, ungroupedDecks } = useMemo(() => {
    const inFolders: Record<string, Deck[]> = {};
    const ungrouped: Deck[] = [];

    for (const deck of filteredItems.decks) {
        if (deck.folderId && folders.some(f => f.id === deck.folderId)) {
            if (!inFolders[deck.folderId]) {
                inFolders[deck.folderId] = [];
            }
            inFolders[deck.folderId].push(deck);
        } else {
            ungrouped.push(deck);
        }
    }
    return { decksInFolders: inFolders, ungroupedDecks: ungrouped };
  }, [filteredItems.decks, folders]);
  
  const canStartTest = cards.length >= 4;

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, deckId: string) => {
      setDraggedDeckId(deckId);
      e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
  };

  const handleDragEnter = (targetDeckId: string) => {
      if (draggedDeckId && draggedDeckId !== targetDeckId) {
          setDragOverDeckId(targetDeckId);
      }
  };

  const handleDragLeave = () => {
      setDragOverDeckId(null);
  };
  
  const handleDragEnd = () => {
      setDraggedDeckId(null);
      setDragOverDeckId(null);
  };

  const handleDrop = (e: React.DragEvent, targetDeckId: string) => {
      e.preventDefault();
      if (!draggedDeckId || draggedDeckId === targetDeckId) {
          handleDragEnd();
          return;
      }

      const currentList = ungroupedDecks;
      const draggedIndex = currentList.findIndex(d => d.id === draggedDeckId);
      const targetIndex = currentList.findIndex(d => d.id === targetDeckId);

      if (draggedIndex === -1 || targetIndex === -1) {
          handleDragEnd();
          return;
      }
      
      const reorderedUngrouped = [...currentList];
      const [draggedItem] = reorderedUngrouped.splice(draggedIndex, 1);
      reorderedUngrouped.splice(targetIndex, 0, draggedItem);
      
      const decksInFoldersList = decks.filter(d => d.folderId);
      const newFullDecksList = [...decksInFoldersList, ...reorderedUngrouped];
      
      onReorderDecks(newFullDecksList);
      handleDragEnd();
  };

  const renderDeckItems = (deckList: Deck[]) => deckList.map(deck => {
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
            // DnD Props
            isBeingDragged={draggedDeckId === deck.id}
            isDragOver={dragOverDeckId === deck.id}
            onDragStart={(e) => handleDragStart(e, deck.id)}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDragEnter={() => handleDragEnter(deck.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, deck.id)}
        />
    );
  });

  const totalSelectedCount = selectedDeckIds.size + selectedFolderIds.size;

  const canMove = useMemo(() => {
    if (selectedFolderIds.size > 0 || selectedDeckIds.size === 0) {
        return false;
    }
    // Check if all selected decks are ungrouped
    const selectedDecks = decks.filter(d => selectedDeckIds.has(d.id));
    return selectedDecks.every(d => !d.folderId);
  }, [selectedDeckIds, selectedFolderIds, decks]);

  const canMerge = useMemo(() => {
    if (selectedFolderIds.size > 0 || selectedDeckIds.size < 2) {
        return false;
    }
    // Check if all selected decks are ungrouped
    const selectedDecks = decks.filter(d => selectedDeckIds.has(d.id));
    return selectedDecks.every(d => !d.folderId);
  }, [selectedDeckIds, selectedFolderIds, decks]);

  const handleStartMove = () => {
    setMoveError('');
    if (!canMove) return;
    setIsMoving(true);
    setIsMerging(false);
    // Pre-select the first folder if one exists
    if (folders.length > 0) {
        setTargetFolderId(folders[0].id);
    } else {
        setTargetFolderId(''); // No folders to move to
    }
  };

  const handleConfirmMove = (e: React.FormEvent) => {
    e.preventDefault();
    setMoveError('');
    if (!targetFolderId) {
        setMoveError('Please select a destination folder.');
        return;
    }
    onMoveDecksToFolder(Array.from(selectedDeckIds), targetFolderId);
    handleCancelSelection();
  };
  
  const handleStartMerge = () => {
    setMergeError('');
    if (!canMerge) return;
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

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-4xl font-bold tracking-tight">My Decks</h1>
        <div className="flex gap-2 flex-wrap">
            { !showCreateDeckForm && !showCreateFolderForm && (
                <button 
                  onClick={onStartTest} 
                  disabled={!canStartTest}
                  title={!canStartTest ? "You need at least 4 cards in total to start a test" : "Test your knowledge"}
                  className="px-4 py-2 bg-green-600 rounded-md hover:bg-green-500 flex items-center font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed">
                    Start Comprehensive Test
                </button>
            )}
            {!showCreateDeckForm && !showCreateFolderForm && !isSelectionMode && (
                <button onClick={() => setIsSelectionMode(true)} disabled={decks.length === 0 && folders.length === 0} className="px-4 py-2 bg-slate-700 rounded-md hover:bg-slate-600 font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                    Select
                </button>
            )}
            <button onClick={onStartImport} className="px-4 py-2 bg-purple-600 rounded-md hover:bg-purple-500 flex items-center font-semibold">
                <ImportIcon className="w-6 h-6 mr-2" /> Import
            </button>
             <button onClick={() => { setShowCreateFolderForm(!showCreateFolderForm); setShowCreateDeckForm(false); }} className="px-4 py-2 bg-amber-600 rounded-md hover:bg-amber-500 flex items-center font-semibold">
                <FolderIcon className="w-6 h-6 mr-2" /> {showCreateFolderForm ? 'Cancel' : 'New Folder'}
            </button>
            <button onClick={() => { setShowCreateDeckForm(!showCreateDeckForm); setShowCreateFolderForm(false); }} className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500 flex items-center font-semibold">
                <PlusIcon className="w-6 h-6 mr-2" /> {showCreateDeckForm ? 'Cancel' : 'New Deck'}
            </button>
        </div>
      </div>

      {showCreateDeckForm && <CreateDeckForm onAddDeck={handleAddDeck} onCancel={() => setShowCreateDeckForm(false)} />}
      {showCreateFolderForm && <CreateFolderForm onAddFolder={handleAddFolder} onCancel={() => setShowCreateFolderForm(false)} />}
      
      {totalDueCount > 0 && showDueNotification && (
        <div className="bg-cyan-900/50 p-4 rounded-lg border border-cyan-700 shadow-lg flex items-start gap-4">
            <BellIcon className="w-8 h-8 text-cyan-400 flex-shrink-0 mt-1" />
            <div className="flex-grow">
                <h3 className="font-bold text-lg text-white">Review Reminder</h3>
                <p className="text-cyan-200">
                    You have <strong className="font-semibold">{totalDueCount}</strong> card{totalDueCount !== 1 ? 's' : ''} due for review in <strong className="font-semibold">{decksWithDue}</strong> deck{decksWithDue !== 1 ? 's' : ''}.
                </p>
                <button 
                    onClick={onStartGlobalStudy}
                    className="mt-3 px-4 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors"
                >
                    Study All Due Cards
                </button>
            </div>
            <button 
                onClick={() => setShowDueNotification(false)}
                className="p-2 text-slate-400 rounded-full hover:bg-slate-700/50 hover:text-white transition-colors"
                aria-label="Dismiss notification"
            >
                <XIcon className="w-5 h-5" />
            </button>
        </div>
      )}

      {isSelectionMode && (
        <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 shadow-lg space-y-3">
            <div className="flex justify-between items-center">
                 <span className="font-semibold text-slate-300">{totalSelectedCount} selected</span>
                 <div className="flex items-center gap-2">
                     <button onClick={handleBulkDelete} disabled={totalSelectedCount < 1} className="px-4 py-2 bg-red-800 text-white rounded-md hover:bg-red-700 font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center">
                         <DeleteIcon className="w-5 h-5 mr-2" /> Delete
                     </button>
                     <button onClick={handleStartMerge} disabled={!canMerge} title={!canMerge ? "Select at least 2 decks that are not in a folder to merge." : "Merge selected decks"} className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-500 font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center">
                         <RectangleStackIcon className="w-5 h-5 mr-2" /> Merge
                     </button>
                      <button onClick={handleStartMove} disabled={!canMove} title={!canMove ? "You can only move decks that are not in a folder. Please deselect folders or decks that are already in one." : "Move selected decks"} className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-500 font-semibold disabled:bg-slate-600 disabled:cursor-not-allowed flex items-center">
                         <SwitchVerticalIcon className="w-5 h-5 mr-2" /> Move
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
                    {folders.length > 0 ? (
                        <>
                            <select 
                                value={targetFolderId} 
                                onChange={e => setTargetFolderId(e.target.value)}
                                className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            >
                                {folders.map(f => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                            {moveError && <p className="text-sm text-red-400">{moveError}</p>}
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsMoving(false)} className="px-4 py-2 bg-slate-600 rounded-md hover:bg-slate-500">Back</button>
                                <button type="submit" className="px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500">Confirm Move</button>
                            </div>
                        </>
                    ) : (
                        <p className="text-slate-400 text-center py-4">No folders available to move decks into. Create a folder first.</p>
                    )}
                </form>
            )}
        </div>
      )}

      {(decks.length > 0 || folders.length > 0) && !showCreateDeckForm && !showCreateFolderForm && (
        <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <SearchIcon className="w-5 h-5 text-slate-400" />
            </span>
            <input
                type="search"
                placeholder="Search decks or card content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-700 p-2 pl-10 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            />
        </div>
      )}

      {filteredItems.decks.length === 0 && filteredItems.folders.length === 0 && !showCreateDeckForm && !showCreateFolderForm ? (
        <div className="text-center py-16 bg-slate-800 rounded-lg flex flex-col items-center">
            <NoDecksIcon className="w-24 h-24 text-slate-600 mb-4" />
            <h2 className="text-2xl font-semibold text-slate-300">No decks or folders yet.</h2>
            <p className="text-slate-400 mt-2">Create a folder or a deck to start learning!</p>
        </div>
      ) : filteredItems.decks.length === 0 && filteredItems.folders.length === 0 && searchQuery ? (
        <div className="text-center py-16 bg-slate-800 rounded-lg flex flex-col items-center">
            <NoResultsIcon className="w-24 h-24 text-slate-600 mb-4" />
            <h2 className="text-2xl font-semibold text-slate-300">No matching items found.</h2>
            <p className="text-slate-400 mt-2">Try a different search term.</p>
        </div>
      ) : (
        <div className="space-y-4">
            {filteredItems.folders.map(folder => (
                <FolderItem
                    key={folder.id}
                    folder={folder}
                    onSelect={() => onSelectFolder(folder)}
                    onRename={(newName) => onRenameFolder(folder.id, newName)}
                    onDelete={() => handleDeleteFolder(folder)}
                    isSelectable={isSelectionMode}
                    isSelected={selectedFolderIds.has(folder.id)}
                    onToggleSelect={() => handleFolderSelect(folder.id)}
                />
            ))}
            {ungroupedDecks.length > 0 && (
                <div className="space-y-4">
                    {filteredItems.folders.length > 0 && <hr className="border-slate-700"/>}
                    {renderDeckItems(ungroupedDecks)}
                </div>
            )}
        </div>
      )}
    </div>
  );
};

export default DeckList;
