document.querySelectorAll('.feature').forEach(el=>{
 const v=el.querySelector('video'),b=el.querySelector('button');let stopped=false
 const sync=()=>{b.textContent=v.paused?'▶':'Ⅱ';b.setAttribute('aria-label',v.paused?'動画を再生':'動画を一時停止')}
 const start=()=>v.play().catch(sync)
 b.onclick=()=>{stopped=!v.paused;stopped?v.pause():start()}
 v.onplay=v.onpause=sync;sync()
 if('IntersectionObserver' in window)new IntersectionObserver(es=>{if(!es[0].isIntersecting)v.pause();else if(!stopped&&!matchMedia('(prefers-reduced-motion:reduce)').matches)start()},{threshold:.4}).observe(v)
})
