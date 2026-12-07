import { useEffect, useRef, useState } from 'react'

type GameMode = 'ready' | 'racing' | 'paused' | 'finished'
type Racer = { angle: number; speed: number; laps: number; color: string; name: string }
type GameData = {
  player: { x: number; y: number; angle: number; speed: number; laps: number; progress: number }
  rivals: Racer[]
  elapsed: number
  lastFrame: number
}
type Standing = { name: string; score: number; gap: number }
type Control = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'w' | 'a' | 's' | 'd' | ' '

const WORLD_WIDTH = 900
const WORLD_HEIGHT = 560
const CENTER_X = 450
const CENTER_Y = 280
const TRACK_RX = 300
const TRACK_RY = 174
const TOTAL_LAPS = 3

const createGame = (): GameData => ({
  player: { x: CENTER_X, y: CENTER_Y - TRACK_RY, angle: 0, speed: 0, laps: 0, progress: 0 },
  rivals: [
    { angle: -2.35, speed: 0, laps: 0, color: '#58c7b1', name: 'Menta' },
    { angle: 0.1, speed: 0, laps: 0, color: '#a991e8', name: 'Ibolya' },
    { angle: 2.4, speed: 0, laps: 0, color: '#55a7e6', name: 'Kék Villám' },
  ],
  elapsed: 0,
  lastFrame: 0,
})

const progressAt = (angle: number) => {
  const progress = angle + Math.PI / 2
  return progress < 0 ? progress + Math.PI * 2 : progress
}

const drawCar = (context: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, glow = false) => {
  context.save()
  context.translate(x, y)
  context.rotate(angle)
  if (glow) {
    context.shadowColor = color
    context.shadowBlur = 18
  }
  context.fillStyle = '#171a19'
  context.fillRect(-10, -13, 9, 5)
  context.fillRect(6, -13, 9, 5)
  context.fillRect(-10, 8, 9, 5)
  context.fillRect(6, 8, 9, 5)
  context.beginPath()
  context.moveTo(20, 0)
  context.lineTo(13, -10)
  context.lineTo(-11, -10)
  context.lineTo(-17, -6)
  context.lineTo(-18, 6)
  context.lineTo(-11, 10)
  context.lineTo(13, 10)
  context.closePath()
  context.fillStyle = color
  context.fill()
  context.shadowBlur = 0
  context.fillStyle = '#202b2b'
  context.beginPath()
  context.moveTo(8, -7)
  context.lineTo(3, -5)
  context.lineTo(3, 5)
  context.lineTo(8, 7)
  context.closePath()
  context.fill()
  context.fillRect(-8, -7, 8, 14)
  context.fillStyle = '#f9edb7'
  context.fillRect(15, -7, 3, 4)
  context.fillRect(15, 3, 3, 4)
  context.fillStyle = '#f07a61'
  context.fillRect(-17, -6, 2, 4)
  context.fillRect(-17, 2, 2, 4)
  context.restore()
}

const drawTrack = (context: CanvasRenderingContext2D, game: GameData, speedKph: number) => {
  context.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
  context.fillStyle = '#17221d'
  context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)

  context.fillStyle = 'rgba(177, 205, 166, .07)'
  for (let x = 20; x < WORLD_WIDTH; x += 38) {
    for (let y = 18; y < WORLD_HEIGHT; y += 38) {
      context.beginPath()
      context.arc(x, y, 1, 0, Math.PI * 2)
      context.fill()
    }
  }

  context.beginPath()
  context.ellipse(CENTER_X, CENTER_Y, TRACK_RX, TRACK_RY, 0, 0, Math.PI * 2)
  context.strokeStyle = '#111715'
  context.lineWidth = 128
  context.stroke()
  context.strokeStyle = '#d4cbb1'
  context.lineWidth = 119
  context.stroke()
  context.strokeStyle = '#48504b'
  context.lineWidth = 108
  context.stroke()
  context.setLineDash([17, 20])
  context.strokeStyle = 'rgba(241, 238, 216, .5)'
  context.lineWidth = 2
  context.stroke()
  context.setLineDash([])

  context.beginPath()
  context.ellipse(CENTER_X, CENTER_Y, TRACK_RX - 55, TRACK_RY - 55, 0, 0, Math.PI * 2)
  context.fillStyle = '#284638'
  context.fill()
  context.strokeStyle = '#a6b99b'
  context.lineWidth = 2
  context.stroke()

  context.fillStyle = 'rgba(184, 209, 157, .14)'
  for (let index = 0; index < 17; index += 1) {
    const angle = (index / 17) * Math.PI * 2
    const x = CENTER_X + (TRACK_RX - 86) * Math.cos(angle)
    const y = CENTER_Y + (TRACK_RY - 57) * Math.sin(angle)
    context.beginPath()
    context.arc(x, y, 7 + (index % 3) * 2, 0, Math.PI * 2)
    context.fill()
  }

  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 2; column += 1) {
      context.fillStyle = (row + column) % 2 === 0 ? '#f5f0df' : '#28312d'
      context.fillRect(CENTER_X - 7 + column * 7, CENTER_Y - TRACK_RY - 54 + row * 14, 7, 14)
    }
  }

  const elapsedPulse = (game.elapsed * 42) % 1
  context.fillStyle = 'rgba(255, 255, 255, .17)'
  context.beginPath()
  context.arc(CENTER_X, CENTER_Y - TRACK_RY, 13 + elapsedPulse * 18, 0, Math.PI * 2)
  context.fill()

  game.rivals.forEach((rival) => {
    const x = CENTER_X + TRACK_RX * Math.cos(rival.angle)
    const y = CENTER_Y + TRACK_RY * Math.sin(rival.angle)
    const direction = Math.atan2(TRACK_RY * Math.cos(rival.angle), -TRACK_RX * Math.sin(rival.angle))
    drawCar(context, x, y, direction, rival.color)
  })

  drawCar(context, game.player.x, game.player.y, game.player.angle, '#ff715b', true)
  context.fillStyle = '#e6e5d7'
  context.font = '700 10px sans-serif'
  context.textAlign = 'center'
  context.fillText(`${String(Math.round(speedKph)).padStart(3, '0')} KM/H`, CENTER_X, CENTER_Y + 8)
  context.fillStyle = 'rgba(230, 229, 215, .56)'
  context.font = '700 8px sans-serif'
  context.letterSpacing = '1px'
  context.fillText('PIT LANE', CENTER_X, CENTER_Y + 21)
}

const readBestTime = () => {
  try {
    const value = Number(localStorage.getItem('dune-circuit-best'))
    return value > 0 ? value : null
  } catch {
    return null
  }
}

const formatTime = (time: number) => {
  const minutes = Math.floor(time / 60)
  const seconds = Math.floor(time % 60)
  const hundredths = Math.floor((time % 1) * 100)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`
}

const App = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<GameData | null>(null)
  const keysRef = useRef(new Set<Control>())
  const modeRef = useRef<GameMode>('ready')
  const [mode, setMode] = useState<GameMode>('ready')
  const [speed, setSpeed] = useState(0)
  const [lap, setLap] = useState(1)
  const [raceTime, setRaceTime] = useState(0)
  const [position, setPosition] = useState(4)
  const [standings, setStandings] = useState<Standing[]>([
    { name: 'Menta', score: 5.52, gap: 0 },
    { name: 'Kék Villám', score: 3.97, gap: 1.78 },
    { name: 'Ibolya', score: 1.67, gap: 4.43 },
    { name: 'TE', score: 0, gap: 6.35 },
  ])
  const [bestTime, setBestTime] = useState<number | null>(readBestTime)

  const setGameMode = (nextMode: GameMode) => {
    modeRef.current = nextMode
    setMode(nextMode)
  }

  const startRace = () => {
    const game = createGame()
    game.lastFrame = performance.now()
    gameRef.current = game
    keysRef.current.clear()
    setSpeed(0)
    setLap(1)
    setRaceTime(0)
    setPosition(4)
    setGameMode('racing')
  }

  const togglePause = () => {
    if (modeRef.current === 'racing') {
      keysRef.current.clear()
      setGameMode('paused')
    } else if (modeRef.current === 'paused') {
      if (gameRef.current) gameRef.current.lastFrame = performance.now()
      setGameMode('racing')
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    gameRef.current = createGame()

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect()
      const pixelRatio = window.devicePixelRatio || 1
      canvas.width = Math.round(bounds.width * pixelRatio)
      canvas.height = Math.round(bounds.height * pixelRatio)
      context.setTransform(canvas.width / WORLD_WIDTH, 0, 0, canvas.height / WORLD_HEIGHT, 0, 0)
    }
    const resizeObserver = new ResizeObserver(resizeCanvas)
    resizeObserver.observe(canvas)
    resizeCanvas()

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const control = key === ' ' || key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight' || key === 'w' || key === 'a' || key === 's' || key === 'd'
      if (control) event.preventDefault()
      if (key === 'Escape' || key === 'p') {
        if (modeRef.current === 'racing') togglePause()
        else if (modeRef.current === 'paused') togglePause()
      }
      if (key === ' ' && (modeRef.current === 'ready' || modeRef.current === 'finished')) {
        startRace()
        return
      }
      if (control) keysRef.current.add(key as Control)
    }
    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      keysRef.current.delete(key as Control)
    }
    const clearKeys = () => keysRef.current.clear()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)

    let frameId = 0
    let uiClock = 0
    const animate = (now: number) => {
      const game = gameRef.current
      if (game) {
        const delta = Math.min((now - (game.lastFrame || now)) / 1000, 0.04)
        game.lastFrame = now
        if (modeRef.current === 'racing') {
          const pressed = keysRef.current
          const up = pressed.has('ArrowUp') || pressed.has('w')
          const down = pressed.has('ArrowDown') || pressed.has('s')
          const left = pressed.has('ArrowLeft') || pressed.has('a')
          const right = pressed.has('ArrowRight') || pressed.has('d')
          const handbrake = pressed.has(' ')
          const player = game.player

          if (up) player.speed += 205 * delta
          else player.speed -= 44 * delta
          if (down) player.speed -= 350 * delta
          player.speed = Math.max(0, Math.min(player.speed, 280))

          const steering = Number(right) - Number(left)
          const grip = handbrake ? 1.65 : 2.45
          player.angle += steering * grip * (0.25 + player.speed / 280 * 0.75) * delta
          player.x += Math.cos(player.angle) * player.speed * delta
          player.y += Math.sin(player.angle) * player.speed * delta

          const trackDistance = Math.sqrt(((player.x - CENTER_X) / TRACK_RX) ** 2 + ((player.y - CENTER_Y) / TRACK_RY) ** 2)
          if (trackDistance < 0.79 || trackDistance > 1.23) player.speed = Math.max(32, player.speed - 180 * delta)
          if (trackDistance < 0.66 || trackDistance > 1.38) player.speed = Math.max(18, player.speed - 320 * delta)

          if (trackDistance >= 0.78 && trackDistance <= 1.24) {
            const currentProgress = progressAt(Math.atan2((player.y - CENTER_Y) / TRACK_RY, (player.x - CENTER_X) / TRACK_RX))
            if (player.progress > 5.3 && currentProgress < 0.9) {
              player.laps += 1
              setLap(Math.min(player.laps + 1, TOTAL_LAPS))
              if (player.laps >= TOTAL_LAPS) {
                const finalTime = game.elapsed
                const previousBest = readBestTime()
                if (!previousBest || finalTime < previousBest) {
                  setBestTime(finalTime)
                  try { localStorage.setItem('dune-circuit-best', String(finalTime)) } catch { /* Storage is optional. */ }
                }
                setGameMode('finished')
              }
            }
            player.progress = currentProgress
          }

          game.rivals.forEach((rival) => {
            const previousProgress = progressAt(rival.angle)
            rival.angle += 0.72 * delta
            if (rival.angle >= Math.PI) rival.angle -= Math.PI * 2
            const currentProgress = progressAt(rival.angle)
            if (previousProgress > 5.3 && currentProgress < 0.9) rival.laps += 1
          })
          game.elapsed += delta
        }

        drawTrack(context, game, game.player.speed * 0.47)

        if (now - uiClock > 100) {
          uiClock = now
          const racers = [
            { name: 'TE', score: game.player.laps * Math.PI * 2 + game.player.progress },
            ...game.rivals.map((rival) => ({ name: rival.name, score: rival.laps * Math.PI * 2 + progressAt(rival.angle) })),
          ].sort((first, second) => second.score - first.score)
          const leaderScore = racers[0].score
          setPosition(racers.findIndex((racer) => racer.name === 'TE') + 1)
          setStandings(racers.map((racer) => ({ ...racer, gap: (leaderScore - racer.score) * 1.2 })))
          setSpeed(Math.round(game.player.speed * 0.47))
          if (modeRef.current === 'racing') setRaceTime(game.elapsed)
        }
      }
      frameId = window.requestAnimationFrame(animate)
    }
    frameId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [])

  const holdControl = (control: Control) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      keysRef.current.add(control)
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerUp: () => keysRef.current.delete(control),
    onPointerCancel: () => keysRef.current.delete(control),
    onLostPointerCapture: () => keysRef.current.delete(control),
  })

  const progressWidth = Math.min(100, (lap - 1) / TOTAL_LAPS * 100)

  return (
    <main className="race-page">
      <header className="race-header">
        <a className="race-brand" href="#race" aria-label="Apex Club kezdőlap"><span className="brand-badge">A</span><span>APEX<span className="brand-muted">/CLUB</span></span></a>
        <div className="header-season"><span className="live-dot" />ARCADE SERIES <span className="season-divider">/</span> 01</div>
        <button className="sound-button" type="button" aria-label="Hang beállítások">♫ <span>HANG</span></button>
      </header>

      <section className="race-intro" id="race">
        <div><div className="race-eyebrow"><span /> ESTI FUTAM <span className="eyebrow-dash">/</span> 01. PÁLYA</div><h1>Dűne-kör<span>.</span></h1><p>Három kör. Négy versenyző. Te jössz.</p></div>
        <div className="race-badges"><span className="track-badge"><i>◉</i> TÓPARTI PÁLYA</span><span className="lap-badge">3 KÖR <i>·</i> SPRINT</span></div>
      </section>

      <section className="race-layout" aria-label="Autóverseny játék">
        <div className="game-column">
          <div className="game-frame">
            <canvas ref={canvasRef} className="race-canvas" aria-label="Felülnézetes autóverseny pálya" />
            <div className="race-hud">
              <div className="hud-cell lap-hud"><span>KÖR</span><strong>{String(Math.min(lap, TOTAL_LAPS)).padStart(2, '0')}<i> / {String(TOTAL_LAPS).padStart(2, '0')}</i></strong><div className="hud-progress"><span style={{ width: `${progressWidth}%` }} /></div></div>
              <div className="hud-cell time-hud"><span>FUTAMIDŐ</span><strong>{formatTime(raceTime)}</strong></div>
              <div className="hud-cell place-hud"><span>HELYEZÉS</span><strong><i>{String(position).padStart(2, '0')}</i><small> / 04</small></strong></div>
            </div>
            <div className="speed-hud"><span>KM/H</span><strong>{String(speed).padStart(3, '0')}</strong><div className="speed-ticks"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i className={speed > 120 ? 'lit' : ''} /><i className={speed > 180 ? 'lit' : ''} /><i className={speed > 220 ? 'lit' : ''} /></div></div>

            {mode !== 'racing' && <div className={`race-overlay ${mode}`}><div className="overlay-card"><span className="overlay-kicker">{mode === 'ready' ? 'A MOTOR JÁR' : mode === 'paused' ? 'BOXKIÁLLÁS' : 'CÉLBA ÉRTÉL'}</span><h2>{mode === 'ready' ? <>Készen<br />állsz?</> : mode === 'paused' ? <>Futam<br />szünetel</> : <>Szép<br />vezetés.</>}</h2><p>{mode === 'ready' ? 'Nyomd a gázt, tartsd az ívet.' : mode === 'paused' ? 'A pálya megvár.' : `${formatTime(raceTime)} alatt teljesítetted a futamot.`}</p><button className="start-button" type="button" onClick={mode === 'paused' ? togglePause : startRace}><span>{mode === 'paused' ? '▶' : mode === 'finished' ? '↻' : '▶'}</span>{mode === 'ready' ? 'RAJT!' : mode === 'paused' ? 'FOLYTATÁS' : 'ÚJ FUTAM'}</button><span className="overlay-key">{mode === 'ready' ? 'VAGY NYOMD MEG A SZÓKÖZT' : 'ESC A SZÜNETHEZ'}</span></div></div>}
            <div className="course-mark"><span>01</span><i /><span>LAKE LOOP</span></div>
          </div>

          <div className="controls-row">
            <div className="keyboard-guide"><span className="guide-label">IRÁNYÍTÁS</span><span className="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span className="guide-text">vagy nyilak <i>·</i> szóköz: kézifék</span></div>
            <button className="pause-button" type="button" onClick={togglePause} disabled={mode === 'ready' || mode === 'finished'}><span>Ⅱ</span> SZÜNET <kbd>ESC</kbd></button>
          </div>

          <div className="touch-controls" aria-label="Érintős vezetés">
            <div className="touch-steering"><button type="button" aria-label="Kormányzás balra" {...holdControl('ArrowLeft')}>←</button><button type="button" aria-label="Kormányzás jobbra" {...holdControl('ArrowRight')}>→</button></div>
            <div className="touch-pedals"><button className="brake-pedal" type="button" aria-label="Fék" {...holdControl('ArrowDown')}>FÉK</button><button className="gas-pedal" type="button" aria-label="Gáz" {...holdControl('ArrowUp')}>GÁZ <span>↑</span></button></div>
          </div>
        </div>

        <aside className="race-sidebar">
          <section className="standings-panel"><div className="panel-heading"><div><span>LIVE TIMING</span><h2>Állás</h2></div><span className="live-pill"><i /> LIVE</span></div>{standings.map((standing, index) => { const player = standing.name === 'TE'; const style = player ? 'player-color' : standing.name === 'Menta' ? 'mint-color' : standing.name === 'Ibolya' ? 'violet-color' : 'blue-color'; const garage = player ? 'GARÁZS 04' : standing.name === 'Menta' ? 'GARÁZS 02' : standing.name === 'Ibolya' ? 'GARÁZS 03' : 'GARÁZS 01'; return <div className={`driver-row ${player && index === 0 ? 'player-leading' : ''}`} key={standing.name}><span className="driver-position">{String(index + 1).padStart(2, '0')}</span><span className={`driver-color ${style}`} /><span className="driver-name"><strong>{standing.name}</strong><small>{garage}</small></span><span className="driver-time">{standing.gap < 0.01 ? 'LEAD' : `+ ${standing.gap.toFixed(2)}`}</span></div> })}</section>
          <section className="best-panel"><span className="panel-label">SAJÁT REKORD</span><div className="best-time">{bestTime ? formatTime(bestTime) : '--:--.--'}<span>PB</span></div><div className="record-footer"><span><i /> {bestTime ? 'A legjobb köröd' : 'Még nincs mért idő'}</span><span>◷</span></div></section>
          <section className="weather-panel"><div className="weather-top"><span className="panel-label">PÁLYAÁLLAPOT</span><span className="weather-icon">☾</span></div><strong>Éjszakai futam</strong><div className="weather-stats"><span><i>◌</i> SZÁRAZ</span><span><i>↗</i> 18°</span><span><i>≋</i> 4 KM/H</span></div><div className="weather-rule"><span /></div></section>
          <div className="sponsor-mark"><span>INDEPENDENT RACING</span><strong>NO <i>SHORTCUTS.</i></strong></div>
        </aside>
      </section>

      <footer className="race-footer"><span>© APEX CLUB <i>·</i> ARCADE SERIES 2026</span><span><i className="footer-status" /> MINDEN RENDSZER ÜZEMEL</span><span>TERVEZTEK <b>AZ ÉJSZAKÁRA</b></span></footer>
    </main>
  )
}

export default App