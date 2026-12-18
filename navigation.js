const motion = matchMedia("(prefers-reduced-motion: reduce)");
document.addEventListener("click", async (event) => {
  const link = event.target.closest("a[data-page]");
  if (!link || motion.matches || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const main = document.querySelector("main");
  if (!main.animate) return;
  event.preventDefault();
  const exit = main.animate(
    [{ opacity: 1 }, { opacity: 0, transform: "translateY(-12px)" }],
    { duration: 180, easing: "ease-in", fill: "forwards" }
  );
  await exit.finished;
  window.addEventListener("pageshow", () => exit.cancel(), { once: true });
  location.assign(link.href);
});

const menu = [...document.querySelectorAll('nav a[href^="#"]')];
if (menu.length) {
  const sections = menu.map(a => document.querySelector(a.hash));
  function trackSection(){
    const current=sections.findLastIndex(el => el.getBoundingClientRect().top <= 155);
    menu.forEach((a,i)=>{
      if(i===current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll',trackSection,{passive:true});
  addEventListener('resize',trackSection);
  trackSection();
}

const logos = [...document.querySelectorAll('.orbit button')];
if(logos.length){
  const projects = [...document.querySelectorAll('.card')];
  projects.forEach(card=>card.id=card.querySelector('.stage').dataset.model);
  const examples = [[0,3],[1,4],[0,1],[4],[2],[1,3],[2,0],[1]];
  const groups = ['Bahasa','Bahasa','Antarmuka','Grafis 3D','Bahasa','Runtime','Basis data','Basis data'];
  let selected=0;
  function show(index){
    selected=(index+logos.length)%logos.length;
    const logo=logos[selected];
    logos.forEach((el,i)=>el.setAttribute('aria-pressed',i===selected));
    const emblem=document.getElementById('emblem');
    emblem.style.color=logo.style.getPropertyValue('--color');
    emblem.replaceChildren(logo.querySelector('svg').cloneNode(true));
    document.getElementById('technology').textContent=logo.textContent;
    document.getElementById('category').textContent=groups[selected];
    document.getElementById('usage').textContent=logo.dataset.info+'.';
    document.querySelector('.switcher output').textContent=(selected+1)+' / '+logos.length;
    document.getElementById('related').replaceChildren(...examples[selected].map(i=>{
      const a=document.createElement('a');
      a.href='#'+projects[i].id;
      a.textContent=projects[i].querySelector('h3').textContent+' ↗';
      return a;
    }));
  }
  logos.forEach((button,i)=>{
    button.onclick=()=>show(i);
    button.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      show(i+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1));
      logos[selected].focus({preventScroll:true});
    };
  });
  document.querySelectorAll('.switcher button').forEach((b,i)=>b.onclick=()=>show(selected+(i?1:-1)));
  show(2);
}
