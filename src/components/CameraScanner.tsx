import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader } from '@zxing/browser'
import type { IScannerControls } from '@zxing/browser'
import { Camera, CameraOff } from 'lucide-react'

export default function CameraScanner({ onResult }: { onResult: (value: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const requestIdRef = useRef(0)
  const [active, setActive] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    requestIdRef.current += 1
    controlsRef.current?.stop()
  }, [])

  const stop = () => {
    requestIdRef.current += 1
    controlsRef.current?.stop()
    controlsRef.current = null
    setActive(false)
  }

  const start = async () => {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || !videoRef.current) {
      setError('Camera scanning is unavailable in this browser. Enter the booking code below instead.')
      return
    }
    const requestId = ++requestIdRef.current
    try {
      const reader = new BrowserQRCodeReader()
      const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, result => {
        if (!result) return
        requestIdRef.current += 1
        controlsRef.current?.stop()
        controlsRef.current = null
        setActive(false)
        onResult(result.getText())
      })
      if (requestId !== requestIdRef.current) {
        controls.stop()
        return
      }
      controlsRef.current = controls
      setActive(true)
    } catch (cause) {
      if (requestId !== requestIdRef.current) return
      setActive(false)
      setError(cause instanceof Error ? cause.message : 'Camera permission was denied. Use the manual code field below.')
    }
  }

  return <div className="camera-scanner">
    <video ref={videoRef} className={active ? 'camera-video active' : 'camera-video'} muted playsInline aria-label="Live QR scanner preview" />
    {error && <p className="camera-error" role="status">{error}</p>}
    <button className="button-quiet full-width-button" onClick={active ? stop : () => void start()}>
      {active ? <CameraOff size={16} /> : <Camera size={16} />}
      {active ? 'Stop camera' : 'Scan with camera'}
    </button>
  </div>
}
