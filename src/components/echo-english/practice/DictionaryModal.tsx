'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Plus, Loader2, AlertCircle } from 'lucide-react';
import { Modal } from '../shared/Modal';
import { fetchDefinition } from '@/services/dictionaryService';
import type { DictionaryResult } from '@/types';
import { useApp } from '@/context/AppContext';

interface DictionaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  word: string;
}

// Separate component for content to handle async state properly
function DictionaryContent({ word }: { word: string }) {
  const { dispatch } = useApp();
  const [definition, setDefinition] = useState<DictionaryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let cancelled = false;
    
    const loadDefinition = async () => {
      try {
        const result = await fetchDefinition(word);
        if (!cancelled) {
          if (result) {
            setDefinition(result);
          } else {
            setError(true);
          }
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadDefinition();

    return () => {
      cancelled = true;
    };
  }, [word]);

  const handlePlayAudio = () => {
    if (definition?.audioUrl && audioRef.current) {
      audioRef.current.play();
    }
  };

  const handleAddToVocabulary = () => {
    if (definition && !added) {
      dispatch({ type: 'ADD_STRONG_WORD', payload: definition.word });
      setAdded(true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
        <p className="text-white/50 font-fa">در حال جستجو...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <AlertCircle className="w-8 h-8 text-red-400 mb-3" />
        <p className="text-white/70 font-fa text-center">تعریفی یافت نشد</p>
        <p className="text-white/40 text-sm mt-1">{word}</p>
      </div>
    );
  }

  if (!definition) {
    return null;
  }

  return (
    <>
      {/* Word Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-white">{definition.word}</h2>
          {definition.phonetic && (
            <p className="text-white/50 text-sm mt-1">{definition.phonetic}</p>
          )}
        </div>
        {definition.audioUrl && (
          <button
            onClick={handlePlayAudio}
            className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors"
          >
            <Volume2 className="w-5 h-5 text-primary" />
          </button>
        )}
      </div>

      {/* Meanings */}
      <div className="space-y-4 max-h-64 overflow-y-auto custom-scrollbar">
        {definition.meanings.slice(0, 2).map((meaning, index) => (
          <div key={index} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
            <span className="inline-block px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs mb-2">
              {meaning.partOfSpeech}
            </span>
            {meaning.definitions.slice(0, 2).map((def, defIndex) => (
              <div key={defIndex} className="mb-2 last:mb-0">
                <p className="text-white/80 text-sm">{def.definition}</p>
                {def.example && (
                  <p className="text-white/40 text-xs mt-1 italic">"{def.example}"</p>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Add to Vocabulary Button */}
      <button
        onClick={handleAddToVocabulary}
        disabled={added}
        className={`mt-6 w-full py-3 rounded-xl flex items-center justify-center gap-2 font-fa transition-colors ${
          added
            ? 'bg-green-500/20 text-green-400'
            : 'bg-primary/20 text-primary hover:bg-primary/30'
        }`}
      >
        <Plus className={`w-4 h-4 ${added ? 'hidden' : ''}`} />
        {added ? 'افزوده شد ✓' : 'افزودن به واژگان'}
      </button>

      {/* Hidden Audio Element */}
      {definition.audioUrl && (
        <audio ref={audioRef} src={definition.audioUrl} preload="none" />
      )}
    </>
  );
}

export function DictionaryModal({ isOpen, onClose, word }: DictionaryModalProps) {
  // Use word as key to reset content when word changes
  const contentKey = word || 'empty';

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="p-6"
      >
        <div key={contentKey}>
          <DictionaryContent word={word} />
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="mt-3 w-full py-2 rounded-xl bg-white/[0.05] text-white/50 text-sm font-fa hover:bg-white/[0.08] transition-colors"
        >
          بستن
        </button>
      </motion.div>
    </Modal>
  );
}
