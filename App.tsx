


import React, { useState, useCallback } from 'react';
import { useDecks } from './hooks/useDecks';
// FIX: Aliased ClassicTestConfig type to ClassicTestConfigType to resolve name collision with the component.
import { AppView, Deck, Question, QuestionType, Card, ClassicPracticeConfig, CardDifficulty, ClassicTestConfig as ClassicTestConfigType, AiPracticeConfig, Folder } from './types';
import DeckList from './components/DeckList';
import StudySession from './components/StudySession';
import AddCard from './components/AddCard';
import ExerciseSession from './components/ExerciseSession';
import TestConfig from './components/TestConfig';
import AiTestConfig from './components/AiTestConfig';
import ClassicTestConfig from './components/ClassicTestConfig';
import AiTestSession from './components/TestSession';
import ClassicTestSession from './components/ClassicTestSession';
import DeckDetail from './components/DeckDetail';
import FolderDetail from './components/FolderDetail';
import SpellingSession from './components/SpellingSession';
import PracticeConfig from './components/PracticeConfig';
import { generateTest } from './services/geminiService';
import ImportModal from './components/ImportModal';
// FIX: Imported the missing ClassicPracticeSession component.
import ClassicPracticeSession from './components/ClassicPracticeSession';

export type AiTestConfigData = {
    deckIds: string[];
    questionCount: number;
    questionTypes: QuestionType[];
};

type ParsedCard = { front: string; back: string };

const App: React.FC = () => {
    const { decks, cards, folders, addDeck, addCard, updateCard, deleteCard, deleteCards, deleteDeck, deleteDecks, getCardsInDeck, renameDeck, mergeDecks, addFolder, renameFolder, deleteFolder, moveDecksToFolder, resetDeckProgress, reorderDecks } = useDecks();
    const [currentView, setCurrentView] = useState<AppView>(AppView.DECK_LIST);
    const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
    const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
    const [editingCard, setEditingCard] = useState<Card | null>(null);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    const [testQuestions, setTestQuestions] = useState<Question[]>([]);
    const [isGeneratingTest, setIsGeneratingTest] = useState(false);
    const [testError, setTestError] = useState<string | null>(null);
    const [classicPracticeConfig, setClassicPracticeConfig] = useState<ClassicPracticeConfig | null>(null);
    const [aiPracticeConfig, setAiPracticeConfig] = useState<AiPracticeConfig | null>(null);
    // FIX: Used the aliased ClassicTestConfigType for the state.
    const [classicTestConfig, setClassicTestConfig] = useState<ClassicTestConfigType | null>(null);

    const resetSessionState = useCallback(() => {
        setEditingCard(null);
        setTestQuestions([]);
        setTestError(null);
        setClassicPracticeConfig(null);
        setAiPracticeConfig(null);
        setClassicTestConfig(null);
    }, []);

    const handleSelectDeck = useCallback((deck: Deck) => {
        setSelectedDeck(deck);
        setCurrentView(AppView.STUDY_SESSION);
    }, []);

    const handleSelectFolder = useCallback((folder: Folder) => {
        setSelectedFolder(folder);
        setCurrentView(AppView.FOLDER_DETAIL);
    }, []);

    const handleStartGlobalStudy = useCallback(() => {
        const globalStudyDeck: Deck = { id: 'global-study', name: 'All Due Cards' };
        setSelectedDeck(globalStudyDeck);
        setCurrentView(AppView.STUDY_SESSION);
    }, []);

    const handleViewDeck = useCallback((deck: Deck) => {
        setSelectedDeck(deck);
        setCurrentView(AppView.DECK_DETAIL);
    }, []);

    const handleStartAddCard = useCallback((deck: Deck) => {
        setSelectedDeck(deck);
        setEditingCard(null);
        setCurrentView(AppView.ADD_CARD);
    }, []);

    const handleStartEditCard = useCallback((card: Card) => {
        setEditingCard(card);
        setCurrentView(AppView.ADD_CARD);
    }, []);

    const handleDeleteDeck = useCallback((deckId: string) => {
        deleteDeck(deckId);
    }, [deleteDeck]);

    const handleDeleteDecks = useCallback((deckIds: string[]) => {
        deleteDecks(deckIds);
    }, [deleteDecks]);

    const handleSaveCard = useCallback((cardData: { deckId: string; front: string; back: string; example: string; audioBase64: string | null; imageBase64: string | null; difficulty: CardDifficulty; }) => {
        if (editingCard) {
            updateCard({ ...editingCard, ...cardData });
            const deck = decks.find(d => d.id === cardData.deckId);
            if (deck) {
                handleViewDeck(deck);
            } else {
                setCurrentView(AppView.DECK_LIST);
            }
            setEditingCard(null);
        } else {
            addCard(cardData);
        }
    }, [editingCard, addCard, updateCard, decks, handleViewDeck]);

    const handleStartAiPractice = useCallback((config: AiPracticeConfig) => {
        // selectedDeck is already set when PracticeConfig is shown
        setAiPracticeConfig(config);
        setCurrentView(AppView.EXERCISE_SESSION);
    }, []);

     const handleStartPractice = useCallback((deck: Deck) => {
        setSelectedDeck(deck);
        setCurrentView(AppView.PRACTICE_CONFIG);
    }, []);

    const handleStartClassicPractice = useCallback((config: ClassicPracticeConfig) => {
        setClassicPracticeConfig(config);
        setCurrentView(AppView.CLASSIC_PRACTICE_SESSION);
    }, []);

    const handleStartSpelling = useCallback((deck: Deck) => {
        setSelectedDeck(deck);
        setCurrentView(AppView.SPELLING_SESSION);
    }, []);
    
    const handleStartTestConfig = useCallback(() => {
        setCurrentView(AppView.TEST_CONFIG);
    }, []);
    
    const handleStartAiTestConfig = useCallback(() => {
        setCurrentView(AppView.AI_TEST_CONFIG);
    }, []);
    
    const handleStartClassicTestConfig = useCallback(() => {
        setCurrentView(AppView.CLASSIC_TEST_CONFIG);
    }, []);

    const handleStartAiTest = useCallback(async (config: AiTestConfigData) => {
        const cardsForTest = cards.filter(card => config.deckIds.includes(card.deckId));
        
        setCurrentView(AppView.AI_TEST_SESSION);
        setIsGeneratingTest(true);
        setTestError(null);
        setTestQuestions([]);

        try {
            const questions = await generateTest(cardsForTest, config.questionCount, config.questionTypes);
            setTestQuestions(questions);
        } catch (err: any) {
            setTestError(err.message || "An unknown error occurred while generating the test.");
        } finally {
            setIsGeneratingTest(false);
        }
    }, [cards]);
    
    // FIX: Used the aliased ClassicTestConfigType for the function parameter.
    const handleStartClassicTest = useCallback((config: ClassicTestConfigType) => {
        setClassicTestConfig(config);
        setCurrentView(AppView.CLASSIC_TEST_SESSION);
    }, []);


    const handleFinish = useCallback(() => {
        resetSessionState();
        setSelectedDeck(null);
        setSelectedFolder(null);
        setCurrentView(AppView.DECK_LIST);
    }, [resetSessionState]);

    const handleBackFromDeckDetail = useCallback(() => {
        resetSessionState();
        const deckFolderId = selectedDeck?.folderId;
        setSelectedDeck(null); // Clear the deck we are leaving

        if (deckFolderId) {
            const folder = folders.find(f => f.id === deckFolderId);
            if (folder) {
                // Deck was in a folder, go back to that folder view
                setSelectedFolder(folder);
                setCurrentView(AppView.FOLDER_DETAIL);
            } else {
                // Folder not found, fallback to main list
                handleFinish();
            }
        } else {
            // Deck was not in a folder, go to main list
            handleFinish();
        }
    }, [selectedDeck, folders, handleFinish, resetSessionState]);
    
    const handleRenameDeck = useCallback((deckId: string, newName: string) => {
        renameDeck(deckId, newName);
        setSelectedDeck(prev => prev ? { ...prev, name: newName } : null);
    }, [renameDeck]);

    const handleMergeDecks = useCallback((deckIds: string[], newName: string) => {
        const newDeck = mergeDecks(deckIds, newName);
        handleViewDeck(newDeck); // Navigate to the newly created deck
    }, [mergeDecks, handleViewDeck]);

    const handleImportCards = useCallback((deckName: string, cardsData: ParsedCard[]) => {
        const newDeck = addDeck(deckName, selectedFolder?.id || null);
        cardsData.forEach(card => {
            addCard({
                deckId: newDeck.id,
                front: card.front,
                back: card.back,
                example: '',
                audioBase64: null,
                imageBase64: null,
                difficulty: 'medium'
            });
        });
        setIsImportModalOpen(false);
        handleViewDeck(newDeck);
    }, [addDeck, addCard, handleViewDeck, selectedFolder]);

    const handleAddFolder = useCallback((name: string) => {
        return addFolder(name);
    }, [addFolder]);
    
    const handleMoveDecksToFolder = useCallback((deckIds: string[], folderId: string | null) => {
        moveDecksToFolder(deckIds, folderId);
    }, [moveDecksToFolder]);

    const renderView = () => {
        switch (currentView) {
            case AppView.DECK_DETAIL:
                if (selectedDeck) {
                    return (
                        <DeckDetail
                            key={selectedDeck.id}
                            deck={selectedDeck}
                            cards={getCardsInDeck(selectedDeck.id)}
                            onEditCard={handleStartEditCard}
                            onDeleteCard={deleteCard}
                            onDeleteSelectedCards={deleteCards}
                            onBack={handleBackFromDeckDetail}
                            onAddCard={handleStartAddCard}
                            onRenameDeck={handleRenameDeck}
                            onStartStudy={handleSelectDeck}
                            onStartPractice={handleStartPractice}
                            onStartSpelling={handleStartSpelling}
                            onResetDeck={resetDeckProgress}
                        />
                    );
                }
                return null;
            case AppView.FOLDER_DETAIL:
                if (selectedFolder) {
                    return (
                        <FolderDetail
                            key={selectedFolder.id}
                            folder={selectedFolder}
                            decks={decks}
                            allFolders={folders}
                            cards={cards}
                            onBack={handleFinish}
                            onAddDeck={addDeck}
                            onStartImport={() => setIsImportModalOpen(true)}
                            onSelectDeck={handleSelectDeck}
                            onAddCard={handleStartAddCard}
                            onStartPractice={handleStartPractice}
                            onStartSpelling={handleStartSpelling}
                            onViewDeck={handleViewDeck}
                            onDeleteDeck={handleDeleteDeck}
                            onDeleteDecks={handleDeleteDecks}
                            onMergeDecks={handleMergeDecks}
                            onMoveDecksToFolder={handleMoveDecksToFolder}
                            onResetDeck={resetDeckProgress}
                        />
                    );
                }
                return null;
            case AppView.STUDY_SESSION:
                if (selectedDeck) {
                    const now = new Date();
                    const cardsToStudy = selectedDeck.id === 'global-study'
                        ? cards.filter(c => new Date(c.dueDate) <= now)
                        : cards.filter(c => c.deckId === selectedDeck.id && new Date(c.dueDate) <= now);

                    return (
                        <StudySession
                            key={selectedDeck.id}
                            deck={selectedDeck}
                            cardsToStudy={cardsToStudy}
                            onUpdateCard={updateCard}
                            onFinish={handleFinish}
                            onEditCard={handleStartEditCard}
                        />
                    );
                }
                return null;
            case AppView.ADD_CARD:
                return (
                    <AddCard
                        decks={decks}
                        selectedDeck={selectedDeck}
                        onSaveCard={handleSaveCard}
                        onFinish={currentView === AppView.ADD_CARD && editingCard ? () => handleViewDeck(decks.find(d => d.id === editingCard.deckId)!) : handleFinish}
                        cardToEdit={editingCard}
                    />
                );
            case AppView.EXERCISE_SESSION:
                 if (selectedDeck && aiPracticeConfig) {
                    const allCardsInDeck = getCardsInDeck(selectedDeck.id);
                    const practiceCards = aiPracticeConfig.practiceScope === 'due'
                        ? allCardsInDeck.filter(c => new Date(c.dueDate) <= new Date())
                        : allCardsInDeck;

                    return (
                        <ExerciseSession
                            deck={selectedDeck}
                            cards={practiceCards}
                            config={aiPracticeConfig}
                            onFinish={handleFinish}
                        />
                    );
                }
                return null;
            case AppView.PRACTICE_CONFIG:
                if (selectedDeck) {
                    const cardsInDeck = getCardsInDeck(selectedDeck.id);
                    return (
                        <PracticeConfig
                            deck={selectedDeck}
                            onStartClassicPractice={handleStartClassicPractice}
                            onStartAiPractice={handleStartAiPractice}
                            onBack={handleFinish}
                            cards={cardsInDeck}
                        />
                    );
                }
                return null;
            case AppView.CLASSIC_PRACTICE_SESSION:
                if (selectedDeck && classicPracticeConfig) {
                    const allCardsInDeck = getCardsInDeck(selectedDeck.id);
                    const practiceCards = classicPracticeConfig.practiceScope === 'due'
                        ? allCardsInDeck.filter(c => new Date(c.dueDate) <= new Date())
                        : allCardsInDeck;
                    return (
                        <ClassicPracticeSession
                            deck={selectedDeck}
                            cards={practiceCards}
                            config={classicPracticeConfig}
                            onFinish={handleFinish}
                        />
                    );
                }
                return null;
            case AppView.SPELLING_SESSION:
                 if (selectedDeck) {
                    return (
                        <SpellingSession
                            deck={selectedDeck}
                            cards={getCardsInDeck(selectedDeck.id)}
                            onFinish={handleFinish}
                        />
                    );
                }
                return null;
            case AppView.TEST_CONFIG:
                return <TestConfig decks={decks} cards={cards} onStartClassicTestConfig={handleStartClassicTestConfig} onStartAiTestConfig={handleStartAiTestConfig} onBack={handleFinish} />;
            case AppView.AI_TEST_CONFIG:
                return <AiTestConfig decks={decks} cards={cards} onStartTest={handleStartAiTest} onCancel={handleFinish} />;
            case AppView.CLASSIC_TEST_CONFIG:
                // FIX: This now correctly refers to the component.
                return <ClassicTestConfig decks={decks} cards={cards} onStartTest={handleStartClassicTest} onCancel={handleFinish} />;
            case AppView.AI_TEST_SESSION:
                return (
                    <AiTestSession 
                        questions={testQuestions}
                        isLoading={isGeneratingTest}
                        error={testError}
                        onFinish={handleFinish}
                        onRetry={() => setCurrentView(AppView.AI_TEST_CONFIG)}
                    />
                );
            case AppView.CLASSIC_TEST_SESSION:
                 if (classicTestConfig) {
                     return <ClassicTestSession decks={decks} cards={cards} config={classicTestConfig} onFinish={handleFinish} onRetry={() => setCurrentView(AppView.CLASSIC_TEST_CONFIG)} />;
                 }
                 return null;
            case AppView.DECK_LIST:
            default:
                return (
                    <DeckList
                        decks={decks}
                        cards={cards}
                        folders={folders}
                        onAddDeck={addDeck}
                        onAddFolder={handleAddFolder}
                        onRenameFolder={renameFolder}
                        onDeleteFolder={deleteFolder}
                        onSelectDeck={handleSelectDeck}
                        onSelectFolder={handleSelectFolder}
                        onStartGlobalStudy={handleStartGlobalStudy}
                        onAddCard={handleStartAddCard}
                        onStartPractice={handleStartPractice}
                        onStartSpelling={handleStartSpelling}
                        onStartTest={handleStartTestConfig}
                        onViewDeck={handleViewDeck}
                        onDeleteDeck={handleDeleteDeck}
                        onDeleteDecks={handleDeleteDecks}
                        onStartImport={() => setIsImportModalOpen(true)}
                        onMergeDecks={handleMergeDecks}
                        onMoveDecksToFolder={handleMoveDecksToFolder}
                        onResetDeck={resetDeckProgress}
                        onReorderDecks={reorderDecks}
                    />
                );
        }
    };

    return (
        <main className="container mx-auto font-sans">
            {renderView()}
            <ImportModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImport={handleImportCards}
            />
        </main>
    );
};

export default App;