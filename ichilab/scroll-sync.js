// postMessage works on local file previews as well as hosted comparison pages.
if(window.parent!==window){
 const channel='ichilabo-scroll-sync';let programmedY=null,scheduled=false;
 const maxScroll=()=>Math.max(0,document.documentElement.scrollHeight-innerHeight);
 const release=()=>{programmedY=null;};
 ['wheel','touchstart','pointerdown','keydown'].forEach(type=>window.addEventListener(type,release,{passive:true}));
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.data?.channel!==channel||event.data.action!=='set'||!Number.isFinite(event.data.progress))return;
  const y=Math.round(Math.max(0,Math.min(1,event.data.progress))*maxScroll());
  programmedY=y;window.scrollTo({top:y,behavior:'instant'});
 });
 window.addEventListener('scroll',()=>{
  if(scheduled)return;scheduled=true;
  requestAnimationFrame(()=>{scheduled=false;if(programmedY!==null&&Math.abs(scrollY-programmedY)<=2)return;programmedY=null;const max=maxScroll();window.parent.postMessage({channel,action:'scroll',progress:max?scrollY/max:0},'*');});
 },{passive:true});
 window.parent.postMessage({channel,action:'ready'},'*');
}
