export type Plan = 'free' | 'pro'
export type Template = 'blur-bg' | 'webcam-top'
export type WebcamCorner = 'tl' | 'tr' | 'bl' | 'br'
export type SegmentDuration = 30 | 45 | 58
export type ClipMode = 'ai-highlights' | 'batch-split'
export type SubtitleColor = 'yellow' | 'green' | 'cyan'

export interface WordTimestamp {
  word: string
  start: number
  end: number
}

export interface AIHighlight {
  id: string
  start: number
  end: number
  title: string
  viralityScore: number
  reason: string
  words?: WordTimestamp[]
  selected: boolean
}

export interface RenderSettings {
  template: Template
  webcamCorner: WebcamCorner
  uniqualize: boolean
  batchSplit: boolean
  segmentDuration: SegmentDuration
  clipMode: ClipMode
  burnSubtitles: boolean
  subtitleColor: SubtitleColor
  plan: Plan
  watermark?: boolean
  videoDuration?: number
  highlights?: AIHighlight[]
  activeHighlight?: AIHighlight
}

export interface ClipResult {
  id: string
  blob: Blob
  filename: string
  url: string
  title?: string
  viralityScore?: number
}

export interface ProgressState {
  active: boolean
  ratio: number
  stage: string
  current: number
  total: number
}

export interface UserState {
  user: { id: string; email: string; plan: Plan } | null
  dailyRenders: number
  loading: boolean
}
