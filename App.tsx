
import React, { useState, useEffect, useCallback } from 'react';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { BibleView } from './components/BibleView';
import { ChatView } from './components/ChatView';
import { Onboarding } from './components/Onboarding';
import { Auth } from './components/Auth';
import { DailyVerseModal } from './components/DailyVerseModal';
import { ReadingControls } from './components/ReadingControls';
import { BookSelector } from './components/BookSelector';
import { ChatDisclaimerModal } from './components/ChatDisclaimerModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { MoodModal } from './components/MoodModal'; // Feature 1
import { AppMode, Chapter, ChatSession, UserProfile, Tier } from './types';
import { getChapterCount } from './constants';
import { fetchChapterContent } from './services/bibleService';
import { supabase } from './services/supabaseClient';

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(true);
  const [isLoadingState, setIsLoadingState] = useState(true);

  const [currentBook, setCurrentBook] = useState<string>('Genesis');
  const [currentChapterNum, setCurrentChapterNum] = useState<number>(1);
  const [currentVersion, setCurrentVersion] = useState<string>('KJV');
  
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null);
  const [isChapterLoading, setIsChapterLoading] = useState(true);

  const [targetVerse, setTargetVerse] = useState<number | null>(null);

  const [mode, setMode] = useState<AppMode>(AppMode.READING);
  
  const [theme, setTheme] = useState<'light' | 'dark' | 'sepia'>('light');
  
  const [isChatMenuOpen, setIsChatMenuOpen] = useState(false);
  const [isBookSelectorOpen, setIsBookSelectorOpen] = useState(false);
  
  // Subscription Modal State (Lifted Up)
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  // Mood Modal State
  const [isMoodModalOpen, setIsMoodModalOpen] = useState(false);

  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const [isTyping, setIsTyping] = useState(false);
  const [isScrollingDown, setIsScrollingDown] = useState(false);

  const [showDailyVerse, setShowDailyVerse] = useState(false);
  const [showChatDisclaimer, setShowChatDisclaimer] = useState(false);

  // Initialize Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsAuthenticated(!!session);
      if (session) fetchProfile(session.user.id);
      setIsLoadingState(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setIsAuthenticated(!!session);
      if (session) fetchProfile(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    // 1. Get Authentication Metadata (Fallback if DB fails)
    const { data: { user } } = await supabase.auth.getUser();
    const metaName = user?.user_metadata?.full_name || 'Friend';
    const metaEmail = user?.email || '';

    // 2. Try to get from 'profiles' table
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    
    if (data) {
      // Database read successful
      setUserProfile({
        id: data.id,
        name: data.full_name || metaName, 
        email: data.email || metaEmail,
        avatar: data.avatar_url || '',
        tier: (data.tier as Tier) || 'seed',
        credits_used: data.credits_used || 0,
        credits_limit: data.tier === 'harvest' ? 250 : data.tier === 'roots' ? 125 : 50,
        denomination: data.denomination || 'General Christian'
      });
    } else {
      console.log("Using fallback profile data due to DB error:", error);
      setUserProfile(prev => {
        if (prev) return prev; 
        return {
          id: userId,
          name: metaName,
          email: metaEmail,
          avatar: '',
          tier: 'seed', 
          credits_used: 0,
          credits_limit: 50,
          denomination: 'General Christian'
        };
      });
    }
  };

  const handleUpgradeTier = async (newTier: Tier) => {
    if (!userProfile) return;

    // Simulation: In a real app, this would happen via webhook after payment
    const newLimit = newTier === 'harvest' ? 250 : newTier === 'roots' ? 125 : 50;
    
    // 1. OPTIMISTIC UPDATE
    const updatedProfile = {
        ...userProfile,
        tier: newTier,
        credits_limit: newLimit
    };
    setUserProfile(updatedProfile);

    // 2. Update Supabase
    const { error } = await supabase
        .from('profiles')
        .update({ 
            tier: newTier,
            credits_limit: newLimit 
        })
        .eq('id', userProfile.id);
    
    if (error) {
        console.error("DB Update blocked by RLS, but local state updated for session.", error);
        setUserProfile(updatedProfile);
    }
  };

  const handleIncrementCredits = async () => {
    if (!userProfile) return;
    
    const newUsed = userProfile.credits_used + 1;
    
    // Optimistic Update
    setUserProfile(prev => prev ? ({ ...prev, credits_used: newUsed }) : null);

    // Persist to DB
    await supabase.from('profiles').update({ credits_used: newUsed }).eq('id', userProfile.id);
  };

  const fetchChatHistory = async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) {
      const formatted: ChatSession[] = data.map((item: any) => ({
        id: item.id,
        title: item.title || 'New Conversation',
        date: new Date(item.created_at).toLocaleDateString()
      }));
      setChatHistory(formatted);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchChatHistory();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | 'sepia' | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    let initialTheme: 'light' | 'dark' | 'sepia' = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
    applyTheme(initialTheme);

    const onboardingStatus = localStorage.getItem('hasCompletedOnboarding');
    const savedVersion = localStorage.getItem('bibleVersion');

    if (onboardingStatus === 'false') {
      setHasCompletedOnboarding(false);
    } else {
      setHasCompletedOnboarding(true);
    }

    if (savedVersion) {
      setCurrentVersion(savedVersion);
    }
  }, []);

  useEffect(() => {
    if (mode === AppMode.CHAT) {
      const hasSeen = localStorage.getItem('hasSeenChatDisclaimer');
      if (!hasSeen) {
        setShowChatDisclaimer(true);
      }
    }
  }, [mode]);

  const handleCloseChatDisclaimer = () => {
    localStorage.setItem('hasSeenChatDisclaimer', 'true');
    setShowChatDisclaimer(false);
  };

  const applyTheme = (newTheme: 'light' | 'dark' | 'sepia') => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark', 'sepia');
    root.classList.add(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const handleSetTheme = (newTheme: 'light' | 'dark' | 'sepia') => {
    setTheme(newTheme);
    applyTheme(newTheme);
  };

  useEffect(() => {
    if (!isAuthenticated || !hasCompletedOnboarding || isLoadingState) return;

    const checkAndNotify = () => {
      const today = new Date().toDateString();
      const lastSeenModal = localStorage.getItem('lastDailyVerseDate');
      const storedTime = localStorage.getItem('notificationTime');

      if (lastSeenModal !== today) {
        if (!storedTime || storedTime === 'none') {
           setTimeout(() => setShowDailyVerse(true), 1500);
        } else {
           const [hour, minute] = storedTime.split(':').map(Number);
           const now = new Date();
           const targetTime = new Date();
           targetTime.setHours(hour, minute, 0, 0);
           
           if (now >= targetTime) {
             setTimeout(() => setShowDailyVerse(true), 1500);
           }
        }
      }
    };
    checkAndNotify();
    const interval = setInterval(checkAndNotify, 60000);
    return () => clearInterval(interval);
  }, [isAuthenticated, hasCompletedOnboarding, isLoadingState]);

  const handleCloseDailyVerse = () => {
    setShowDailyVerse(false);
    const today = new Date().toDateString();
    localStorage.setItem('lastDailyVerseDate', today);
  };

  useEffect(() => {
    if ((!hasCompletedOnboarding || !isAuthenticated) && !isLoadingState) return;
    const loadData = async () => {
      setIsChapterLoading(true);
      try {
        const data = await fetchChapterContent(currentBook, currentChapterNum, currentVersion);
        setCurrentChapter(data);
      } catch (e) {
        console.error("Error loading chapter", e);
      } finally {
        setIsChapterLoading(false);
      }
    };
    loadData();
  }, [currentBook, currentChapterNum, currentVersion, hasCompletedOnboarding, isAuthenticated]);

  const handleLogin = () => {
    // Standard login doesn't change onboarding state (defaults to true)
  };

  const handleSignup = (name: string) => {
    setUserProfile({
      id: '',
      name: name,
      email: '', 
      avatar: '',
      tier: 'seed',
      credits_used: 0,
      credits_limit: 50,
      denomination: 'General Christian'
    });
    
    localStorage.setItem('hasCompletedOnboarding', 'false');
    setHasCompletedOnboarding(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setMode(AppMode.READING);
    setCurrentSessionId(null);
  };

  const handleOnboardingComplete = async (
    startMode: AppMode, 
    name: string, 
    notificationTime: string, 
    bibleVersion: string,
    denomination: string
  ) => {
    localStorage.setItem('hasCompletedOnboarding', 'true');
    localStorage.setItem('notificationTime', notificationTime);
    localStorage.setItem('bibleVersion', bibleVersion);
    setHasCompletedOnboarding(true);
    setMode(startMode);
    setCurrentVersion(bibleVersion);

    // Update Profile with new denomination preference
    if (userProfile && session) {
        // Optimistic Update
        const updatedProfile = { ...userProfile, denomination };
        setUserProfile(updatedProfile);

        // Update DB
        // NOTE: User must ensure 'denomination' column exists in 'profiles' table
        const { error } = await supabase
            .from('profiles')
            .update({ denomination })
            .eq('id', session.user.id);
            
        if (error) {
            console.warn("Could not save denomination to DB. Make sure column exists.", error);
        }
    }
  };

  const totalChapters = getChapterCount(currentBook);

  const handleNextChapter = useCallback(() => {
    if (currentChapterNum < totalChapters) {
      setCurrentChapterNum(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentChapterNum, totalChapters]);

  const handlePrevChapter = useCallback(() => {
    if (currentChapterNum > 1) {
      setCurrentChapterNum(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentChapterNum]);

  const handleNavigate = (book: string, chapter: number, verse?: number) => {
    setCurrentBook(book);
    setCurrentChapterNum(chapter);
    if (verse) {
      setTargetVerse(verse);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskQuestion = (question: string) => {
    setPendingQuestion(question);
    setCurrentSessionId(null); 
    setMode(AppMode.CHAT);
  };

  const handleNewChat = () => {
    setCurrentSessionId(null);
    setPendingQuestion(null);
    setMode(AppMode.CHAT);
  };
  
  const handleSelectChat = (id: string) => {
    setCurrentSessionId(id);
    setMode(AppMode.CHAT);
  };

  const handleDeleteChat = async (id: string) => {
    setChatHistory(prev => prev.filter(c => c.id !== id));
    if (currentSessionId === id) {
        handleNewChat();
    }
    await supabase.from('chat_messages').delete().eq('session_id', id);
    const { error } = await supabase.from('chat_sessions').delete().eq('id', id);
    if (error) fetchChatHistory();
  };

  const handleSessionCreated = (newId: string) => {
    setCurrentSessionId(newId);
    fetchChatHistory(); 
  };

  const handleInputFocus = useCallback(() => setIsTyping(true), []);
  const handleInputBlur = useCallback(() => setIsTyping(false), []);
  const handleOpenChatMenu = useCallback(() => setIsChatMenuOpen(true), []);

  const shouldHideNav = mode === AppMode.READING && isScrollingDown;

  const firstName = userProfile?.name ? userProfile.name.split(' ')[0] : 'Friend';

  if (isLoadingState) return null;

  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} onSignup={handleSignup} />;
  }

  if (!hasCompletedOnboarding) {
    return <Onboarding userName={firstName} onComplete={handleOnboardingComplete} />;
  }

  if (!currentChapter) return null;

  return (
    <div className={`min-h-screen font-sans selection:bg-purple-100 selection:text-purple-900 transition-colors duration-300 relative ${theme === 'sepia' ? 'bg-[#fbf0d9] text-[#433422]' : 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100'}`}>
      
      {showDailyVerse && (
        <DailyVerseModal 
          onClose={handleCloseDailyVerse}
          onNavigate={(book, chapter, verse) => {
            handleNavigate(book, chapter, verse);
            setMode(AppMode.READING);
            handleCloseDailyVerse();
          }}
        />
      )}

      {showChatDisclaimer && (
        <ChatDisclaimerModal onClose={handleCloseChatDisclaimer} />
      )}

      {/* Subscription Modal - Lifted to App Level */}
      <SubscriptionModal 
        isOpen={isSubscriptionModalOpen} 
        onClose={() => setIsSubscriptionModalOpen(false)}
        currentTier={userProfile?.tier || 'seed'}
        onUpgrade={handleUpgradeTier} 
      />

      {/* Mood Modal (Emotional Compass) */}
      <MoodModal
        isOpen={isMoodModalOpen}
        onClose={() => setIsMoodModalOpen(false)}
        userName={firstName}
        onNavigate={(book, chapter) => {
           handleNavigate(book, chapter);
           setMode(AppMode.READING);
        }}
        creditsUsed={userProfile?.credits_used || 0}
        creditsLimit={userProfile?.credits_limit || 50}
        onIncrementCredits={handleIncrementCredits}
        onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
      />

      <TopBar 
        version={currentVersion}
        mode={mode}
        chatHistory={chatHistory}
        onVersionSelect={setCurrentVersion}
        onNewChat={handleNewChat}
        theme={theme}
        setTheme={handleSetTheme}
        onSignOut={handleLogout}
        isChatMenuOpen={isChatMenuOpen}
        onToggleChatMenu={setIsChatMenuOpen}
        isHidden={shouldHideNav}
        userProfile={userProfile}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
        onOpenMoodModal={() => setIsMoodModalOpen(true)}
      />

      <main className="animate-in fade-in duration-500">
        {mode === AppMode.READING ? (
          <div className="transition-opacity duration-300">
            <BibleView 
              chapterData={currentChapter} 
              isLoading={isChapterLoading}
              onAskQuestion={handleAskQuestion}
              onPrev={handlePrevChapter}
              onNext={handleNextChapter}
              hasPrev={currentChapterNum > 1}
              hasNext={currentChapterNum < totalChapters}
              targetVerse={targetVerse}
              onScrollDirectionChange={setIsScrollingDown}
              userTier={userProfile?.tier}
              onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
              creditsUsed={userProfile?.credits_used || 0}
              creditsLimit={userProfile?.credits_limit || 50}
              onIncrementCredits={handleIncrementCredits}
            />
          </div>
        ) : (
          <ChatView 
            currentChapter={currentChapter} 
            onNext={handleNextChapter}
            onPrev={handlePrevChapter}
            initialMessage={pendingQuestion}
            sessionId={currentSessionId}
            onOpenMenu={handleOpenChatMenu}
            onInputFocus={handleInputFocus}
            onInputBlur={handleInputBlur}
            onSessionCreated={handleSessionCreated}
            userName={firstName}
            userTier={userProfile?.tier}
            creditsUsed={userProfile?.credits_used || 0}
            creditsLimit={userProfile?.credits_limit || 50}
            onIncrementCredits={handleIncrementCredits}
            onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
            userDenomination={userProfile?.denomination}
          />
        )}
      </main>

      <BookSelector 
        isOpen={isBookSelectorOpen}
        onClose={() => setIsBookSelectorOpen(false)}
        onNavigate={handleNavigate}
        currentBook={currentBook}
        currentChapter={currentChapterNum}
        currentVersion={currentVersion}
        onVersionSelect={setCurrentVersion}
        theme={theme}
      />

      {mode === AppMode.READING && (
        <ReadingControls 
          book={currentBook}
          chapter={currentChapterNum}
          onPrev={handlePrevChapter}
          onNext={handleNextChapter}
          hasPrev={currentChapterNum > 1}
          hasNext={currentChapterNum < totalChapters}
          onOpenSelector={() => setIsBookSelectorOpen(true)}
          isHidden={shouldHideNav}
        />
      )}

      <BottomNav 
        mode={mode} 
        setMode={setMode} 
        isHidden={shouldHideNav}
      />
      
    </div>
  );
};

export default App;
