import React, { useState } from 'react';
import { auth, googleProvider } from '../services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup,
  sendPasswordResetEmail
} from 'firebase/auth';

const TrainIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20v1h1l2-2h6l2 2h1v-1l-1.5-1c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm2.5-7H5V7h14v3z"/>
  </svg>
);

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authErrorType, setAuthErrorType] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Helper to extract domain from Firebase error message if it's there
  const getDomainFromError = (err: any) => {
    const match = err.message.match(/https?:\/\/([^/:]+)/);
    return match ? match[1] : window.location.hostname;
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setAuthErrorType(null);
    setIsLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onLoginSuccess();
    } catch (err: any) {
      console.error("Google Sign-in Error:", err);
      setAuthErrorType(err.code);
      if (err.code === 'auth/unauthorized-domain') {
        const domain = getDomainFromError(err);
        setError(`Domain '${domain}' is not authorized.`);
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError("Sign-in window was closed.");
      } else {
        setError(`Google Sign-in failed: ${err.code || 'Unknown error'}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError("Please enter your email address first.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent!");
    } catch (err: any) {
      setError("Could not send reset email. Check if the address is correct.");
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setAuthErrorType(null);
    setMessage(null);
    if (!email || !password) {
      setError('Required fields missing.');
      return;
    }

    setIsLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onLoginSuccess();
    } catch (err: any) {
      let msg = 'Authentication failed.';
      if (err.code === 'auth/wrong-password') msg = 'Incorrect password.';
      else if (err.code === 'auth/user-not-found') msg = 'No user found with this email.';
      else if (err.code === 'auth/email-already-in-use') msg = 'Email already in use.';
      else msg = `Error: ${err.message}`;
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Domain copied! Paste it into Firebase Authorized Domains.');
  };

  return (
    <div className="min-h-screen bg-white relative flex flex-col">
      <nav className="p-8">
        <div className="flex items-center space-x-3 max-w-7xl mx-auto">
          <div className="w-8 h-8 bg-gray-900 rounded-lg flex items-center justify-center">
            <TrainIcon className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-medium text-gray-900">OnTrack</span>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center px-8">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-light text-gray-900 mb-2">{isSignUp ? 'Create account' : 'Welcome back'}</h1>
            <p className="text-gray-500 font-light text-sm">Efficient fleet management starts here</p>
          </div>

          <div className="space-y-6">
            <button 
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 border border-gray-200 rounded-full hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700 disabled:opacity-50"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            {authErrorType === 'auth/unauthorized-domain' && (
              <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 space-y-3 animate-fade-in shadow-sm">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  <span className="font-bold text-sm uppercase tracking-tight">Login Restricted</span>
                </div>
                <p className="text-xs leading-relaxed font-medium">
                  Adding <b>aistudio.google.com</b> is not enough. You must add the <b>actual sandbox domain</b> used by the preview window:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 p-2 bg-white/50 border border-amber-200 rounded-lg text-[10px] font-mono break-all">{window.location.hostname}</code>
                  <button 
                    onClick={() => copyToClipboard(window.location.hostname)}
                    className="p-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                  </button>
                </div>
                <div className="pt-2">
                  <a 
                    href="https://console.firebase.google.com/u/0/project/ontrack-76b07/authentication/settings" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold uppercase underline underline-offset-4 hover:text-amber-700"
                  >
                    Open Firebase Settings →
                  </a>
                </div>
              </div>
            )}

            <div className="flex items-center gap-4 text-gray-300">
              <div className="flex-1 h-px bg-gray-100"></div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">or use email</span>
              <div className="flex-1 h-px bg-gray-100"></div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Email</label>
                <input 
                  type="email" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none transition-all text-sm"
                  placeholder="name@company.com"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Password</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none transition-all text-sm"
                  placeholder="••••••••"
                />
              </div>

              {error && authErrorType !== 'auth/unauthorized-domain' && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg text-xs font-medium border border-red-100 break-words">{error}</div>
              )}
              {message && <div className="p-3 bg-green-50 text-green-600 rounded-lg text-xs font-medium border border-green-100">{message}</div>}

              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full py-4 bg-gray-900 text-white rounded-full font-semibold hover:bg-gray-800 transition-colors disabled:bg-gray-300 shadow-sm"
              >
                {isLoading ? 'Processing...' : (isSignUp ? 'Create Account' : 'Sign In')}
              </button>
            </form>

            <div className="flex flex-col gap-3 text-center">
              <button 
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-xs text-gray-500 hover:text-gray-900"
              >
                {isSignUp ? 'Have an account? Sign in' : "Don't have an account? Sign up"}
              </button>
              {!isSignUp && (
                <button onClick={handleResetPassword} className="text-xs text-gray-400 hover:text-gray-900 underline underline-offset-4">
                  Forgot password?
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-50/50 rounded-full blur-3xl animate-blob"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-50/50 rounded-full blur-3xl animate-blob animation-delay-2000"></div>
      </div>
    </div>
  );
};