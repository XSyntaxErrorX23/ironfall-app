import { frames } from '../src/frames.js'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { writeFile, mkdir } from 'node:fs/promises'

const server = await createServer({ server: { host: '127.0.0.1', port: 5195, open: false } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  const page = await browser.newPage()
  // An empty page on the local dev origin provides CanvasTexture support.
  await page.route('**/export.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'export.html')
  await mkdir('models', { recursive: true })
  for (const frame of Object.keys(frames)) {
    const { data, triangles, low } = await page.evaluate(async (frame) => {
      const { createKestrel } = await import('/src/kestrel.js')
      const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
      const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
      const { mergeVertices } = await import(
        '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
      )
      const mech = createKestrel()
      mech.configure({ frame })
      mech.pose(0)
      const { root } = mech
      let low = 0
      mech.setDetail(false)
      root.traverseVisible((o) => {
        if (o.isMesh) low += (o.geometry.index || o.geometry.attributes.position).count / 3
      })
      mech.setDetail(true)
      root.traverse((o) => {
        if (o.isSprite) o.visible = false
        if (o.isMesh && !o.geometry.index) o.geometry = mergeVertices(o.geometry, 1e-5)
      })
      const bytes = await new GLTFExporter().parseAsync(root, { binary: true })
      const check = await new GLTFLoader().parseAsync(bytes, '')
      let triangles = 0
      check.scene.traverse((o) => {
        if (o.isMesh) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3
      })
      if (triangles < 100000 || triangles > 150000 || low >= triangles * 0.7)
        throw Error('Geometry budget failed for ' + frame + ' ' + triangles + ' / ' + low)
      if (!triangles || !check.scene.getObjectByName('Head')) throw Error('Missing geometry or pivots')
      const reader = new FileReader()
      const data = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(new Blob([bytes]))
      })
      return { data, triangles, low }
    }, frame)
    await writeFile('models/' + frame + '.glb', Buffer.from(data, 'base64'))
    console.log(frame + ' verified GLB ' + triangles + ' triangles, reduced model ' + low)
  }
} finally {
  await browser?.close()
  await server.close()
}
