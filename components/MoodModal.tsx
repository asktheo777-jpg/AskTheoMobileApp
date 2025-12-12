
import React, { useState } from 'react';
import { X, Heart, ArrowRight, BookOpen, Smile, Frown, CloudRain, Zap, Coffee, Sun } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { generateMoodGuidance } from '../services/geminiService';

interface MoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onNavigate: (book: string, chapter: number) => void;
  creditsUsed: number;
  creditsLimit: number;
  onIncrementCredits?: () => void;
  onOpenSubscription?: () => void;
}

const MOODS = [
  { id: 'anxious', label: 'Anxious', icon: CloudRain, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
  { id: 'joyful', label: 'Joyful', icon: Sun, color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400' },
  { id: 'weary', label: 'Weary', icon: Coffee, color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' },
  { id: 'angry', label: 'Angry', icon: Zap, color: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' },
  { id: 'grateful', label: 'Grateful', icon: Heart, color: 'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400' },
  { id: 'confused', label: 'Confused', icon: Frown, color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' },
];

export const MoodModal: React.FC<MoodModalProps> = ({ 
  isOpen, 
  onClose, 
  userName, 
  onNavigate,
  creditsUsed,
  creditsLimit,
  onIncrementCredits,
  onOpenSubscription
}) => {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [guidance, setGuidance] = useState<{reading: string, prayer: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleMoodSelect = async (moodId: string) => {
    // CREDIT CHECK
    if (creditsUsed >= creditsLimit) {
        vibrate(HapticPatterns.Heavy);
        if (onOpenSubscription) onOpenSubscription();
        return;
    }

    vibrate(HapticPatterns.Medium);
    setSelectedMood(moodId);
    setIsLoading(true);
    
    // Deduct Credit
    if (onIncrementCredits) onIncrementCredits();

    const result = await generateMoodGuidance(moodId, userName);
    setGuidance(result);
    setIsLoading(false);
  };

  const handleNavigate = () => {
    if (guidance) {
      vibrate(HapticPatterns.Success);
      // Parse "Book Chapter" string (e.g., "Psalm 23")
      const parts = guidance.reading.split(' ');
      const chapter = parseInt(parts.pop() || '1');
      const book = parts.join(' ');
      onNavigate(book, chapter);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 relative">
        
        {/* Header */}
        <div className="p-6 pb-2 flex justify-between items-center">
            <h2 className="text-xl font-serif font-bold text-gray-900 dark:text-white">Theo's Compass</h2>
            <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 transition-colors">
                <X size={18} className="text-gray-500 dark:text-gray-300" />
            </button>
        </div>

        {!selectedMood ? (
           <div className="p-6 pt-2">
             <p className="text-gray-500 dark:text-gray-400 mb-6">How is your heart today, {userName}?</p>
             <div className="grid grid-cols-2 gap-3">
               {MOODS.map(mood => (
                 <button
                   key={mood.id}
                   onClick={() => handleMoodSelect(mood.label)}
                   className={`p-4 rounded-2xl flex flex-col items-center gap-2 transition-all hover:scale-105 active:scale-95 border border-transparent hover:border-gray-200 dark:hover:border-gray-700 ${mood.color}`}
                 >
                   <mood.icon size={24} />
                   <span className="font-bold text-sm">{mood.label}</span>
                 </button>
               ))}
             </div>
           </div>
        ) : (
           <div className="p-6 pt-2 space-y-6 animate-in slide-in-from-right duration-300">
             {isLoading ? (
               <div className="flex flex-col items-center py-10 space-y-4">
                 <div className="w-12 h-12 border-4 border-purple-200 border-t-[#7C4DFF] rounded-full animate-spin" />
                 <p className="text-sm text-gray-400 font-medium">Listening to your heart...</p>
               </div>
             ) : (
               <>
                 <div className="bg-purple-50 dark:bg-purple-900/20 p-5 rounded-2xl border border-purple-100 dark:border-purple-800">
                   <div className="flex items-center gap-2 mb-3 text-[#7C4DFF] dark:text-purple-300">
                     <Heart size={18} fill="currentColor" />
                     <span className="text-xs font-bold uppercase tracking-widest">Prayer for you</span>
                   </div>
                   <p className="text-gray-700 dark:text-gray-200 italic leading-relaxed text-sm">
                     "{guidance?.prayer}"
                   </p>
                 </div>

                 <div className="space-y-2">
                   <p className="text-xs text-gray-400 font-bold uppercase tracking-widest text-center">Recommended Reading</p>
                   <button 
                     onClick={handleNavigate}
                     className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 p-4 rounded-2xl flex items-center justify-between group hover:border-[#7C4DFF] transition-all shadow-sm"
                   >
                     <div className="flex items-center gap-3">
                       <div className="w-10 h-10 bg-gray-100 dark:bg-gray-600 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-300 group-hover:text-[#7C4DFF] transition-colors">
                         <BookOpen size={20} />
                       </div>
                       <span className="font-serif font-bold text-xl text-gray-800 dark:text-white group-hover:text-[#7C4DFF] transition-colors">{guidance?.reading}</span>
                     </div>
                     <ArrowRight size={20} className="text-gray-300 group-hover:text-[#7C4DFF] transition-colors" />
                   </button>
                 </div>
               </>
             )}
           </div>
        )}
      </div>
    </div>
  );
};
