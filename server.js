import express from 'express'
import studentRoutes from './src/routes/studentRoutes.js'
import path from 'path'
import { fileURLToPath } from 'url'
import { supabase } from './src/db.js'
import authRoutes from './src/routes/authRoutes.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))
app.use('/api/students', studentRoutes)
app.use('/auth', authRoutes)

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

const clients = []
// 1. Endpoint SSE: browser connect ke sini untuk dengar update dari server
app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()
  clients.push(res)
  console.log('SSE client connected. Total:', clients.length)
  req.on('close', () => {
    console.log('SSE client disconnected')
    const index = clients.indexOf(res)
    if (index !== -1) clients.splice(index, 1)
  })
})

// 2. Subscribe ke perubahan database di Supabase
const channel = supabase
  .channel('realtime-students')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'students' },
    (payload) => {
      console.log('Realtime Event:', payload.eventType)
      console.log('New:', payload.new)
      console.log('Old:', payload.old)
      // Kirim ke semua client yang connect ke /events
      const data = `data: ${JSON.stringify(payload)}\n\n`
      clients.forEach((res) => res.write(data))
    }
  )
  .subscribe((status) => {
    console.log('Supabase channel status:', status)
  })

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})

