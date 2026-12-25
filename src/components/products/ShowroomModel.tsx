import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Html, Lightformer, TrackballControls, useProgress } from '@react-three/drei'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three'
import { Suspense, useMemo, useRef, useState } from 'react'

function Loading() {
  const { progress } = useProgress()
  return <Html center><span className="showroom-model-status">Loading model… {Math.round(progress)}%</span></Html>
}

function ProductModel({url,rotate,reduced}:{url:string;rotate:boolean;reduced:boolean}) {
  const {scene}=useLoader(GLTFLoader,url)
  const {object,center,scale}=useMemo(()=>{
    const object=scene.clone()
    const bounds=new Box3().setFromObject(object)
    const size=bounds.getSize(new Vector3())
    return {object,center:bounds.getCenter(new Vector3()).negate(),scale:2.15/(Math.max(size.x,size.y,size.z)||1)}
  },[scene])
  const pivot=useRef<import('three').Group>(null)
  useFrame((_,delta)=>{
    if(rotate && !reduced && pivot.current) pivot.current.rotation.y+=delta*.35
  })
  return <Float enabled={!reduced} speed={1.25} rotationIntensity={0} floatIntensity={.22}>
    <group ref={pivot}><group scale={scale}><primitive object={object} position={center}/></group></group>
  </Float>
}

export default function ShowroomModel({url,reduced}:{url:string;reduced:boolean}){
  const view=useRef<HTMLDivElement>(null)
  const [rotate,setRotate]=useState(false)
  const [reset,setReset]=useState(0)
  const [notice,setNotice]=useState('')
  async function fullscreen(){
    try {
      if(document.fullscreenElement===view.current) await document.exitFullscreen()
      else await view.current?.requestFullscreen()
      setNotice('')
    } catch { setNotice('Fullscreen is unavailable in this browser.') }
  }
  return <div className="showroom-viewer" ref={view}>
    <div className="showroom-canvas" aria-label="Interactive product model">
      <Canvas key={reset} fallback={<p>3D rendering is unavailable.</p>} dpr={[1,1.4]} camera={{position:[0,.35,4],fov:42}}>
        <ambientLight intensity={.7}/>
        <directionalLight position={[3,5,4]} intensity={2.2}/>
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={3} position={[0,4,-2]} rotation={[Math.PI/2,0,0]} scale={[6,3,1]}/>
          <Lightformer intensity={2} position={[-4,0,1]} rotation={[0,Math.PI/2,0]} scale={[4,2,1]}/>
          <Lightformer intensity={1.5} position={[4,2,3]} rotation={[0,-Math.PI/3,0]} scale={[3,4,1]}/>
        </Environment>
        <Suspense fallback={<Loading/>}>
          <ProductModel url={url} rotate={rotate} reduced={reduced}/>
          <ContactShadows position={[0,-1.2,0]} opacity={.45} scale={5} blur={2.6} resolution={128} far={3} frames={1}/>
        </Suspense>
        <TrackballControls noPan staticMoving={reduced} dynamicDampingFactor={.14} minDistance={1.8} maxDistance={8}/>
      </Canvas>
    </div>
    <div className="showroom-model-controls" aria-label="3D view controls">
      {!reduced && <button type="button" aria-pressed={rotate} onClick={()=>setRotate(value=>!value)}>Auto-rotate</button>}
      <button type="button" onClick={()=>{setRotate(false);setReset(n=>n+1)}}>Reset view</button>
      <button type="button" onClick={fullscreen}>Fullscreen</button>
    </div>
    {notice&&<p role="status">{notice}</p>}
  </div>
}
