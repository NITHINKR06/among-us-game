'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Users, UserPlus, Play, RotateCcw, Eye, EyeOff, Check, X } from 'lucide-react'

interface Player {
  id: string
  name: string
  isImpostor: boolean
  colorIndex: number
}

const PLAYER_COLORS = [
  { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' },
  { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
  { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200' },
  { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
  { bg: 'bg-lime-100', text: 'text-lime-800', border: 'border-lime-200' },
  { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
  { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-200' },
  { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-200' },
  { bg: 'bg-cyan-100', text: 'text-cyan-800', border: 'border-cyan-200' },
  { bg: 'bg-sky-100', text: 'text-sky-800', border: 'border-sky-200' },
  { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
  { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-200' },
  { bg: 'bg-violet-100', text: 'text-violet-800', border: 'border-violet-200' },
  { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' },
  { bg: 'bg-fuchsia-100', text: 'text-fuchsia-800', border: 'border-fuchsia-200' },
  { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-200' },
  { bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-200' },
]

const IMPOSTOR_COLOR = { bg: 'bg-slate-800', text: 'text-red-500', border: 'border-slate-700' }

interface WordWithHint {
  word: string
  hint: string
}

// Associative logic: Word -> Abstract Hint
const WORD_DATABASE: WordWithHint[] = [
  // Objects & Everyday Items
  { word: 'Mirror', hint: 'Reverse' },
  { word: 'Salad', hint: 'Leaves' },
  { word: 'Duster', hint: 'Class' }, // Matches user request "dester - class"
  { word: 'Umbrella', hint: 'Rain' },
  { word: 'Clock', hint: 'Time' },
  { word: 'Pillow', hint: 'Sleep' },
  { word: 'Shoe', hint: 'Walk' },
  { word: 'Key', hint: 'Lock' },
  { word: 'Phone', hint: 'Call' },
  { word: 'Book', hint: 'Read' },

  // Nature
  { word: 'Moon', hint: 'Tides' },
  { word: 'Sun', hint: 'Heat' },
  { word: 'Fire', hint: 'Ash' },
  { word: 'Water', hint: 'Wet' },
  { word: 'Tree', hint: 'Roots' },
  { word: 'Cloud', hint: 'Rain' },
  { word: 'Snow', hint: 'Cold' },
  { word: 'Flower', hint: 'Petal' },

  // Animals
  { word: 'Cat', hint: 'Purr' },
  { word: 'Dog', hint: 'Bark' },
  { word: 'Bird', hint: 'Fly' },
  { word: 'Fish', hint: 'Swim' },
  { word: 'Snake', hint: 'Hiss' },

  // Vehicles
  { word: 'Car', hint: 'Drive' },
  { word: 'Plane', hint: 'Fly' },
  { word: 'Boat', hint: 'Sail' },
  { word: 'Train', hint: 'Track' },

  // Food
  { word: 'Bread', hint: 'Yeast' },
  { word: 'Apple', hint: 'Pie' },
  { word: 'Egg', hint: 'Shell' },
  { word: 'Milk', hint: 'Cow' },
  { word: 'Cake', hint: 'Birthday' },
]

type GamePhase = 'setup' | 'card-reveal' | 'discussion' | 'revealed'

export default function ImpostorGame() {
  const [phase, setPhase] = useState<GamePhase>('setup')
  const [players, setPlayers] = useState<Player[]>([])
  const [playerNameInput, setPlayerNameInput] = useState('')
  const [currentWord, setCurrentWord] = useState('')
  const [currentHint, setCurrentHint] = useState('')
  const [impostor, setImpostor] = useState<Player | null>(null)
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState(0)
  const [cardRevealed, setCardRevealed] = useState(false)
  const [usedWords, setUsedWords] = useState<Set<string>>(new Set())

  // Load players from local storage on mount
  useEffect(() => {
    const savedPlayers = localStorage.getItem('impostor_players')
    if (savedPlayers) {
      try {
        const parsed = JSON.parse(savedPlayers)
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Reset game state for these players
          setPlayers(parsed.map(p => ({ ...p, isImpostor: false })))
        }
      } catch (e) {
        console.error("Failed to load players", e)
      }
    }
  }, [])

  // Save players to local storage whenever they change
  useEffect(() => {
    if (players.length > 0) {
      localStorage.setItem('impostor_players', JSON.stringify(players))
    }
  }, [players])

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

    let wordData = WORD_DATABASE[Math.floor(Math.random() * WORD_DATABASE.length)]

    // Avoid repeats until all words used
    if (usedWords.size < WORD_DATABASE.length) {
      while (usedWords.has(wordData.word)) {
        wordData = WORD_DATABASE[Math.floor(Math.random() * WORD_DATABASE.length)]
      }
    } else {
      // Reset if all words used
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
    setCardRevealed(false)
    setPhase('card-reveal')
  }

  const handleCardSeen = () => {
    if (currentPlayerIdx < players.length - 1) {
      setCurrentPlayerIdx(currentPlayerIdx + 1)
      setCardRevealed(false)
    } else {
      setPhase('discussion')
    }
  }

  const revealWinner = () => {
    setPhase('revealed')
  }

  const playAgain = () => {
    setCurrentPlayerIdx(0)
    setCardRevealed(false)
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

  const currentPlayer = players[currentPlayerIdx]
  const cardContent = currentPlayer?.isImpostor ? currentHint : currentWord
  const roleLabel = currentPlayer?.isImpostor ? "YOU ARE THE IMPOSTOR" : "YOU ARE A CREWMATE"

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 font-sans selection:bg-rose-500 selection:text-white">
      <div className="max-w-md mx-auto min-h-screen flex flex-col p-4 md:p-6">

        {/* Header */}
        <header className="py-6 flex items-center justify-center relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 bg-rose-500 blur-2xl opacity-20 rounded-full"></div>
          <h1 className="text-4xl font-black tracking-tighter italic">
            <span className="text-rose-500">IM</span>POSTOR
          </h1>
        </header>

        <main className="flex-1 flex flex-col justify-center">
          {/* Setup Phase */}
          {phase === 'setup' && (
            <div className="space-y-6">
              <Card className="bg-neutral-800/50 border-neutral-700 backdrop-blur-sm p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users className="w-5 h-5 text-rose-500" />
                    Players <span className="text-neutral-500 text-sm font-normal">({players.length})</span>
                  </h2>
                  {players.length > 0 && (
                    <button onClick={resetPlayers} className="text-xs text-neutral-500 hover:text-rose-500 transition-colors uppercase font-bold tracking-wider">
                      Clear All
                    </button>
                  )}
                </div>

                <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-neutral-600 scrollbar-track-transparent">
                  {players.length === 0 ? (
                    <div className="text-center py-8 text-neutral-500 border-2 border-dashed border-neutral-700 rounded-xl">
                      <p>No players yet.</p>
                      <p className="text-sm">Add at least 3 to start.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                      {players.map((player) => (
                        <div
                          key={player.id}
                          className="group flex items-center justify-between bg-neutral-800 border border-neutral-700 p-3 rounded-lg hover:border-rose-500/50 transition-colors"
                        >
                          <span className="font-medium truncate">{player.name}</span>
                          <button
                            onClick={() => removePlayer(player.id)}
                            className="p-1 text-neutral-500 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Player Name"
                    value={playerNameInput}
                    onChange={(e) => setPlayerNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                    className="bg-neutral-900 border-neutral-700 focus:ring-rose-500"
                    maxLength={15}
                  />
                  <Button
                    onClick={addPlayer}
                    disabled={!playerNameInput.trim()}
                    className="bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    <UserPlus className="w-5 h-5" />
                  </Button>
                </div>
              </Card>

              <Button
                onClick={startGame}
                disabled={players.length < 3}
                className="w-full py-8 text-xl font-black italic uppercase tracking-wider bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-rose-500/20"
              >
                Start Game
              </Button>
            </div>
          )}

          {/* Card Reveal Phase */}
          {phase === 'card-reveal' && currentPlayer && (
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <p className="text-neutral-500 text-sm uppercase tracking-widest font-bold">
                  Player {currentPlayerIdx + 1} / {players.length}
                </p>
                <h2 className="text-4xl font-black truncate px-4">{currentPlayer.name}</h2>
              </div>

              <Card
                className={`
                            relative min-h-[400px] flex flex-col items-center justify-center p-8 text-center cursor-pointer transition-all duration-500
                            ${!cardRevealed ? 'bg-neutral-800 border-neutral-700 hover:border-rose-500/50' : ''}
                            ${cardRevealed && currentPlayer.isImpostor ? 'bg-rose-950/30 border-rose-900' : ''}
                            ${cardRevealed && !currentPlayer.isImpostor ? 'bg-emerald-950/30 border-emerald-900' : ''}
                        `}
                onClick={() => !cardRevealed && setCardRevealed(true)}
              >
                {!cardRevealed ? (
                  <div className="space-y-6">
                    <div className="w-20 h-20 rounded-full bg-neutral-700/50 flex items-center justify-center mx-auto animate-pulse">
                      <Eye className="w-10 h-10 text-neutral-400" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold mb-2">Tap to Reveal</p>
                      <p className="text-neutral-500">Make sure no one else is looking!</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8 w-full animate-in fade-in duration-300">
                    <div>
                      <p className={`text-sm font-black uppercase tracking-widest mb-2 ${currentPlayer.isImpostor ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {roleLabel}
                      </p>
                      <div className="py-8">
                        <p className="text-5xl md:text-6xl font-black break-words tracking-tight">
                          {cardContent}
                        </p>
                        {currentPlayer.isImpostor && (
                          <p className="mt-4 text-rose-400/80 text-sm font-medium">
                            Blend in. Don't let them know.
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      onClick={(e) => { e.stopPropagation(); handleCardSeen(); }}
                      className="w-full bg-neutral-100 text-neutral-900 hover:bg-white font-bold py-6 text-lg"
                    >
                      {currentPlayerIdx < players.length - 1 ? 'Next Player' : 'Start Discussion'}
                    </Button>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Discussion Phase */}
          {phase === 'discussion' && (
            <div className="space-y-6 text-center">
              <div className="space-y-2">
                <h2 className="text-4xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-rose-500 to-orange-500">
                  DISCUSS!
                </h2>
                <p className="text-neutral-400">Who is the impostor?</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {players.map((player) => (
                  <div key={player.id} className="bg-neutral-800 border-neutral-700 p-4 rounded-xl flex items-center justify-center font-bold text-lg">
                    {player.name}
                  </div>
                ))}
              </div>

              <div className="pt-8">
                <Button
                  onClick={revealWinner}
                  className="w-full py-8 text-xl font-black bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-900/20"
                >
                  Reveal Impostor
                </Button>
              </div>
            </div>
          )}

          {/* Revealed Phase */}
          {phase === 'revealed' && impostor && (
            <div className="space-y-8 text-center">
              <Card className="bg-neutral-800 border-neutral-700 p-8 space-y-8">
                <div className="space-y-2">
                  <p className="text-neutral-500 text-sm uppercase tracking-widest font-bold">The Impostor Was</p>
                  <p className="text-5xl font-black text-rose-500">{impostor.name}</p>
                </div>

                <div className="grid grid-cols-2 gap-8 border-t border-neutral-700 pt-8">
                  <div>
                    <p className="text-neutral-500 text-xs uppercase tracking-widest font-bold mb-1">Crewmate Word</p>
                    <p className="text-2xl font-bold text-emerald-400">{currentWord}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500 text-xs uppercase tracking-widest font-bold mb-1">Impostor Hint</p>
                    <p className="text-2xl font-bold text-rose-400">{currentHint}</p>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                <Button onClick={playAgain} className="py-6 font-bold bg-neutral-100 text-neutral-900 hover:bg-white text-lg">
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Same Players
                </Button>
                <Button onClick={newGame} variant="outline" className="py-6 font-bold border-neutral-700 hover:bg-neutral-800 text-lg">
                  <Users className="w-5 h-5 mr-2" />
                  New Game
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
