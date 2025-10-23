import React, { useState, useRef, useEffect } from 'react';
import { Folder } from '../types';
import EditIcon from './icons/EditIcon';
import DeleteIcon from './icons/DeleteIcon';
import FolderIcon from './icons/FolderIcon';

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


type FolderItemProps = {
    folder: Folder;
    onSelect: () => void;
    onRename: (newName: string) => void;
    onDelete: () => void;
    isSelectable?: boolean;
    isSelected?: boolean;
    onToggleSelect?: () => void;
};

const FolderItem: React.FC<FolderItemProps> = ({ folder, onSelect, onRename, onDelete, isSelectable, isSelected, onToggleSelect }) => {
    const [isRenaming, setIsRenaming] = useState(false);
    const [name, setName] = useState(folder.name);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isRenaming) {
            inputRef.current?.focus();
            inputRef.current?.select();
        }
    }, [isRenaming]);
    
    useEffect(() => {
        setName(folder.name);
    }, [folder.name]);

    const handleRenameSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (name.trim() && name.trim() !== folder.name) {
            onRename(name.trim());
        }
        setIsRenaming(false);
    };

    const handleCancelRename = () => {
        setName(folder.name);
        setIsRenaming(false);
    };

    const handleHeaderClick = () => {
        if (isSelectable) {
            onToggleSelect?.();
        } else if (!isRenaming) {
            onSelect();
        }
    };
    
    return (
        <div 
            className={`bg-slate-800 rounded-lg shadow-lg transition-all duration-300 
                ${isSelectable ? 'cursor-pointer hover:bg-slate-700/80' : ''} 
                ${isSelected ? 'ring-2 ring-cyan-500 bg-cyan-900/30' : ''}`}
        >
            <div 
                className={`flex items-center p-4 transition-colors ${!isSelectable && 'cursor-pointer hover:bg-slate-700/50'}`}
                onClick={handleHeaderClick}
            >
                {isSelectable && (
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={onToggleSelect}
                        onClick={(e) => e.stopPropagation()}
                        className="w-6 h-6 rounded bg-slate-700 border-slate-600 text-cyan-500 focus:ring-cyan-600 flex-shrink-0 mr-4"
                        aria-label={`Select folder ${folder.name}`}
                    />
                )}
                <FolderIcon className="w-6 h-6 mr-3 text-amber-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    {isRenaming ? (
                        <form onSubmit={handleRenameSubmit} className="flex items-center gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => e.key === 'Escape' && handleCancelRename()}
                                className="text-xl font-bold bg-slate-700 rounded-md p-1 -m-1 w-full"
                            />
                            <button type="submit" onClick={e => e.stopPropagation()} className="p-2 text-green-400 hover:bg-slate-600 rounded-full"><CheckIcon className="w-5 h-5"/></button>
                            <button type="button" onClick={e => { e.stopPropagation(); handleCancelRename(); }} className="p-2 text-red-400 hover:bg-slate-600 rounded-full"><XIcon className="w-5 h-5"/></button>
                        </form>
                    ) : (
                        <h3 className="text-xl font-bold text-amber-400 truncate" title={folder.name}>{folder.name}</h3>
                    )}
                </div>
                {!isRenaming && !isSelectable && (
                    <div className="flex items-center space-x-1">
                        <button onClick={(e) => { e.stopPropagation(); setIsRenaming(true); }} className="p-2 text-slate-400 rounded-full hover:bg-slate-700 hover:text-cyan-400 transition-colors" title="Rename Folder">
                            <EditIcon className="w-5 h-5" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-2 text-slate-400 rounded-full hover:bg-slate-700 hover:text-red-400 transition-colors" title="Delete Folder">
                            <DeleteIcon className="w-5 h-5" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FolderItem;