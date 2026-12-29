import { file, config } from '@/lib/store'
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (/^[a-f0-9-]{36}$/.test(id) && JSON.stringify(await config()).includes('/api/photo/' + id)) {
    const photo = await file(id, 'get')
    if (photo)
      return new Response(photo, {
        headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=300' },
      })
  }
  return new Response(null, { status: 404 })
}
