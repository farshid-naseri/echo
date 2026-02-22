'use client';

// EchoEnglish - Audio Player Hook

import { useState, useRef, useEffect, useCallback } from 'react';

interface UseAudioPlayerReturn {
  play: (blob: Blob) => Promise<void>;
  playFromUrl: (url: string) => Promise<void>;
  pause: () => void;
  stop: () => void;
  resume: () => void;
  isPlaying: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  seek: (time: number) => void;
  setPlaybackRate: (rate: number) => void;
  playbackRate: number;
  error: string | null;
}

export function useAudioPlayer(): UseAudioPlayerReturn {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  // Update time during playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    const handlePause = () => {
      if (!audio.ended) {
        setIsPaused(true);
      }
    };

    const handleError = () => {
      setError('Failed to load audio');
      setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  // Play from blob
  const play = useCallback(async (blob: Blob) => {
    try {
      setError(null);
      
      // Clean up previous audio
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      // Create new audio
      const objectUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objectUrl;
      
      const audio = new Audio(objectUrl);
      audio.playbackRate = playbackRate;
      audioRef.current = audio;
      
      await audio.play();
    } catch (err) {
      setError('Failed to play audio');
      console.error('Audio play error:', err);
    }
  }, [playbackRate]);

  // Play from URL
  const playFromUrl = useCallback(async (url: string) => {
    try {
      setError(null);
      
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      const audio = new Audio(url);
      audio.playbackRate = playbackRate;
      audioRef.current = audio;
      
      await audio.play();
    } catch (err) {
      setError('Failed to play audio');
      console.error('Audio play error:', err);
    }
  }, [playbackRate]);

  // Pause
  const pause = useCallback(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
    }
  }, [isPlaying]);

  // Stop
  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
    }
  }, []);

  // Resume
  const resume = useCallback(() => {
    if (audioRef.current && isPaused) {
      audioRef.current.play();
    }
  }, [isPaused]);

  // Seek
  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  // Set playback rate
  const setPlaybackRate = useCallback((rate: number) => {
    setPlaybackRateState(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  // Calculate progress
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return {
    play,
    playFromUrl,
    pause,
    stop,
    resume,
    isPlaying,
    isPaused,
    currentTime,
    duration,
    progress,
    seek,
    setPlaybackRate,
    playbackRate,
    error,
  };
}
