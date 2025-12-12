
import React from 'react';
import { Sparkles, MessageCircle } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface ChatDisclaimerModalProps {
  onClose: () => void;
}

export const ChatDisclaimerModal: React.FC<ChatDisclaimerModalProps> = ({ onClose }) => {
  const handleStart = () => {
    vibrate(HapticPatterns.Medium);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 font-sans">
      <div className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-5 duration-500 border border-gray-100 dark:border-gray-800 relative">
        
        {/* Background Decoration */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-[#7C4DFF]/20 to-purple-100 dark:to-purple-900/20 opacity-50" />
        
        <div className="p-8 flex flex-col items-center text-center relative z-10">
          
          {/* Icon */}
          <div className="mb-6 bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-lg shadow-purple-500/10 ring-1 ring-gray-100 dark:ring-gray-700">
             <Sparkles size={40} className="text-[#7C4DFF]" fill="currentColor" fillOpacity={0.2} />
          </div>

          <h2 className="text-2xl font-serif font-bold text-gray-900 dark:text-white mb-6 leading-tight">
            Welcome to<br/>AskTheo Chat
          </h2>

          <div className="bg-purple-50 dark:bg-gray-800/50 p-5 rounded-2xl border border-purple-100 dark:border-gray-700 mb-8 text-left">
            <p className="text-gray-600 dark:text-gray-300 text-[13px] leading-relaxed mb-4">
              AskTheo Chat is a helpful tool, but it is <span className="font-bold text-gray-900 dark:text-white">not divine</span>, not Spirit-guided, and not meant to replace your personal prayer or your dependence on God (<span className="text-[#7C4DFF] font-medium">Proverbs 3:5</span>). Since responses may sometimes be inaccurate, we encourage you to always check them against Scripture.
            </p>
            <p className="text-gray-600 dark:text-gray-300 text-[13px] leading-relaxed">
              We’ve placed guardrails to help keep the answers biblically faithful as you study God’s Word.
              May this tool support you, but may your true guidance come from a personal walk with God through prayer and His Word.
            </p>
          </div>

          <button 
            onClick={handleStart}
            className="w-full bg-[#7C4DFF] hover:bg-[#6b42db] text-white py-4 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2 group shadow-lg shadow-purple-500/20 active:scale-95"
          >
            <MessageCircle size={20} className="text-white group-hover:scale-110 transition-transform" />
            Start Chatting
          </button>

        </div>
      </div>
    </div>
  );
};
