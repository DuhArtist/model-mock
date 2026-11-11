import { SHARED_PACKAGE_VERSION } from '@duhartist/shared'

function App() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>DuhArtist — Web</h1>
      <p>Frontend is running.</p>
      <p>Shared package version: <code>{SHARED_PACKAGE_VERSION}</code></p>
    </div>
  )
}

export default App
