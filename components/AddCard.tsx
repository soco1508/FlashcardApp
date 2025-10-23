import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Card, Deck, CardDifficulty } from '../types';
import { generateCardContent, generateAudio, generateImage } from '../services/geminiService';
import { createPcmWavUrl } from '../services/audioService';
import SpinnerIcon from './icons/SpinnerIcon';
import ImageIcon from './icons/ImageIcon';
import PlayIcon from './icons/PlayIcon';
import SparklesIcon from './icons/SparklesIcon';

const XIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);


type AddCardProps = {
  decks: Deck[];
  selectedDeck: Deck | null;
  onSaveCard: (cardData: { deckId: string; front: string; back: string; example: string; audioBase64: string | null; imageBase64: string | null; difficulty: CardDifficulty; }) => void;
  onFinish: () => void;
  cardToEdit?: Card | null;
};

const AddCard: React.FC<AddCardProps> = ({ decks, selectedDeck, onSaveCard, onFinish, cardToEdit }) => {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [example, setExample] = useState('');
  const [deckId, setDeckId] = useState<string>('');
  const [difficulty, setDifficulty] = useState<CardDifficulty>('medium');
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePrompt, setImagePrompt] = useState('');
  const [audioPreview, setAudioPreview] = useState<HTMLAudioElement | null>(null);

  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const frontInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  
  const isEditing = !!cardToEdit;

  useEffect(() => {
    if (cardToEdit) {
      setFront(cardToEdit.front);
      setBack(cardToEdit.back);
      setExample(cardToEdit.example);
      setDeckId(cardToEdit.deckId);
      setDifficulty(cardToEdit.difficulty);
      setAudioBase64(cardToEdit.audioBase64);
      setImageBase64(cardToEdit.imageBase64);
      setImagePrompt(cardToEdit.front); // Initialize prompt for editing
    } else {
      setFront('');
      setBack('');
      setExample('');
      setDeckId(selectedDeck?.id || '');
      setDifficulty('medium');
      setAudioBase64(null);
      setImageBase64(null);
      setImagePrompt('');
    }
    setError(null);
    setSuccessMessage(null);
  }, [cardToEdit, selectedDeck]);
  
  // Pre-fill image prompt from front content if prompt is empty
  useEffect(() => {
    if (front.trim() && !imagePrompt.trim()) {
        setImagePrompt(front.trim());
    }
  }, [front, imagePrompt]);

  useEffect(() => {
    let objectUrl: string | null = null;
    if (audioBase64) {
      try {
        objectUrl = createPcmWavUrl(audioBase64);
        const audio = new Audio(objectUrl);
        setAudioPreview(audio);
      } catch (e) {
        console.error("Failed to create audio preview URL", e);
        setAudioPreview(null);
      }
    } else {
      setAudioPreview(null);
    }
    
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [audioBase64]);

  useEffect(() => {
    frontInputRef.current?.focus();
  }, []);

  const playAudioPreview = useCallback(() => {
    if (audioPreview) {
      audioPreview.currentTime = 0;
      audioPreview.play().catch(e => console.error("Error playing audio preview:", e));
    }
  }, [audioPreview]);


  const handleGenerateContent = useCallback(async () => {
    if (!front.trim()) {
      setError('Please enter a word or phrase first.');
      return;
    }
    setError(null);
    setIsGeneratingContent(true);
    try {
      const content = await generateCardContent(front.trim());
      setBack(content.definition);
      setExample(content.example);
    } catch (err) {
      setError('Failed to generate content. Please try again.');
      console.error(err);
    } finally {
      setIsGeneratingContent(false);
    }
  }, [front]);

  const handleGenerateAudio = useCallback(async () => {
    if (!front.trim()) {
      setError('Please enter a word or phrase to generate audio for.');
      return;
    }
    setError(null);
    setIsGeneratingAudio(true);
    try {
      const audio = await generateAudio(front.trim());
      setAudioBase64(audio);
    } catch (err) {
      setError('Failed to generate audio. Please try again.');
      console.error(err);
    } finally {
      setIsGeneratingAudio(false);
    }
  }, [front]);

  const handleGenerateImage = useCallback(async () => {
    if (!imagePrompt.trim()) {
        setError('Please enter a prompt for the image.');
        return;
    }
    setError(null);
    setIsGeneratingImage(true);
    try {
        const generatedImage = await generateImage(imagePrompt.trim());
        if (generatedImage) {
            setImageBase64(generatedImage);
        } else {
            // This case handles an unexpected empty response from the service.
            setError('The AI did not return an image. Please try rephrasing your prompt.');
        }
    } catch (err: any) {
        let errorMessage = 'An unexpected error occurred. Please try again.';
        if (err?.message) {
            if (err.message.includes('blocked due to safety concerns')) {
                errorMessage = 'Your prompt was blocked for safety reasons. Please try a different prompt.';
            } else if (err.message.includes('responded with text instead')) {
                errorMessage = 'The AI was unable to create an image for this prompt. Please try again with a different one.';
            }
        }
        setError(errorMessage);
        console.error(err);
    } finally {
        setIsGeneratingImage(false);
    }
  }, [imagePrompt]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            setError('Image file is too large. Please select an image under 2MB.');
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setImageBase64((reader.result as string).split(',')[1]); // Get base64 part
            setError(null);
        };
        reader.onerror = () => {
            setError('Failed to read the image file. Please try again.');
        }
        reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (front.trim() && back.trim() && deckId) {
      onSaveCard({ front, back, example, deckId, audioBase64, imageBase64, difficulty });
       if (!isEditing) {
        setSuccessMessage(`Card "${front.trim()}" successfully added! Add another?`);
        setFront('');
        setBack('');
        setExample('');
        setAudioBase64(null);
        setImageBase64(null);
        setImagePrompt('');
        setDifficulty('medium');
        frontInputRef.current?.focus();

        setTimeout(() => setSuccessMessage(null), 3000);
      }
    } else {
      setError('Please fill out the front, back, and select a deck.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8">
       <button onClick={onFinish} className="mb-4 text-cyan-400 hover:text-cyan-300">
          &larr; Back
        </button>
      <form onSubmit={handleSubmit} className="bg-slate-800 p-6 rounded-lg space-y-6 shadow-xl">
        <h2 className="text-2xl font-bold text-cyan-400">{isEditing ? 'Edit Card' : 'Add a New Card'}</h2>

        {error && <p className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</p>}
        {successMessage && <p className="text-green-400 bg-green-900/50 p-3 rounded-md">{successMessage}</p>}
        
        <div className="space-y-2">
          <label htmlFor="deck" className="block font-medium text-slate-300">Deck</label>
          <select
            id="deck"
            value={deckId}
            onChange={(e) => setDeckId(e.target.value)}
            className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          >
            <option value="" disabled>Select a deck</option>
            {decks.map(deck => (
              <option key={deck.id} value={deck.id}>{deck.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
            <label className="block font-medium text-slate-300">Difficulty</label>
            <div className="flex space-x-2 rounded-md bg-slate-700 p-1">
                <button type="button" onClick={() => setDifficulty('easy')} className={`flex-1 p-2 rounded text-sm font-semibold transition-colors ${difficulty === 'easy' ? 'bg-green-600 text-white' : 'hover:bg-slate-600 text-slate-300'}`}>Easy</button>
                <button type="button" onClick={() => setDifficulty('medium')} className={`flex-1 p-2 rounded text-sm font-semibold transition-colors ${difficulty === 'medium' ? 'bg-amber-600 text-white' : 'hover:bg-slate-600 text-slate-300'}`}>Medium</button>
                <button type="button" onClick={() => setDifficulty('hard')} className={`flex-1 p-2 rounded text-sm font-semibold transition-colors ${difficulty === 'hard' ? 'bg-red-600 text-white' : 'hover:bg-slate-600 text-slate-300'}`}>Hard</button>
            </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="front" className="block font-medium text-slate-300">Front (Word/Phrase)</label>
          <input
            id="front"
            ref={frontInputRef}
            type="text"
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder="e.g., 'Ubiquitous'"
            className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <button
            type="button"
            onClick={handleGenerateContent}
            disabled={isGeneratingContent}
            className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-500 transition-colors flex items-center justify-center disabled:bg-indigo-800 disabled:cursor-wait"
          >
            {isGeneratingContent ? (
                <>
                    <SpinnerIcon className="animate-spin w-5 h-5 mr-2" /> Generating...
                </>
            ) : 'Generate Definition & Example with AI'}
          </button>
        </div>

        <div className="space-y-2">
          <label htmlFor="back" className="block font-medium text-slate-300">Back (Definition)</label>
          <textarea
            id="back"
            value={back}
            onChange={(e) => setBack(e.target.value)}
            rows={3}
            placeholder="Definition of the word"
            className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="example" className="block font-medium text-slate-300">Example Sentence</label>
          <textarea
            id="example"
            value={example}
            onChange={(e) => setExample(e.target.value)}
            rows={2}
            placeholder="Example sentence"
            className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          />
        </div>
        
        <div className="space-y-2">
            <label className="block font-medium text-slate-300">Image (Optional)</label>
            <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageChange}
                accept="image/png, image/jpeg, image/gif"
                className="hidden"
            />
            {imageBase64 ? (
                 <div>
                    <div className="relative w-full flex justify-center">
                        <img src={`data:image/jpeg;base64,${imageBase64}`} alt="Card preview" className="rounded-lg max-h-48 w-auto object-contain bg-slate-700" />
                         {isGeneratingImage && (
                            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-lg">
                                <SpinnerIcon className="w-10 h-10 animate-spin text-cyan-400" />
                                <p className="mt-3 text-slate-300">Regenerating...</p>
                            </div>
                        )}
                    </div>
                    <div className="mt-3 space-y-2">
                        <input
                            type="text"
                            value={imagePrompt}
                            onChange={(e) => setImagePrompt(e.target.value)}
                            placeholder="Edit prompt and regenerate..."
                            className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none text-sm"
                        />
                        <div className="flex justify-center items-center gap-2">
                            <button type="button" onClick={handleGenerateImage} disabled={isGeneratingImage || !imagePrompt} className="flex-grow py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-500 transition-colors flex items-center justify-center disabled:bg-indigo-800 disabled:cursor-wait">
                                <SparklesIcon className="w-5 h-5 mr-2" /> Regenerate
                            </button>
                            <button type="button" onClick={() => imageInputRef.current?.click()} className="p-2 bg-slate-600 rounded-md hover:bg-slate-500" title="Upload New Image">
                                <ImageIcon className="w-5 h-5" />
                            </button>
                            <button type="button" onClick={() => setImageBase64(null)} className="p-2 bg-red-800 rounded-md hover:bg-red-700" title="Remove Image">
                                <XIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="w-full p-4 border-2 border-dashed border-slate-600 rounded-md text-center">
                    {isGeneratingImage ? (
                        <div className="flex flex-col items-center justify-center min-h-[150px]">
                            <SpinnerIcon className="w-10 h-10 animate-spin text-cyan-400" />
                            <p className="mt-3 text-slate-400">Generating your image...</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <button type="button" onClick={() => imageInputRef.current?.click()} className="w-full py-3 px-4 border border-slate-600 bg-slate-700 text-slate-300 rounded-md hover:border-slate-500 hover:bg-slate-600 transition-colors flex items-center justify-center">
                                <ImageIcon className="w-6 h-6 mr-2" /> Upload from Device
                            </button>
                            <div className="flex items-center">
                                <hr className="flex-grow border-slate-600" />
                                <span className="px-2 text-slate-500 text-sm">OR</span>
                                <hr className="flex-grow border-slate-600" />
                            </div>
                            <div className="space-y-2 text-left">
                                <label htmlFor="imagePrompt" className="block font-medium text-slate-300 text-sm">AI Image Prompt</label>
                                <textarea id="imagePrompt" value={imagePrompt} onChange={e => setImagePrompt(e.target.value)} rows={2} placeholder="e.g., 'An astronaut drinking coffee on the moon'" className="w-full bg-slate-700 p-2 rounded-md border border-slate-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none text-sm"/>
                                <button type="button" onClick={handleGenerateImage} disabled={isGeneratingImage || !imagePrompt} className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-500 transition-colors flex items-center justify-center disabled:bg-indigo-800 disabled:cursor-wait">
                                    <SparklesIcon className="w-5 h-5 mr-2" /> Generate with AI
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>


        <div className="flex items-center space-x-4">
            <button
                type="button"
                onClick={handleGenerateAudio}
                disabled={isGeneratingAudio}
                className="flex-grow py-2 px-4 bg-teal-600 text-white rounded-md hover:bg-teal-500 transition-colors flex items-center justify-center disabled:bg-teal-800 disabled:cursor-wait"
            >
             {isGeneratingAudio ? (
                <>
                    <SpinnerIcon className="animate-spin w-5 h-5 mr-2" /> Generating...
                </>
            ) : (audioBase64 ? 'Regenerate Audio' : 'Generate Audio')}
            </button>
            {audioBase64 && !isGeneratingAudio && audioPreview && (
                <button
                    type="button"
                    onClick={playAudioPreview}
                    className="p-2 bg-slate-700 rounded-full hover:bg-slate-600 transition-colors"
                    title="Play Audio Preview"
                    aria-label="Play audio preview"
                >
                    <PlayIcon className="w-6 h-6 text-cyan-400" />
                </button>
            )}
        </div>


        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors disabled:bg-slate-600"
            disabled={!front || !back || !deckId}
          >
            {isEditing ? 'Update Card' : 'Save Card'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddCard;