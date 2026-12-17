// Orthographic projection. Each lit vertex represents one distinct solve today.
export function Orbit({goal, solved}: {goal:number; solved:number}) {
    const points = [
        [98,159],[190,82],[265,184],[352,102],[422,189],
        [161,232],[287,52],[334,239],[204,146],[393,146],
        [122,108],[254,252],[215,218],[302,119],[326,177],
        [155,166],[235,97],[378,209],[310,211],[364,72]
    ].slice(0,goal);
    const edges = points.flatMap(([x,y],i) => {
        if(i===0)return [];
        const nearest=points.slice(0,i).map(([a,b],n)=>({n,dist:Math.hypot(a-x,b-y)})).sort((a,b)=>a.dist-b.dist);
        return (i<5?[i-1,...(i===2||i===4?[i-2]:[])]:nearest.slice(0,2).map(p=>p.n))
            .map(n=>({x,y,a:points[n][0],b:points[n][1],lit:i<=solved}));
    });
    const panel='M56 172 Q43 165 56 158 L243 64 Q260 55 278 64 L466 158 Q480 165 466 172 L278 266 Q260 275 243 266Z';
    return <svg class="orbit" viewBox="0 0 520 340" fill="none" aria-hidden="true">
        <defs>
            <linearGradient id="glass" x2=".8" y2="1">
                <stop stop-color="#b2f6aa" stop-opacity=".18"/><stop offset=".4" stop-color="#232f30" stop-opacity=".65"/>
                <stop offset=".69" stop-color="#81a999" stop-opacity=".14"/><stop offset="1" stop-color="#d0ffa5" stop-opacity=".36"/>
            </linearGradient>
            <linearGradient id="rim"><stop stop-color="#dcffa7"/><stop offset=".18" stop-color="#64886c"/>
                <stop offset=".49" stop-color="#c5ffb2"/><stop offset=".53" stop-color="#f8ffe9"/>
                <stop offset=".8" stop-color="#688d7b"/><stop offset="1" stop-color="#dfffad"/></linearGradient>
            <radialGradient id="pearl" cx=".35" cy=".22" r=".82">
                <stop stop-color="#fff"/><stop offset=".16" stop-color="#e4ffc0"/><stop offset=".49" stop-color="#b1ff52"/>
                <stop offset=".78" stop-color="#70b430"/><stop offset=".94" stop-color="#ceff90"/><stop offset="1" stop-color="#f6ffdc"/>
            </radialGradient>
            <radialGradient id="chrome" cx=".3" cy=".22" r=".85">
                <stop stop-color="#fcfffa"/><stop offset=".18" stop-color="#bcc8ca"/><stop offset=".46" stop-color="#536266"/>
                <stop offset=".68" stop-color="#152123"/><stop offset=".9" stop-color="#223731"/><stop offset="1" stop-color="#9ab799"/>
            </radialGradient>
            <radialGradient id="aura"><stop stop-color="#b7ff5f" stop-opacity=".68"/><stop offset="1" stop-color="#a1fc53" stop-opacity="0"/></radialGradient>
            <pattern id="iso" width="48" height="24" patternUnits="userSpaceOnUse">
                <path d="M0 0 48 24M48 0 0 24" stroke="#dcffcb" strokeWidth=".7" opacity=".34"/>
                <circle cx="24" cy="12" r="1.25" fill="#dbffba" opacity=".7"/>
            </pattern>
            <filter id="blur"><feGaussianBlur stdDeviation="5"/></filter>
        </defs>
        <ellipse cx="260" cy="240" rx="236" ry="105" fill="url(#aura)" opacity=".37"/>
        {[55,30,5].map((dy,j)=><g transform={'translate(0 '+dy+')'} opacity={.35+j*.32}>
            <path d={panel} transform="translate(0 6)" fill="#0b1210" stroke="url(#rim)" strokeWidth="1.2"/>
            <path d={panel} fill="url(#glass)" stroke="url(#rim)" strokeWidth="1.2"/>
            <path d={panel} fill="url(#iso)" opacity={j===2?.75:.22}/>
            <path d="M56 172 243 266Q260 275 278 266L466 172" stroke="url(#rim)" strokeWidth="3" opacity=".67"/>
        </g>)}
        <g class="constellation">
            {edges.map(({x,y,a,b,lit})=><g>
                <path d={`M${x} ${y}L${a} ${b}`} stroke="#befe88" strokeWidth="6" opacity={lit?.7:.24} filter="url(#blur)"/>
                <path d={`M${x} ${y}L${a} ${b}`} stroke={lit?'#d8ff99':'#b8d7ba'} strokeWidth={lit?3:1.6}/>
            </g>)}
            {points.map(([x,y],i)=>{
                const hot=i<=solved;
                const r=(goal<=5?19:goal<=8?14:10)+(i===solved?6:0);
                return <g transform={`translate(${x} ${y})`}>
                    <path d="M0 0V46" stroke="#e2ffbc" opacity=".5" strokeDasharray="2 4"/>
                    <ellipse cy="46" rx={r} ry={r*.46} fill={hot?'#b8ff65':'#c8dce2'} opacity=".4" filter="url(#blur)"/>
                    {hot&&<circle r={r*2.7} fill="url(#aura)"/>}
                    {i===solved&&<ellipse rx={r*1.65} ry={r*.74} transform="rotate(-18)" stroke="#d3ff9e" strokeWidth="1.4"/>}
                    <circle r={r} fill={hot?'url(#pearl)':'url(#chrome)'} stroke={hot?'#edffd2':'#cfdfca'}/>
                    {i<solved&&<path d="M-7 0l5 5 9-10" stroke="#264311" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>}
                </g>;
            })}
        </g>
    </svg>;
}
