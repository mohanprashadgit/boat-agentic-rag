import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, Box, Layers3 } from 'lucide-react'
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

export default function VirtualShowroom(){
  const {products,isLoading}=useCatalogData()
  const {compareIds,toggleCompare,reducedMotion}=useApp()
  const osReduced=useReducedMotion()
  const reduce=reducedMotion || osReduced
  const [tab,setTab]=useState<typeof tabs[number]>('Showcase')
  const [angle,setAngle]=useState(0)
  const [direction,setDirection]=useState(1)
  const tilt=useSpring(0,{stiffness:180,damping:24})
  const [category,setCategory]=useState('')
  const [index,setIndex]=useState(0)
  const [opened,open]=useState(false)
  const [variantId,setVariant]=useState('')
  const [showModel,setModel]=useState(false)
  const categories=[...new Set(products.map(p=>p.category))]
  const featured=categories.flatMap(c=>products.find(p=>p.category===c) ?? [])
  const items=category?products.filter(p=>p.category===category):featured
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
  const tint=variant?.color?.toLowerCase().split(/[^a-z]+/).find(word=>['red','blue','green','pink','purple','silver','gold','black','white','orange','brown','grey'].includes(word))

  const detail=product?'/product/'+encodeURIComponent(product.product_id)+(variantId?'?variant='+encodeURIComponent(variantId):''):''
  const photo=product && image?<Photo src={image} alt={product.name} className="showroom-image"/>:<span>Variant photo unavailable</span>
  const asset=product && showroomAssets[product.product_id]
  const model=variantId ? asset?.variants?.[variantId] : asset?.url || product?.model_3d_url
  const modelVisible=Boolean(showModel && model)
  const modelLabel=asset?.provenance==='approximate'?'Approximate 3D model':asset?.provenance==='official'?'Official 3D model':'Catalog 3D model'
  const availability=variant?variant.in_stock:product?.catalogInStock
  const stock=availability==null?'Stock unconfirmed':availability?'In Stock':'Out of Stock'
  const price=variant?variant.price:product?.catalogPrice
  const specs=Object.entries(product?.raw_specifications || {}).filter(([,value])=>value && !/^(not available|n\/a)$/i.test(value))
  return <main className="showroom" data-reduced={Boolean(reduce)}>
    <header className="showroom-header"><div><h1>Virtual Showroom</h1><p>Explore the boAt collection up close.</p></div>
      <label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setIndex(0);setAngle(0);setTab('Showcase');open(false);setVariant('');setModel(false)}}>
        <option value="">Featured categories</option>{categories.map(c=><option key={c}>{c}</option>)}
      </select></label></header>
    {!product ? <p role="status">{isLoading?'Loading the showroom…':'Products are currently unavailable.'}</p> :
    <motion.section layout={!reduce} className="showroom-stage" tabIndex={0} aria-label="Product configurator" onKeyDown={e=>{
      if((e.target as HTMLElement).closest('select,input,canvas'))return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
    }}>
      <nav aria-label="Product experience" className="config-tabs">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{setDirection(tabs.indexOf(t)>=tabs.indexOf(tab)?1:-1);setTab(t);open(true);setModel(false)}}>{t}</button>)}</nav>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div layout={!reduce} key={product.product_id} className={opened?'showroom-exhibit showroom-inspecting':'showroom-exhibit'} initial={reduce?false:{opacity:0,x:18}} animate={{opacity:1,x:0}} exit={reduce?undefined:{opacity:0,x:-18}} transition={{duration:.2,layout:{type:'spring',stiffness:190,damping:25}}}>
          <motion.div layout={!reduce} style={tint?{background:`radial-gradient(ellipse at center, color-mix(in srgb, ${tint} 40%, #23111e),#100c10 75%)`}:undefined} className={opened?'showroom-display expanded':'showroom-display'}>
            {showModel && model ? <div className="showroom-model">
              <ModelFallback key={model} fallback={<div>{photo}<p role="status">3D model could not load. Showing the product photo.</p></div>}><Suspense fallback={<p role="status">Loading 3D viewer…</p>}><Model url={model} reduced={Boolean(reduce)}/></Suspense></ModelFallback>
            </div> :
              <motion.button type="button" className="showroom-art" aria-label={'Inspect '+product.name} onTap={()=>open(true)}
                drag="x" dragConstraints={{left:0,right:0}} dragElastic={.14} dragMomentum={false}
                onDragEnd={(_,info)=>{if(Math.abs(info.offset.x)>45)step(info.offset.x<0?1:-1)}}
                style={{rotateY:reduce?0:tilt}} onPointerMove={e=>{if(!reduce && e.pointerType==='mouse'){const box=e.currentTarget.getBoundingClientRect();tilt.set(((e.clientX-box.left)/box.width-.5)*7)}}} onPointerLeave={()=>tilt.set(0)}
                whileHover={reduce?undefined:{scale:1.035}} transition={{type:'spring',stiffness:170,damping:18}}>
                <AnimatePresence initial={false}>
                  <motion.span key={image} initial={reduce?false:{clipPath:`circle(0% at ${direction>0?25:75}% 50%)`}} animate={{clipPath:"circle(150% at 50% 50%)",scale:tab==="Features" && closeup?1.1:1}} exit={{opacity:0}} transition={{duration:reduce?0:.3}}>{photo}</motion.span>
                </AnimatePresence>
              </motion.button>}
            <span className="showroom-medium">{modelVisible? <Box size={14}/>:<Layers3 size={14}/>} {modelVisible?modelLabel:'Product photo'}</span>
          </motion.div>
          <motion.div layout={!reduce} className="showroom-info">
            {opened && <button className="showroom-text-btn" onClick={()=>{open(false);setTab('Showcase');setModel(false)}}><ArrowLeft size={16}/> Back to showroom</button>}
            <p className="showroom-category">{product.category}</p>
            <h2>{product.name}</h2>
            <p className="showroom-price">{price!=null && price>0?formatINR(price):'Price unavailable'} <span>{stock}</span></p>
            {opened ? <motion.div initial={reduce?false:{opacity:0}} animate={{opacity:1}} className="showroom-detail">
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
                <Link to={detail}>View product <ArrowUpRight size={15}/></Link>
                {model&&<button onClick={()=>setModel(value=>!value)}>{modelVisible?'Show photos':'View 3D model'}</button>}
              </div>
            </motion.div>:<button className="showroom-cta" onClick={()=>open(true)}>Inspect product <ArrowUpRight size={17}/></button>}
          </motion.div>
        </motion.div>
      </AnimatePresence>
      <nav className="showroom-controls" aria-label="Showroom products">
        <button onClick={()=>step(-1)} aria-label="Previous product"><ArrowLeft size={20}/></button>
        <span aria-live="polite">{index % items.length+1} / {items.length}</span>
        <button onClick={()=>step(1)} aria-label="Next product"><ArrowRight size={20}/></button>
      </nav>
    </motion.section>}
  </main>
}
