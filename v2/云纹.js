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
       // Average the three planar extrapolations. At the edge of a
       // sparse cloud, predict empty space until all neighbours agree.
       const guess=sparse?(a&&b&&c?((a+b+c+1)/3)|0:0):
          ((2*(a+b+c)-data[i-width-1]-data[i-plane-1]-data[i-plane-width]+1)/3)|0
       data[i]=(data[i]+step*guess)&63
    }
 }
 return bytes
}

// Adjacent vertices of a character tend to share an occlusion value.
// Subtraction and summation both wrap in the original eight-bit channel.
export function predictLight(bytes,encode=false){
 if(encode)for(let i=bytes.length-1;i>0;i--)bytes[i]-=bytes[i-1]
 else for(let i=1;i<bytes.length;i++)bytes[i]+=bytes[i-1]
 return bytes
}
