import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const alt = 'HelloPx, tu recepcionista virtual con IA y voz natural'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), 'public/logo.png'))
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`

  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#f6f8fa', padding: '54px', color: '#18181b' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid #dce8ec', borderRadius: '28px', background: '#fff', padding: '52px 64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <img src={logoSrc} width={64} height={64} alt="Símbolo de HelloPx" />
          <div style={{ display: 'flex', fontSize: 42, fontWeight: 700, letterSpacing: '-2px' }}>Hello<span style={{ color: '#258db0' }}>Px</span></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '930px' }}>
          <div style={{ fontSize: 61, lineHeight: 1.12, letterSpacing: '-2.7px', fontWeight: 650 }}>Tu recepcionista virtual con IA y voz natural</div>
          <div style={{ fontSize: 27, lineHeight: 1.4, color: '#52525b' }}>Para consultorios y clínicas, las 24 horas del día.</div>
        </div>
        <div style={{ width: '92px', height: '7px', borderRadius: '4px', background: '#258db0' }} />
      </div>
    </div>,
    { ...size },
  )
}
