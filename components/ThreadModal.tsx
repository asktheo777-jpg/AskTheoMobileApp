
import React, { useState, useEffect } from 'react';
import { X, Link as LinkIcon, ArrowRight, Sparkles } from 'lucide-react';
import { DivineThread } from '../data/divineThreads';
import { fetchVerseText } from '../services/bibleService';
import { generateThreadConnection } from '../services/geminiService';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface ThreadModalProps {
  isOpen: boolean;
  onClose: () => void;
  thread: DivineThread;
  sourceText: string;
}

export const ThreadModal: React.FC<ThreadModalProps> = ({ isOpen, onClose, thread, sourceText }) => {
  const [targetText, setTargetText] = useState<string>('Loading verse...');
  const [insight, setInsight] = useState<string>('Asking Theo to connect the dots...');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      const loadContent = async () => {
        setIsLoading(true);
        // 1. Fetch Target Verse Text
        const text = await fetchVerseText(thread.targetRef);
        setTargetText(text);

        // 2. Ask AI for connection
        const aiInsight = await generateThreadConnection(thread.sourceRef, sourceText, thread.targetRef, text);
        setInsight(aiInsight);
        
        setIsLoading(false);
      };
      loadContent();
    }
  }, [isOpen, thread, sourceText]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 font-sans">
      <div className="w-full max-w-lg bg-white dark:bg-gray-900 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-5 duration-500 relative flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center gap-2 text-[#7C4DFF] font-bold uppercase tracking-wider text-xs">
            <LinkIcon size={16} />
            <span>Divine Thread</span>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Source Verse */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs font-bold uppercase">
              <span className="w-2 h-2 rounded-full bg-gray-400"></span>
              Origin
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
               <h3 className="font-bold text-gray-900 dark:text-white mb-1">{thread.sourceRef}</h3>
               <p className="font-serif text-gray-700 dark:text-gray-300 italic">"{sourceText}"</p>
            </div>
          </div>

          <div className="flex justify-center text-gray-300 dark:text-gray-600">
            <ArrowRight size={24} className="rotate-90" />
          </div>

          {/* Target Verse */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#7C4DFF] text-xs font-bold uppercase">
              <span className="w-2 h-2 rounded-full bg-[#7C4DFF]"></span>
              {thread.type}
            </div>
            <div className={`p-4 rounded-2xl border border-purple-100 dark:border-purple-900/30 ${isLoading ? 'animate-pulse bg-gray-50 dark:bg-gray-800' : 'bg-purple-50 dark:bg-purple-900/10'}`}>
               <h3 className="font-bold text-[#7C4DFF] dark:text-purple-300 mb-1">{thread.targetRef}</h3>
               <p className="font-serif text-gray-700 dark:text-gray-200 italic">
                 {isLoading ? "Fetching scripture..." : `"${targetText}"`}
               </p>
            </div>
          </div>

          {/* AI Insight */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
             <div className="flex items-center gap-2 mb-3">
               <Sparkles size={16} className="text-amber-500" />
               <h4 className="font-bold text-sm text-gray-900 dark:text-white">Theo's Insight</h4>
             </div>
             {isLoading ? (
               <div className="space-y-2 animate-pulse">
                 <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
                 <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-5/6"></div>
               </div>
             ) : (
               <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                 {insight}
               </p>
             )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
          <button 
            onClick={onClose}
            className="w-full bg-[#7C4DFF] text-white font-bold py-3 rounded-xl hover:bg-[#6b42db] transition-colors"
          >
            Got it
          </button>
        </div>

      </div>
    </div>
  );
};
