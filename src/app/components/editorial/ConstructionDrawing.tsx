/** Original conceptual drawings. These are not construction or engineering plans. */
export function ConstructionDrawing({kind}: {kind:string}) {
  const members = [0,1,2,3,4,5];
  return <div className="mt-5 sm:mt-8 bg-[#f0f0f0] border border-black/10 overflow-hidden">
    <svg viewBox="0 0 360 228" className="w-full h-auto block" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="#c8c8c8" strokeWidth=".65">{[44,84,124,164,204].map(y=><path key={y} d={`M18 ${y}H342`}/>)}{[40,80,120,160,200,240,280,320].map(x=><path key={x} d={`M${x} 20V208`}/>)}</g>
      <g stroke="#323232" strokeWidth="2.2">
        {kind==="structure" && <>
          <path fill="#ddd" d="M37 165L224 199 323 139 137 105Z"/>
          {members.map(i=>{const x=37+i*37.4,y=165+i*6.8;return <g key={i}><path d={`M${x} ${y}v-75l49-49 50 8v90M${x} ${y-75}l99-60M${x} ${y}l99-60`}/><path stroke="#888" d={`M${x} ${y-75}l49-49 50 8`}/></g>})}
          <path strokeWidth="4" d="M37 165L224 199 323 139V64L137 30 88 71 37 90V165M37 90L224 124 273 75 323 64M88 71L273 105M137 30L323 64M224 124V199"/>
          <path stroke="#ea4747" strokeWidth="3" d="M37 165V90L224 124V199"/>
        </>}
        {kind==="insulation" && <>
          <path fill="#d2d2d2" d="M38 61L116 23 116 171 38 209Z"/><path fill="#e8e8e8" d="M126 61L204 23 204 171 126 209Z"/>
          <path fill="#a5a5a5" d="M126 61L141 54V202L126 209Z M162 44L176 37V185L162 192Z M190 30L204 23V171L190 178Z"/>
          {Array.from({length:7},(_,i)=><path key={i} stroke="#8e8e8e" strokeWidth="1.2" d={`M143 ${65+i*18}l13-6m23 -11l7-3`}/>)}
          <path fill="#fdfdfd" d="M217 61L295 23 295 171 217 209Z"/><path fill="#ccc" d="M295 23l15 7v148l-15-7Z"/>
          <path stroke="#ea4747" strokeDasharray="5 6" d="M116 95L126 95M204 95H217M116 144H126M204 144H217"/>
        </>}
        {kind==="cladding" && <>
          <path fill="#a9a9a9" d="M45 79L232 108 318 58 133 30Z"/><path fill="#e7e7e7" d="M45 79L232 108V199L45 170Z"/><path fill="#c6c6c6" d="M232 108L318 58V149L232 199Z"/>
          {Array.from({length:8},(_,i)=><path key={i} d={`M${45+i*23.4} ${79+i*3.6}v91`}/>)}
          {Array.from({length:5},(_,i)=><path key={i} d={`M${232+i*17.2} ${108-i*10}v91`}/>)}
          <path stroke="#ea4747" strokeWidth="3" d="M91.8 86.2v91"/>
        </>}
        {kind==="windows" && <>
          {[0,1,2].map((i)=><path key={i} fill="#e0e5e7" fillOpacity=".85" stroke="#747474" d={`M${47+i*65} ${63-i*8}l70-24v128l-70 24Z`}/>)}
          <path fill="#b3b3b3" fillRule="evenodd" d="M245 48L323 20V176L245 204ZM255 55V189L313 168V35Z"/><path stroke="#ea4747" d="M255 55V189L313 168V35Z"/>
          <path stroke="#888" strokeDasharray="4 5" d="M117 103h51m15 0h50"/>
        </>}
        {kind==="chassis" && <>
          {members.map(i=>{const x=39+i*37.5,y=139+i*6.5;return <g key={i}><path fill="#bcbcbc" d={`M${x} ${y}l93-57 8 2-93 57v9l-8-2Z`}/></g>})}
          <path fill="#909090" d="M37 137L230 174v13L37 150Z M130 77L323 114v13L130 90Z"/>
          <path fill="#d5d5d5" d="M37 137L130 77l193 37-93 60Z" fillOpacity=".2"/>
          <path stroke="#ea4747" strokeWidth="3" d="M37 150L230 187 323 127"/>
        </>}
      </g>
    </svg>
  </div>;
}
