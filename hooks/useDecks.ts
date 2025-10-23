

import { useState, useEffect, useCallback } from 'react';
import { Deck, Card, Folder } from '../types';

const DECKS_KEY = 'lingodeck_decks';
const CARDS_KEY = 'lingodeck_cards';
const FOLDERS_KEY = 'lingodeck_folders';

const getInitialDecks = (): Deck[] => {
    try {
        const item = window.localStorage.getItem(DECKS_KEY);
        return item ? JSON.parse(item) : [];
    } catch (error) {
        console.error(error);
        return [];
    }
};

const getInitialCards = (): Card[] => {
    try {
        const item = window.localStorage.getItem(CARDS_KEY);
        const parsedCards = item ? JSON.parse(item) : [];
        // Migration for older cards without difficulty
        return parsedCards.map((card: any) => ({
            ...card,
            difficulty: card.difficulty || 'medium',
        }));
    } catch (error) {
        console.error(error);
        return [];
    }
};

const getInitialFolders = (): Folder[] => {
    try {
        const item = window.localStorage.getItem(FOLDERS_KEY);
        return item ? JSON.parse(item) : [];
    } catch (error) {
        console.error(error);
        return [];
    }
};


export const useDecks = () => {
    const [decks, setDecks] = useState<Deck[]>(getInitialDecks);
    const [cards, setCards] = useState<Card[]>(getInitialCards);
    const [folders, setFolders] = useState<Folder[]>(getInitialFolders);
    const [isLoaded, setIsLoaded] = useState(false);
    
    useEffect(() => {
        // Prevent writing initial empty arrays back to storage on first render
        if (isLoaded) {
            window.localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
            window.localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
            window.localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
        } else {
            setIsLoaded(true);
        }
    }, [decks, cards, folders, isLoaded]);

    const addFolder = useCallback((name: string) => {
        const newFolder: Folder = { id: crypto.randomUUID(), name };
        setFolders(prev => [...prev, newFolder]);
        return newFolder;
    }, []);

    const renameFolder = useCallback((folderId: string, newName: string) => {
        setFolders(prev => prev.map(f => f.id === folderId ? { ...f, name: newName } : f));
    }, []);

    const deleteFolder = useCallback((folderId: string) => {
        setFolders(prev => prev.filter(f => f.id !== folderId));
        setDecks(prev => prev.map(d => d.folderId === folderId ? { ...d, folderId: null } : d));
    }, []);

    const moveDecksToFolder = useCallback((deckIds: string[], folderId: string | null) => {
        setDecks(prev => prev.map(d => deckIds.includes(d.id) ? { ...d, folderId } : d));
    }, []);

    const addDeck = useCallback((name: string, folderId: string | null = null) => {
        const newDeck: Deck = { id: crypto.randomUUID(), name, folderId };
        setDecks(prev => [...prev, newDeck]);
        return newDeck;
    }, []);

    const addCard = useCallback((cardData: Omit<Card, 'id' | 'dueDate' | 'interval' | 'easeFactor'>) => {
        const newCard: Card = {
            ...cardData,
            id: crypto.randomUUID(),
            dueDate: new Date().toISOString(),
            interval: 0,
            easeFactor: 2.5,
        };
        setCards(prev => [...prev, newCard]);
    }, []);

    const updateCard = useCallback((updatedCard: Card) => {
        setCards(prev => prev.map(c => c.id === updatedCard.id ? updatedCard : c));
    }, []);

    const deleteCard = useCallback((cardId: string) => {
        setCards(prev => prev.filter(c => c.id !== cardId));
    }, []);

    const deleteCards = useCallback((cardIds: string[]) => {
        setCards(prev => prev.filter(c => !cardIds.includes(c.id)));
    }, []);
    
    const deleteDeck = useCallback((deckId: string) => {
        setDecks(prev => prev.filter(d => d.id !== deckId));
        setCards(prev => prev.filter(c => c.deckId !== deckId));
    }, []);
    
    const deleteDecks = useCallback((deckIds: string[]) => {
        setDecks(prev => prev.filter(d => !deckIds.includes(d.id)));
        setCards(prev => prev.filter(c => !deckIds.includes(c.deckId)));
    }, []);

    const getCardsInDeck = useCallback((deckId: string) => {
        return cards.filter(card => card.deckId === deckId);
    }, [cards]);

    const renameDeck = useCallback((deckId: string, newName: string) => {
        setDecks(prev => prev.map(d => d.id === deckId ? { ...d, name: newName } : d));
    }, []);

    const mergeDecks = useCallback((deckIds: string[], newDeckName: string) => {
        // Find the folderId from the first deck being merged.
        // This assumes that when merging, all selected decks share the same context (i.e., are in the same folder).
        const firstDeckToMerge = decks.find(d => d.id === deckIds[0]);
        const folderIdForNewDeck = firstDeckToMerge ? firstDeckToMerge.folderId : null;

        const newDeck: Deck = { id: crypto.randomUUID(), name: newDeckName, folderId: folderIdForNewDeck };
        
        // Filter out old decks and add the new one
        setDecks(prev => [...prev.filter(d => !deckIds.includes(d.id)), newDeck]);

        // Re-assign cards from old decks to the new one
        setCards(prev => prev.map(c => deckIds.includes(c.deckId) ? { ...c, deckId: newDeck.id } : c));
        
        return newDeck;
    }, [decks]);

    const resetDeckProgress = useCallback((deckId: string) => {
        setCards(prev => {
            const now = new Date().toISOString();
            return prev.map(card => {
                if (card.deckId === deckId) {
                    return {
                        ...card,
                        dueDate: now,
                        interval: 0,
                        easeFactor: 2.5,
                    };
                }
                return card;
            });
        });
    }, []);

    const reorderDecks = useCallback((reorderedDecks: Deck[]) => {
        setDecks(reorderedDecks);
    }, []);


    return { decks, cards, folders, addDeck, addCard, updateCard, deleteCard, deleteCards, deleteDeck, deleteDecks, getCardsInDeck, renameDeck, mergeDecks, addFolder, renameFolder, deleteFolder, moveDecksToFolder, resetDeckProgress, reorderDecks };
};