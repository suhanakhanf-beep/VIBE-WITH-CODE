/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, SkipForward, SkipBack, Trophy, Music, Gamepad2, Volume2 } from 'lucide-react';
import { DUMMY_TRACKS, GRID_SIZE, INITIAL_SNAKE, INITIAL_DIRECTION, GAME_SPEED } from './constants';
import { Direction, Point, Track } from './types';

export default function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrack = DUMMY_TRACKS[currentTrackIndex];

  // --- Snake Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const skipTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % DUMMY_TRACKS.length);
    setIsPlaying(true);
  };
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + DUMMY_TRACKS.length) % DUMMY_TRACKS.length);
    setIsPlaying(true);
  };

  // --- Snake Game Logic ---
  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (currentSnake.some(p => p.x === newFood.x && p.y === newFood.y));
    setFood(newFood);
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    generateFood(INITIAL_SNAKE);
  };

  const moveSnake = useCallback(() => {
    if (gameOver || !gameStarted) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check collisions
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setGameOver(true);
        setGameStarted(false);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        generateFood(newSnake);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, gameOver, gameStarted, score, highScore, generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    if (gameStarted && !gameOver) {
      gameLoopRef.current = setInterval(moveSnake, GAME_SPEED);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [gameStarted, gameOver, moveSnake]);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-4 overflow-hidden relative">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-neon-blue/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-neon-pink/10 blur-[120px] rounded-full" />

      {/* Header */}
      <motion.header 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="mb-8 text-center z-10"
      >
        <h1 className="text-5xl font-black tracking-tighter neon-text-blue italic uppercase mb-2">
          Neon Snake <span className="text-neon-pink">&</span> Beats
        </h1>
        <div className="flex items-center justify-center gap-4 text-xs font-mono uppercase tracking-widest opacity-60">
          <span className="flex items-center gap-1"><Gamepad2 size={14} /> Arcade Mode</span>
          <span className="h-1 w-1 bg-white rounded-full" />
          <span className="flex items-center gap-1"><Music size={14} /> AI Generated Tracks</span>
        </div>
      </motion.header>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_300px] gap-8 w-full max-w-6xl z-10 items-start">
        
        {/* Left Panel: Stats */}
        <motion.div 
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl neon-border-pink"
        >
          <h2 className="text-sm font-mono uppercase tracking-widest mb-6 text-neon-pink flex items-center gap-2">
            <Trophy size={16} /> Leaderboard
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-end border-b border-white/5 pb-2">
              <span className="text-xs uppercase opacity-50">Current Score</span>
              <div className="glitch-container" data-text={score}>
                <span className="text-3xl font-black text-neon-green glitch-text glitch-active">{score}</span>
              </div>
            </div>
            <div className="flex justify-between items-end border-b border-white/5 pb-2">
              <span className="text-xs uppercase opacity-50">High Score</span>
              <div className="glitch-container" data-text={highScore}>
                <span className="text-2xl font-black text-white glitch-text glitch-active">{highScore}</span>
              </div>
            </div>
          </div>

          <div className="mt-12">
            <h3 className="text-[10px] uppercase tracking-[0.2em] opacity-30 mb-4">Controls</h3>
            <div className="grid grid-cols-3 gap-2">
              <div />
              <div className="w-10 h-10 border border-white/20 rounded flex items-center justify-center text-xs">↑</div>
              <div />
              <div className="w-10 h-10 border border-white/20 rounded flex items-center justify-center text-xs">←</div>
              <div className="w-10 h-10 border border-white/20 rounded flex items-center justify-center text-xs">↓</div>
              <div className="w-10 h-10 border border-white/20 rounded flex items-center justify-center text-xs">→</div>
            </div>
          </div>
        </motion.div>

        {/* Center Panel: Game Window */}
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative aspect-square bg-black/60 rounded-3xl overflow-hidden border-2 border-neon-blue/30 shadow-[0_0_50px_rgba(0,255,255,0.1)]"
        >
          {/* Game Grid */}
          <div 
            className="w-full h-full grid" 
            style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`, gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)` }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              const isSnake = snake.some(s => s.x === x && s.y === y);
              const isHead = snake[0].x === x && snake[0].y === y;
              const isFood = food.x === x && food.y === y;

              return (
                <div key={i} className="relative">
                  {isSnake && (
                    <motion.div 
                      layoutId={`snake-${x}-${y}`}
                      className={`absolute inset-0.5 rounded-sm ${isHead ? 'bg-neon-blue shadow-[0_0_10px_var(--color-neon-blue)]' : 'bg-neon-blue/40'}`}
                    />
                  )}
                  {isFood && (
                    <motion.div 
                      className="absolute inset-1 bg-neon-pink rounded-full shadow-[0_0_15px_var(--color-neon-pink)]"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 1 }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Overlays */}
          <AnimatePresence>
            {!gameStarted && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center"
              >
                {gameOver ? (
                  <>
                    <h2 className="text-4xl font-black text-neon-pink mb-2 uppercase italic">Game Over</h2>
                    <p className="text-sm opacity-60 mb-8">You scored {score} points. Not bad, pilot.</p>
                  </>
                ) : (
                  <>
                    <h2 className="text-4xl font-black text-neon-blue mb-2 uppercase italic">Ready?</h2>
                    <p className="text-sm opacity-60 mb-8">Navigate the grid. Consume the data. Don't crash.</p>
                  </>
                )}
                <button 
                  onClick={resetGame}
                  className="px-8 py-3 bg-neon-blue text-black font-bold rounded-full hover:scale-105 transition-transform shadow-[0_0_20px_rgba(0,255,255,0.5)]"
                >
                  {gameOver ? 'Try Again' : 'Start Mission'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Right Panel: Music Player */}
        <motion.div 
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl neon-border"
        >
          <h2 className="text-sm font-mono uppercase tracking-widest mb-6 text-neon-pink flex items-center gap-2">
            <Volume2 size={16} /> Now Playing
          </h2>

          <div className="relative aspect-square rounded-xl overflow-hidden mb-6 group">
            <img 
              src={currentTrack.cover} 
              alt={currentTrack.title} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-lg font-bold leading-tight">{currentTrack.title}</p>
              <p className="text-xs opacity-60">{currentTrack.artist}</p>
            </div>
            {isPlaying && (
              <div className="absolute top-4 right-4 flex gap-0.5 items-end h-4">
                {[1, 2, 3, 4].map(i => (
                  <motion.div 
                    key={i}
                    animate={{ height: [4, 16, 8, 12, 4] }}
                    transition={{ repeat: Infinity, duration: 0.5 + i * 0.1 }}
                    className="w-1 bg-neon-pink"
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <button onClick={prevTrack} className="p-2 hover:text-neon-pink transition-colors">
              <SkipBack size={24} />
            </button>
            <button 
              onClick={togglePlay}
              className="w-14 h-14 bg-white text-black rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]"
            >
              {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} className="ml-1" fill="currentColor" />}
            </button>
            <button onClick={skipTrack} className="p-2 hover:text-neon-pink transition-colors">
              <SkipForward size={24} />
            </button>
          </div>

          <div className="mt-8 space-y-2">
            {DUMMY_TRACKS.map((track, idx) => (
              <button 
                key={track.id}
                onClick={() => { setCurrentTrackIndex(idx); setIsPlaying(true); }}
                className={`w-full text-left p-3 rounded-lg text-xs flex items-center gap-3 transition-colors ${idx === currentTrackIndex ? 'bg-white/10 text-neon-pink' : 'hover:bg-white/5 opacity-40'}`}
              >
                <span className="font-mono">{String(idx + 1).padStart(2, '0')}</span>
                <span className="flex-1 truncate">{track.title}</span>
                {idx === currentTrackIndex && isPlaying && <div className="w-1.5 h-1.5 rounded-full bg-neon-pink animate-pulse" />}
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      <audio 
        ref={audioRef} 
        src={currentTrack.url} 
        onEnded={skipTrack}
      />

      {/* Footer */}
      <footer className="mt-12 text-[10px] font-mono uppercase tracking-[0.4em] opacity-20">
        System Operational // 2026 Arcade Protocol
      </footer>
    </div>
  );
}
