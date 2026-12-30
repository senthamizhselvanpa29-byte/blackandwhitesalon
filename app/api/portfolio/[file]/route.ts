import { readFile } from 'node:fs/promises'
import { portfolioFile } from '@/lib/portfolio'
import { config, local } from '@/lib/store'
import { media } from '@/lib/media'

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const id = file.split('.')[0]
  const source = portfolioFile(file)
  if (!source || !media.some((m) => m.id === id) || (!local && !(await config()).approved.includes(id)))
    return new Response(null, { status: 404 })
  const bytes = await readFile(source)
  const headers = new Headers({
    'Content-Type': file.endsWith('.mp4') ? 'video/mp4' : 'image/webp',
    'Cache-Control': 'private, max-age=300',
    'Accept-Ranges': 'bytes',
  })
  const range = req.headers.get('range')
  if (!range) return new Response(bytes, { headers })
  const match = /^bytes=(\d*)-(\d*)$/.exec(range)
  const from = match?.[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match?.[2]))
  const to = match?.[1] && match[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1
  if (!match || from > to)
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + bytes.length } })
  headers.set('Content-Range', 'bytes ' + from + '-' + to + '/' + bytes.length)
  return new Response(bytes.subarray(from, to + 1), { status: 206, headers })
}
