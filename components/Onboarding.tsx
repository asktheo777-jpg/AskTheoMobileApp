
import React, { useState } from 'react';
import { 
  BookOpen, Sparkles, Heart, Search, 
  Check, ArrowRight, Sprout, GraduationCap, 
  Calendar, Zap, Coffee, Moon, BellOff, ArrowLeft, 
  Scroll, Globe, HelpCircle, Sun, Church, Flame, Scale,
  MessageCircle
} from 'lucide-react';
import { AppMode } from '../types';
import { vibrate, HapticPatterns } from '../utils/haptics';

interface OnboardingProps {
  userName?: string;
  onComplete: (mode: AppMode, name: string, notificationTime: string, bibleVersion: string, denomination: string) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ userName = 'Friend', onComplete }) => {
  const [step, setStep] = useState(1);
  const [notificationTime, setNotificationTime] = useState('none');
  const [bibleVersion, setBibleVersion] = useState('KJV');
  const [denomination, setDenomination] = useState('General Christian'); // Default

  // Total steps increased to 5
  const TOTAL_STEPS = 5;

  const nextStep = () => {
    vibrate(HapticPatterns.Light);
    setStep(prev => prev + 1);
  };

  const prevStep = () => {
    vibrate(HapticPatterns.Light);
    if (step > 1) {
      setStep(prev => prev - 1);
    }
  };

  const handleSkip = () => {
    vibrate(HapticPatterns.Medium);
    // Jump straight to Final Step
    setStep(TOTAL_STEPS);
  };

  const handleGoalSelection = () => {
    nextStep();
  };

  const handleDenominationSelection = (denom: string) => {
    vibrate(HapticPatterns.Medium);
    setDenomination(denom);
    nextStep();
  };

  const handleVersionSelection = (version: string) => {
    vibrate(HapticPatterns.Medium);
    setBibleVersion(version);
    nextStep();
  };

  const handleNotificationSelection = async (time: string) => {
    vibrate(HapticPatterns.Medium);
    setNotificationTime(time);
    
    if (time !== 'none') {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          console.log("Notification permission granted");
        }
      }
    }
    nextStep();
  };

  const handleFinalAction = (mode: AppMode) => {
    vibrate(HapticPatterns.Success);
    onComplete(mode, userName, notificationTime, bibleVersion, denomination);
  };

  const OptionCard = ({ label, icon: Icon, onClick, subtext }: { label: string, icon: any, onClick: () => void, subtext?: string }) => (
    <button 
      onClick={onClick}
      className="w-full bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:border-[#7C4DFF] hover:shadow-md hover:scale-[1.02] transition-all duration-200 group text-left"
    >
      <div className="w-10 h-10 rounded-full bg-purple-50 dark:bg-gray-700 text-[#7C4DFF] dark:text-purple-300 flex items-center justify-center group-hover:bg-[#7C4DFF] group-hover:text-white transition-colors flex-shrink-0">
        <Icon size={20} />
      </div>
      <div className="flex-1 flex items-center justify-between">
        <div>
            <span className="font-semibold text-gray-700 dark:text-gray-200 text-base group-hover:text-[#7C4DFF] dark:group-hover:text-white transition-colors block">
            {label}
            </span>
            {subtext && (
                <span className="text-xs text-gray-400 group-hover:text-gray-500 dark:group-hover:text-gray-300 transition-colors">
                    {subtext}
                </span>
            )}
        </div>
        <div className="text-gray-300 group-hover:text-[#7C4DFF] transition-colors">
          <ArrowRight size={20} />
        </div>
      </div>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full animate-in fade-in duration-500 relative">
        
        {/* Header with Progress Only */}
        <div className="relative flex items-center justify-center mb-8 h-10">
          {/* Back Button */}
          {step > 1 && step < TOTAL_STEPS && (
            <button 
              onClick={prevStep}
              className="absolute left-0 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <ArrowLeft size={24} />
            </button>
          )}

          {/* Progress Bar */}
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div 
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i <= step && step < TOTAL_STEPS ? 'w-8 bg-[#7C4DFF]' : 'w-2 bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>

          {/* Skip Button */}
          {step < TOTAL_STEPS && (
            <button 
              onClick={handleSkip}
              className="absolute right-0 px-3 py-1 text-sm font-medium text-gray-400 hover:text-[#7C4DFF] dark:hover:text-white transition-colors"
            >
              Skip
            </button>
          )}
        </div>

        {/* STEP 1: GOAL / GROW */}
        {step === 1 && (
          <div className="space-y-6 animate-in slide-in-from-right duration-300">
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">What helps you<br/>grow best?</h1>
            </div>
            
            <div className="space-y-3">
              <OptionCard label="Daily Devotions" icon={Calendar} onClick={handleGoalSelection} />
              <OptionCard label="Deep Bible Study" icon={BookOpen} onClick={handleGoalSelection} />
              <OptionCard label="Quick Encouragement" icon={Sun} onClick={handleGoalSelection} />
              <OptionCard label="Curiosity about Faith" icon={Sparkles} onClick={handleGoalSelection} />
            </div>
          </div>
        )}

        {/* STEP 2: DENOMINATION / THEOLOGY (NEW) */}
        {step === 2 && (
          <div className="space-y-6 animate-in slide-in-from-right duration-300">
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">What is your<br/>Spiritual Background?</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">This helps Theo explain things in a way that resonates with you.</p>
            </div>
            
            <div className="space-y-3">
              <OptionCard 
                label="Catholic" 
                subtext="Tradition, Sacraments, Church History"
                icon={Church} 
                onClick={() => handleDenominationSelection('Catholic')} 
              />
              <OptionCard 
                label="Evangelical / Born Again" 
                subtext="Bible Authority, Personal Relationship"
                icon={BookOpen} 
                onClick={() => handleDenominationSelection('Evangelical')} 
              />
              <OptionCard 
                label="Pentecostal / Charismatic" 
                subtext="Holy Spirit, Miracles, Experience"
                icon={Flame} 
                onClick={() => handleDenominationSelection('Pentecostal')} 
              />
              <OptionCard 
                label="Reformed / Presbyterian" 
                subtext="Sovereignty, Doctrine, Covenant"
                icon={Scale} 
                onClick={() => handleDenominationSelection('Reformed')} 
              />
              <OptionCard 
                label="Just Exploring / Agnostic" 
                subtext="Logical, Historical, Explanatory"
                icon={Search} 
                onClick={() => handleDenominationSelection('Exploring')} 
              />
            </div>
          </div>
        )}

        {/* STEP 3: BIBLE VERSION */}
        {step === 3 && (
          <div className="space-y-6 animate-in slide-in-from-right duration-300">
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Preferred Bible<br/>Translation?</h1>
            </div>
            
            <div className="space-y-3">
              <OptionCard label="King James (KJV)" icon={Scroll} onClick={() => handleVersionSelection('KJV')} />
              <OptionCard label="World English (WEB)" icon={Globe} onClick={() => handleVersionSelection('WEB')} />
              <OptionCard label="Basic English (BBE)" icon={BookOpen} onClick={() => handleVersionSelection('BBE')} />
              <OptionCard label="I'm not sure, help me" icon={HelpCircle} onClick={() => handleVersionSelection('WEB')} />
            </div>
          </div>
        )}

        {/* STEP 4: NOTIFICATIONS */}
        {step === 4 && (
          <div className="space-y-6 animate-in slide-in-from-right duration-300">
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">When do you want to receive<br/>your Daily Bread?</h1>
            </div>
            
            <div className="space-y-3">
              <OptionCard label="Morning (Start right)" icon={Sun} onClick={() => handleNotificationSelection('08:00')} />
              <OptionCard label="Lunch Break" icon={Coffee} onClick={() => handleNotificationSelection('12:00')} />
              <OptionCard label="Evening (Wind down)" icon={Moon} onClick={() => handleNotificationSelection('20:00')} />
              <OptionCard label="No reminders, thanks" icon={BellOff} onClick={() => handleNotificationSelection('none')} />
            </div>
          </div>
        )}

        {/* STEP 5: FINAL */}
        {step === 5 && (
          <div className="space-y-8 animate-in slide-in-from-right duration-300 text-center">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-[bounce_1s_infinite]">
              <Check size={40} strokeWidth={3} />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">You’re all set, {userName}!</h1>
              <p className="text-gray-500 dark:text-gray-400">Your personalized Bible companion is ready.</p>
            </div>
            
            <div className="space-y-4 pt-4">
              <button 
                onClick={() => handleFinalAction(AppMode.READING)}
                className="w-full bg-[#7C4DFF] text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-purple-200 dark:shadow-none hover:bg-[#6b42db] transition-all flex items-center justify-center gap-2"
              >
                <BookOpen size={20} />
                Start Reading
              </button>
              
              <button 
                onClick={() => handleFinalAction(AppMode.CHAT)}
                className="w-full bg-white dark:bg-gray-800 text-[#7C4DFF] border border-[#7C4DFF] py-4 rounded-2xl font-bold text-lg hover:bg-purple-50 dark:hover:bg-gray-700 transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle size={20} />
                Open Chat Assistant
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
