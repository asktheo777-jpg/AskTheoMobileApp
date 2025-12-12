
import React, { useState, useRef, useEffect } from 'react';
import { Globe, ArrowLeft, Check, Menu, Plus, User, X, Settings, CreditCard, HelpCircle, LogOut, Mail, Bell, Moon, Shield, AlertCircle, Lock, MessageSquarePlus, Sparkles, Sun, Book, ChevronRight, Camera, Key, Sprout, Leaf, Wheat, Heart, MoreHorizontal, Trash2 } from 'lucide-react';
import { BIBLE_VERSIONS } from '../constants';
import { AppMode, ChatSession, UserProfile, Tier } from '../types';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { supabase } from '../services/supabaseClient';

interface TopBarProps {
  version: string;
  mode: AppMode;
  chatHistory?: ChatSession[];
  onVersionSelect: (version: string) => void;
  onNewChat?: () => void;
  theme: 'light' | 'dark' | 'sepia';
  setTheme: (theme: 'light' | 'dark' | 'sepia') => void;
  onSignOut?: () => void;
  isChatMenuOpen?: boolean;
  onToggleChatMenu?: (isOpen: boolean) => void;
  isHidden?: boolean;
  userProfile?: UserProfile | null;
  onSelectChat?: (id: string) => void;
  onDeleteChat?: (id: string) => void;
  onOpenSubscription?: () => void;
  onOpenMoodModal?: () => void;
}

type ProfileView = 'main' | 'account' | 'subscription' | 'preferences' | 'help' | 'change-password';

export const TopBar: React.FC<TopBarProps> = ({ 
  version, 
  mode,
  chatHistory = [],
  onVersionSelect,
  onNewChat,
  theme,
  setTheme,
  onSignOut,
  isChatMenuOpen = false,
  onToggleChatMenu,
  isHidden,
  userProfile,
  onSelectChat,
  onDeleteChat,
  onOpenSubscription,
  onOpenMoodModal
}) => {
  const [isVersionDropdownOpen, setIsVersionDropdownOpen] = useState(false);
  const versionDropdownRef = useRef<HTMLDivElement>(null);
  
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileView, setProfileView] = useState<ProfileView>('main');

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const [localUser, setLocalUser] = useState<UserProfile>({ 
    id: '', 
    name: 'User', 
    email: '', 
    avatar: '', 
    tier: 'seed', 
    credits_used: 0, 
    credits_limit: 50 
  });

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [passwordMessage, setPasswordMessage] = useState('');

  useEffect(() => {
    if (userProfile) {
      setLocalUser(userProfile);
    } else {
      const savedName = localStorage.getItem('userName');
      const savedAvatar = localStorage.getItem('userAvatar');
      setLocalUser({
        id: '',
        name: savedName || 'User',
        email: '',
        avatar: savedAvatar || '',
        tier: 'seed',
        credits_used: 0,
        credits_limit: 50
      });
    }
  }, [userProfile]);

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (versionDropdownRef.current && !versionDropdownRef.current.contains(event.target as Node)) {
        setIsVersionDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentVersionName = BIBLE_VERSIONS.find(v => v.id === version)?.id || version;

  const handleSignOut = () => {
    vibrate(HapticPatterns.Heavy);
    setIsProfileOpen(false);
    if (onSignOut) onSignOut();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus('loading');
    setPasswordMessage('');
    vibrate(HapticPatterns.Medium);

    if (newPassword !== confirmNewPassword) {
      setPasswordStatus('error');
      setPasswordMessage("New passwords do not match.");
      vibrate(HapticPatterns.Heavy);
      return;
    }

    if (newPassword.length < 6) {
      setPasswordStatus('error');
      setPasswordMessage("Password must be at least 6 characters.");
      vibrate(HapticPatterns.Heavy);
      return;
    }

    try {
      // Get the real email from the session to ensure accuracy
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user || !user.email) {
        throw new Error("Could not identify user. Please sign in again.");
      }

      // 1. Verify Current Password (by attempting re-auth)
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword
      });

      if (signInError) {
        throw new Error("Incorrect current password.");
      }

      // 2. Update to New Password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (updateError) throw updateError;

      setPasswordStatus('success');
      setPasswordMessage("Password updated successfully!");
      vibrate(HapticPatterns.Success);
      
      // Clear fields
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      
    } catch (error: any) {
      setPasswordStatus('error');
      setPasswordMessage(error.message || "Failed to update password.");
      vibrate(HapticPatterns.Heavy);
    }
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Simple local preview logic
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setLocalUser(prev => ({ ...prev, avatar: base64String }));
        localStorage.setItem('userAvatar', base64String); // Fallback persistence
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendFeedback = () => {
    const subject = encodeURIComponent("Feedback for AskTheo");
    const body = encodeURIComponent("Hi Theo team,\n\nI'd like to share some feedback:\n\n");
    window.location.href = `mailto:asktheo777@gmail.com?subject=${subject}&body=${body}`;
  };

  const getTierIcon = (tier: Tier) => {
    switch (tier) {
        case 'harvest': return <Wheat size={14} className="text-[#7C4DFF] dark:text-purple-300" />;
        case 'roots': return <Leaf size={14} className="text-green-600 dark:text-green-400" />;
        default: return <Sprout size={14} className="text-gray-500 dark:text-gray-400" />;
    }
  };

  const getTierLabel = (tier: Tier) => {
      return tier.charAt(0).toUpperCase() + tier.slice(1);
  };

  const getTierColor = (tier: Tier) => {
      switch (tier) {
          case 'harvest': return 'bg-purple-50 dark:bg-purple-900/30 text-[#7C4DFF] dark:text-purple-300 border-purple-100 dark:border-purple-800';
          case 'roots': return 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-100 dark:border-green-800';
          default: return 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700';
      }
  };

  const renderProfileContent = () => {
    switch (profileView) {
      case 'change-password':
        return (
          <div className="animate-in slide-in-from-right duration-300">
             <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
               <div className="flex items-center gap-3 mb-6 text-[#7C4DFF]">
                 <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <Key size={24} />
                 </div>
                 <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Change Password</h3>
               </div>

               {passwordStatus === 'error' && (
                 <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 rounded-xl text-sm font-medium flex items-center gap-2">
                   <AlertCircle size={16} /> {passwordMessage}
                 </div>
               )}

               {passwordStatus === 'success' && (
                 <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-300 rounded-xl text-sm font-medium flex items-center gap-2">
                   <Check size={16} /> {passwordMessage}
                 </div>
               )}

               <form onSubmit={handleChangePassword} className="space-y-4">
                 <div>
                   <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Current Password</label>
                   <input 
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#7C4DFF] focus:outline-none"
                      placeholder="Enter current password"
                      required
                   />
                 </div>
                 <hr className="border-gray-100 dark:border-gray-700 my-2" />
                 <div>
                   <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">New Password</label>
                   <input 
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#7C4DFF] focus:outline-none"
                      placeholder="Enter new password"
                      required
                   />
                 </div>
                 <div>
                   <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Confirm New Password</label>
                   <input 
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#7C4DFF] focus:outline-none"
                      placeholder="Re-enter new password"
                      required
                   />
                 </div>

                 <button 
                  type="submit" 
                  disabled={passwordStatus === 'loading'}
                  className="w-full bg-[#7C4DFF] hover:bg-[#6b42db] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-purple-200 dark:shadow-none flex items-center justify-center gap-2 disabled:opacity-70 mt-4"
                 >
                   {passwordStatus === 'loading' ? 'Updating...' : 'Update Password'}
                 </button>
               </form>
             </div>
          </div>
        );
      case 'account':
        return (
          <div className="animate-in slide-in-from-right duration-300">
             <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
               <div className="flex flex-col items-center mb-8">
                   <div className="relative group cursor-pointer">
                     <div className="w-24 h-24 bg-purple-100 dark:bg-gray-700 text-[#7C4DFF] rounded-full flex items-center justify-center text-3xl font-bold shadow-inner overflow-hidden border-4 border-white dark:border-gray-800 ring-2 ring-gray-100 dark:ring-gray-700">
                       {localUser.avatar ? (
                         <img src={localUser.avatar} alt="Profile" className="w-full h-full object-cover" />
                       ) : (
                         <span>{localUser.name.charAt(0)}</span>
                       )}
                     </div>
                     <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-[#7C4DFF] text-white p-2 rounded-full shadow-md hover:bg-[#6b42db] transition-colors cursor-pointer active:scale-95">
                       <Camera size={14} />
                     </label>
                     <input 
                       id="avatar-upload" 
                       type="file" 
                       accept="image/*" 
                       className="hidden" 
                       onChange={handleAvatarChange}
                     />
                   </div>
                   <p className="mt-2 text-xs text-gray-400">Tap icon to change photo</p>
               </div>
               <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Personal Information</h3>
               <div className="space-y-4">
                 <div>
                   <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Full Name</label>
                   <div className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white">
                      {localUser.name}
                   </div>
                 </div>
                 <div>
                   <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Email Address</label>
                   <div className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-white">
                      {localUser.email || 'No email connected'}
                   </div>
                 </div>
               </div>
             </div>
          </div>
        );
      case 'help':
        return (
            <div className="animate-in slide-in-from-right duration-300">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Contact Support</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Have a question, prayer request, or found a bug? We'd love to hear from you.
                    </p>
                    <button 
                        onClick={handleSendFeedback}
                        className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                        <Mail size={18} /> Send Feedback
                    </button>
                </div>
            </div>
        );
      case 'main':
      default:
        return (
          <>
             <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center mb-6 transition-colors">
                <div className="w-24 h-24 bg-purple-100 dark:bg-gray-700 text-[#7C4DFF] rounded-full flex items-center justify-center mb-4 text-3xl font-bold shadow-inner overflow-hidden">
                  {localUser.avatar ? (
                    <img src={localUser.avatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span>{localUser.name.charAt(0)}</span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{localUser.name}</h3>
                <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 text-sm mb-4">
                  <Mail size={14} />
                  <span>{localUser.email}</span>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border flex items-center gap-2 ${getTierColor(localUser.tier)}`}>
                  {getTierIcon(localUser.tier)}
                  {getTierLabel(localUser.tier)} Plan
                </div>
             </div>

             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden mb-6 transition-colors">
                <button onClick={() => setProfileView('account')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-50 dark:border-gray-700"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-500 flex items-center justify-center"><User size={16} /></div><span className="text-sm font-medium text-gray-700 dark:text-gray-200">Account Details</span></div><ChevronRight size={18} className="text-gray-300" /></button>
                <button onClick={() => setProfileView('change-password')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-50 dark:border-gray-700"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-900/30 text-red-500 flex items-center justify-center"><Lock size={16} /></div><span className="text-sm font-medium text-gray-700 dark:text-gray-200">Change Password</span></div><ChevronRight size={18} className="text-gray-300" /></button>
                <button onClick={() => { if (onOpenSubscription) onOpenSubscription(); }} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-50 dark:border-gray-700"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-green-50 dark:bg-green-900/30 text-green-500 flex items-center justify-center"><CreditCard size={16} /></div><span className="text-sm font-medium text-gray-700 dark:text-gray-200">Support the Mission</span></div><ChevronRight size={18} className="text-gray-300" /></button>
                <button onClick={() => setProfileView('help')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-orange-50 dark:bg-orange-900/30 text-orange-500 flex items-center justify-center"><HelpCircle size={16} /></div><span className="text-sm font-medium text-gray-700 dark:text-gray-200">Help & Support</span></div><ChevronRight size={18} className="text-gray-300" /></button>
             </div>
             
             <button onClick={handleSignOut} className="w-full bg-white dark:bg-gray-800 border border-red-100 dark:border-red-900/30 text-red-500 font-semibold p-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shadow-sm active:scale-95">
                <LogOut size={18} /> Sign Out
             </button>
          </>
        );
    }
  };

  return (
    <>
      <div className={`sticky top-0 z-40 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 px-4 py-3 shadow-sm transition-all duration-300 relative ${theme === 'sepia' ? 'bg-[#fbf0d9]/90 border-[#e6dec5]' : 'bg-white/80 dark:bg-gray-900/80'} ${isHidden ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'}`}>
        <div className="max-w-2xl mx-auto flex items-center justify-between relative h-10">
          <div className="flex justify-start">
            {mode === AppMode.CHAT && (
               <div className="flex justify-start">
                  <button onClick={() => { vibrate(HapticPatterns.Light); if (onToggleChatMenu) onToggleChatMenu(true); }} className="p-2.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors active:scale-95">
                   <Menu size={22} />
                 </button>
               </div>
            )}
            {mode === AppMode.READING && (
              <div className="flex items-center gap-2">
                 <div className="w-8 h-8 bg-[#7C4DFF] rounded-lg flex items-center justify-center shadow-sm">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 3H14C15.6569 3 17 4.34315 17 6V18C17 19.6569 15.6569 21 14 21H5V3Z" fill="white"/><path d="M19 8H13C11.8954 8 11 8.89543 11 10V14C11 15.1046 11.8954 16 13 16H18L21 19V10C21 8.89543 20.1046 8 19 8Z" fill="white" stroke="#7C4DFF" strokeWidth="2"/></svg>
                 </div>
                 <span className={`font-serif font-bold text-lg tracking-tight ${theme === 'sepia' ? 'text-[#433422]' : 'text-gray-900 dark:text-white'}`}>AskTheo</span>
              </div>
            )}
          </div>

          <div className="flex-1 flex justify-end gap-2">
            
            {/* Feature 1: Emotional Compass Heart Icon */}
            {mode === AppMode.READING && (
                <button 
                  onClick={() => { vibrate(HapticPatterns.Medium); if(onOpenMoodModal) onOpenMoodModal(); }} 
                  className={`p-2 rounded-full transition-colors active:scale-95 border ${theme === 'sepia' ? 'bg-[#f3eac8] border-[#e6dec5] text-[#8a7a66] hover:text-[#433422]' : 'hover:bg-gray-50 dark:hover:bg-gray-800 border-gray-100 dark:border-gray-800 text-gray-400 dark:text-gray-300 hover:text-red-500 dark:hover:text-red-400'}`}
                >
                  <Heart size={20} />
                </button>
            )}

            {mode === AppMode.CHAT ? (
               <div className="flex items-center gap-2">
                 <button onClick={() => { if (onOpenSubscription) onOpenSubscription(); }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors border shadow-sm shadow-purple-500/10 active:scale-95 ${getTierColor(localUser.tier)}`}>
                     {localUser.tier === 'seed' && <Sparkles size={14} />}
                     {localUser.tier === 'roots' && <Leaf size={14} />}
                     {localUser.tier === 'harvest' && <Wheat size={14} />}
                     <span>{getTierLabel(localUser.tier)}</span>
                  </button>
               </div>
            ) : (
              <div className="relative" ref={versionDropdownRef}>
                <button onClick={() => { vibrate(HapticPatterns.Soft); setIsVersionDropdownOpen(!isVersionDropdownOpen); }} className={`flex items-center gap-2 px-3 py-2 rounded-full transition-colors border shadow-sm active:scale-95 ${theme === 'sepia' ? 'bg-[#f3eac8] border-[#e6dec5] hover:bg-[#ebe1b8]' : 'hover:bg-gray-50 dark:hover:bg-gray-800 border-gray-100 dark:border-gray-800'}`}>
                  <Globe size={16} className="text-gray-400" />
                  <span className={`text-xs font-bold tracking-wide ${theme === 'sepia' ? 'text-[#433422]' : 'text-gray-600 dark:text-gray-300'}`}>{currentVersionName}</span>
                </button>
                {isVersionDropdownOpen && (
                  <div className="absolute top-12 right-0 w-64 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                    {BIBLE_VERSIONS.map((v) => (
                      <button key={v.id} onClick={() => { vibrate(HapticPatterns.Light); onVersionSelect(v.id); setIsVersionDropdownOpen(false); }} className="w-full text-left px-4 py-3 hover:bg-purple-50 dark:hover:bg-gray-800 flex items-center justify-between group transition-colors active:scale-95">
                        <div className="flex flex-col"><span className={`text-sm font-semibold ${version === v.id ? 'text-[#7C4DFF]' : 'text-gray-700 dark:text-gray-300'}`}>{v.id}</span><span className="text-xs text-gray-400 group-hover:text-purple-400">{v.name}</span></div>{version === v.id && <Check size={16} className="text-[#7C4DFF]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {isChatMenuOpen && (
        <div className="fixed inset-0 z-[100] flex">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => { if (onToggleChatMenu) onToggleChatMenu(false); }} />
          <div className="relative w-72 bg-white dark:bg-gray-900 h-full shadow-2xl animate-in slide-in-from-left duration-300 flex flex-col">
             <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
               <div className="flex items-center gap-3"><span className="font-serif font-bold text-xl tracking-tight text-gray-900 dark:text-white">AskTheo</span></div>
               <button onClick={() => { vibrate(HapticPatterns.Light); if (onToggleChatMenu) onToggleChatMenu(false); }} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
             </div>

             <div className="p-4 pb-2">
               <button onClick={() => { vibrate(HapticPatterns.Medium); if (onNewChat) onNewChat(); if (onToggleChatMenu) onToggleChatMenu(false); }} className="w-full flex items-center gap-3 bg-[#7C4DFF] text-white px-4 py-3 rounded-xl hover:bg-[#6b42db] transition-colors shadow-md">
                 <Plus size={20} /><span className="font-semibold text-sm">New Chat</span>
               </button>
             </div>

             <div className="flex-1 overflow-y-auto p-2 no-scrollbar">
                <div className="px-2 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider">Recent</div>
                <div className="space-y-1">
                  {chatHistory.map((session) => (
                    <div key={session.id} className="relative group mb-1">
                        <button 
                          className="w-full text-left p-3 pr-8 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex items-center justify-between active:scale-95 group-hover:bg-gray-50 dark:group-hover:bg-gray-800" 
                          onClick={() => { 
                            vibrate(HapticPatterns.Light); 
                            if (onToggleChatMenu) onToggleChatMenu(false); 
                            if (onSelectChat) onSelectChat(session.id);
                          }}
                        >
                          <span className="text-sm text-gray-700 dark:text-gray-300 font-medium truncate w-full">{session.title}</span>
                        </button>
                        
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                vibrate(HapticPatterns.Light);
                                setActiveMenuId(activeMenuId === session.id ? null : session.id);
                            }}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-md transition-all ${activeMenuId === session.id ? 'opacity-100 bg-gray-100 dark:bg-gray-700' : 'opacity-0 group-hover:opacity-100'}`}
                        >
                            <MoreHorizontal size={16} />
                        </button>

                        {activeMenuId === session.id && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                                <div className="absolute right-0 top-full mt-1 w-32 bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-100 dark:border-gray-800 z-20 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                    <div className="px-3 py-2 border-b border-gray-50 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
                                        <p className="text-[10px] text-gray-400 font-medium">{session.date}</p>
                                    </div>
                                    <button 
                                        className="w-full text-left px-3 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            vibrate(HapticPatterns.Medium);
                                            if(confirm("Delete this chat?")) {
                                                if (onDeleteChat) onDeleteChat(session.id);
                                                setActiveMenuId(null);
                                            }
                                        }}
                                    >
                                        <Trash2 size={14} /> Delete
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                  ))}
                </div>
             </div>

             <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
               <button onClick={() => { vibrate(HapticPatterns.Medium); if (onToggleChatMenu) onToggleChatMenu(false); setIsProfileOpen(true); setProfileView('main'); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors active:scale-95">
                 <div className="w-9 h-9 bg-purple-100 dark:bg-gray-700 text-[#7C4DFF] rounded-full flex items-center justify-center font-bold text-sm overflow-hidden">
                   {localUser.avatar ? <img src={localUser.avatar} alt="P" className="w-full h-full object-cover" /> : <span>{localUser.name.charAt(0)}</span>}
                 </div>
                 <div className="flex flex-col items-start overflow-hidden">
                   <span className="text-sm font-bold text-gray-900 dark:text-white truncate w-full text-left">{localUser.name}</span>
                   <span className="text-xs text-gray-500 dark:text-gray-400">{getTierLabel(localUser.tier)} Plan • {(localUser.credits_limit || 0) - (localUser.credits_used || 0)} Wisdom Seeds</span>
                 </div>
               </button>
             </div>
          </div>
        </div>
      )}

      {isProfileOpen && (
        <div className="fixed inset-0 bg-white dark:bg-gray-900 z-[110] animate-in slide-in-from-right duration-300 flex flex-col">
          <div className="px-4 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-4 bg-white dark:bg-gray-900 shadow-sm sticky top-0 z-10 transition-colors">
            <button onClick={() => { vibrate(HapticPatterns.Light); if (profileView === 'main') setIsProfileOpen(false); else setProfileView('main'); }} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors active:scale-95">
              <ArrowLeft size={24} className="text-gray-600 dark:text-gray-300" />
            </button>
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                {profileView === 'main' && 'My Profile'}
                {profileView === 'account' && 'Account Details'}
                {profileView === 'change-password' && 'Password'}
                {profileView === 'help' && 'Support'}
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto bg-gray-50/50 dark:bg-gray-900 p-4 transition-colors">
             {renderProfileContent()}
          </div>
        </div>
      )}
    </>
  );
};
