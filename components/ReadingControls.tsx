
import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface ReadingControlsProps {
  book: string;
  chapter: number;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onOpenSelector: () => void;
  isHidden?: boolean;
}

export const ReadingControls: React.FC<ReadingControlsProps> = ({
  book,
  chapter,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onOpenSelector,
  isHidden
}) => {
  return (
    <div 
      className={`fixed bottom-24 left-0 right-0 flex justify-center z-40 transition-all duration-300 ${isHidden ? 'translate-y-20 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}
    >
      <div className="flex items-center bg-white dark:bg-gray-800 shadow-xl shadow-black/5 dark:shadow-black/20 rounded-full border border-gray-100 dark:border-gray-700 p-1.5 backdrop-blur-md">
        
        {/* Previous Button */}
        <button
          onClick={() => { vibrate(HapticPatterns.Medium); onPrev(); }}
          disabled={!hasPrev}
          className={`
            p-3 rounded-full transition-colors flex items-center justify-center
            ${hasPrev 
              ? 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white' 
              : 'text-gray-300 dark:text-gray-700 cursor-not-allowed'}
          `}
        >
          <ChevronLeft size={20} />
        </button>

        {/* Book & Chapter Trigger */}
        <button
          onClick={() => { vibrate(HapticPatterns.Light); onOpenSelector(); }}
          className="px-10 flex flex-col items-center justify-center group min-w-[140px]"
        >
          <span className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-[#7C4DFF] transition-colors leading-tight">
            {book}
          </span>
          <span className="text-[10px] font-bold text-[#7C4DFF] uppercase tracking-widest leading-tight">
            Chapter {chapter}
          </span>
        </button>

        {/* Next Button */}
        <button
          onClick={() => { vibrate(HapticPatterns.Medium); onNext(); }}
          disabled={!hasNext}
          className={`
            p-3 rounded-full transition-colors flex items-center justify-center
            ${hasNext 
              ? 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white' 
              : 'text-gray-300 dark:text-gray-700 cursor-not-allowed'}
          `}
        >
          <ChevronRight size={20} />
        </button>

      </div>
    </div>
  );
};
