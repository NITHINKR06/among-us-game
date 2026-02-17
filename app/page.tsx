'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Users, UserPlus, RotateCcw, Fingerprint, Check, X, ShieldAlert, Sparkles, Trophy } from 'lucide-react'

// --- Types & Constants ---

import WORD_DATA from './data/words.json'

interface Player {
  id: string
  name: string
  isImpostor: boolean
  colorIndex: number
}

// Keeping the highly rated color palette
const PLAYER_COLORS = [
  { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
  { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/20' },
  { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/20' },
  { bg: 'bg-lime-500/10', text: 'text-lime-400', border: 'border-lime-500/20' },
  { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/20' },
  { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  { bg: 'bg-teal-500/10', text: 'text-teal-400', border: 'border-teal-500/20' },
  { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/20' },
  { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  { bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/20' },
  { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/20' },
  { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' },
  { bg: 'bg-fuchsia-500/10', text: 'text-fuchsia-400', border: 'border-fuchsia-500/20' },
  { bg: 'bg-pink-500/10', text: 'text-pink-400', border: 'border-pink-500/20' },
  { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20' },
]

const IMPOSTOR_COLOR = { bg: 'bg-rose-950/20', text: 'text-rose-500', border: 'border-rose-500/30' }
const CREWMATE_COLOR = { bg: 'bg-emerald-950/20', text: 'text-emerald-500', border: 'border-emerald-500/30' }

interface WordWithHint {
  word: string
  hint: string
}

const ALL_CATEGORIES = Object.keys(WORD_DATA.categories)

type GamePhase = 'setup' | 'card-reveal' | 'discussion' | 'revealed'

// --- Components ---

export default function ImpostorGame() {
  const [phase, setPhase] = useState<GamePhase>('setup')
  const [players, setPlayers] = useState<Player[]>([])
  const [playerNameInput, setPlayerNameInput] = useState('')
  const [currentWord, setCurrentWord] = useState('')
  const [currentHint, setCurrentHint] = useState('')
  const [impostor, setImpostor] = useState<Player | null>(null)
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState(0)

  // Category Selection State
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    ALL_CATEGORIES.filter(cat => !cat.includes("Adults Only") && !cat.includes("Tricky"))
  )
  const [showCategories, setShowCategories] = useState(false)

  // New State for Hold-to-Reveal
  const [isHolding, setIsHolding] = useState(false)
  const [revealProgress, setRevealProgress] = useState(0)
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const [cardFullyRevealed, setCardFullyRevealed] = useState(false)
  const [hasSeenCard, setHasSeenCard] = useState(false)

  const [usedWords, setUsedWords] = useState<Set<string>>(new Set())

  // --- Effects ---

  useEffect(() => {
    const savedPlayers = localStorage.getItem('impostor_players')
    if (savedPlayers) {
      try {
        const parsed = JSON.parse(savedPlayers)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPlayers(parsed.map(p => ({ ...p, isImpostor: false })))
        }
      } catch (e) {
        console.error("Failed to load players", e)
      }
    }
  }, [])

  useEffect(() => {
    if (players.length > 0) {
      localStorage.setItem('impostor_players', JSON.stringify(players))
    }
  }, [players])

  // CLEANUP: Stop interval on unmount or interaction end
  useEffect(() => {
    return () => stopholding()
  }, [])

  // --- Logic ---

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev =>
      prev.includes(cat)
        ? prev.filter(c => c !== cat)
        : [...prev, cat]
    )
  }

  const addPlayer = () => {
    if (playerNameInput.trim() && players.length < 16) {
      setPlayers([...players, {
        id: Math.random().toString(),
        name: playerNameInput.trim(),
        isImpostor: false,
        colorIndex: players.length % PLAYER_COLORS.length
      }])
      setPlayerNameInput('')
    }
  }

  const removePlayer = (id: string) => {
    setPlayers(players.filter(p => p.id !== id))
  }

  const startGame = () => {
    if (players.length < 3) return
    if (selectedCategories.length === 0) {
      alert("Please select at least one word category!")
      return
    }

    // Flatten categories based on selection
    const activeWords: WordWithHint[] = selectedCategories.flatMap(cat =>
      (WORD_DATA.categories as Record<string, WordWithHint[]>)[cat] || []
    )

    if (activeWords.length === 0) return // Should not happen if categories checked

    let wordData = activeWords[Math.floor(Math.random() * activeWords.length)]

    // Avoid repeats until all words used (logic simplified for dynamic categories)
    // If usedWords contains current word, try to find another.
    // Since active list changes, strict "all used" check is complex, so we just try 10 times to find a new one.
    let attempts = 0
    while (usedWords.has(wordData.word) && attempts < 10) {
      wordData = activeWords[Math.floor(Math.random() * activeWords.length)]
      attempts++
    }

    // If we failed to find a unique word after 10 tries, we assume we exhausted most/all, so clear history
    if (attempts >= 10) {
      setUsedWords(new Set())
    }

    const impostorIdx = Math.floor(Math.random() * players.length)
    const newPlayers = players.map((p, idx) => ({
      ...p,
      isImpostor: idx === impostorIdx,
    }))

    setUsedWords(prev => new Set([...prev, wordData.word]))
    setPlayers(newPlayers)
    setImpostor(newPlayers[impostorIdx])
    setCurrentWord(wordData.word)
    setCurrentHint(wordData.hint)
    setCurrentPlayerIdx(0)
    setCardFullyRevealed(false)
    setHasSeenCard(false)
    setRevealProgress(0)
    setPhase('card-reveal')
  }

  const nextPlayer = () => {
    if (currentPlayerIdx < players.length - 1) {
      setCurrentPlayerIdx(currentPlayerIdx + 1)
      setCardFullyRevealed(false)
      setHasSeenCard(false)
      setRevealProgress(0)
    } else {
      setPhase('discussion')
    }
  }

  const revealWinner = () => {
    setPhase('revealed')
  }

  const playAgain = () => {
    setCurrentPlayerIdx(0)
    setCardFullyRevealed(false)
    setHasSeenCard(false)
    setRevealProgress(0)
    startGame()
  }

  const newGame = () => {
    setPhase('setup')
    setPlayers(players.map(p => ({ ...p, isImpostor: false })))
    setPlayerNameInput('')
  }

  const resetPlayers = () => {
    if (window.confirm("Are you sure you want to clear all players?")) {
      setPlayers([])
      localStorage.removeItem('impostor_players')
    }
  }

  // --- Hold Interaction Logic ---

  const startHolding = () => {
    setIsHolding(true)

    // Fast reveal (approx 0.8s)
    let progress = 0
    holdIntervalRef.current = setInterval(() => {
      progress += 4 // Adjust speed here
      setRevealProgress(progress)
      if (progress >= 100) {
        setCardFullyRevealed(true)
        setHasSeenCard(true)
        // Don't stop holding here, keep showing as long as user holds.
        if (holdIntervalRef.current) clearInterval(holdIntervalRef.current)
        holdIntervalRef.current = null
      }
    }, 16) // 60fps
  }

  const stopholding = () => {
    setIsHolding(false)
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current)
      holdIntervalRef.current = null
    }
    // RESET REVEAL ON RELEASE (Security Feature)
    setCardFullyRevealed(false)
    setRevealProgress(0)
  }

  const currentPlayer = players[currentPlayerIdx]
  const cardContent = currentPlayer?.isImpostor ? currentHint : currentWord
  const roleLabel = currentPlayer?.isImpostor ? "IMPOSTOR" : "CREWMATE"
  const roleColor = currentPlayer?.isImpostor ? IMPOSTOR_COLOR : CREWMATE_COLOR

  // --- Render Helpers ---

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-rose-500/30 selection:text-white overflow-hidden touch-manipulation">

      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-rose-900/10 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-md mx-auto min-h-screen flex flex-col p-3 sm:p-4 relative z-10">

        {/* Header */}
        <header className="py-6 flex flex-col items-center justify-center">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs font-bold tracking-[0.2em] text-neutral-500 uppercase">Classified</span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-r from-neutral-100 to-neutral-500">
            IMPOSTOR
          </h1>
        </header>

        <main className="flex-1 flex flex-col justify-center w-full">

          {/* --- SETUP PHASE --- */}
          {phase === 'setup' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Card className="bg-neutral-900/50 border-white/5 backdrop-blur-xl p-0 overflow-hidden shadow-2xl shadow-black/50">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-neutral-200">Agents</h2>
                    <span className="bg-neutral-800 text-neutral-400 text-xs px-2 py-0.5 rounded-full font-mono">{players.length}</span>
                  </div>
                  {players.length > 0 && (
                    <button onClick={resetPlayers} className="text-xs text-neutral-600 hover:text-rose-500 transition-colors uppercase font-bold tracking-wider">
                      Clear
                    </button>
                  )}
                </div>

                <div className="max-h-[40vh] overflow-y-auto p-4 space-y-2 scrollbar-thin scrollbar-thumb-neutral-800">
                  {players.length === 0 ? (
                    <div className="text-center py-12 flex flex-col items-center justify-center text-neutral-600 border-2 border-dashed border-neutral-800 rounded-xl mx-2">
                      <Users className="w-8 h-8 mb-2 opacity-50" />
                      <p className="text-sm font-medium">Recruit agents to begin</p>
                    </div>
                  ) : (
                    players.map((player) => {
                      const theme = PLAYER_COLORS[player.colorIndex]
                      return (
                        <div
                          key={player.id}
                          className={`group flex items-center justify-between ${theme.bg} ${theme.border} border p-3 rounded-lg relative overflow-hidden transition-all duration-300`}
                        >
                          <div className="flex items-center gap-3 relative z-10">
                            <div className="w-8 h-8 rounded-full bg-neutral-900/20 flex items-center justify-center text-xs font-bold ring-1 ring-inset ring-white/10">
                              {player.name.substring(0, 2).toUpperCase()}
                            </div>
                            <span className={`font-bold ${theme.text}`}>{player.name}</span>
                          </div>
                          <button
                            onClick={() => removePlayer(player.id)}
                            className="relative z-10 p-2 text-neutral-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-md transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>

                <div className="p-4 bg-neutral-900/80 border-t border-white/5">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Codename"
                      value={playerNameInput}
                      onChange={(e) => setPlayerNameInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                      className="bg-neutral-950 border-neutral-800 text-white placeholder:text-neutral-600 focus:border-rose-500/50 focus:ring-rose-500/20 h-12 text-lg"
                      maxLength={12}
                    />
                    <Button
                      onClick={addPlayer}
                      disabled={!playerNameInput.trim()}
                      className="bg-rose-600 hover:bg-rose-500 text-white h-12 w-12 p-0 rounded-lg shrink-0 shadow-[0_0_20px_rgba(225,29,72,0.3)]"
                    >
                      <UserPlus className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className="bg-neutral-900/50 border-white/5 backdrop-blur-xl p-4 overflow-hidden shadow-2xl shadow-black/50 space-y-4">
                <button
                  onClick={() => setShowCategories(!showCategories)}
                  className="w-full flex items-center justify-between text-left font-bold text-neutral-300 hover:text-white transition-colors py-2 active:scale-[0.98] transition-transform"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-rose-500" />
                    Word Categories <span className="text-xs font-normal text-neutral-500">({selectedCategories.length} selected)</span>
                  </span>
                  <span className={`text-xs text-neutral-500 transition-transform duration-300 ${showCategories ? 'rotate-180' : ''}`}>▼</span>
                </button>

                {showCategories && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 animate-in slide-in-from-top-2 duration-300 pt-2 border-t border-white/5 max-h-[30vh] overflow-y-auto scrollbar-thin scrollbar-thumb-neutral-800 pr-1">
                    {ALL_CATEGORIES.map(cat => {
                      const isSelected = selectedCategories.includes(cat)
                      const isAdult = cat.includes("Adults Only")
                      const isTricky = cat.includes("Tricky") || cat.includes("Hard")

                      return (
                        <button
                          key={cat}
                          onClick={() => toggleCategory(cat)}
                          className={`
                                        relative overflow-hidden text-left px-3 py-3 rounded-lg border text-xs font-bold transition-all duration-200 touch-manipulation
                                        ${isSelected
                              ? (isAdult ? 'bg-rose-900/20 border-rose-500/50 text-rose-200' : 'bg-white/10 border-white/20 text-white')
                              : 'bg-neutral-950 border-transparent text-neutral-500 hover:bg-neutral-900 hover:text-neutral-300'
                            }
                                    `}
                        >
                          <div className="flex items-center gap-2 relative z-10">
                            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isSelected ? 'border-transparent bg-white text-black' : 'border-neutral-700'}`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                            <span>{cat}</span>
                            {isAdult && <span className="ml-auto text-[9px] uppercase tracking-wider bg-rose-500 text-white px-1.5 py-0.5 rounded-sm">18+</span>}
                            {isTricky && <span className="ml-auto text-[9px] uppercase tracking-wider bg-purple-500 text-white px-1.5 py-0.5 rounded-sm">Hard</span>}
                          </div>
                          {isSelected && <div className={`absolute inset-0 opacity-10 ${isAdult ? 'bg-rose-500' : 'bg-white'}`} />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </Card>

              <Button
                onClick={startGame}
                disabled={players.length < 3 || selectedCategories.length === 0}
                className="w-full h-16 text-lg font-black tracking-widest uppercase bg-neutral-100 text-black hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-[0_0_30px_rgba(255,255,255,0.1)] rounded-xl active:scale-[0.98] touch-manipulation"
              >
                Initialize Game
              </Button>
            </div>
          )}

          {/* --- REVEAL PHASE (HOLD INTERACTION) --- */}
          {phase === 'card-reveal' && currentPlayer && (
            <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-500 w-full mb-12">

              <div className="mb-6 text-center space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 border border-neutral-800">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                    Subject {currentPlayerIdx + 1} / {players.length}
                  </span>
                </div>
                <h2 className="text-4xl font-black text-white tracking-tight">{currentPlayer.name}</h2>
              </div>

              <div className="relative w-full max-w-[320px] aspect-[3/4]">

                {/* THE CARD */}
                <div
                  className={`
                                absolute inset-0 rounded-2xl border transition-all duration-300 overflow-hidden select-none touch-none
                                flex flex-col items-center justify-center text-center p-8
                                ${cardFullyRevealed
                      ? ((currentPlayer.isImpostor ? 'bg-rose-950/20 border-rose-500/50 shadow-[0_0_50px_rgba(225,29,72,0.2)]' : 'bg-emerald-950/20 border-emerald-500/50 shadow-[0_0_50px_rgba(16,185,129,0.2)]'))
                      : 'bg-neutral-900 border-neutral-800 shadow-2xl'
                    }
                            `}
                  // Mouse Events
                  onMouseDown={startHolding}
                  onMouseUp={stopholding}
                  onMouseLeave={stopholding}
                  // Touch Events
                  onTouchStart={startHolding}
                  onTouchEnd={stopholding}
                  // Prevent context menu
                  onContextMenu={(e) => e.preventDefault()}
                  // Prevent text selection explicitly style
                  style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
                >
                  {/* SCANLINE EFFECT */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-transparent h-[20%] w-full animate-[scan_2s_ease-in-out_infinite] pointer-events-none opacity-20" />

                  {!cardFullyRevealed ? (
                    <>
                      <div className={`relative z-10 w-24 h-24 rounded-full border-2 border-dashed ${isHolding ? 'border-rose-500 animate-spin-slow' : 'border-neutral-700'} flex items-center justify-center mb-6 transition-colors duration-300`}>
                        <Fingerprint className={`w-12 h-12 ${isHolding ? 'text-rose-500' : 'text-neutral-500'} transition-colors duration-300`} />
                      </div>
                      <div className="relative z-10 space-y-2">
                        <p className="text-xl font-bold text-neutral-200">Identify</p>
                        <p className="text-sm font-medium text-neutral-500 uppercase tracking-widest">Hold to Reveal</p>
                      </div>

                      {/* PROGRESS RING/BAR */}
                      {isHolding && (
                        <div className="absolute bottom-0 left-0 h-1 bg-rose-500 transition-all duration-75 ease-linear" style={{ width: `${revealProgress}%` }} />
                      )}
                    </>
                  ) : (
                    <div className="animate-in zoom-in-110 duration-200 space-y-8 w-full select-none">
                      <div className="space-y-2">
                        <div className={`inline-block px-3 py-1 rounded border ${roleColor.bg} ${roleColor.border}`}>
                          <span className={`text-xs font-black uppercase tracking-[0.2em] ${roleColor.text}`}>
                            {roleLabel}
                          </span>
                        </div>
                      </div>

                      <div className="py-2">
                        <p className="text-5xl font-black text-white tracking-tighter drop-shadow-2xl selection:bg-transparent">
                          {cardContent}
                        </p>
                      </div>

                      {currentPlayer.isImpostor ? (
                        <p className="text-sm text-rose-400 font-medium animate-pulse">
                          Blend in. Deceive.
                        </p>
                      ) : (
                        <p className="text-sm text-emerald-400 font-medium">
                          Find the Impostor.
                        </p>
                      )}

                      <p className="absolute bottom-8 text-[10px] text-neutral-500 uppercase tracking-widest animate-pulse">
                        Release to Hide
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* CONFIRM BUTTON (Only appears after reveal was successful at least once) */}
              <div className={`mt-8 w-full max-w-[320px] transition-all duration-500 ${hasSeenCard ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                <Button
                  onClick={nextPlayer}
                  className="w-full h-14 bg-neutral-100 text-neutral-950 font-bold hover:bg-white rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                >
                  {currentPlayerIdx < players.length - 1 ? 'Clear & Next Agent' : 'Begin Operation'}
                </Button>
              </div>

            </div>
          )}

          {/* --- DISCUSSION PHASE --- */}
          {phase === 'discussion' && (
            <div className="flex-1 flex flex-col space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="text-center space-y-3">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 mb-4 animate-bounce-slow">
                  <ShieldAlert className="w-8 h-8 text-rose-500" />
                </div>
                <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Debriefing</h2>
                <p className="text-neutral-400 font-medium">Identify the compromised agent.</p>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full">
                {players.map((player) => (
                  <div key={player.id} className="bg-neutral-900/50 border border-white/5 p-4 rounded-xl flex flex-col items-center justify-center text-center group active:scale-95 transition-all">
                    <div className="w-10 h-10 rounded-full bg-neutral-800 text-neutral-400 flex items-center justify-center font-bold text-sm mb-2 group-hover:bg-neutral-800 group-hover:text-white transition-colors">
                      {player.name.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="font-bold text-neutral-300 text-sm truncate w-full">{player.name}</span>
                  </div>
                ))}
              </div>

              <div className="mt-auto pt-8">
                <Button
                  onClick={revealWinner}
                  className="w-full h-16 text-lg font-black uppercase tracking-widest bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_30px_rgba(225,29,72,0.3)] rounded-xl"
                >
                  Reveal Traitor
                </Button>
              </div>
            </div>
          )}

          {/* --- REVEAL PHASE --- */}
          {phase === 'revealed' && impostor && (
            <div className="flex-1 flex flex-col items-center justify-center animate-in zoom-in-95 duration-500 space-y-8 text-center pb-8">

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">Compromised Agent</p>
                <div className="relative inline-block">
                  <div className="absolute -inset-4 bg-rose-500/20 blur-xl rounded-full" />
                  <p className="relative text-6xl font-black text-white">{impostor.name}</p>
                </div>
              </div>

              <Card className="w-full bg-neutral-900/50 border-white/5 p-6 backdrop-blur-md">
                <div className="grid grid-cols-2 gap-8 divide-x divide-white/10">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/70">Secure Word</p>
                    <p className="text-2xl font-black text-emerald-400">{currentWord}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-rose-500/70">Fake Hint</p>
                    <p className="text-2xl font-black text-rose-400">{currentHint}</p>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-2 gap-3 w-full mt-auto">
                <Button onClick={playAgain} className="h-14 font-bold bg-neutral-100 text-neutral-950 hover:bg-white rounded-xl">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Replay
                </Button>
                <Button onClick={newGame} variant="outline" className="h-14 font-bold border-neutral-800 bg-transparent hover:bg-neutral-900 text-neutral-300 rounded-xl">
                  <Users className="w-4 h-4 mr-2" />
                  New Team
                </Button>
              </div>
            </div>
          )}

        </main>
      </div>

      <style jsx global>{`
        @keyframes scan {
          0%, 100% { transform: translateY(-100%); }
          50% { transform: translateY(100%); }
        }
        @keyframes spin-slow {
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
            animation: spin-slow 3s linear infinite;
        }
      `}</style>
    </div>
  )
}
