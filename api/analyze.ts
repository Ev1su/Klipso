import type { IncomingMessage, ServerResponse } from 'http'

interface WordItem {
  word: string
  start: number
  end: number
}

interface HighlightItem {
  start: number
  end: number
  title: string
  viralityScore: number
  reason: string
}

export async function handleAnalyze(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    res.statusCode = 200
    res.end()
    return
  }

  if (req.method !== 'POST') {
    res.statusCode = 405
    res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED', message: 'Only POST is supported' }))
    return
  }

  const groqApiKey = process.env.GROQ_API_KEY
  const geminiApiKey = process.env.GEMINI_API_KEY

  if (!groqApiKey || !geminiApiKey) {
    res.statusCode = 200
    res.end(
      JSON.stringify({
        error: 'KEYS_MISSING',
        message: 'GROQ_API_KEY или GEMINI_API_KEY не заданы в .env. Будет запущен локальный Web Audio API анализ.',
        hasSpeech: false,
      })
    )
    return
  }

  try {
    const chunks: Buffer[] = []
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
    }
    const audioBuffer = Buffer.concat(chunks)

    if (audioBuffer.length === 0) {
      res.statusCode = 400
      res.end(JSON.stringify({ error: 'EMPTY_AUDIO', message: 'No audio received' }))
      return
    }

    // 1. Groq Whisper API
    const groqForm = new FormData()
    const audioBlob = new Blob([audioBuffer], { type: 'audio/mp3' })
    groqForm.append('file', audioBlob, 'audio.mp3')
    groqForm.append('model', 'whisper-large-v3-turbo')
    groqForm.append('response_format', 'verbose_json')
    groqForm.append('timestamp_granularities[]', 'word')

    const whisperResponse = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: groqForm,
    })

    if (!whisperResponse.ok) {
      const errText = await whisperResponse.text()
      console.error('[Groq Whisper Error]', whisperResponse.status, errText)
      res.statusCode = 200
      res.end(
        JSON.stringify({
          error: 'WHISPER_ERROR',
          message: `Ошибка Groq Whisper: ${errText.slice(0, 150)}`,
          hasSpeech: false,
        })
      )
      return
    }

    const whisperData = (await whisperResponse.json()) as {
      text?: string
      words?: WordItem[]
      segments?: Array<{ text: string; start: number; end: number }>
    }

    const words: WordItem[] = whisperData.words || []
    const fullText = (whisperData.text || '').trim()

    // 2. Check if speech exists
    if (words.length < 10 && fullText.split(/\s+/).length < 10) {
      res.statusCode = 200
      res.end(
        JSON.stringify({
          hasSpeech: false,
          message: 'Речь не обнаружена или слишком короткая. Переключаем на поиск экшена по звуку (AudioPeakService).',
          words,
          text: fullText,
        })
      )
      return
    }

    // 3. Format transcript with timestamps for Gemini
    const transcriptSample = words
      .map((w) => `[${w.start.toFixed(1)}s - ${w.end.toFixed(1)}s] ${w.word}`)
      .join(' ')

    const totalDuration = words.length > 0 ? words[words.length - 1].end : 60

    const geminiPrompt = `You are an elite viral video editor and content strategist (like OpusClip and Submagic).
Analyze this speech transcript with word-level timestamps.

Total speech duration: ~${Math.round(totalDuration)}s.
Transcript with timestamps:
${transcriptSample}

Task:
Select between 3 and 6 of the absolute most engaging, hilarious, emotional, dramatic, or punchy moments.
Rules:
1. Each moment must be between 25 and 58 seconds long (start and end in seconds).
2. Never exceed 58 seconds duration (ideal for TikTok/Reels/Shorts).
3. Invent a click-worthy hook title in the same language as the transcript (1 short punchy line with emoji).
4. Assign a realistic virality score from 75 to 98.
5. Provide a 1-sentence reason why this clip will hook viewers.

Return ONLY a strict JSON array matching this exact schema:
[
  {
    "start": 12.5,
    "end": 44.0,
    "title": "...",
    "viralityScore": 94,
    "reason": "..."
  }
]`

    let geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: geminiPrompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      }
    )

    if (!geminiRes.ok) {
      console.warn('[Gemini 2.5-flash failed, trying gemini-1.5-flash]')
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: geminiPrompt }] }],
            generationConfig: {
              temperature: 0.3,
              responseMimeType: 'application/json',
            },
          }),
        }
      )
    }

    let highlights: HighlightItem[] = []

    if (geminiRes.ok) {
      const geminiData = (await geminiRes.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      const rawJson = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '[]'
      try {
        highlights = JSON.parse(rawJson)
      } catch (err) {
        console.error('[Gemini JSON Parse Error]', err, rawJson)
      }
    }

    // Fallback if Gemini returned empty
    if (highlights.length === 0) {
      const segLen = Math.min(45, Math.max(25, Math.floor(totalDuration / 3)))
      for (let s = 0; s + segLen <= totalDuration && highlights.length < 4; s += segLen) {
        highlights.push({
          start: s,
          end: s + segLen,
          title: `🔥 Лучший момент #${highlights.length + 1}`,
          viralityScore: 88,
          reason: 'Ключевой сюжетный сегмент речи',
        })
      }
    }

    res.statusCode = 200
    res.end(
      JSON.stringify({
        hasSpeech: true,
        words,
        highlights,
        text: fullText,
      })
    )
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown server error'
    console.error('[Analyze API Error]', err)
    res.statusCode = 500
    res.end(JSON.stringify({ error: 'SERVER_ERROR', message: msg, hasSpeech: false }))
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleAnalyze(req, res)
}
