
import React, { useState, useMemo, useEffect } from 'react';

type ParsedCard = { front: string; back: string };

type ImportModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onImport: (deckName: string, cards: ParsedCard[]) => void;
};

const RadioOption: React.FC<{ name: string; value: string; label: string; checked: boolean; onChange: (value: string) => void; }> = ({ name, value, label, checked, onChange }) => (
    <label className="flex items-center space-x-3 cursor-pointer text-gray-700">
        <input type="radio" name={name} value={value} checked={checked} onChange={(e) => onChange(e.target.value)} className="hidden peer" />
        <span className="w-5 h-5 border-2 border-gray-400 rounded-full peer-checked:border-blue-600 flex items-center justify-center transition-colors">
            <span className={`w-2.5 h-2.5 bg-blue-600 rounded-full transition-transform transform scale-0 peer-checked:scale-100`}></span>
        </span>
        <span>{label}</span>
    </label>
);


const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport }) => {
    const [text, setText] = useState('');
    const [deckName, setDeckName] = useState('');
    const [termSep, setTermSep] = useState('tab');
    const [cardSep, setCardSep] = useState('newline');
    const [customTermSep, setCustomTermSep] = useState('');
    const [customCardSep, setCustomCardSep] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            // Reset state when modal opens
            setText('');
            setDeckName('');
            setTermSep('tab');
            setCardSep('newline');
            setCustomTermSep('');
            setCustomCardSep('');
            setError('');
        }
    }, [isOpen]);

    const parsedCards = useMemo((): ParsedCard[] => {
        if (!text.trim()) {
            return [];
        }

        const getSeparator = (type: 'card' | 'term'): string => {
            if (type === 'card') {
                switch (cardSep) {
                    case 'newline': return '\n';
                    case 'semicolon': return ';';
                    case 'custom': return customCardSep || '\n';
                    default: return '\n';
                }
            } else { // term
                switch (termSep) {
                    case 'tab': return '\t';
                    case 'comma': return ',';
                    case 'custom': return customTermSep || '\t';
                    default: return '\t';
                }
            }
        };

        const cardSeparator = getSeparator('card');
        const termSeparator = getSeparator('term');

        if (!cardSeparator || !termSeparator) return [];

        const cards = text
            .split(cardSeparator)
            .map(line => line.trim())
            .filter(line => line)
            .map(line => {
                const parts = line.split(termSeparator);
                if (parts.length >= 2) {
                    const front = parts[0].trim();
                    const back = parts.slice(1).join(termSeparator).trim();
                    if (front && back) {
                         return { front, back };
                    }
                }
                return null;
            })
            .filter((card): card is ParsedCard => card !== null);

        return cards;
    }, [text, termSep, cardSep, customTermSep, customCardSep]);

    const handleSubmit = () => {
        setError('');
        if (!deckName.trim()) {
            setError('Please provide a name for the new deck.');
            return;
        }
        if (parsedCards.length === 0) {
            setError('No valid cards to import. Please check your data and separators.');
            return;
        }
        onImport(deckName.trim(), parsedCards);
    };

    if (!isOpen) return null;
    
    const isImportDisabled = parsedCards.length === 0 || !deckName.trim();

    return (
        <div 
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" 
            aria-labelledby="import-modal-title" 
            role="dialog" 
            aria-modal="true"
        >
            <div className="bg-white text-slate-900 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center p-4 border-b border-gray-200">
                     <div className="text-gray-800">
                        <h2 id="import-modal-title" className="text-xl font-bold">Import Data</h2>
                        <p className="text-sm text-gray-500">Copy and paste your data here (from Word, Excel, Google Docs, etc.)</p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-200 hover:text-gray-600">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                
                <div className="p-6 space-y-6 overflow-y-auto">
                    {error && <p className="text-red-600 bg-red-100 p-3 rounded-md text-sm">{error}</p>}
                    
                    <div>
                        <label htmlFor="deckName" className="block text-sm font-medium text-gray-700 mb-1">Deck Name</label>
                        <input
                            type="text"
                            id="deckName"
                            value={deckName}
                            onChange={(e) => setDeckName(e.target.value)}
                            placeholder="Enter a name for your new deck..."
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                    </div>
                    
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder={"Term 1\tDefinition 1\nTerm 2\tDefinition 2\nTerm 3\tDefinition 3"}
                        className="w-full h-48 p-3 font-mono text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <fieldset className="space-y-3">
                            <legend className="font-semibold text-gray-800">Between terms and definitions</legend>
                            <RadioOption name="termSep" value="tab" label="Tab" checked={termSep === 'tab'} onChange={setTermSep} />
                            <RadioOption name="termSep" value="comma" label="Comma" checked={termSep === 'comma'} onChange={setTermSep} />
                            <div className="flex items-center gap-2">
                                <RadioOption name="termSep" value="custom" label="Custom" checked={termSep === 'custom'} onChange={setTermSep} />
                                {termSep === 'custom' && (
                                    <input 
                                        type="text" 
                                        value={customTermSep}
                                        onChange={(e) => setCustomTermSep(e.target.value)}
                                        className="w-20 p-1 border border-gray-300 rounded-md text-sm"
                                    />
                                )}
                            </div>
                        </fieldset>
                        <fieldset className="space-y-3">
                            <legend className="font-semibold text-gray-800">Between cards</legend>
                             <RadioOption name="cardSep" value="newline" label="New line" checked={cardSep === 'newline'} onChange={setCardSep} />
                             <RadioOption name="cardSep" value="semicolon" label="Semicolon" checked={cardSep === 'semicolon'} onChange={setCardSep} />
                            <div className="flex items-center gap-2">
                                <RadioOption name="cardSep" value="custom" label="Custom" checked={cardSep === 'custom'} onChange={setCardSep} />
                                {cardSep === 'custom' && (
                                    <input 
                                        type="text" 
                                        value={customCardSep}
                                        onChange={(e) => setCustomCardSep(e.target.value)}
                                        className="w-20 p-1 border border-gray-300 rounded-md text-sm"
                                    />
                                )}
                            </div>
                        </fieldset>
                    </div>

                    <div>
                        <h3 className="font-semibold text-gray-800">Preview <span className="text-gray-500 font-normal text-sm">({parsedCards.length} cards)</span></h3>
                        <div className="mt-2 p-3 border border-gray-200 rounded-md h-32 overflow-y-auto bg-gray-50">
                            {parsedCards.length > 0 ? (
                                <table className="w-full text-sm">
                                    <tbody>
                                        {parsedCards.slice(0, 10).map((card, index) => (
                                            <tr key={index} className="border-b last:border-b-0">
                                                <td className="p-2 w-1/2 font-medium text-gray-700 truncate">{card.front}</td>
                                                <td className="p-2 w-1/2 text-gray-600 truncate">{card.back}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-gray-500 text-center pt-8">No content to preview</p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex justify-end items-center p-4 bg-gray-50 border-t border-gray-200 rounded-b-lg space-x-2">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 font-semibold">Cancel</button>
                    <button onClick={handleSubmit} disabled={isImportDisabled} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-semibold disabled:bg-blue-300 disabled:cursor-not-allowed">
                        Import
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImportModal;
