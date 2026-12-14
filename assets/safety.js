/* BQCL safety message shown each time the dashboard is opened. Edit the MESSAGES list to change the wording. */
(function(){
  'use strict';
  var MESSAGES = [
    ['Stop work authority', 'If a task looks unsafe, stop and speak up. Nobody will ever be blamed for stopping work to stay safe.'],
    ['Wear your PPE', 'Hard hat, safety glasses, gloves and safety shoes: check them before you start, every time.'],
    ['Look before you step', 'Slips, trips and falls are among the most common injuries. Keep walkways clear and watch your footing.'],
    ['Excavation safety', 'Never enter a trench that is not shored, sloped or benched, and keep spoil and equipment away from the edge.'],
    ['Hot work permit', 'No hot work without a valid permit, a fire watch and an extinguisher within reach.'],
    ['Housekeeping', 'A tidy work area is a safe work area. Clean up as you go and store materials properly.'],
    ['Vehicles and equipment', 'Wear your seat belt, obey site speed limits, and keep clear of moving equipment and blind spots.'],
    ['Working at height', 'Use fall protection above 1.8 metres and inspect your harness and anchor points before every use.'],
    ['Lifting operations', 'Never stand under a suspended load. Check the lifting gear and keep the lift area barricaded.'],
    ['Report it', 'Every observation you report can prevent an injury. Report unsafe acts, unsafe conditions and near misses.'],
    ['Know your emergency plan', 'Know your assembly point, your nearest first aid station and who to call before you need them.'],
    ['Lockout and tagout', 'Isolate, lock and tag energy sources before maintenance. Verify zero energy before you start.'],
    ['Hydration in the heat', 'Drink water regularly, take shade breaks, and look out for signs of heat stress in yourself and your team.'],
    ['Confined spaces', 'Enter only with a valid permit, gas testing, a standby person and a rescue plan in place.'],
    ['Electrical safety', 'Use only inspected cords and tools with proper plugs. Never work on live equipment.'],
    ['Manual handling', 'Lift with your legs, keep the load close, and get help or use equipment for heavy items.'],
    ['Pipeline and gas works', 'Treat every line as live until proven otherwise. Follow the work permit and stay in the authorised area.'],
    ['Take care of each other', 'Look out for your colleagues. If you see someone at risk, speak up with respect and help them fix it.'],
    ['Think before you act', 'Take two minutes to plan the job and spot the hazards. Most incidents can be prevented with a short pause.'],
    ['Zero harm', 'Everyone goes home safe, every day. That starts with you.']
  ];
  function pick(){
    var i = Math.floor(Math.random() * MESSAGES.length), last = -1;
    try{ last = parseInt(localStorage.getItem('bqclSafetyLast'), 10); }catch(e){}
    if(MESSAGES.length > 1 && i === last) i = (i + 1) % MESSAGES.length;
    try{ localStorage.setItem('bqclSafetyLast', String(i)); }catch(e){}
    return MESSAGES[i];
  }
  function show(){
    if(document.getElementById('bqclSafety')) return;
    var m = pick();
    var css = document.createElement('style');
    css.textContent = '#bqclSafety{position:fixed;inset:0;z-index:100000;background:rgba(8,16,30,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}' +
      '#bqclSafety .card{background:#fff;color:#0f2a47;border-radius:14px;max-width:460px;width:100%;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.4)}' +
      '#bqclSafety .top{background:#0f2a47;padding:14px 20px;display:flex;align-items:center;gap:12px}' +
      '#bqclSafety .top img{height:40px;width:auto;background:#fff;border-radius:6px;padding:4px 8px}' +
      '#bqclSafety .top span{color:#8cc8d2;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}' +
      '#bqclSafety .body{padding:22px 24px 8px}#bqclSafety h2{margin:0 0 8px;font-size:22px;line-height:1.25;color:#0f2a47}' +
      '#bqclSafety p{margin:0;font-size:15px;line-height:1.6;color:#2b3a4d}' +
      '#bqclSafety .bar{height:4px;background:#0e9aa7;width:56px;border-radius:2px;margin:0 0 14px}' +
      '#bqclSafety .foot{padding:16px 24px 22px;display:flex;justify-content:flex-end}' +
      '#bqclSafety button{background:#0f2a47;color:#fff;border:0;border-radius:8px;padding:10px 22px;font-weight:700;font-size:14px;cursor:pointer}' +
      '#bqclSafety button:hover,#bqclSafety button:focus{background:#0e9aa7;outline:none}';
    document.head.appendChild(css);
    var o = document.createElement('div'); o.id = 'bqclSafety'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Safety message');
    var card = document.createElement('div'); card.className = 'card';
    var top = document.createElement('div'); top.className = 'top';
    var img = document.createElement('img'); img.alt = 'Bin Quraya'; img.src = 'assets/Bin_Quraya_Logo-2048x1130.png'; top.appendChild(img);
    var tag = document.createElement('span'); tag.textContent = 'Safety first'; top.appendChild(tag);
    var body = document.createElement('div'); body.className = 'body';
    var bar = document.createElement('div'); bar.className = 'bar'; body.appendChild(bar);
    var h = document.createElement('h2'); h.textContent = m[0]; body.appendChild(h);
    var p = document.createElement('p'); p.textContent = m[1]; body.appendChild(p);
    var foot = document.createElement('div'); foot.className = 'foot';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Continue to dashboard'; foot.appendChild(b);
    card.appendChild(top); card.appendChild(body); card.appendChild(foot); o.appendChild(card); document.body.appendChild(o);
    function close(){ if(o.parentNode) o.parentNode.removeChild(o); document.removeEventListener('keydown', key); }
    function key(e){ if(e.key === 'Escape' || e.key === 'Enter') close(); }
    b.addEventListener('click', close); document.addEventListener('keydown', key); b.focus();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
