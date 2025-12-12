
import React, { useState, useEffect, useRef } from 'react';
import { Chapter, Tier } from '../types';
import { X, Trash2, Copy, MessageCircle, Send, ChevronLeft, ChevronRight, Sparkles, BookOpen, Link as LinkIcon } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { CHAPTER_TITLES } from '../data/chapterTitles';
import { generateWordStudy, generateChapterPrayer } from '../services/geminiService';
import { DIVINE_THREADS, DivineThread } from '../data/divineThreads';
import { ThreadModal } from './ThreadModal';
import { supabase } from '../services/supabaseClient';

interface BibleViewProps {
  chapterData: Chapter;
  isLoading?: boolean;
  onAskQuestion: (question: string) => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  targetVerse?: number | null;
  onScrollDirectionChange?: (isScrollingDown: boolean) => void;
  userTier?: Tier;
  onOpenSubscription?: () => void;
  creditsUsed?: number;
  creditsLimit?: number;
  onIncrementCredits?: () => void;
}

const HIGHLIGHT_COLORS = [
  { id: 'yellow', hex: '#fef08a', darkHex: '#854d0e' },
  { id: 'green', hex: '#bbf7d0', darkHex: '#14532d' },
  { id: 'blue', hex: '#d1c4e9', darkHex: '#4c1d95' },
  { id: 'pink', hex: '#fbcfe8', darkHex: '#831843' },
  { id: 'purple', hex: '#e9d5ff', darkHex: '#581c87' },
];

const SkeletonChapter = () => (
  <div className="max-w-2xl mx-auto px-6 pb-32 pt-4 min-h-[50vh] animate-pulse">
    <div className="text-center mb-8 mt-4 space-y-3">
      <div className="h-10 bg-gray-200 dark:bg-gray-800 rounded w-1/2 mx-auto" />
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-20 mx-auto" />
    </div>
    <div className="space-y-4">
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-full" />
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-[95%]" />
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-[98%]" />
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-[90%]" />
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-full" />
      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-[85%]" />
    </div>
  </div>
);

export const BibleView: React.FC<BibleViewProps> = ({ 
  chapterData, 
  isLoading,
  onAskQuestion,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  targetVerse,
  onScrollDirectionChange,
  userTier = 'seed',
  onOpenSubscription,
  creditsUsed = 0,
  creditsLimit = 50,
  onIncrementCredits
}) => {
  const [highlights, setHighlights] = useState<Record<number, string>>({});
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [toolbarPosition, setToolbarPosition] = useState<{top: number, left: number} | null>(null);
  const [showInput, setShowInput] = useState(false);
  const [questionInput, setQuestionInput] = useState('');

  // Feature 2: Word Lens State
  const [activeWordStudy, setActiveWordStudy] = useState<{word: string, insight: string, isLoading: boolean, position: {top: number, left: number}} | null>(null);

  // Feature 3: Auto Prayer State
  const [generatedPrayer, setGeneratedPrayer] = useState<string | null>(null);
  const [isPraying, setIsPraying] = useState(false);

  // Feature 4: Divine Threads State
  const [activeThread, setActiveThread] = useState<{thread: DivineThread, text: string} | null>(null);

  const touchStart = useRef<{x: number, y: number} | null>(null);
  const touchEnd = useRef<{x: number, y: number} | null>(null);
  const minSwipeDistance = 50;

  // Clear states on chapter change & Fetch Highlights from DB
  useEffect(() => {
    setSelectedVerses([]);
    setToolbarPosition(null);
    setShowInput(false);
    setActiveWordStudy(null);
    setGeneratedPrayer(null);
    setIsPraying(false);
    setActiveThread(null);
    setHighlights({}); // Reset first

    const loadHighlights = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
            .from('highlights')
            .select('verse, color')
            .eq('user_id', user.id)
            .eq('book', chapterData.book)
            .eq('chapter', chapterData.chapterNumber);
        
        if (data) {
            const loaded: Record<number, string> = {};
            data.forEach((h: any) => {
                loaded[h.verse] = h.color;
            });
            setHighlights(loaded);
        }
    };

    if (!isLoading) {
        loadHighlights();
    }
  }, [chapterData, isLoading]);

  // Scroll handler
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const isScrollingDown = currentScrollY > lastScrollY && currentScrollY > 50;
          if (onScrollDirectionChange) onScrollDirectionChange(isScrollingDown);
          lastScrollY = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [onScrollDirectionChange]);

  // Auto-scroll to target
  useEffect(() => {
    if (targetVerse && !isLoading) {
      const timer = setTimeout(() => {
        const verseElement = document.getElementById(`verse-${targetVerse}`);
        if (verseElement) {
          verseElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          verseElement.classList.add('bg-purple-100', 'dark:bg-purple-900');
          setTimeout(() => verseElement.classList.remove('bg-purple-100', 'dark:bg-purple-900'), 2000);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [chapterData, targetVerse, isLoading]);

  // Verse Interaction
  const handleVerseClick = (num: number, event: React.MouseEvent) => {
    vibrate(HapticPatterns.Light);
    let newSelection = selectedVerses.includes(num) 
      ? selectedVerses.filter(id => id !== num) 
      : [...selectedVerses, num];
    
    setSelectedVerses(newSelection);
    setShowInput(false);
    setActiveWordStudy(null); // Close word lens if open

    if (newSelection.length > 0) {
      const target = event.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      setToolbarPosition({
        top: rect.bottom + scrollTop + 10, 
        left: rect.left + (rect.width / 2)
      });
    } else {
      setToolbarPosition(null);
    }
  };

  // Word Lens Interaction (Long Press / Context Menu)
  const handleWordContextMenu = async (e: React.MouseEvent, word: string, verseNum: number, fullVerseText: string) => {
    e.preventDefault(); // Prevent browser context menu
    e.stopPropagation();

    // RESTRICTION: Harvest Only
    if (userTier !== 'harvest') {
      vibrate(HapticPatterns.Heavy);
      alert("True meaning is often lost in translation. Unlock Greek & Hebrew insights to see what Jesus really meant.");
      if (onOpenSubscription) onOpenSubscription();
      return;
    }

    // CREDIT CHECK
    if (creditsUsed >= creditsLimit) {
        vibrate(HapticPatterns.Heavy);
        if (onOpenSubscription) onOpenSubscription();
        return;
    }

    vibrate(HapticPatterns.Medium);
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const scrollTop = window.scrollY || document.documentElement.scrollTop;

    setActiveWordStudy({
      word,
      insight: '',
      isLoading: true,
      position: {
        top: rect.top + scrollTop - 10,
        left: rect.left + (rect.width / 2)
      }
    });

    // Call AI
    const insight = await generateWordStudy(word, fullVerseText, chapterData.book, chapterData.chapterNumber);
    
    // Deduct Credit on Success (or attempt)
    if (onIncrementCredits) onIncrementCredits();

    setActiveWordStudy(prev => prev ? { ...prev, insight, isLoading: false } : null);
  };

  // Thread Interaction
  const handleThreadClick = (e: React.MouseEvent, thread: DivineThread, verseText: string) => {
    e.stopPropagation();
    // Restriction: Roots OR Harvest for Threads (Seed blocked)
    if (userTier === 'seed') {
        vibrate(HapticPatterns.Heavy);
        if (onOpenSubscription) onOpenSubscription();
        return;
    }

    // CREDIT CHECK
    if (creditsUsed >= creditsLimit) {
        vibrate(HapticPatterns.Heavy);
        if (onOpenSubscription) onOpenSubscription();
        return;
    }
    
    vibrate(HapticPatterns.Medium);
    
    // Increment Credit immediately as opening the modal triggers AI
    if (onIncrementCredits) onIncrementCredits();

    setActiveThread({ thread, text: verseText });
  };

  // Auto Prayer Generation
  const handleGeneratePrayer = async () => {
    // CREDIT CHECK
    if (creditsUsed >= creditsLimit) {
        vibrate(HapticPatterns.Heavy);
        if (onOpenSubscription) onOpenSubscription();
        return;
    }

    vibrate(HapticPatterns.Medium);
    setIsPraying(true);
    const prayer = await generateChapterPrayer(chapterData);
    
    // Deduct Credit
    if (onIncrementCredits) onIncrementCredits();

    setGeneratedPrayer(prayer);
    setIsPraying(false);
    
    // Scroll to bottom to see prayer
    setTimeout(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }, 100);
  };

  // Highlight Logic
  const applyHighlight = async (color: typeof HIGHLIGHT_COLORS[0]) => {
    vibrate(HapticPatterns.Medium);
    if (selectedVerses.length > 0) {
      // 1. Optimistic Update
      setHighlights(prev => {
        const next = { ...prev };
        selectedVerses.forEach(v => next[v] = color.hex);
        return next;
      });

      // 2. Database Update
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const updates = selectedVerses.map(v => ({
            user_id: user.id,
            book: chapterData.book,
            chapter: chapterData.chapterNumber,
            verse: v,
            color: color.hex
        }));

        // Upsert to handle overwriting existing colors
        await supabase.from('highlights').upsert(updates, { onConflict: 'user_id,book,chapter,verse' });
      }

      setSelectedVerses([]);
      setToolbarPosition(null);
    }
  };

  const removeHighlight = async () => {
    vibrate(HapticPatterns.Medium);
    if (selectedVerses.length > 0) {
      // 1. Optimistic Update
      setHighlights(prev => {
        const next = { ...prev };
        selectedVerses.forEach(v => delete next[v]);
        return next;
      });

      // 2. Database Update
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
         await supabase
            .from('highlights')
            .delete()
            .eq('user_id', user.id)
            .eq('book', chapterData.book)
            .eq('chapter', chapterData.chapterNumber)
            .in('verse', selectedVerses);
      }

      setSelectedVerses([]);
      setToolbarPosition(null);
    }
  };

  const handleCopy = () => {
    vibrate(HapticPatterns.Success);
    if (selectedVerses.length > 0) {
      const sortedVerses = [...selectedVerses].sort((a, b) => a - b);
      const textParts = sortedVerses.map(num => {
        const verse = chapterData.verses.find(v => v.number === num);
        return verse ? (selectedVerses.length > 1 ? `[${num}] ${verse.text}` : verse.text) : '';
      }).filter(Boolean);
      
      const content = textParts.join(' ');
      const reference = `${chapterData.book} ${chapterData.chapterNumber}:${sortedVerses.join(',')}`;
      navigator.clipboard.writeText(`${content} (${reference})`);
      setSelectedVerses([]);
      setToolbarPosition(null);
    }
  };

  const handleSubmitQuestion = () => {
    if (!questionInput.trim()) return;
    vibrate(HapticPatterns.Heavy);
    const sortedVerses = [...selectedVerses].sort((a, b) => a - b);
    const reference = `${chapterData.book} ${chapterData.chapterNumber}:${sortedVerses.join(',')}`;
    onAskQuestion(`Regarding ${reference}: ${questionInput}`);
    setSelectedVerses([]);
    setToolbarPosition(null);
    setShowInput(false);
    setQuestionInput('');
  };

  // Swipe logic
  const onTouchStart = (e: React.TouchEvent) => {
    touchEnd.current = null;
    touchStart.current = { x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY };
  };
  const onTouchMove = (e: React.TouchEvent) => touchEnd.current = { x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY };
  const onTouchEnd = () => {
    if (!touchStart.current || !touchEnd.current) return;
    const xDistance = touchStart.current.x - touchEnd.current.x;
    if (Math.abs(xDistance) > minSwipeDistance && Math.abs(xDistance) > Math.abs(touchStart.current.y - touchEnd.current.y)) {
      if (xDistance > 0 && hasNext) onNext();
      else if (xDistance < 0 && hasPrev) onPrev();
    }
  };

  const chapterTitle = CHAPTER_TITLES[chapterData.book]?.[chapterData.chapterNumber];

  if (isLoading) return <SkeletonChapter />;

  return (
    <div 
      className="max-w-2xl mx-auto px-6 pb-32 pt-4 relative min-h-[50vh]"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      
      {activeThread && (
        <ThreadModal 
            isOpen={true} 
            onClose={() => setActiveThread(null)} 
            thread={activeThread.thread} 
            sourceText={activeThread.text}
        />
      )}

      <div className="text-center mb-10 mt-4 animate-in fade-in duration-500 slide-in-from-top-4">
        <h1 className="font-serif text-[40px] font-bold text-[#0f172a] dark:text-gray-100 mb-1 tracking-tight leading-none transition-colors sepia:text-[#433422]">{chapterData.book}</h1>
        <div className="text-[11px] font-sans font-bold text-[#7C4DFF] tracking-[0.15em] uppercase sepia:text-[#8b5cf6]">Chapter {chapterData.chapterNumber}</div>
        {chapterTitle && <div className="mt-3 font-serif text-xl italic text-gray-500 dark:text-gray-400 sepia:text-[#8a7a66]">{chapterTitle}</div>}
      </div>

      <div className="font-serif text-[20px] leading-[2.3] text-[#1e293b] dark:text-gray-200 sepia:text-[#433422] text-justify tracking-wide transition-colors">
        {chapterData.verses.map((verse, index) => {
          const isActive = selectedVerses.includes(verse.number);
          const highlightHex = highlights[verse.number];
          
          // Check for Divine Threads
          const threads = DIVINE_THREADS[chapterData.book]?.[chapterData.chapterNumber]?.[verse.number];
          
          return (
            <React.Fragment key={verse.number}>
              <span 
                id={`verse-${verse.number}`}
                onClick={(e) => handleVerseClick(verse.number, e)}
                style={{ backgroundColor: highlightHex || (isActive ? undefined : 'transparent') }}
                className={`
                   rounded transition-colors duration-200 decoration-clone box-decoration-clone py-0.5 px-0.5 whitespace-pre-wrap relative
                   ${!highlightHex && !isActive ? 'hover:bg-gray-50 dark:hover:bg-gray-800 sepia:hover:bg-[#f0e6cf]' : ''}
                   ${isActive && highlightHex ? 'ring-2 ring-black/5 mix-blend-multiply dark:mix-blend-normal' : ''}
                   ${isActive && !highlightHex ? 'bg-gray-200 dark:bg-gray-700 sepia:bg-[#ede3cc]' : ''}
                   ${index === 0 ? 'first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left first-letter:leading-[0.8] first-letter:text-[#7C4DFF] sepia:first-letter:text-[#6d28d9]' : ''}
                `}
              >
                {index !== 0 && (
                  <sup className={`font-sans text-[10px] font-semibold mr-1 select-none align-super top-[-0.6em] relative opacity-60 ${isActive && !highlightHex ? 'text-gray-600 dark:text-gray-300' : 'text-gray-400 dark:text-gray-500 sepia:text-[#8a7a66]'}`}>{verse.number}</sup>
                )}
                
                {/* Divine Thread Icon */}
                {threads && threads.length > 0 && (
                    <button 
                        onClick={(e) => handleThreadClick(e, threads[0], verse.text)}
                        className="inline-flex align-middle mx-1 p-0.5 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-500 hover:scale-110 transition-transform"
                        title="View Divine Thread"
                    >
                        <LinkIcon size={12} strokeWidth={3} />
                    </button>
                )}

                {/* Feature 2: Word Lens - Render individual words for interaction */}
                {verse.text.split(' ').map((word, wordIdx) => (
                    <span 
                        key={wordIdx} 
                        onContextMenu={(e) => handleWordContextMenu(e, word.replace(/[.,;!?"]+/g, ''), verse.number, verse.text)}
                        className="cursor-text"
                    >
                        {word}{' '}
                    </span>
                ))}
              </span>
            </React.Fragment>
          );
        })}
      </div>

      {/* Feature 3: Auto-Prayer Generator */}
      <div className="mt-16 mb-8">
        {!generatedPrayer ? (
            <button 
                onClick={handleGeneratePrayer}
                disabled={isPraying}
                className="w-full bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-100 dark:border-purple-800 rounded-2xl p-6 flex items-center justify-center gap-3 group hover:scale-[1.01] transition-transform active:scale-95 shadow-sm"
            >
                {isPraying ? (
                    <div className="w-5 h-5 border-2 border-[#7C4DFF] border-t-transparent rounded-full animate-spin" />
                ) : (
                    <Sparkles className="text-[#7C4DFF]" size={20} />
                )}
                <span className="font-bold text-[#7C4DFF] dark:text-purple-300">
                    {isPraying ? "Asking Theo to pray..." : "Help me pray this Chapter"}
                </span>
            </button>
        ) : (
            <div className="bg-gradient-to-br from-[#7C4DFF]/5 to-blue-500/5 dark:from-[#7C4DFF]/10 dark:to-blue-900/10 rounded-3xl p-8 border border-purple-100 dark:border-purple-800 animate-in slide-in-from-bottom duration-500 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <BookOpen size={100} />
                </div>
                <div className="relative z-10">
                    <h3 className="text-xs font-bold text-[#7C4DFF] uppercase tracking-widest mb-4 flex items-center gap-2">
                        <Sparkles size={14} /> Prayer
                    </h3>
                    <p className="font-serif text-xl text-gray-800 dark:text-gray-100 italic leading-relaxed">
                        "{generatedPrayer}"
                    </p>
                    <div className="mt-6 flex justify-end">
                        <button 
                            onClick={() => {
                                navigator.clipboard.writeText(generatedPrayer);
                                vibrate(HapticPatterns.Success);
                                alert("Prayer copied!");
                            }}
                            className="text-xs font-bold text-gray-400 hover:text-[#7C4DFF] transition-colors flex items-center gap-1"
                        >
                            <Copy size={12} /> Copy Prayer
                        </button>
                    </div>
                </div>
            </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-12 pt-8 border-t border-gray-100 dark:border-gray-800 sepia:border-[#e6dec5] transition-colors">
        <button onClick={() => { vibrate(HapticPatterns.Medium); onPrev(); }} disabled={!hasPrev} className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all active:scale-95 ${hasPrev ? 'text-gray-600 dark:text-gray-300 sepia:text-[#5c4a35] hover:text-[#7C4DFF] dark:hover:text-[#7C4DFF] hover:bg-purple-50 dark:hover:bg-gray-800 sepia:hover:bg-[#ebe1b8]' : 'text-gray-300 dark:text-gray-700 sepia:text-[#d1c8b0] cursor-not-allowed'}`}>
          <ChevronLeft size={18} /><span>Previous</span>
        </button>
        <button onClick={() => { vibrate(HapticPatterns.Medium); onNext(); }} disabled={!hasNext} className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all shadow-sm active:scale-95 ${hasNext ? 'bg-[#7C4DFF] text-white hover:bg-[#6b42db] hover:shadow-md hover:-translate-y-0.5 shadow-purple-500/20' : 'bg-gray-100 dark:bg-gray-800 sepia:bg-[#ebe1b8] text-gray-400 dark:text-gray-600 sepia:text-[#9e9480] cursor-not-allowed'}`}>
          <span>Next Chapter</span><ChevronRight size={18} />
        </button>
      </div>

      {/* Feature 2: Word Lens Tooltip/Card */}
      {activeWordStudy && (
        <>
            <div className="fixed inset-0 z-[60]" onClick={() => setActiveWordStudy(null)} />
            <div 
                className="absolute z-[70] w-64 md:w-80 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-purple-100 dark:border-purple-900 p-4 animate-in zoom-in-95 duration-200"
                style={{
                    top: activeWordStudy.position.top - 200, // Show above the word
                    left: '50%',
                    transform: 'translateX(-50%)'
                }}
            >
                <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-[#7C4DFF] capitalize">"{activeWordStudy.word}"</h3>
                    <button onClick={() => setActiveWordStudy(null)}><X size={16} className="text-gray-400" /></button>
                </div>
                
                {activeWordStudy.isLoading ? (
                    <div className="space-y-2 animate-pulse">
                        <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-3/4" />
                        <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full" />
                        <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-5/6" />
                    </div>
                ) : (
                    <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                        {activeWordStudy.insight}
                    </div>
                )}
                
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                    <span>Word Lens</span>
                    <span className="text-[#7C4DFF] flex items-center gap-1"><Sparkles size={10} /> Pro Insight</span>
                </div>
                
                {/* Pointer Arrow */}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white dark:bg-gray-900 rotate-45 border-r border-b border-purple-100 dark:border-purple-900" />
            </div>
        </>
      )}

      {selectedVerses.length > 0 && toolbarPosition && (
        <div 
          className="absolute z-[60] animate-in fade-in zoom-in-95 duration-200 origin-top"
          style={{ top: toolbarPosition.top, left: '50%', transform: 'translateX(-50%)', width: 'max-content', maxWidth: '90vw' }}
        >
          <div className="bg-white dark:bg-gray-800 sepia:bg-[#fdf6e3] text-gray-900 dark:text-white rounded-xl shadow-2xl p-2 flex items-center gap-2 border border-gray-200 dark:border-gray-700 sepia:border-[#e6dec5]">
            {showInput ? (
               <div className="flex items-center gap-2 w-full animate-in slide-in-from-right-5 duration-200">
                  <input type="text" autoFocus placeholder="Ask about these verses..." className="bg-gray-100 dark:bg-gray-700 sepia:bg-[#f0e6cf] text-gray-900 dark:text-white sepia:text-[#433422] text-sm rounded-lg px-3 py-2 w-48 sm:w-64 focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-gray-500 dark:placeholder-gray-400" value={questionInput} onChange={(e) => setQuestionInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSubmitQuestion()} />
                  <button onClick={handleSubmitQuestion} className="p-2 bg-[#7C4DFF] hover:bg-[#6b42db] text-white rounded-lg transition-colors active:scale-95"><Send size={16} /></button>
                  <button onClick={() => { vibrate(HapticPatterns.Light); setShowInput(false); }} className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg transition-colors active:scale-95"><X size={18} /></button>
               </div>
            ) : (
               <>
                <div className="px-2 text-xs font-bold text-gray-600 dark:text-gray-400 sepia:text-[#8a7a66] border-r border-gray-200 dark:border-gray-700 sepia:border-[#e6dec5]">{selectedVerses.length} selected</div>
                <div className="flex gap-1.5 border-r border-gray-200 dark:border-gray-700 sepia:border-[#e6dec5] pr-2">
                  {HIGHLIGHT_COLORS.map((color) => (<button key={color.id} onClick={() => applyHighlight(color)} className="w-5 h-5 rounded-full border border-gray-200 dark:border-gray-600 hover:scale-110 active:scale-95 transition-transform" style={{ backgroundColor: color.hex }} />))}
                </div>
                <div className="flex items-center gap-1">
                   <button onClick={() => { vibrate(HapticPatterns.Light); setShowInput(true); }} className="p-1.5 text-gray-600 dark:text-gray-300 sepia:text-[#5c4a35] hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 sepia:hover:bg-[#ebe1b8] rounded-lg transition-colors active:scale-95"><MessageCircle size={18} /></button>
                  <button onClick={handleCopy} className="p-1.5 text-gray-600 dark:text-gray-300 sepia:text-[#5c4a35] hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 sepia:hover:bg-[#ebe1b8] rounded-lg transition-colors active:scale-95"><Copy size={18} /></button>
                  {selectedVerses.some(v => highlights[v]) && <button onClick={removeHighlight} className="p-1.5 text-gray-600 dark:text-gray-300 sepia:text-[#5c4a35] hover:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700 sepia:hover:bg-[#ebe1b8] rounded-lg transition-colors active:scale-95"><Trash2 size={18} /></button>}
                  <button onClick={() => { vibrate(HapticPatterns.Light); setSelectedVerses([]); setToolbarPosition(null); }} className="p-1.5 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 sepia:hover:bg-[#ebe1b8] rounded-lg transition-colors ml-1 active:scale-95"><X size={18} /></button>
                </div>
               </>
            )}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white dark:bg-gray-800 sepia:bg-[#fdf6e3] rotate-45 border-l border-t border-gray-200 dark:border-gray-700 sepia:border-[#e6dec5]" />
          </div>
        </div>
      )}
    </div>
  );
};
