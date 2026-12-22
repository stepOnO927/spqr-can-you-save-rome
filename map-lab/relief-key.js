// Height in metres, then the corresponding paper tint before directional shade.
export const basinStops=[[0,"#eee0bf"],[150,"#e1d4ab"],[450,"#bebe8b"],[850,"#959d70"],[1250,"#93865e"],[1850,"#94704f"],[2350,"#a18268"],[2850,"#c7b698"],[3500,"#f8f2de"]];
export const regionalElevationPalette=['interpolate',['linear'],['elevation'],-100,basinStops[0][1],...basinStops.flat()];
export function elevationSwatch(palette){
 // Equal spacing keeps the lowland steps visible in a 36 px legend.
 return 'linear-gradient(90deg,'+palette.slice(5).filter((_,i)=>i%2===1).join(',')+')';
}
