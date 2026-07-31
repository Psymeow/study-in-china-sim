import { useState, useCallback, useRef } from 'react';
import SimulationEngine from '../simulation/engine.js';

export function useSimulation() {
  // --- shared state ---
  const [loading, setLoading] = useState(false);
  const [traces, setTraces] = useState([]);
  const [currentSem, setCurrentSem] = useState(0);
  const [difficulty, setDifficulty] = useState('standard');
  const [won, setWon] = useState(null);
  const [loseReason, setLoseReason] = useState(null);
  const [finalState, setFinalState] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  // --- player mode state ---
  const [mode, setMode] = useState('player'); // 'player' | 'ai'
  const [decisionContext, setDecisionContext] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastTrace, setLastTrace] = useState(null);

  const engineRef = useRef(null);

  // ===== AI auto-play mode (original) =====
  const init = useCallback(async (diff = 'standard') => {
    setLoading(true);
    setError(null);
    setDifficulty(diff);
    setMode('ai');

    try {
      const engine = new SimulationEngine({ difficulty: diff, seed: Date.now() });
      engineRef.current = engine;
      const result = engine.run();

      setTraces(result.traces);
      setWon(result.won);
      setLoseReason(result.lose_reason);
      setFinalState(result.final_state);
      setSummary(result.summary);
      setCurrentSem(0);
      setDecisionContext(null);
    } catch (err) {
      console.error('Simulation init error:', err);
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // ===== Player step-by-step mode =====
  const startGame = useCallback(async (diff = 'standard') => {
    setLoading(true);
    setError(null);
    setDifficulty(diff);
    setMode('player');

    try {
      const engine = new SimulationEngine({ difficulty: diff, seed: Date.now() });
      engineRef.current = engine;
      const ctx = engine.start();

      setTraces([]);
      setWon(null);
      setLoseReason(null);
      setFinalState(null);
      setSummary(null);
      setCurrentSem(0);
      setLastTrace(null);
      setDecisionContext(ctx);
    } catch (err) {
      console.error('startGame error:', err);
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setTraces([]);
    setCurrentSem(0);
    setWon(null);
    setLoseReason(null);
    setFinalState(null);
    setSummary(null);
    setDecisionContext(null);
    setLastTrace(null);
    setError(null);
    setMode('player');
    engineRef.current = null;
  }, []);

  const executeTurn = useCallback(async (decisions) => {
    setIsExecuting(true);
    setError(null);

    try {
      const engine = engineRef.current;
      if (!engine) {
        setError('引擎未初始化');
        return;
      }

      const result = engine.step(decisions);

      if (result.trace) {
        setTraces(prev => [...prev, result.trace]);
        setLastTrace(result.trace);
        setCurrentSem(prev => prev + 1);
      }

      if (result.game_over) {
        setWon(result.won);
        setLoseReason(result.lose_reason);
        setFinalState(engine._snapshotState());
        setSummary(engine._buildSummary(result.won));
        setDecisionContext(null);
      } else {
        // Get fresh decision context for next semester
        setDecisionContext(engine.getDecisionContext());
      }
    } catch (err) {
      console.error('executeTurn error:', err);
      setError(err.message || String(err));
    } finally {
      setIsExecuting(false);
    }
  }, []);

  // ===== Navigation (for AI mode browsing) =====
  const goToSemester = useCallback((sem) => {
    setCurrentSem(Math.max(0, Math.min(sem, traces.length - 1)));
  }, [traces.length]);

  const nextSemester = useCallback(() => {
    setCurrentSem(prev => Math.min(prev + 1, traces.length - 1));
  }, [traces.length]);

  const prevSemester = useCallback(() => {
    setCurrentSem(prev => Math.max(prev - 1, 0));
  }, []);

  // ===== Derived values =====
  const currentTrace = mode === 'player'
    ? (lastTrace || traces[traces.length - 1] || null)
    : (traces[currentSem] || null);

  const isGameOver = mode === 'player'
    ? (won !== null || loseReason !== null)
    : (currentTrace?.game_over || false);

  const isFinished = mode === 'player'
    ? isGameOver
    : (currentSem >= traces.length - 1);

  return {
    // shared
    loading,
    difficulty,
    mode,
    traces,
    currentSem,
    totalSems: traces.length,
    currentTrace,
    won,
    loseReason,
    finalState,
    summary,
    isGameOver,
    isFinished,
    error,

    // AI mode
    init,
    goToSemester,
    nextSemester,
    prevSemester,

    // Player mode
    decisionContext,
    isExecuting,
    startGame,
    executeTurn,
    reset,
  };
}
