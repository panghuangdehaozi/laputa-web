const storageKey='laputa_v2_quality_v1'

export const PRESETS={
 low:{
   label:'流畅',pixelBudget:921600,maxDpr:1,msaa:0,ssaoTaps:0,
   cloudMode:0,cloudPixels:0,cloudSteps:0,farSteps:0,groveSteps:0,
   mirrorScale:0,mirrorHz:0,keyShadow:1024,rimShadow:0,actorShadow:256,
   grass:{closeCrop:false,closeM:0,midM:26,reach:3.2},particleScale:.35,defaultDrs:true
 },
 medium:{
   label:'均衡',pixelBudget:1658880,maxDpr:1.5,msaa:2,ssaoTaps:8,
   cloudMode:1,cloudPixels:240000,cloudSteps:80,farSteps:48,groveSteps:8,
   mirrorScale:.34,mirrorHz:15,keyShadow:2048,rimShadow:1024,actorShadow:256,
   grass:{closeCrop:true,closeM:36,midM:36,reach:4.6},particleScale:.65,defaultDrs:true
 },
 high:{
   label:'精致',pixelBudget:2600000,maxDpr:1.85,msaa:4,ssaoTaps:16,
   cloudMode:1,cloudPixels:480000,cloudSteps:136,farSteps:80,groveSteps:14,
   mirrorScale:.5,mirrorHz:24,keyShadow:2048,rimShadow:1536,actorShadow:512,
   grass:{closeCrop:true,closeM:48,midM:44,reach:5.6},particleScale:.9,defaultDrs:false
 },
 ultra:{
   label:'极致',pixelBudget:3840000,maxDpr:2.2,msaa:4,ssaoTaps:24,
   cloudMode:1,cloudPixels:960000,cloudSteps:216,farSteps:141,groveSteps:24,
   mirrorScale:.66,mirrorHz:30,keyShadow:4096,rimShadow:2048,actorShadow:512,
   grass:{closeCrop:true,closeM:58,midM:47,reach:6.2},particleScale:1,defaultDrs:false
 }
}
for(const [preset,q] of Object.entries(PRESETS)){
 q.preset=preset
 Object.freeze(q.grass)
 Object.freeze(q)
}
Object.freeze(PRESETS)

export function detectQuality(gl){
 const nav=globalThis.navigator??{},cores=nav.hardwareConcurrency??0
 const mobile=nav.userAgentData?.mobile||/Android|iPhone|iPad|Mobile/i.test(nav.userAgent)||
   (nav.maxTouchPoints>1&&nav.platform==='MacIntel')
 let gpu=''
 try{
   const ext=gl?.getExtension('WEBGL_debug_renderer_info')
   if(ext)gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 }catch{}
 if(nav.deviceMemory<=4||/swiftshader|llvmpipe|software|basic render|intel.*\bHD Graphics\b/i.test(gpu))return 'low'
 if(mobile)return cores>=8&&/Adreno.*[78]\d\d|Immortalis|Mali-G9\d\d/i.test(gpu)?'medium':'low'
 if(cores>=8&&/RTX|GTX|Radeon.*RX|Apple M\d+ (Pro|Max|Ultra)/i.test(gpu))return 'high'
 return 'medium'
}

// Accept a preset name, a full preset or an override of the current settings.
// Only bounded numeric fields from storage reach the GPU or the grass generator.
export function resolveQuality(value,current=PRESETS.medium){
 const cfg=typeof value==='string'?{preset:value}:value
 if(!cfg||typeof cfg!=='object'||(cfg.preset!=null&&
    (typeof cfg.preset!=='string'||!Object.hasOwn(PRESETS,cfg.preset))))throw new RangeError('Unknown quality preset')
 const base=cfg.preset?PRESETS[cfg.preset]:current
 const result={...base,grass:{...base.grass}}
 function apply(dst,src,limits){
   for(const field in limits){
     const n=src?.[field]
     if(typeof limits[field]!=='number'||!Number.isFinite(n)||n<0||n>limits[field])continue
     if(!n&&['pixelBudget','maxDpr','keyShadow','reach','midM'].includes(field))continue
     if(field==='actorShadow'&&n!==256&&n!==512)continue
     if(!Number.isInteger(n)&&!['maxDpr','mirrorScale','particleScale','reach'].includes(field))continue
     dst[field]=n
   }
 }
 apply(result,cfg,PRESETS.ultra)
 apply(result.grass,cfg.grass,PRESETS.ultra.grass)
 if(typeof cfg.grass?.closeCrop==='boolean')result.grass.closeCrop=cfg.grass.closeCrop
 result.drs=typeof cfg.drs==='boolean'?cfg.drs:base.drs??base.defaultDrs
 Object.freeze(result.grass)
 return Object.freeze(result)
}
export function loadQuality(gl){
 try{
   const saved=JSON.parse(globalThis.localStorage.getItem(storageKey))
   if(typeof saved==='string'||saved?.preset)return resolveQuality(saved)
 }catch{}
 return resolveQuality(detectQuality(gl))
}
export function saveQuality(cfg){
 try{
   globalThis.localStorage.setItem(storageKey,JSON.stringify(resolveQuality(cfg)))
   return true
 }catch{return false}
}

export function createDRS(){
 let slow=0,fast=0,since=0
 return {
   scale:1,emaMs:0,
   get fps(){return this.emaMs?1000/this.emaMs:0},
   reset(){
     this.scale=1
     this.emaMs=slow=fast=since=0
   },
   update(ms,enabled=true){
     if(!enabled){this.scale=1;slow=fast=since=0}
     if(!(ms>0&&Number.isFinite(ms)))return this.scale
     this.emaMs=this.emaMs?this.emaMs+(ms-this.emaMs)*2/46:ms
     if(!enabled)return this.scale
     slow=this.emaMs>21?slow+ms:0
     fast=this.emaMs<13.5?fast+ms:0
     since+=ms
     if(since>=800&&(slow>=1500||fast>=3000)){
       this.scale=Math.max(.7,Math.min(1,this.scale+(slow>=1500?-.06:.03)))
       since=slow=fast=0
     }
     return this.scale
   }
 }
}
