
import React from 'react';
import { BookOpen, MessageCircle } from 'lucide-react';
import { AppMode } from '../types';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface BottomNavProps {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  isHidden?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ mode, setMode, isHidden }) => {
  return (
    <div 
      className={`fixed bottom-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md border-t border-gray-100 dark:border-gray-700 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] dark:shadow-none transition-transform duration-300 ${isHidden ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100 pointer-events-auto'}`}
    >
      <div className="flex justify-around items-center p-2 gap-4 max-w-lg mx-auto">
        
        {/* Read Button */}
        <button
          onClick={() => {
            vibrate(HapticPatterns.Medium);
            setMode(AppMode.READING);
          }}
          className={`
            relative flex-1 flex flex-col items-center justify-center py-2 rounded-2xl transition-all duration-300 group active:scale-90
            ${mode === AppMode.READING 
              ? 'text-[#7C4DFF]' 
              : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400'}
          `}
        >
          <div className={`relative z-10 flex flex-col items-center gap-1.5 transition-transform duration-300 ${mode === AppMode.READING ? 'scale-110' : 'group-hover:scale-105'}`}>
            <BookOpen 
              size={24} 
              strokeWidth={mode === AppMode.READING ? 2.5 : 2}
            />
            <span className={`text-[11px] tracking-wide leading-none ${mode === AppMode.READING ? 'font-extrabold' : 'font-medium'}`}>Bible</span>
          </div>
        </button>

        {/* Chat Button */}
        <button
          onClick={() => {
            vibrate(HapticPatterns.Medium);
            setMode(AppMode.CHAT);
          }}
          className={`
            relative flex-1 flex flex-col items-center justify-center py-2 rounded-2xl transition-all duration-300 group active:scale-90
            ${mode === AppMode.CHAT 
              ? 'text-[#7C4DFF]' 
              : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400'}
          `}
        >
           <div className={`relative z-10 flex flex-col items-center gap-1.5 transition-transform duration-300 ${mode === AppMode.CHAT ? 'scale-110' : 'group-hover:scale-105'}`}>
            <MessageCircle 
              size={24} 
              strokeWidth={mode === AppMode.CHAT ? 2.5 : 2}
            />
            <span className={`text-[11px] tracking-wide leading-none ${mode === AppMode.CHAT ? 'font-extrabold' : 'font-medium'}`}>Chat</span>
          </div>
        </button>

      </div>
    </div>
  );
};
