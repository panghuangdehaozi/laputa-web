// The cloud fields contain two planes of six-bit samples. Adjacent voxels
// are highly correlated. Code the residual modulo 64, with no quantisation.
export const volumes={banks:[152,72],towers:[224,96],tufts:[64,64]}
export function predictVolume(name,bytes,encode=false){
 const [width,height]=volumes[name],plane=width*height,size=width*plane
 if(bytes.length!==size*2)throw Error('Invalid cloud field '+name)
 // Encode backwards so each prediction reads original neighbours. Decode
 // forwards into the same buffer, avoiding a second volume allocation.
 for(let channel=0;channel<2;channel++){
    const data=bytes.subarray(size*channel,size*(channel+1))
    const sparse=channel===1&&name!=='tufts'
    const step=encode?-1:1
    for(let i=encode?size-1:plane+width+1;i<size&&i>=plane+width+1;i+=step){
       const a=data[i-1],b=data[i-width],c=data[i-plane]
       const guess=sparse?(a&&b&&c?a+b+c-data[i-width-1]-data[i-plane-1]-
          data[i-plane-width]+data[i-plane-width-1]:0):Math.floor((a+b+c+1)/3)
       data[i]=(data[i]+step*guess)&63
    }
 }
 return bytes
}
