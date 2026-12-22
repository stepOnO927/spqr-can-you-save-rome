import {inflateSync} from 'node:zlib';
const tileSize=256;
export function decodePng(bytes){
 if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid PNG');
 let width=0,height=0,depth=0,color=0,interlace=0;const chunks=[];
 for(let p=8;p<bytes.length;){const length=bytes.readUInt32BE(p),kind=bytes.toString('ascii',p+4,p+8),body=bytes.subarray(p+8,p+8+length);p+=12+length;
  if(kind==='IHDR'){width=body.readUInt32BE(0);height=body.readUInt32BE(4);depth=body[8];color=body[9];interlace=body[12]}
  if(kind==='IDAT')chunks.push(body);
  if(kind==='IEND')break;
 }
 if(width!==tileSize||height!==tileSize||depth!==8||color!==2||interlace!==0)throw Error('Unexpected Terrarium PNG format');
 const raw=inflateSync(Buffer.concat(chunks)),stride=width*3,pixels=new Uint8Array(height*stride),bpp=3;let source=0;
 for(let y=0;y<height;y++){const filter=raw[source++],row=y*stride,prior=row-stride;
  for(let x=0;x<stride;x++){const a=x>=bpp?pixels[row+x-bpp]:0,b=y?pixels[prior+x]:0,c=y&&x>=bpp?pixels[prior+x-bpp]:0;
   const predictor=a+b-c,pa=Math.abs(predictor-a),pb=Math.abs(predictor-b),pc=Math.abs(predictor-c),paeth=pa<=pb&&pa<=pc?a:pb<=pc?b:c;
   const value=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth:null;
   if(value===null)throw Error(`Unsupported PNG filter ${filter}`);
   pixels[row+x]=(raw[source++]+value)&255;
  }
 }
 return pixels;
}
