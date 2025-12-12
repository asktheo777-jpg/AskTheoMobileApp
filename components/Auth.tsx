import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, ArrowRight, ArrowLeft, X, Eye, EyeOff, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { supabase } from '../services/supabaseClient';

interface AuthProps {
  onLogin: () => void;
  onSignup: (name: string) => void;
}

type AuthView = 'landing' | 'login' | 'signup' | 'forgot';

interface AuthInputProps {
  icon: any;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  isPassword?: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
}

const AuthInput: React.FC<AuthInputProps> = ({ 
  icon: Icon, 
  type, 
  value, 
  onChange, 
  placeholder, 
  isPassword = false,
  showPassword = false,
  onTogglePassword
}) => (
  <div className="relative group">
    <div className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#7C4DFF] transition-colors">
      <Icon size={20} />
    </div>
    <input 
      type={isPassword ? (showPassword ? 'text' : 'password') : type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full bg-white dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl py-3.5 pl-12 pr-12 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#7C4DFF]/20 focus:border-[#7C4DFF] transition-all"
      required
    />
    {isPassword && onTogglePassword && (
      <button
        type="button"
        onClick={onTogglePassword}
        className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
      >
        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    )}
  </div>
);

export const Auth: React.FC<AuthProps> = ({ onLogin, onSignup }) => {
  const [view, setView] = useState<AuthView>('landing');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    vibrate(HapticPatterns.Medium);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      setErrorMsg(error.message);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    vibrate(HapticPatterns.Medium);

    if (!email || !password) {
        setErrorMsg("Please enter both email and password.");
        return;
    }
    
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes("Email not confirmed")) {
            throw new Error("Please verify your email address. Check your inbox for the confirmation link.");
        } else if (error.message.includes("Invalid login credentials")) {
            throw new Error("Incorrect email or password. If you haven't signed up, please create an account.");
        } else {
            throw error;
        }
      }

      vibrate(HapticPatterns.Success);
      onLogin(); 
    } catch (error: any) {
      setErrorMsg(error.message || "Failed to login");
      vibrate(HapticPatterns.Heavy);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    vibrate(HapticPatterns.Medium);
    
    if (!email || !password || !name) {
        setErrorMsg("Please fill in all fields.");
        return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match");
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name }
        }
      });

      if (error) throw error;

      if (data.user) {
        if (!data.session) {
            setSuccessMsg(`Account created! We've sent a confirmation link to ${email}. Please verify to log in.`);
            setTimeout(() => {
                switchView('login');
                setSuccessMsg(`Account created! Please verify your email (${email}) to log in.`);
            }, 3000);
        } else {
            const { error: profileError } = await supabase
            .from('profiles')
            .insert([
                { 
                id: data.user.id, 
                email: email.trim(), 
                full_name: name 
                }
            ]);
            
            if (profileError) {
                console.error("Profile creation error:", profileError);
            }

            vibrate(HapticPatterns.Success);
            onSignup(name);
        }
      }
    } catch (error: any) {
      setErrorMsg(error.message || "Failed to sign up");
      vibrate(HapticPatterns.Heavy);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    vibrate(HapticPatterns.Medium);
    if (!email) {
        setErrorMsg("Please enter your email address.");
        return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) throw error;

      vibrate(HapticPatterns.Success);
      setResetSent(true);
      setSuccessMsg(`Password reset instructions sent to ${email}`);
    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const switchView = (newView: AuthView) => {
    vibrate(HapticPatterns.Light);
    setView(newView);
    setResetSent(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (newView === 'login') {
      setName('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-6 font-sans transition-colors duration-300 relative">
      
      {/* Brand Logo Area */}
      <div className="mb-8 text-center animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="w-16 h-16 bg-[#7C4DFF] rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200 dark:shadow-none mx-auto mb-4">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 3H14C15.6569 3 17 4.34315 17 6V18C17 19.6569 15.6569 21 14 21H5V3Z" fill="white"/>
            <path d="M19 8H13C11.8954 8 11 8.89543 11 10V14C11 15.1046 11.8954 16 13 16H18L21 19V10C21 8.89543 20.1046 8 19 8Z" fill="white" stroke="#7C4DFF" strokeWidth="2"/>
          </svg>
        </div>
        <h1 className="text-3xl font-serif font-bold text-gray-900 dark:text-white tracking-tight">AskTheo</h1>
      </div>

      <div className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors duration-300 relative">
        
        {/* Alerts Area */}
        {errorMsg && (
            <div className="bg-red-50 dark:bg-red-900/20 px-6 py-3 border-b border-red-100 dark:border-red-900/30 flex items-start gap-3 animate-in slide-in-from-top duration-300">
                <AlertCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-red-600 dark:text-red-300 font-medium">{errorMsg}</span>
            </div>
        )}
        {successMsg && (
            <div className="bg-green-50 dark:bg-green-900/20 px-6 py-3 border-b border-green-100 dark:border-green-900/30 flex items-start gap-3 animate-in slide-in-from-top duration-300">
                <CheckCircle size={18} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-green-600 dark:text-green-300 font-medium">{successMsg}</span>
            </div>
        )}

        {/* LANDING VIEW */}
        {view === 'landing' && (
          <div className="p-8 space-y-6 animate-in slide-in-from-right duration-300">
            <div className="text-center space-y-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Welcome</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Sign in to start your spiritual journey</p>
            </div>

            <div className="space-y-3">
              <button 
                onClick={handleGoogleLogin}
                className="w-full bg-white dark:bg-gray-700 text-gray-700 dark:text-white border border-gray-200 dark:border-gray-600 py-3.5 rounded-xl font-bold shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-all flex items-center justify-center gap-3"
              >
                 <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>
              
              <button 
                onClick={() => switchView('login')}
                className="w-full bg-[#7C4DFF] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none hover:bg-[#6b42db] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Mail size={20} />
                Continue with Email
              </button>
            </div>

             <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-gray-100 dark:border-gray-700"></div>
                <span className="flex-shrink-0 mx-4 text-xs font-medium text-gray-400 uppercase tracking-widest">or</span>
                <div className="flex-grow border-t border-gray-100 dark:border-gray-700"></div>
             </div>

             <div className="text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Don't have an account?{' '}
                <button 
                  type="button"
                  onClick={() => switchView('signup')}
                  className="font-bold text-[#7C4DFF] hover:underline"
                >
                  Sign Up
                </button>
              </p>
            </div>
          </div>
        )}

        {/* LOGIN VIEW */}
        {view === 'login' && (
          <form onSubmit={handleLogin} className="p-8 space-y-6 animate-in slide-in-from-right duration-300">
            <div className="flex items-center gap-2 mb-2">
                <button 
                    type="button" 
                    onClick={() => switchView('landing')}
                    className="p-1 -ml-2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors rounded-full"
                >
                    <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Log In</h2>
            </div>
            
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl flex items-start gap-2 mb-2">
              <Info size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-blue-600 dark:text-blue-300">
                New here? You must <strong>Create an Account</strong> first before logging in.
              </p>
            </div>
            
            <div className="space-y-4">
              <AuthInput 
                icon={Mail} 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="Email Address" 
              />
              <AuthInput 
                icon={Lock} 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Password"
                isPassword 
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword(!showPassword)}
              />
            </div>

            <div className="flex justify-end">
              <button 
                type="button"
                onClick={() => switchView('forgot')}
                className="text-sm font-semibold text-[#7C4DFF] hover:text-[#6b42db] transition-colors"
              >
                Forgot Password?
              </button>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-[#7C4DFF] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none hover:bg-[#6b42db] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Log In <ArrowRight size={20} />
                </>
              )}
            </button>
            
            <div className="text-center pt-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Don't have an account?{' '}
                <button 
                  type="button"
                  onClick={() => switchView('signup')}
                  className="font-bold text-[#7C4DFF] hover:underline"
                >
                  Sign Up
                </button>
              </p>
            </div>
          </form>
        )}

        {/* SIGNUP VIEW */}
        {view === 'signup' && (
          <form onSubmit={handleSignup} className="p-8 space-y-5 animate-in slide-in-from-right duration-300">
             <div className="flex items-center gap-2 mb-4">
                <button 
                    type="button" 
                    onClick={() => switchView('landing')}
                    className="p-1 -ml-2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors rounded-full"
                >
                    <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Create Account</h2>
             </div>

            <div className="space-y-4">
              <AuthInput 
                icon={User} 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder="Full Name" 
              />
              <AuthInput 
                icon={Mail} 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="Email Address" 
              />
              <AuthInput 
                icon={Lock} 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Create Password"
                isPassword 
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword(!showPassword)}
              />
              <AuthInput 
                icon={Lock} 
                type="password" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)} 
                placeholder="Confirm Password"
                isPassword 
                showPassword={showConfirmPassword}
                onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
              />
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-[#7C4DFF] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none hover:bg-[#6b42db] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Create Account <ArrowRight size={20} />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Already have an account?{' '}
                <button 
                  type="button"
                  onClick={() => switchView('login')}
                  className="font-bold text-[#7C4DFF] hover:underline"
                >
                  Log In
                </button>
              </p>
            </div>
          </form>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {view === 'forgot' && (
          <div className="p-8 animate-in slide-in-from-right duration-300">
            {resetSent ? (
              <div className="text-center space-y-6">
                <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-[bounce_1s_infinite]">
                  <CheckCircle size={40} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Check your mail</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    We have sent password recovery instructions to <strong>{email}</strong>.
                  </p>
                </div>
                <button 
                  onClick={() => switchView('login')}
                  className="w-full bg-[#7C4DFF] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none hover:bg-[#6b42db] transition-all"
                >
                  Back to Login
                </button>
                <button 
                  onClick={() => setResetSent(false)}
                  className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  Did not receive the email? Try again
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-6">
                <div className="flex items-center gap-2 mb-2">
                    <button 
                        type="button" 
                        onClick={() => switchView('login')}
                        className="p-1 -ml-2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Reset Password</h2>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 -mt-4 mb-2">Enter your email to receive instructions</p>

                <AuthInput 
                  icon={Mail} 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder="Email Address" 
                />

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full bg-[#7C4DFF] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none hover:bg-[#6b42db] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "Send Instructions"
                  )}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      <div className="mt-8 text-xs text-gray-400 text-center">
        By continuing, you agree to AskTheo's<br/>
        <a href="/terms.html" target="_blank" className="underline hover:text-gray-600 dark:hover:text-gray-200">Terms of Service</a>
        {' and '}
        <a href="/privacy.html" target="_blank" className="underline hover:text-gray-600 dark:hover:text-gray-200">Privacy Policy</a>.
      </div>
    </div>
  );
};