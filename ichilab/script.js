// LINEの友だち追加URLが確定したら設定してください。
const LINE_URL='';
document.querySelectorAll('[data-line-cta]').forEach(link=>{if(LINE_URL){link.href=LINE_URL;}else{link.addEventListener('click',()=>{const s=document.querySelector('#line-status');s.hidden=false;s.textContent='LINEの登録先URLは現在準備中です。';});}});
const links=[...document.querySelectorAll('nav a')];const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)links.forEach(link=>link.classList.toggle('active',link.hash==='#'+entry.target.id));}),{rootMargin:'-10% 0px -60% 0px'});links.forEach(link=>observer.observe(document.querySelector(link.hash)));


const choices=[...document.querySelectorAll('input[name="pain"]')];
const initial=choices.find(input=>input.value===document.body.dataset.focus);
function updateChoice(){const selected=choices.find(input=>input.checked);document.querySelector('#pain-selection').textContent=selected?'依頼候補：'+selected.closest('label').querySelector('b').textContent:'';}
choices.forEach(input=>input.addEventListener('change',updateChoice));
if(initial){initial.checked=true;updateChoice();}
