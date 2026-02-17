'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'

interface Player {
  id: string
  name: string
  isImpostor: boolean
  colorIndex: number
}

const PLAYER_COLORS = [
  { bg: '#fecaca', text: '#991b1b' }, // Light red
  { bg: '#bfdbfe', text: '#1e3a8a' }, // Light blue
  { bg: '#d1d5db', text: '#1f2937' }, // Light gray
  { bg: '#fed7aa', text: '#92400e' }, // Light orange
  { bg: '#c7d2fe', text: '#3730a3' }, // Light indigo
  { bg: '#bbf7d0', text: '#065f46' }, // Light green
  { bg: '#f5d4fe', text: '#6b21a8' }, // Light purple
  { bg: '#fce7f3', text: '#831843' }, // Light pink
  { bg: '#f0fdf4', text: '#14532d' }, // Light emerald
  { bg: '#fef3c7', text: '#78350f' }, // Light amber
  { bg: '#e0e7ff', text: '#3730a3' }, // Light violet
  { bg: '#f0e7fe', text: '#581c87' }, // Light fuchsia
]

const IMPOSTOR_COLOR = { bg: '#fee2e2', text: '#7f1d1d' } // Light red for impostor

interface WordWithHint {
  word: string
  hint: string
}

const WORD_DATABASE: WordWithHint[] = [
  // Animals
  { word: 'Lion', hint: 'Mane' },
  { word: 'Elephant', hint: 'Trunk' },
  { word: 'Penguin', hint: 'Antarctica' },
  { word: 'Dolphin', hint: 'Ocean' },
  { word: 'Giraffe', hint: 'Spots' },
  { word: 'Tiger', hint: 'Stripes' },
  { word: 'Eagle', hint: 'Sky' },
  { word: 'Whale', hint: 'Blubber' },
  { word: 'Zebra', hint: 'Stripes' },
  { word: 'Panda', hint: 'Bamboo' },
  // Food
  { word: 'Pizza', hint: 'Cheese' },
  { word: 'Sushi', hint: 'Rice' },
  { word: 'Burger', hint: 'Bun' },
  { word: 'Pasta', hint: 'Noodles' },
  { word: 'Chocolate', hint: 'Sweet' },
  { word: 'Apple', hint: 'Fruit' },
  { word: 'Coffee', hint: 'Caffeine' },
  { word: 'Cheese', hint: 'Dairy' },
  { word: 'Bread', hint: 'Wheat' },
  { word: 'Icecream', hint: 'Cold' },
  // Sports
  { word: 'Basketball', hint: 'Hoop' },
  { word: 'Football', hint: 'Touchdown' },
  { word: 'Tennis', hint: 'Racket' },
  { word: 'Swimming', hint: 'Pool' },
  { word: 'Volleyball', hint: 'Net' },
  { word: 'Baseball', hint: 'Bat' },
  { word: 'Golf', hint: 'Hole' },
  { word: 'Soccer', hint: 'Goal' },
  { word: 'Boxing', hint: 'Gloves' },
  { word: 'Cricket', hint: 'Wicket' },
  // Movies
  { word: 'Avatar', hint: 'Pandora' },
  { word: 'Inception', hint: 'Dream' },
  { word: 'Titanic', hint: 'Iceberg' },
  { word: 'Matrix', hint: 'Pills' },
  { word: 'Avengers', hint: 'Assemble' },
  { word: 'Jaws', hint: 'Shark' },
  { word: 'Frozen', hint: 'Ice' },
  { word: 'Toy Story', hint: 'Toys' },
  { word: 'Shrek', hint: 'Ogre' },
  { word: 'Gladiator', hint: 'Arena' },
  // Countries
  { word: 'France', hint: 'Eiffel' },
  { word: 'Japan', hint: 'Tokyo' },
  { word: 'Brazil', hint: 'Carnival' },
  { word: 'Egypt', hint: 'Pyramids' },
  { word: 'Canada', hint: 'Maple' },
  { word: 'Australia', hint: 'Kangaroo' },
  { word: 'India', hint: 'Taj Mahal' },
  { word: 'Mexico', hint: 'Tacos' },
  { word: 'Norway', hint: 'Vikings' },
  { word: 'Greece', hint: 'Athens' },
  // Technology
  { word: 'Robot', hint: 'Automation' },
  { word: 'Internet', hint: 'Web' },
  { word: 'Computer', hint: 'Code' },
  { word: 'Smartphone', hint: 'Apps' },
  { word: 'Drone', hint: 'Sky' },
  { word: 'Laser', hint: 'Light' },
  { word: 'Camera', hint: 'Photo' },
  { word: 'Speaker', hint: 'Sound' },
  { word: 'Microphone', hint: 'Voice' },
  { word: 'Keyboard', hint: 'Typing' },
  // Nature
  { word: 'Forest', hint: 'Trees' },
  { word: 'Mountain', hint: 'Peak' },
  { word: 'Ocean', hint: 'Waves' },
  { word: 'Desert', hint: 'Sand' },
  { word: 'River', hint: 'Water' },
  { word: 'Volcano', hint: 'Lava' },
  { word: 'Cave', hint: 'Dark' },
  { word: 'Beach', hint: 'Sand' },
  { word: 'Valley', hint: 'Low' },
  { word: 'Island', hint: 'Water' },
  // Professions
  { word: 'Doctor', hint: 'Hospital' },
  { word: 'Teacher', hint: 'School' },
  { word: 'Chef', hint: 'Kitchen' },
  { word: 'Pilot', hint: 'Plane' },
  { word: 'Engineer', hint: 'Build' },
  { word: 'Artist', hint: 'Paint' },
  { word: 'Police', hint: 'Law' },
  { word: 'Firefighter', hint: 'Fire' },
  { word: 'Nurse', hint: 'Care' },
  { word: 'Mechanic', hint: 'Car' }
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

  const addPlayer = () => {
    if (playerNameInput.trim() && players.length < 12) {
      setPlayers([...players, {
        id: Math.random().toString(),
        name: playerNameInput.trim(),
        isImpostor: false,
        colorIndex: Math.floor(Math.random() * PLAYER_COLORS.length)
      }])
      setPlayerNameInput('')
    }
  }

  const removePlayer = (id: string) => {
    setPlayers(players.filter(p => p.id !== id))
  }

  const startGame = () => {
    if (players.length < 2) return

    let wordData = WORD_DATABASE[Math.floor(Math.random() * WORD_DATABASE.length)]
    
    while (usedWords.has(wordData.word)) {
      wordData = WORD_DATABASE[Math.floor(Math.random() * WORD_DATABASE.length)]
    }

    const impostorIdx = Math.floor(Math.random() * players.length)
    const newPlayers = players.map((p, idx) => ({
      ...p,
      isImpostor: idx === impostorIdx,
      colorIndex: idx === impostorIdx ? -1 : p.colorIndex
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
    setPlayers([])
    setPlayerNameInput('')
  }

  const currentPlayer = players[currentPlayerIdx]
  const cardContent = currentPlayer?.isImpostor ? currentHint : currentWord

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-background to-purple-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-6xl md:text-7xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-3">
            IMPOSTOR
          </h1>
          <p className="text-xl text-muted-foreground font-medium">Find who has the different word</p>
        </div>

        {/* Setup Screen */}
        {phase === 'setup' && (
          <div className="space-y-6">
            <Card className="p-8 border-2 border-primary/10 shadow-lg">
              <h2 className="text-3xl font-bold mb-8 text-foreground">Add Players</h2>
              
              <div className="flex gap-3 mb-8">
                <Input
                  placeholder="Enter player name"
                  value={playerNameInput}
                  onChange={(e) => setPlayerNameInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addPlayer()}
                  maxLength={20}
                  className="flex-1 py-3 px-4 text-base border-2 border-border focus:border-primary"
                />
                <Button 
                  onClick={addPlayer}
                  className="bg-gradient-to-r from-secondary to-accent hover:from-secondary/90 hover:to-accent/90 text-white font-bold px-8 py-3 text-base"
                  disabled={!playerNameInput.trim() || players.length >= 12}
                >
                  Add
                </Button>
              </div>

              <div className="mb-8">
                <p className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wide">
                  Players ({players.length})
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {players.map(player => {
                    const color = PLAYER_COLORS[player.colorIndex]
                    return (
                      <div 
                        key={player.id} 
                        className="rounded-xl p-4 flex justify-between items-center font-semibold shadow-md transition-transform hover:scale-105"
                        style={{ backgroundColor: color.bg, color: color.text }}
                      >
                        <span className="text-sm truncate">{player.name}</span>
                        <button
                          onClick={() => removePlayer(player.id)}
                          className="ml-2 font-bold hover:opacity-70 transition-opacity text-lg"
                        >
                          ×
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              <Button
                onClick={startGame}
                disabled={players.length < 2}
                className="w-full bg-gradient-to-r from-primary via-secondary to-accent hover:opacity-90 text-white font-bold py-6 text-lg transition-all"
              >
                Start Game ({players.length} {players.length === 1 ? 'Player' : 'Players'})
              </Button>
            </Card>
          </div>
        )}

        {/* Card Reveal Screen */}
        {phase === 'card-reveal' && currentPlayer && (
          <div className="space-y-8">
            <div className="text-center">
              <p className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Player {currentPlayerIdx + 1} of {players.length}</p>
              <h2 className="text-5xl font-bold text-foreground">{currentPlayer.name}</h2>
            </div>

            <Card 
              className="p-12 border-0 shadow-2xl min-h-96 flex flex-col items-center justify-center transition-all"
              style={{
                backgroundColor: currentPlayer.isImpostor ? IMPOSTOR_COLOR.bg : PLAYER_COLORS[currentPlayer.colorIndex].bg,
                color: currentPlayer.isImpostor ? IMPOSTOR_COLOR.text : PLAYER_COLORS[currentPlayer.colorIndex].text
              }}
            >
              {!cardRevealed ? (
                <div className="text-center space-y-8 w-full">
                  <div className="space-y-2">
                    <p className="text-2xl font-black">📱</p>
                    <p className="text-xl font-bold">Hold device behind you</p>
                  </div>
                  <Button
                    onClick={() => setCardRevealed(true)}
                    className="bg-white text-gray-900 hover:bg-gray-100 px-12 py-6 text-lg font-bold shadow-lg transition-all"
                  >
                    Tap to Reveal Card
                  </Button>
                </div>
              ) : (
                <div className="text-center space-y-8 w-full">
                  {currentPlayer.isImpostor && (
                    <div>
                      <p className="text-sm font-bold uppercase tracking-widest mb-2">Your Hint:</p>
                      <div className="inline-block bg-white/30 px-4 py-2 rounded-lg backdrop-blur-sm">
                        <p className="text-sm font-semibold">({currentPlayer.isImpostor ? 'You are the impostor' : ''})</p>
                      </div>
                    </div>
                  )}
                  <p className="text-6xl md:text-7xl font-black select-none break-words leading-tight">
                    {cardContent}
                  </p>
                  <Button
                    onClick={handleCardSeen}
                    className="bg-white text-gray-900 hover:bg-gray-100 px-12 py-6 text-lg font-bold w-full shadow-lg transition-all"
                  >
                    {currentPlayerIdx < players.length - 1 ? '✓ Next Player' : '✓ Start Discussion'}
                  </Button>
                </div>
              )}
            </Card>

            <div className="flex justify-center gap-2">
              {players.map((_, idx) => (
                <div
                  key={idx}
                  className={`rounded-full transition-all ${
                    idx < currentPlayerIdx ? 'w-3 h-3 bg-primary' : idx === currentPlayerIdx ? 'w-4 h-4 bg-accent' : 'w-2 h-2 bg-border'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Discussion Screen */}
        {phase === 'discussion' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-5xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-3">Discussion Time</h2>
              <p className="text-xl text-muted-foreground font-medium">Who do you think is the impostor?</p>
            </div>

            <Card className="p-8 border-0 shadow-lg">
              <div className="space-y-3 mb-8">
                {players.map(player => {
                  const color = player.isImpostor ? IMPOSTOR_COLOR : PLAYER_COLORS[player.colorIndex]
                  return (
                    <div 
                      key={player.id} 
                      className="p-4 rounded-xl font-semibold text-lg shadow-md transition-transform hover:scale-102 cursor-pointer"
                      style={{ backgroundColor: color.bg, color: color.text }}
                    >
                      {player.name}
                    </div>
                  )
                })}
              </div>

              <Button
                onClick={revealWinner}
                className="w-full bg-gradient-to-r from-primary via-secondary to-accent text-white hover:opacity-90 py-6 text-lg font-bold transition-all shadow-lg"
              >
                Reveal Impostor
              </Button>
            </Card>
          </div>
        )}

        {/* Reveal Screen */}
        {phase === 'revealed' && impostor && (
          <div className="space-y-8">
            <Card 
              className="p-12 border-0 shadow-2xl text-center space-y-8"
              style={{ backgroundColor: IMPOSTOR_COLOR.bg, color: IMPOSTOR_COLOR.text }}
            >
              <div>
                <p className="text-sm font-bold mb-4 uppercase tracking-widest">🎭 The Impostor Was</p>
                <p className="text-6xl md:text-7xl font-black">{impostor.name}</p>
              </div>

              <div className="h-px bg-current opacity-20" />

              <div>
                <p className="text-sm font-bold mb-4 uppercase tracking-widest">📝 The Real Word</p>
                <p className="text-6xl md:text-7xl font-black">{currentWord}</p>
              </div>

              <div className="h-px bg-current opacity-20" />

              <div>
                <p className="text-sm font-bold mb-3 uppercase tracking-widest">💡 Impostor's Hint Was</p>
                <p className="text-3xl font-bold">{currentHint}</p>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={playAgain}
                className="h-14 bg-gradient-to-r from-primary to-secondary text-white hover:opacity-90 font-bold text-base transition-all shadow-lg"
              >
                Play Again
              </Button>
              <Button
                onClick={newGame}
                className="h-14 bg-gradient-to-r from-secondary to-accent text-white hover:opacity-90 font-bold text-base transition-all shadow-lg"
              >
                New Players
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
