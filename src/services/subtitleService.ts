import type { WordTimestamp, SubtitleColor } from '../types'

function formatAssTime(sec: number): string {
  const totalCs = Math.max(0, Math.round(sec * 100))
  const cs = totalCs % 100
  const totalSec = Math.floor(totalCs / 100)
  const s = totalSec % 60
  const totalMin = Math.floor(totalSec / 60)
  const m = totalMin % 60
  const h = Math.floor(totalMin / 60)

  return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`
}

function getHighlightColorAss(color: SubtitleColor): string {
  switch (color) {
    case 'yellow':
      return '&H00FFFF&' // Yellow in ASS &HAABBGGRR&
    case 'green':
      return '&H55FF55&' // Neon green in ASS
    case 'cyan':
      return '&HFFF500&' // Electric cyan in ASS
    default:
      return '&H00FFFF&'
  }
}

export function generateTikTokAssSubtitles(
  words: WordTimestamp[],
  clipStart: number,
  clipEnd: number,
  resolution: { width: number; height: number },
  highlightColor: SubtitleColor = 'yellow'
): string {
  const is1080 = resolution.width >= 1080
  const resX = is1080 ? 1080 : 720
  const resY = is1080 ? 1920 : 1280
  const fontSize = is1080 ? 72 : 54
  const marginV = is1080 ? 380 : 260
  const outline = is1080 ? 5 : 3.5

  const activeColor = getHighlightColorAss(highlightColor)
  const normalColor = '&HFFFFFF&'

  const clipWords = words
    .filter((w) => w.end > clipStart && w.start < clipEnd)
    .map((w) => ({
      word: w.word.trim().toUpperCase(),
      start: Math.max(0, w.start - clipStart),
      end: Math.min(clipEnd - clipStart, w.end - clipStart),
    }))
    .filter((w) => w.word.length > 0 && w.end > w.start)

  const header = `[Script Info]
Title: Klipso Dynamic TikTok Subtitles
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: ${resX}
PlayResY: ${resY}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTok,Montserrat Bold,${fontSize},&H00FFFFFF,&H0000FFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,${outline},2,2,40,40,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`

  if (clipWords.length === 0) {
    return header
  }

  const events: string[] = []
  const GROUP_SIZE = 3

  for (let i = 0; i < clipWords.length; i += GROUP_SIZE) {
    const group = clipWords.slice(i, i + GROUP_SIZE)
    if (group.length === 0) continue

    for (let currentIdx = 0; currentIdx < group.length; currentIdx++) {
      const activeWord = group[currentIdx]
      const nextWord = group[currentIdx + 1]

      const eventStart = activeWord.start
      const eventEnd = nextWord ? Math.max(eventStart + 0.15, nextWord.start) : activeWord.end

      if (eventEnd <= eventStart) continue

      const formattedWords = group.map((w, idx) => {
        if (idx === currentIdx) {
          return `{\\c${activeColor}}${w.word}`
        } else {
          return `{\\c${normalColor}}${w.word}`
        }
      })

      const text = formattedWords.join(' ')
      const tStart = formatAssTime(eventStart)
      const tEnd = formatAssTime(eventEnd)

      events.push(`Dialogue: 0,${tStart},${tEnd},TikTok,,0,0,0,,${text}`)
    }
  }

  return header + events.join('\n') + '\n'
}
