'use client';

// EchoEnglish - Error Boundary with Recovery

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from './Button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.error('ErrorBoundary caught an error:', error);
      console.error('Component stack:', errorInfo.componentStack);
    }
    
    this.setState({ errorInfo });
    
    // Save error to localStorage for potential debugging
    try {
      const errorLog = {
        timestamp: new Date().toISOString(),
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      };
      const existingLogs = JSON.parse(localStorage.getItem('echoEnglish_error_log') || '[]');
      existingLogs.push(errorLog);
      // Keep only last 10 errors
      localStorage.setItem('echoEnglish_error_log', JSON.stringify(existingLogs.slice(-10)));
    } catch {
      // Ignore storage errors
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    this.props.onReset?.();
  };

  handleGoHome = () => {
    // Clear session and go to setup
    try {
      localStorage.removeItem('echoEnglish_state');
    } catch {
      // Ignore
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <motion.div
          className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 to-slate-900"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-[20px] p-8 max-w-sm text-center backdrop-blur-xl">
            <motion.div
              className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.1 }}
            >
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </motion.div>
            
            <motion.h3
              className="text-xl font-bold text-white mb-2 font-fa"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              خطایی رخ داد
            </motion.h3>
            
            <motion.p
              className="text-sm text-white/60 mb-6 font-fa"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              متأسفانه مشکلی پیش آمد. می‌توانید دوباره تلاش کنید یا به صفحه اصلی برگردید.
            </motion.p>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <motion.div
                className="mb-4 p-3 bg-red-500/10 rounded-lg text-left overflow-auto max-h-32"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                <p className="text-xs text-red-300 font-mono">
                  {this.state.error.message}
                </p>
              </motion.div>
            )}

            <motion.div
              className="flex flex-col gap-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Button
                variant="primary"
                onClick={this.handleRetry}
                icon={<RefreshCw className="w-4 h-4" />}
                className="w-full"
              >
                تلاش مجدد
              </Button>
              
              <Button
                variant="ghost"
                onClick={this.handleGoHome}
                icon={<Home className="w-4 h-4" />}
                className="w-full"
              >
                صفحه اصلی
              </Button>
            </motion.div>
          </div>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

// Hook for functional components to trigger error boundary
export function useErrorHandler() {
  return (error: Error) => {
    // This will be caught by the nearest error boundary
    throw error;
  };
}
