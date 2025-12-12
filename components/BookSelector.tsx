
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ArrowLeft, Search, ChevronRight, Globe, Check } from 'lucide-react';
import { BIBLE_BOOKS, BIBLE_VERSIONS, getChapterCount } from '../constants';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface BookSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (book: string, chapter: number, verse?: number) => void;
  currentBook: string;
  currentChapter: number;
  currentVersion: string;
  onVersionSelect: (version: string) => void;
  theme: 'light' | 'dark' | 'sepia';
}

type NavStep = 'books' | 'chapters' | 'verses';

export const BookSelector: React.FC<BookSelectorProps> = ({
  isOpen,
  onClose,
  onNavigate,
  currentBook,
  currentChapter,
  currentVersion,
  onVersionSelect,
  theme
}) => {
  const [navStep, setNavStep] = useState<NavStep>('books');
  const [searchQuery, setSearchQuery] = useState('');
  const [tempBook, setTempBook] = useState<string>('');
  const [tempChapter, setTempChapter] = useState<number>(1);
  
  const [isOverlayVersionDropdownOpen, setIsOverlayVersionDropdownOpen] = useState(false);
  const overlayVersionDropdownRef = useRef<HTMLDivElement>(null);

  const currentVersionName = BIBLE_VERSIONS.find(v => v.id === currentVersion)?.id || currentVersion;

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setNavStep('books');
        setSearchQuery('');
        setTempBook('');
        setTempChapter(1);
      }, 300);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (overlayVersionDropdownRef.current && !overlayVersionDropdownRef.current.contains(event.target as Node)) {
        setIsOverlayVersionDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredBooks = useMemo(() => {
    return BIBLE_BOOKS.filter(b => 
      b.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const getNavTitle = () => {
    switch(navStep) {
      case 'chapters': return tempBook;
      case 'verses': return `${tempBook} ${tempChapter}`;
      default: return 'Search books...';
    }
  };

  const handleBackStep = () => {
    vibrate(HapticPatterns.Light);
    if (navStep === 'verses') setNavStep('chapters');
    else if (navStep === 'chapters') setNavStep('books');
    else onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-white dark:bg-gray-900 animate-in slide-in-from-bottom-10 duration-300 flex flex-col">
      <div className="px-4 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 bg-white dark:bg-gray-900 shadow-sm transition-colors relative z-10">
        <button 
          onClick={handleBackStep}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors active:scale-95"
        >
          <ArrowLeft size={24} className="text-gray-600 dark:text-gray-300" />
        </button>
        <div className="flex-1 relative">
          {navStep === 'books' ? (
            <>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text"
                placeholder={getNavTitle()}
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 rounded-full py-3 pl-10 pr-4 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-100 dark:focus:ring-purple-900 transition-all border border-gray-200 dark:border-gray-700"
              />
            </>
          ) : (
            <div className="text-lg font-bold text-gray-900 dark:text-white px-2">
              {navStep === 'chapters' ? `Select Chapter: ${tempBook}` : `Select Verse: ${tempBook} ${tempChapter}`}
            </div>
          )}
        </div>
        
         {navStep === 'books' && (
           <div className="relative" ref={overlayVersionDropdownRef}>
              <button 
                onClick={() => { vibrate(HapticPatterns.Soft); setIsOverlayVersionDropdownOpen(!isOverlayVersionDropdownOpen); }}
                className="flex items-center gap-2 px-3 py-3 rounded-full bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-600 active:scale-95"
              >
                <Globe size={18} className="text-gray-400" />
                <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{currentVersionName}</span>
              </button>

              {isOverlayVersionDropdownOpen && (
                <div className="absolute top-14 right-0 w-64 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                  <div className="px-4 py-2 border-b border-gray-50 dark:border-gray-800">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bible Version</span>
                  </div>
                   {BIBLE_VERSIONS.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        vibrate(HapticPatterns.Light);
                        onVersionSelect(v.id);
                        setIsOverlayVersionDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-purple-50 dark:hover:bg-gray-800 flex items-center justify-between group transition-colors active:scale-95"
                    >
                      <div className="flex flex-col">
                        <span className={`text-sm font-semibold ${currentVersion === v.id ? 'text-[#7C4DFF]' : 'text-gray-700 dark:text-gray-300'}`}>
                          {v.id}
                        </span>
                        <span className="text-xs text-gray-400 group-hover:text-purple-400">{v.name}</span>
                      </div>
                      {currentVersion === v.id && <Check size={16} className="text-[#7C4DFF]" />}
                    </button>
                  ))}
                </div>
              )}
           </div>
         )}
      </div>

      {/* List Content */}
      <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
        <div className="max-w-2xl mx-auto space-y-2">
          
          {/* STEP 1: BOOKS */}
          {navStep === 'books' && (
            filteredBooks.length > 0 ? (
              filteredBooks.map((b) => {
                 const count = getChapterCount(b);
                 return (
                  <button
                    key={b}
                    onClick={() => {
                      vibrate(HapticPatterns.Light);
                      setTempBook(b);
                      setNavStep('chapters');
                    }}
                    className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group border border-transparent hover:border-gray-100 dark:border-gray-700 active:scale-95"
                  >
                    <div className="flex flex-col items-start">
                      <span className={`text-lg font-serif font-medium ${currentBook === b ? 'text-[#7C4DFF] font-bold' : 'text-gray-700 dark:text-gray-200'}`}>
                        {b}
                      </span>
                      <span className="text-xs text-gray-400 font-medium group-hover:text-purple-400 transition-colors">
                        {count} chapters
                      </span>
                    </div>
                    <ChevronRight size={20} className="text-gray-300 group-hover:text-[#7C4DFF] transition-colors" />
                  </button>
                );
              })
            ) : (
              <div className="text-center py-20 text-gray-400">
                No books found matching "{searchQuery}"
              </div>
            )
          )}

          {/* STEP 2: CHAPTERS */}
          {navStep === 'chapters' && (
            <div className="grid grid-cols-5 gap-3 place-items-center p-2 animate-in slide-in-from-right duration-300">
              {Array.from({ length: getChapterCount(tempBook) }, (_, i) => i + 1).map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    vibrate(HapticPatterns.Light);
                    setTempChapter(c);
                    setNavStep('verses');
                  }}
                  className="h-12 w-12 rounded-full flex items-center justify-center text-lg font-bold bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-[#7C4DFF] hover:text-white dark:hover:bg-[#7C4DFF] transition-all shadow-sm border border-gray-100 dark:border-gray-700 active:scale-95"
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          {/* STEP 3: VERSES */}
          {navStep === 'verses' && (
            <div className="grid grid-cols-5 gap-3 place-items-center p-2 animate-in slide-in-from-right duration-300">
              {Array.from({ length: 60 }, (_, i) => i + 1).map((v) => (
                <button
                  key={v}
                  onClick={() => {
                    vibrate(HapticPatterns.Medium);
                    onNavigate(tempBook, tempChapter, v);
                    onClose();
                  }}
                  className="h-12 w-12 rounded-full flex items-center justify-center text-sm font-bold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-[#7C4DFF] hover:text-[#7C4DFF] transition-all shadow-sm active:scale-95"
                >
                  {v}
                </button>
              ))}
              <div className="col-span-5 pt-4 w-full">
                 <button 
                   onClick={() => {
                     vibrate(HapticPatterns.Medium);
                     onNavigate(tempBook, tempChapter, 1);
                     onClose();
                   }}
                   className="w-full bg-[#7C4DFF] text-white font-bold py-3 rounded-xl hover:bg-[#6b42db] transition-colors shadow-lg shadow-purple-500/20 active:scale-95"
                 >
                   Read from beginning
                 </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
