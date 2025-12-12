
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Chapter, ChatMessage, Tier } from '../types';
import { generateBibleResponse } from '../services/geminiService';
import { Navigation, Mic, Copy, Share2, Check, ArrowDown, ThumbsUp, ThumbsDown, Image as ImageIcon, X, Lock, Battery } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { supabase } from '../services/supabaseClient';

interface ChatViewProps {
  currentChapter: Chapter;
  onNext: () => void;
  onPrev: () => void;
  initialMessage?: string | null;
  sessionId?: string | null;
  onOpenMenu?: () => void;
  onInputFocus?: () => void;
  onInputBlur?: () => void;
  onSessionCreated?: (id: string) => void;
  userName?: string;
  userTier?: Tier;
  creditsUsed?: number;
  creditsLimit?: number;
  onIncrementCredits?: () => void;
  onOpenSubscription?: () => void;
  userDenomination?: string;
}

const TypewriterText = ({ text, onComplete }: { text: string; onComplete?: () => void }) => {
  const [displayedText, setDisplayedText] = useState('');
  const indexRef = useRef(0);

  useEffect(() => {
    let animationFrameId: number;

    const animate = () => {
      if (indexRef.current < text.length) {
        const chunkSize = 2; 
        const nextIndex = Math.min(indexRef.current + chunkSize, text.length);
        const chunk = text.slice(indexRef.current, nextIndex);
        
        setDisplayedText((prev) => prev + chunk);
        indexRef.current = nextIndex;
        
        animationFrameId = requestAnimationFrame(animate);
      } else {
        if (onComplete) onComplete();
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrameId);
  }, []); // Run once on mount

  return (
    <span className="whitespace-pre-wrap">
      {displayedText}
      {displayedText.length < text.length && <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-[#7C4DFF] rounded-full animate-pulse" />}
    </span>
  );
};

const LoadingIndicator = () => {
  const [loadingText, setLoadingText] = useState('Seeking wisdom from above...');
  useEffect(() => {
    const phrases = [
        'Seeking wisdom from above...', 
        'Asking the Spirit for guidance...', 
        'Examining the ancient texts...', 
        'Connecting the dots of prophecy...'
    ];
    let index = 0;
    const interval = setInterval(() => {
      index = (index + 1) % phrases.length;
      setLoadingText(phrases[index]);
    }, 2000);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-[#b388ff] rounded-full animate-[bounce_1s_infinite]" />
        <div className="w-2 h-2 bg-[#b388ff] rounded-full animate-[bounce_1s_infinite_200ms]" />
        <div className="w-2 h-2 bg-[#b388ff] rounded-full animate-[bounce_1s_infinite_400ms]" />
      </div>
      <span className="text-sm font-medium text-gray-500 dark:text-gray-300 animate-pulse min-w-[120px]">{loadingText}</span>
    </div>
  );
};

export const ChatView: React.FC<ChatViewProps> = React.memo(({ 
  currentChapter, 
  onNext, 
  onPrev, 
  initialMessage, 
  sessionId, 
  onOpenMenu, 
  onInputFocus, 
  onInputBlur, 
  onSessionCreated,
  userName = 'Friend',
  userTier = 'seed',
  creditsUsed = 0,
  creditsLimit = 30,
  onIncrementCredits,
  onOpenSubscription,
  userDenomination = 'General Christian'
}) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasProcessedInitial = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, 'up' | 'down'>>({});
  
  // Image Upload State
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Initial Welcome Message
  const welcomeMsg: ChatMessage = {
    id: 'welcome',
    role: 'model',
    text: `I am Theo, your partner in faith, ${userName}. What burden are you carrying today that we can bring to God?`,
    skipAnimation: true // Don't animate welcome message on revisit
  };

  useEffect(() => {
    const loadMessages = async () => {
      if (!sessionId) {
        setMessages([welcomeMsg]);
        hasProcessedInitial.current = false;
        return;
      }
      
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (data && data.length > 0) {
        setMessages(data.map((m: any) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          skipAnimation: true // Do not animate history messages
          // Note: In a real app, we'd fetch image URL from storage here if saved
        })));
        hasProcessedInitial.current = true; // Don't re-process initial if loading history
      } else {
        setMessages([welcomeMsg]);
      }
    };
    loadMessages();
  }, [sessionId, userName]);

  useEffect(() => {
    if (initialMessage && !hasProcessedInitial.current) {
      hasProcessedInitial.current = true;
      handleSend(initialMessage);
    }
  }, [initialMessage]);

  useEffect(() => {
    if (textareaRef.current) {
      // Reset height to auto to get correct scrollHeight for shrinkage
      textareaRef.current.style.height = 'auto';
      // Set new height based on content
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  const scrollToBottom = (force = false) => {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  useEffect(() => scrollToBottom(), [messages.length, isLoading, selectedImage]);

  const toggleListening = () => {
    vibrate(HapticPatterns.Medium);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US'; 
    recognition.interimResults = false;
    recognition.onstart = () => { setIsListening(true); vibrate(HapticPatterns.Light); };
    recognition.onend = () => { setIsListening(false); vibrate(HapticPatterns.Light); };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + (prev && !prev.endsWith(' ') ? ' ' : '') + transcript);
      vibrate(HapticPatterns.Light);
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      vibrate(HapticPatterns.Light);
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setSelectedImage(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    vibrate(HapticPatterns.Light);
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopy = async (text: string, id: string) => {
    vibrate(HapticPatterns.Success);
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShare = async (text: string) => {
    vibrate(HapticPatterns.Medium);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AskTheo Response',
          text: text,
        });
      } catch (err) {
        console.log('Share canceled');
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert('Response copied to clipboard!');
    }
  };

  const handleFeedback = (id: string, type: 'up' | 'down') => {
    vibrate(HapticPatterns.Light);
    setFeedback(prev => {
      const current = prev[id];
      if (current === type) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: type };
    });
  };

  const handleAnimationComplete = useCallback((id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, skipAnimation: true } : m));
    scrollToBottom();
  }, []);

  const handleSend = async (overrideText?: string) => {
    const textToSend = overrideText || input;
    if ((!textToSend.trim() && !selectedImage) || isLoading) return;
    
    // RESTRICTION CHECK: Credits
    if (creditsUsed >= creditsLimit) {
      vibrate(HapticPatterns.Heavy);
      if (onOpenSubscription) onOpenSubscription();
      return;
    }
    
    vibrate(HapticPatterns.Heavy);
    setInput('');
    const imageToSend = selectedImage; 
    setSelectedImage(null); 
    if (fileInputRef.current) fileInputRef.current.value = '';

    setIsLoading(true);
    scrollToBottom(true);

    let activeSessionId = sessionId;

    try {
      if (!activeSessionId) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: sessionData } = await supabase
            .from('chat_sessions')
            .insert([{ 
              user_id: user.id, 
              title: textToSend.slice(0, 30) + '...' || 'Image Query'
            }])
            .select()
            .single();
          
          if (sessionData) {
            activeSessionId = sessionData.id;
            if (onSessionCreated) onSessionCreated(sessionData.id);
          }
        }
      }

      const tempUserMsgId = Date.now().toString();
      const userMsg: ChatMessage = { 
        id: tempUserMsgId, 
        role: 'user', 
        text: textToSend,
        image: imageToSend || undefined,
        skipAnimation: true
      };
      setMessages(prev => [...prev, userMsg]);

      if (activeSessionId) {
        await supabase.from('chat_messages').insert({
          session_id: activeSessionId,
          role: 'user',
          text: textToSend + (imageToSend ? ' [Image Sent]' : '') 
        });
      }

      const loadingId = 'loading-' + Date.now();
      setMessages(prev => [...prev, { id: loadingId, role: 'model', text: '', isLoading: true }]);

      // Generate response using Tier-specific logic AND pass messages history
      const responseText = await generateBibleResponse(
        textToSend, 
        currentChapter, 
        userTier as Tier, 
        messages, 
        imageToSend || undefined,
        userDenomination // Pass the selected denomination
      );

      // Increment credits on success
      if (onIncrementCredits) onIncrementCredits();

      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== loadingId);
        return [...filtered, { id: (Date.now() + 1).toString(), role: 'model', text: responseText, skipAnimation: false }];
      });

      if (activeSessionId) {
        await supabase.from('chat_messages').insert({
          session_id: activeSessionId,
          role: 'model',
          text: responseText
        });
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev.filter(m => !m.isLoading), { id: 'err', role: 'model', text: "I'm having trouble connecting. Please try again.", skipAnimation: true }]);
    } finally {
      setIsLoading(false);
      vibrate(HapticPatterns.Success);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const showSendButton = input.trim().length > 0 || selectedImage !== null || isLoading;
  const canUploadImage = userTier !== 'seed';
  const remainingCredits = creditsLimit - creditsUsed;

  return (
    <div className="max-w-2xl mx-auto flex flex-col px-4 pt-6 pb-52 min-h-[50vh]">
      
      <div className="space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`flex flex-col items-end max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              
              {msg.image && (
                <div className={`mb-2 rounded-2xl overflow-hidden border border-gray-100 dark:border-gray-700 max-w-full ${msg.role === 'user' ? 'rounded-br-sm' : 'rounded-bl-sm'}`}>
                  <img src={msg.image} alt="User upload" className="max-w-[200px] max-h-[300px] object-cover" />
                </div>
              )}
              
              {(msg.text || !msg.image) && (
                 <div className={`px-4 py-3 text-[15px] leading-relaxed shadow-sm transition-colors ${msg.role === 'user' ? 'bg-[#7C4DFF] text-white rounded-2xl rounded-br-sm' : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-2xl rounded-bl-sm'}`}>
                   {msg.isLoading ? <LoadingIndicator /> : (
                     msg.role === 'model' && !msg.skipAnimation ? (
                       <TypewriterText text={msg.text} onComplete={() => handleAnimationComplete(msg.id)} />
                     ) : (
                       <span className="whitespace-pre-wrap">{msg.text}</span>
                     )
                   )}
                 </div>
              )}
            </div>
            
            {msg.role === 'model' && !msg.isLoading && (
              <div className="flex items-center gap-3 mt-2 ml-2 animate-in fade-in duration-300">
                <button 
                  onClick={() => handleCopy(msg.text, msg.id)} 
                  className="p-1.5 text-gray-400 hover:text-[#7C4DFF] transition-colors active:scale-95" 
                  title="Copy"
                >
                  {copiedId === msg.id ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>

                <button 
                  onClick={() => handleShare(msg.text)} 
                  className="p-1.5 text-gray-400 hover:text-[#7C4DFF] transition-colors active:scale-95" 
                  title="Share"
                >
                  <Share2 size={16} />
                </button>

                <div className="w-px h-3 bg-gray-200 dark:bg-gray-700 mx-1" />

                <button 
                  onClick={() => handleFeedback(msg.id, 'up')} 
                  className={`p-1.5 transition-colors active:scale-95 ${feedback[msg.id] === 'up' ? 'text-green-500' : 'text-gray-400 hover:text-green-500'}`} 
                  title="Helpful"
                >
                  <ThumbsUp size={16} fill={feedback[msg.id] === 'up' ? "currentColor" : "none"} />
                </button>

                <button 
                  onClick={() => handleFeedback(msg.id, 'down')} 
                  className={`p-1.5 transition-colors active:scale-95 ${feedback[msg.id] === 'down' ? 'text-red-500' : 'text-gray-400 hover:text-red-500'}`} 
                  title="Not Helpful"
                >
                  <ThumbsDown size={16} fill={feedback[msg.id] === 'down' ? "currentColor" : "none"} />
                </button>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="fixed left-0 w-full px-4 z-40 pointer-events-none bottom-24 transition-all duration-200">
        <div className="max-w-2xl mx-auto pointer-events-auto">
          
          {selectedImage && (
            <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl mb-2 p-2 relative shadow-lg animate-in slide-in-from-bottom-2 w-max">
              <img src={selectedImage} alt="Preview" className="h-20 w-auto rounded-lg object-cover" />
              <button 
                onClick={handleRemoveImage}
                className="absolute -top-2 -right-2 bg-gray-900 text-white rounded-full p-1 shadow-md hover:bg-red-500 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className="flex items-end bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-[28px] shadow-xl p-2 gap-2 transition-colors">
            
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImageSelect}
            />
            
            <button 
              onClick={() => {
                if (canUploadImage) {
                  fileInputRef.current?.click();
                } else {
                  vibrate(HapticPatterns.Medium);
                  if (onOpenSubscription) onOpenSubscription();
                }
              }}
              className="p-2.5 rounded-full text-gray-400 hover:text-[#7C4DFF] hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all flex-shrink-0 active:scale-90 relative group"
              title={canUploadImage ? "Add Image" : "See God in Everything. Unlock Vision."}
            >
              <ImageIcon size={20} />
              {!canUploadImage && (
                <div className="absolute top-2 right-2 bg-gray-100 dark:bg-gray-700 rounded-full p-[1px] border border-white dark:border-gray-800 group-hover:bg-[#7C4DFF] group-hover:border-[#7C4DFF]">
                   <Lock size={8} className="text-gray-500 group-hover:text-white" />
                </div>
              )}
            </button>

            <textarea 
              ref={textareaRef} 
              value={input} 
              onChange={(e) => setInput(e.target.value)} 
              onKeyDown={handleKeyDown} 
              onFocus={onInputFocus} 
              onBlur={onInputBlur} 
              placeholder={isListening ? "Listening..." : "Ask a question..."} 
              rows={1} 
              className="flex-1 bg-transparent border-none text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-400 focus:outline-none focus:ring-0 text-sm py-2.5 resize-none max-h-[120px] overflow-y-auto" 
            />
            
            {showSendButton ? (
               <button 
                 onClick={() => handleSend()} 
                 disabled={isLoading} 
                 className="p-2.5 bg-[#7C4DFF] text-white rounded-full hover:bg-[#6b42db] disabled:opacity-50 transition-all shadow-md flex-shrink-0 relative active:scale-90"
               >
                 <Navigation size={18} className={`${isLoading ? 'opacity-0' : 'opacity-100'} -rotate-45 translate-x-[1px]`} fill="currentColor" />
                 {isLoading && <div className="absolute inset-0 flex items-center justify-center"><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /></div>}
               </button>
            ) : (
               <button 
                 onClick={toggleListening} 
                 className={`p-2.5 rounded-full transition-all duration-300 flex-shrink-0 active:scale-90 ${isListening ? 'bg-red-50 dark:bg-red-900/30 text-red-500 animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
               >
                 <Mic size={20} className={isListening ? "scale-110" : ""} />
               </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
