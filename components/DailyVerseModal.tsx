
import React, { useState, useEffect } from 'react';
import { X, Share2, Sun, Heart, Copy, ArrowRight, BookOpen } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface DailyVerseModalProps {
  onClose: () => void;
  onNavigate: (book: string, chapter: number, verse: number) => void;
}

const DAILY_VERSES = [
  { 
    text: "For I know the plans I have for you, declares the Lord, plans for welfare and not for evil, to give you a future and a hope.", 
    ref: "Jeremiah 29:11", 
    version: "ESV",
    book: "Jeremiah",
    chapter: 29,
    verseNum: 11
  },
  { 
    text: "I can do all things through him who strengthens me.", 
    ref: "Philippians 4:13", 
    version: "ESV",
    book: "Philippians",
    chapter: 4,
    verseNum: 13
  },
  { 
    text: "Trust in the Lord with all your heart, and do not lean on your own understanding.", 
    ref: "Proverbs 3:5", 
    version: "ESV",
    book: "Proverbs",
    chapter: 3,
    verseNum: 5
  },
  { 
    text: "The Lord is my shepherd; I shall not want.", 
    ref: "Psalm 23:1", 
    version: "ESV",
    book: "Psalms",
    chapter: 23,
    verseNum: 1
  },
  { 
    text: "Be strong and courageous. Do not be frightened, and do not be dismayed, for the Lord your God is with you wherever you go.", 
    ref: "Joshua 1:9", 
    version: "ESV",
    book: "Joshua",
    chapter: 1,
    verseNum: 9
  }
];

export const DailyVerseModal: React.FC<DailyVerseModalProps> = ({ onClose, onNavigate }) => {
  const [verse, setVerse] = useState(DAILY_VERSES[0]);

  useEffect(() => {
    // Pick a verse based on the day of the year to ensure it's the same for everyone on that day
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    const index = dayOfYear % DAILY_VERSES.length;
    setVerse(DAILY_VERSES[index]);
  }, []);

  const handleShare = async () => {
    vibrate(HapticPatterns.Medium);
    const textToShare = `"${verse.text}" - ${verse.ref} (${verse.version})`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Verse of the Day',
          text: textToShare,
        });
      } catch (error) {
        console.log('Error sharing', error);
      }
    } else {
      navigator.clipboard.writeText(textToShare);
      alert('Verse copied to clipboard!');
    }
  };

  const handleCopy = () => {
    vibrate(HapticPatterns.Success);
    const textToCopy = `"${verse.text}" - ${verse.ref} (${verse.version})`;
    navigator.clipboard.writeText(textToCopy);
    // Optional: Visual feedback could be added here
  };

  const handleNavigate = () => {
    vibrate(HapticPatterns.Medium);
    onNavigate(verse.book, verse.chapter, verse.verseNum);
    onClose();
  };

  const handleClose = () => {
    vibrate(HapticPatterns.Light);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 relative">
        
        {/* Background Decoration */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-[#7C4DFF] to-purple-400 opacity-10" />
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-200 dark:bg-purple-900/30 rounded-full blur-3xl" />

        <div className="p-8 relative flex flex-col items-center text-center">
          
          <div className="w-14 h-14 bg-amber-100 dark:bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mb-6 shadow-sm ring-4 ring-white dark:ring-gray-800">
            <Sun size={28} fill="currentColor" className="text-amber-500" />
          </div>

          <h2 className="text-xs font-bold text-[#7C4DFF] uppercase tracking-widest mb-4 bg-purple-50 dark:bg-purple-900/30 px-3 py-1 rounded-full">
            Verse of the Day
          </h2>

          <div 
            onClick={handleNavigate}
            className="cursor-pointer group transition-all duration-300 hover:scale-105 active:scale-95 w-full"
          >
            <p className="font-serif text-2xl text-gray-800 dark:text-gray-100 leading-relaxed mb-6 italic group-hover:text-[#7C4DFF] transition-colors">
              "{verse.text}"
            </p>

            <p className="font-sans font-bold text-gray-900 dark:text-white text-lg mb-2">
              {verse.ref}
            </p>
            
            <div className="flex items-center justify-center gap-1 text-xs font-medium text-gray-400 group-hover:text-[#7C4DFF] mb-8 transition-colors">
              <BookOpen size={14} />
              <span>Tap to read in context</span>
            </div>
          </div>

          <div className="flex gap-2 w-full">
            <button 
              onClick={handleCopy}
              className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 py-3.5 rounded-xl font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
            >
              <Copy size={18} />
              Copy
            </button>
            <button 
              onClick={handleShare}
              className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 py-3.5 rounded-xl font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
            >
              <Share2 size={18} />
              Share
            </button>
          </div>
          
          <button 
            onClick={handleClose}
            className="mt-3 text-gray-400 dark:text-gray-500 text-sm font-medium hover:text-gray-600 dark:hover:text-gray-300 py-2 w-full transition-colors"
          >
            Close
          </button>

        </div>
      </div>
    </div>
  );
};
