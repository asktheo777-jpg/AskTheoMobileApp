
import React, { useState } from 'react';
import { X, Check, Star, Zap, Sprout, Leaf, Wheat, BookOpen, MessageCircle, Hourglass, Sparkles, Brain, Rocket, ShieldCheck, Crown, Image as ImageIcon, Heart, Link as LinkIcon, Search } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { Tier } from '../types';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTier: Tier;
  onUpgrade: (tier: Tier) => Promise<void>;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ isOpen, onClose, currentTier, onUpgrade }) => {
  const [selectedTier, setSelectedTier] = useState<Tier>('harvest');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    vibrate(HapticPatterns.Light);
    onClose();
  };

  const handleSelectTier = (tier: Tier) => {
    vibrate(HapticPatterns.Light);
    setSelectedTier(tier);
  };

  const handleContinue = async () => {
    vibrate(HapticPatterns.Success);
    setIsProcessing(true);
    
    // Simulate API delay for realism
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await onUpgrade(selectedTier);
    setIsProcessing(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-white dark:bg-gray-900 animate-in slide-in-from-bottom duration-300 font-sans">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-[#7C4DFF]/5 to-transparent pointer-events-none" />
      
      {/* Header */}
      <div className="relative z-10 flex justify-between items-center p-4">
        <button 
          onClick={handleClose}
          className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors active:scale-95"
        >
          <X size={20} />
        </button>
        <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">
            Invest in Your Walk
        </div>
        <div className="w-9" /> {/* Spacer for centering */}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 pt-0 pb-32 no-scrollbar space-y-4">
        
        <div className="text-center mb-6 mt-2">
          <h1 className="text-2xl font-serif font-bold text-gray-900 dark:text-white mb-2">
            Deepen Your Relationship with God
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xs mx-auto">
            Choose a path that helps you grow.
          </p>
        </div>

        {/* TIERS */}
        
        {/* SEED */}
        <div 
            onClick={() => handleSelectTier('seed')}
            className={`relative p-5 rounded-3xl border-2 cursor-pointer transition-all duration-200 group active:scale-[0.98] ${selectedTier === 'seed' ? 'border-gray-400 bg-gray-50 dark:bg-gray-800' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/50'}`}
        >
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center">
                        <Sprout size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">SEED</h3>
                        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Free</div>
                    </div>
                </div>
                {selectedTier === 'seed' && <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full p-1"><Check size={12} strokeWidth={4} /></div>}
            </div>
            
            <p className="text-xs text-gray-500 dark:text-gray-400 italic mb-4">“The Daily Bread. Sufficient for the day.”</p>
            
            <div className="space-y-2.5">
                <FeatureItem text="50 Wisdom Seeds / Month" highlight />
                <FeatureItem text="Theo's Emotional Compass" icon={Heart} />
                <FeatureItem text="Auto-Prayer Generator" icon={Sparkles} />
                <FeatureItem text="Complete Bible Access" icon={BookOpen} />
                <FeatureItem text="Basic Chat Guidance" icon={MessageCircle} />
            </div>
            
            {currentTier === 'seed' && (
                <div className="mt-4 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-center py-2 rounded-xl text-xs font-bold uppercase tracking-widest">Current Plan</div>
            )}
        </div>

        {/* ROOTS */}
        <div 
            onClick={() => handleSelectTier('roots')}
            className={`relative p-5 rounded-3xl border-2 cursor-pointer transition-all duration-200 group active:scale-[0.98] ${selectedTier === 'roots' ? 'border-green-500 bg-green-50/50 dark:bg-green-900/10' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/50'}`}
        >
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center">
                        <Leaf size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">ROOTS</h3>
                        <div className="text-xs font-bold text-green-600 dark:text-green-400 uppercase tracking-wider">$2.49 / MONTH</div>
                    </div>
                </div>
                {selectedTier === 'roots' && <div className="bg-green-500 text-white rounded-full p-1"><Check size={12} strokeWidth={4} /></div>}
            </div>
            
            <p className="text-xs text-gray-500 dark:text-gray-400 italic mb-4">“Grow Your Roots. Go deeper than the surface.”</p>
            
            <div className="space-y-2.5">
                <FeatureItem text="125 Wisdom Seeds / Month" highlight color="text-green-600 dark:text-green-400" />
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-2 mb-1">Everything in Seed, plus:</div>
                <FeatureItem text="Divine Threads (Connect Dots)" icon={LinkIcon} />
                <FeatureItem text="Image Analysis" icon={ImageIcon} />
                <FeatureItem text="Verse Insights" icon={Zap} />
            </div>

            {currentTier === 'roots' && (
                <div className="mt-4 bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 text-center py-2 rounded-xl text-xs font-bold uppercase tracking-widest">Current Plan</div>
            )}
        </div>

        {/* HARVEST */}
        <div 
            onClick={() => handleSelectTier('harvest')}
            className={`relative p-5 rounded-3xl border-2 cursor-pointer transition-all duration-200 group active:scale-[0.98] ${selectedTier === 'harvest' ? 'border-[#7C4DFF] bg-purple-50/50 dark:bg-purple-900/10 shadow-lg shadow-purple-500/10' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/50'}`}
        >
            <div className="absolute -top-3 right-6 bg-[#7C4DFF] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide shadow-md flex items-center gap-1">
                <Crown size={10} fill="currentColor" /> Recommended
            </div>

            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#7C4DFF] text-white flex items-center justify-center shadow-md shadow-purple-500/30">
                        <Wheat size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">HARVEST</h3>
                        <div className="text-xs font-bold text-[#7C4DFF] uppercase tracking-wider">$5.49 / MONTH</div>
                    </div>
                </div>
                {selectedTier === 'harvest' && <div className="bg-[#7C4DFF] text-white rounded-full p-1"><Check size={12} strokeWidth={4} /></div>}
            </div>
            
            <p className="text-xs text-gray-500 dark:text-gray-400 italic mb-4">“Solid Food for the Mature. (Hebrews 5:14)”</p>
            
            <div className="space-y-2.5">
                <FeatureItem text="250 Wisdom Seeds / Month" highlight color="text-[#7C4DFF]" />
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-2 mb-1">Everything in Roots, plus:</div>
                <FeatureItem text="Word Lens (Deep Study)" icon={Search} />
                <FeatureItem text="Deep Theology Mode" icon={Brain} />
                <FeatureItem text="Instant Wisdom" icon={Rocket} />
            </div>

            {currentTier === 'harvest' && (
                <div className="mt-4 bg-purple-100 dark:bg-purple-900/40 text-[#7C4DFF] dark:text-purple-300 text-center py-2 rounded-xl text-xs font-bold uppercase tracking-widest">Current Plan</div>
            )}
        </div>

        <div className="flex items-center justify-center gap-2 mt-8 text-xs text-gray-400">
            <ShieldCheck size={14} />
            Secured via Google Play
        </div>

      </div>

      {/* Fixed Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 z-20">
        <button 
          onClick={handleContinue}
          disabled={isProcessing || currentTier === selectedTier}
          className={`w-full font-bold py-4 rounded-2xl text-lg shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed
            ${selectedTier === 'seed' 
                ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-700' 
                : selectedTier === 'roots'
                    ? 'bg-green-500 text-white hover:bg-green-600 shadow-green-500/30'
                    : 'bg-[#7C4DFF] text-white hover:bg-[#6b42db] shadow-purple-500/30'
            }
          `}
        >
          {isProcessing ? (
             <>Processing...</>
          ) : (
             currentTier === selectedTier ? 'Current Plan' : (
               selectedTier === 'seed' ? 'Downgrade to Free' : `Subscribe to ${selectedTier.charAt(0).toUpperCase() + selectedTier.slice(1)}`
             )
          )}
        </button>
      </div>

    </div>
  );
};

const FeatureItem = ({ text, icon: Icon, highlight = false, color }: { text: string, icon?: any, highlight?: boolean, color?: string }) => (
  <div className="flex items-center gap-3">
    {Icon ? (
        <Icon size={16} className="text-gray-400 dark:text-gray-500" />
    ) : (
        <div className="w-4" /> // Spacer
    )}
    <span className={`text-sm ${highlight ? 'font-bold' : 'font-medium text-gray-600 dark:text-gray-300'} ${color ? color : (highlight ? 'text-gray-900 dark:text-white' : '')}`}>{text}</span>
  </div>
);
