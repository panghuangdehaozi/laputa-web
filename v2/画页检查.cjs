// A decoded HTML image may still not have been committed to the compositor.
// Check the 8 printed rectangles, independent of their captions and borders.
module.exports=async function(sharp,file){
 const w=192,h=80
 const bytes=await sharp(file).resize(w,h,{fit:'fill'}).greyscale().raw().toBuffer()
 for(let i=0;i<8;i++){
    const x=8+46*(i%4),y=i<4?14:48
    let n=0,total=0,square=0
    for(let j=y;j<y+23;j++)for(let k=x;k<x+40;k++){
       const v=bytes[j*w+k]
       n++;total+=v;square+=v*v
    }
    const mean=total/n
    if(mean>238||mean<13||square/n-mean*mean<65)return false
 }
 return true
}
