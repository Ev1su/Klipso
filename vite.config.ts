import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.GROQ_API_KEY = env.GROQ_API_KEY || process.env.GROQ_API_KEY || ''
  process.env.GEMINI_API_KEY = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || ''

  return {
    plugins: [
      react(),
      {
        name: 'local-api-analyze-middleware',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith('/api/analyze')) {
              try {
                const analyzePath = path.resolve(process.cwd(), 'api/analyze.ts')
                const { handleAnalyze } = await import(analyzePath)
                return handleAnalyze(req, res)
              } catch (err) {
                console.error('[Vite Local API Middleware Error]', err)
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'MIDDLEWARE_ERROR', message: String(err) }))
                return
              }
            }
            next()
          })
        },
      },
    ],
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
    optimizeDeps: {
      exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
    },
    server: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
  }
})
