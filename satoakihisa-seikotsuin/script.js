"use strict";
// Reservation links use user-confirmed destinations in index.html.
// Native details/summary keeps FAQ functional without JavaScript.
const navigation = [...document.querySelectorAll('.sb-left nav a')];
const sections = navigation.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
let queued = false;
function updateNavigation() {
  queued = false;
  let currentId = 'top';
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) currentId = section.id;
  }
  navigation.forEach(link => {
    const current = link.getAttribute('href') === `#${currentId}`;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleNavigation() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, {passive:true});
window.addEventListener('resize', scheduleNavigation);
updateNavigation();
