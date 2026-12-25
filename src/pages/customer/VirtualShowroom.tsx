import { Component, lazy, Suspense, useEffect, useRef, useState, useMemo, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Photo } from '@/components/products/Photo'
import { useCatalogData } from '@/hooks/useCatalogData'
import { useApp } from '@/context/AppContext'
import { formatINR } from '@/lib/utils'
import { showroomAssets } from '@/data/showroomModels'
import './showroom.css'

const tabs=['Showcase','Colours','Features','Specifications','Overview'] as const
const components: Record<string,RegExp>={
  Headphones:/earcup|headband|driver|controls/i,
  'True Wireless Earbuds':/charging.case|earbud|controls/i,
  'Smart Watches':/dial|display|strap|fitness/i,
  Neckbands:/earbud|controls|charging.port/i,
  'Wireless Speakers':/grille|button|port|lighting/i,
}
const Model=lazy(()=>import('@/components/products/ShowroomModel'))
class ModelFallback extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?this.props.fallback:this.props.children}
}

export default function ExperienceStudio(){
  const {products,isLoading}=useCatalogData()
  const {compareIds,toggleCompare,reducedMotion}=useApp()
  const osReduced=useReducedMotion()
  const reduce=reducedMotion || osReduced
  const [tab,setTab]=useState<typeof tabs[number]>('Overview')
  const [angle,setAngle]=useState(0)
  const [direction,setDirection]=useState(1)

  const [category,setCategory]=useState('')
  const [index,setIndex]=useState(0)
  const [query,search]=useState('')
  const [min,setMin]=useState(''),[max,setMax]=useState('')
  const [availabilityFilter,setAvailability]=useState(''),[feature,setFeature]=useState('')
  const [variantId,setVariant]=useState('')
  const [showModel,setModel]=useState(false)
  const categories=[...new Set(products.map(p=>p.category))]
  const features=useMemo(()=>[...new Set(products.flatMap(p=>Object.keys(p.raw_specifications || {})))].sort(),[products])
  const items=useMemo(()=>products.filter(p=>{
    const price=p.catalogPrice
    const spec=feature ? p.raw_specifications?.[feature]?.trim() : ''
    return (!category || p.category===category) && (!query.trim() || (p.name+' '+p.category).toLowerCase().includes(query.trim().toLowerCase())) &&
      (!min || (price!=null && price>=Number(min))) && (!max || (price!=null && price<=Number(max))) &&
      (!availabilityFilter || p.catalogInStock===(availabilityFilter==='in')) &&
      (!feature || (!!spec && !/^(no|none|false|not available|n\/a|not supported)$/i.test(spec)))
  }),[products,category,query,min,max,availabilityFilter,feature])
  function resetSelection(){setIndex(0);setVariant('');setAngle(0);setModel(false)}
  const product=items[index % Math.max(items.length,1)]
  function step(direction:number){
    if(!items.length)return
    setIndex(i=>(i+direction+items.length)%items.length)
    setAngle(0);setDirection(direction);setVariant('');setModel(false)
  }
  const variant=product?.variants?.find(v=>v.variant_id===variantId)
  const gallery=[...new Set([product?.image_url,...(product?.gallery_images || [])].filter((url):url is string=>Boolean(url)))]
  const component=components[product?.category || '']
  const closeup=component && gallery.find(url=>component.test(url.split('/').pop()?.split('?')[0] || '') && /close.?up|detail/i.test(url))
  const image=tab==='Features' && closeup ? closeup : variantId
    ? variant?.image_url || variant?.local_image_path : gallery[angle] || gallery[0]
  const nextImage=gallery[(angle+1)%Math.max(gallery.length,1)]
  const nextProduct=items[(index+1)%Math.max(items.length,1)]?.image_url
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{for(const url of [image,nextImage,nextProduct]) if(url){const img=new Image();img.src=url}})
    return ()=>cancelAnimationFrame(frame)
  },[image,nextImage,nextProduct])
  // Variant imagery uses the selected catalog colour.
  const tint=variant?.color?.toLowerCase().split(/[^a-z]+/).find(word=>['red','blue','green','pink','purple','silver','gold','black','white','orange','brown','grey'].includes(word))

  const detail=product?'/product/'+encodeURIComponent(product.product_id)+(variantId?'?variant='+encodeURIComponent(variantId):''):''
  const photo=product && image?<Photo src={image} alt={product.name} className="showroom-image"/>:<span>Variant photo unavailable</span>
  const asset=product && showroomAssets[product.product_id]
  const model=variantId ? asset?.variants?.[variantId] : asset?.url || product?.model_3d_url
  const modelVisible=Boolean(showModel && model)
  const modelLabel=asset?.provenance==='approximate'?'View approximate 3D model':'View 3D model'
  const availability=variant?variant.in_stock:product?.catalogInStock
  const stock=availability==null?'Stock unconfirmed':availability?'In Stock':'Out of Stock'
  const price=variant?variant.price:product?.catalogPrice
  const specs=Object.entries(product?.raw_specifications || {}).filter(([,value])=>value && !/^(not available|n\/a)$/i.test(value))
  const stage=useRef<HTMLDivElement>(null)
  const wheel=useRef(0)
  const dragStart=useRef<number | null>(null)
  const ignoreTap=useRef(false)
  useEffect(()=>{
    if(reduce)return
    let frame=0
    const paint=()=>{
      frame=0
      const el=stage.current
      if(el)el.style.setProperty('--travel',String(Math.max(0,Math.min(1,-el.getBoundingClientRect().top/Math.max(1,el.offsetHeight-window.innerHeight*.55)))))
    }
    const scroll=()=>{if(!frame)frame=requestAnimationFrame(paint)}
    document.addEventListener('scroll',scroll,true)
    paint()
    return ()=>{document.removeEventListener('scroll',scroll,true);cancelAnimationFrame(frame)}
  },[reduce,product?.product_id])
  const ringStart=Math.floor(index/6)*6
  const ring=items.slice(ringStart,ringStart+6)
  function inspect(i:number){
    if(ignoreTap.current)return
    setIndex(ringStart+i);setVariant('');setAngle(0);setModel(false)

  }
  return <main className="showroom" data-reduced={Boolean(reduce)}>
    <header className="showroom-header"><h1>Experience Studio</h1></header>
    <nav aria-label="Filter by category" className="studio-categories">{['',...categories].map(c=><button key={c} aria-pressed={category===c} onClick={()=>{setCategory(c);resetSelection()}}>{c || 'All Products'}</button>)}</nav>
    <div className="studio-filters" onChange={resetSelection}>
      <label>Search<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Product name"/></label>
      <label>Min price ₹<input type="number" min="0" value={min} onChange={e=>setMin(e.target.value)}/></label>
      <label>Max price ₹<input type="number" min="0" value={max} onChange={e=>setMax(e.target.value)}/></label>
      <label>Availability<select value={availabilityFilter} onChange={e=>setAvailability(e.target.value)}><option value="">Any availability</option><option value="in">In stock</option><option value="out">Out of stock</option></select></label>
      <label>Feature<select value={feature} onChange={e=>setFeature(e.target.value)}><option value="">Any feature</option>{features.map(f=><option key={f} value={f}>{f.replaceAll('_',' ')}</option>)}</select></label>
      <span role="status">{items.length} products</span>
    </div>
    {!product ? <p role="status">{isLoading?'Loading the studio…':'No products match these filters.'}</p> :
    <div className="studio-split"><div ref={stage} className="studio-track"><section className="studio-orbit" style={tint?{background:`radial-gradient(ellipse at 72% 80%, color-mix(in srgb,${tint} 20%,#ffcbc2),#fff8ec 75%)`}:undefined} aria-label="Product ring"
      onPointerDown={e=>{dragStart.current=e.clientX;ignoreTap.current=false}}
      onPointerUp={e=>{if(dragStart.current!==null){const delta=e.clientX-dragStart.current;if(Math.abs(delta)>35){ignoreTap.current=true;step(delta<0?1:-1)}}dragStart.current=null}}
      onPointerCancel={()=>{dragStart.current=null}}
      onWheel={e=>{if(Math.abs(e.deltaY)+Math.abs(e.deltaX)>8 && Date.now()-wheel.current>420){wheel.current=Date.now();step((e.deltaX||e.deltaY)>0?1:-1)}}}>
      <div className="studio-waves" aria-hidden="true">{Array.from({length:26},(_,i)=><i key={i} style={{height:8+36*Math.abs(Math.sin(i*.53)),animationDelay:i*-.08+'s'}}/>)}</div>
      <div className="studio-disc" aria-hidden="true"/>
      {modelVisible && model ? <div className="showroom-model"><ModelFallback key={model} fallback={photo}><Suspense fallback={photo}><Model url={model} reduced={Boolean(reduce)}/></Suspense></ModelFallback></div> :
      <div className="studio-rack">{ring.map((p,i)=>{
        const theta=(i-index%6)*2*Math.PI/ring.length
        const depth=(1+Math.cos(theta))/2
        return <button key={p.product_id} aria-label={'Open '+p.name} className="studio-item" data-active={p===product} style={{left:(50+41*Math.sin(theta))+'%',top:(12+64*depth)+'%',zIndex:1+Math.round(depth*8),transform:`translate(-50%,-50%) scale(${.45+.64*depth})`}} onKeyDown={()=>{ignoreTap.current=false}} onClick={()=>inspect(i)}>
          <Photo src={p===product?(image ?? "/product-placeholder.svg"):p.image_url} alt={p.name}/></button>
      })}</div>}
      {product.highlights[0] && <span key={product.product_id} className="studio-callout">{product.highlights[0]}</span>}
      <div className="studio-caption"><small>{index+1} / {items.length}</small><div><button aria-label="Rotate left" onClick={()=>step(-1)}><ArrowLeft/></button><button aria-label="Rotate right" onClick={()=>step(1)}><ArrowRight/></button></div></div>
    </section></div><motion.section layout={!reduce} className="showroom-stage" tabIndex={0} aria-label="Product configurator" onKeyDown={e=>{
      if((e.target as HTMLElement).closest('select,input,canvas'))return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
    }}>
      <nav aria-label="Product experience" className="config-tabs">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{setDirection(tabs.indexOf(t)>=tabs.indexOf(tab)?1:-1);setTab(t);setModel(false)}}>{t}</button>)}</nav>

        <motion.div layout={!reduce} key={product.product_id} className="studio-panel" initial={reduce?false:{opacity:0,x:18}} animate={{opacity:1,x:0}} exit={reduce?undefined:{opacity:0,x:-18}} transition={{duration:.2,layout:{type:'spring',stiffness:190,damping:25}}}>
          <div className="showroom-info">
            <p className="showroom-category">{product.category}</p>
            <h2>{product.name}</h2>
            <p className="showroom-price">{price!=null && price>0?formatINR(price):'Price unavailable'} <span>{stock}</span>{!variant && product.catalogDiscount!=null && product.catalogDiscount>0 && <span> · {product.catalogDiscount}% off</span>}</p>
            <motion.div initial={reduce?false:{opacity:0}} animate={{opacity:1}} className="showroom-detail">
              <motion.div className="config-panel" key={tab} initial={reduce?false:{x:8*direction,clipPath:direction>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)'}} animate={{x:0,clipPath:'inset(0 0 0 0)'}}>
                {tab==='Showcase' && <div className="config-photos">{gallery.map((url,i)=><button key={url} aria-label={'Gallery photo '+(i+1)} aria-pressed={!variantId && i===angle} onClick={()=>{setDirection(i>=angle?1:-1);setVariant('');setAngle(i);setModel(false)}}><img loading="lazy" src={url} alt=""/></button>)}</div>}
                {tab==='Colours' && <div className="config-options">{product.variants?.length?product.variants.map(v=><button key={v.variant_id} aria-pressed={variantId===v.variant_id} onClick={()=>{setVariant(v.variant_id);setAngle(0)}}>{v.color || v.title}</button>):<p>No colour variants listed.</p>}</div>}
                {tab==='Features' && <ul>{[...new Set([...product.highlights,...specs.filter(([k])=>component?.test(k)).map(([k,v])=>k.replaceAll('_',' ')+' · '+v)])].map(f=><li key={f}>{f}</li>)}{!product.highlights.length && !specs.some(([k])=>component?.test(k)) && <li>No feature highlights listed.</li>}</ul>}
                {tab==='Specifications' && (specs.length?<dl>{specs.map(([k,v],i)=><motion.div key={k} initial={reduce?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:reduce?0:Math.min(i,6)*.035}}><dt>{k.replaceAll('_',' ')}</dt><dd>{v}</dd></motion.div>)}</dl>:<p>Specifications unavailable.</p>)}
                {tab==='Overview' && <><p>{product.description || 'Description unavailable.'}</p><p>Warranty · {product.warranty || 'Not listed in the catalog'}</p></>}
              </motion.div>
              <div className="showroom-actions">
                <Link to={'/chat?q='+encodeURIComponent('Tell me about '+product.name)}>Ask AI</Link>
                <button aria-pressed={compareIds.includes(product.product_id)} onClick={()=>toggleCompare(product.product_id)}>{compareIds.includes(product.product_id)?'Added to compare':'Compare'}</button>
                <Link to={detail}>View Details <ArrowUpRight size={15}/></Link>
                {model&&<button onClick={()=>setModel(value=>!value)}>{modelVisible?'Show photos':modelLabel}</button>}
              </div>
            </motion.div>
          </div>
        </motion.div>

    </motion.section></div>}
  </main>
}
