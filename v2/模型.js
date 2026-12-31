import {belvedere} from './看云台.js'
import {laneside} from './青巷.js'
import {dockBells} from './泊钟.js'
import {westGallery} from './引灯.js'
import {westHoist} from './云梯.js'
import {cliffWoods} from './悬圃.js'
import {tideRoad} from './潮路.js'
import {skyway} from './余桥.js'
import {windBridge} from './悬跨.js'
import {causeway} from './旧渡.js'
import {wharf} from './泊台.js'
import {jambs} from './门廊.js'
import {walkways} from './过街.js'
import {cushions} from './石苔.js'
import {highTurf} from './崖花.js'
import {landingGates} from './门道.js'
import {overlook} from './石梯.js'
import {clockYards} from './钟廊.js'
import {descent,ribbons} from './台地.js'
import {rosette} from './底花.js'
import {relics} from './旧街.js'
import {quayLights} from './泊岸.js'
import {pendent} from './悬根.js'
import {windfalls} from './落叶.js'
import {land} from './鼓翼机.js'
import {gardens,nectar} from './花境.js'
import {ferns} from './长阶.js'
import {cracks} from './庭院.js'
import {piers} from './泉垣.js'
import {origins} from './星廊.js'
import {sentinel} from './园丁.js'
import {lilies} from './睡莲.js'
import {koi} from './锦鲤.js'
import {waterways} from './水渠.js'
import {waterMeshes} from './瀑布.js'
import {stoneRoads} from './阶街.js'
import {dwellings} from './街屋.js'
import {lots} from './地块.js'
import {emblems} from './城门.js'
import {dockLine} from './船坞.js'
import {workshop,dims} from './造型.js'
import {fortress} from './城体.js'
import {port,berth} from './下城.js'
import {districts} from './遗迹.js'
import {terrace} from './上城.js'
import {oldTree} from './巨树.js'
import {pigment} from './材质.js'
import * as T from 'three'
import {plant,plantAhead,canopyAtDawn} from './植被.js'
import {details} from './细部.js'
// These independent pieces can be grown in parallel. No geometry data
// (or lower-resolution substitute) is fetched by the offline viewer.
function waters(obj){
 pendent(obj)
 rosette(obj)
 waterMeshes(obj)
 koi(obj)
}
export function grow(kind){
 if(kind==='canopy'){
    const w=workshop()
    oldTree(w)
    const tree=w.finish()
    canopyAtDawn(tree)
    // The terrace and its gardens need the same terrain samples.
    // Independent pond details can use the shorter tree and street
    // jobs. Record their boundaries before the transferable handoff.
    tree.userData.pondStart=tree.children.length
    waters(tree)
    return tree
 }
 const obj=new T.Group()
 if(kind==='dwellings'){
    obj.userData=dwellings(obj,lots)
    // The parked craft has no terrain dependencies. Build it on the
    // shorter street job, retaining its original slot after the ponds.
    land(obj)
    obj.userData.pondStart=obj.children.length
    lilies(obj)
 }else if(kind==='waters'){
    // The keeper samples the actual paving under both feet and the
    // turning circle. Keep it and the garden beds with the terrace.
    const w=workshop()
    terrace(w);highTurf(w)
    const court=w.finish()
    const end=court.children.length
    sentinel(court);gardens(court)
    court.userData={end,ferns:ferns.splice(0),cracks:cracks.splice(0),
       piers:piers.splice(0),origins:origins.splice(0),nectar:nectar.splice(0)}
    return court
 }else throw Error('Unexpected region '+kind)
 return obj
}
export function* construct(parallel=false,deferPaint=false,dispatch=null){
 const w=workshop()
 yield* fortress(w)
 yield [40,'铺砌港口']
 port(w);tideRoad(w)
 const runners=districts(w)
 emblems(w)
 stoneRoads(w)
 yield [45,'铺开长街']
 descent(w);ribbons(w);walkways(w)
 const fronts=clockYards(w)
 overlook(w);causeway(w);windBridge(w);skyway(w)
 const flowers=relics(w)
 flowers.laneways=laneside(w)
 belvedere(w)
 flowers.fronts=fronts
 waterways(w)
 const streetsEnd=ferns.length
 if(!parallel){
    yield [47,'敷设台地']
    terrace(w);highTurf(w)
    yield [49,'托起树冠']
    oldTree(w)
 }
 yield [52,'架设泊位']
 details(w,runners.scrub)
 const beds=dispatch?plantAhead(runners,flowers,dispatch):null
 dockLine(w);dockBells(w)
 quayLights(w);wharf(w)
 landingGates(w);jambs(w)
 yield [55,'围合塔楼']
 westHoist(w);westGallery(w)
 const cliff=cliffWoods(w)
 const obj=w.finish()
 yield [58,'铺开枝叶']
 const supply=parallel?yield null:null
 let planting,leaves,ponds
 if(supply){
    const wood=[],tree=supply.canopy
    leaves=[]
    // Take the cuts before Group.add reparents the trees and houses.
    // Restore the original order for export, parcels and collision IDs.
    const street=supply.dwellings
    ponds=tree.children.slice(tree.userData.pondStart).concat(street.children.slice(street.userData.pondStart))
    for(const o of tree.children.slice(0,tree.userData.pondStart))(o.userData.foliage?leaves:wood).push(o)
    const junction=obj.children.findIndex(o=>o.userData.source==='gardenWork')
    if(junction<0||!leaves.length||!wood.length)throw Error('Could not place the canopy')
    const rest=obj.children.slice(junction)
    const court=supply.waters
    const anchors=court.userData
    const houses=street.children.slice(0,street.userData.pondStart).filter(o=>o.userData.source!=='flapter')
    obj.add(...court.children.slice(0,anchors.end),...wood,...rest,...houses)
    // Structured cloning strips vector methods. Rebind just the two ends
    // of each crack and preserve the order of the street and garden joints.
    const vector=p=>new T.Vector3().copy(p)
    ferns.splice(streetsEnd,0,...anchors.ferns.map(([p,a,s])=>[vector(p),a,s]))
    cracks.length=piers.length=origins.length=nectar.length=0
    origins.push(...anchors.origins)
    for(const [a,b,age] of anchors.cracks)cracks.push([vector(a),vector(b),age])
    piers.push(...anchors.piers)
    nectar.push(...anchors.nectar)
    planting=supply.dwellings.userData
    for(const rows of [planting.beds,planting.trails]){
      for(const row of rows)row[0]=new T.Vector3().copy(row[0])
    }
 }else planting=dwellings(obj,lots)
 yield* plant(obj,runners,planting,flowers,cliff,leaves,beds)
 yield [79,'绘制光影']
 if(supply){
    // Reparent the lilies first. Only the aircraft should
    // still be in the street group when its children are enumerated.
    obj.add(...ponds)
    obj.add(...supply.waters.children,...supply.dwellings.children)
 }else{waters(obj);lilies(obj);sentinel(obj);gardens(obj);land(obj)}
 cushions(obj)
 windfalls(obj)
 if(!deferPaint)pigment(obj)
 obj.userData={title:'拉普达 · 整城外观',basis:'Art study. Each design unit represents 10 metres.',...dims,berth}
 return obj
}
// Batch export and the interactive viewer consume the exact same generator.
export function generate(){
 const stages=construct()
 let pass=stages.next()
 while(!pass.done)pass=stages.next()
 return pass.value
}
