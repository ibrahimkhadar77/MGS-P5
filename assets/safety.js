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
    css.textContent = '@keyframes bqIn{from{opacity:0;transform:translateY(18px) scale(.96)}to{opacity:1;transform:none}}@keyframes bqFade{from{opacity:0}to{opacity:1}}@keyframes bqPulse{0%,100%{box-shadow:0 0 0 0 rgba(14,154,167,.45)}50%{box-shadow:0 0 0 12px rgba(14,154,167,0)}}' +
      '#bqclSafety{position:fixed;inset:0;z-index:100000;background:rgba(6,14,28,.68);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;animation:bqFade .3s ease-out}' +
      '#bqclSafety .card{position:relative;background:#fff;color:#0f2a47;border-radius:20px;max-width:500px;width:100%;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5);animation:bqIn .45s cubic-bezier(.2,.8,.2,1)}' +
      '#bqclSafety .hero{position:relative;background:#0f2a47;padding:22px 26px 54px;display:flex;align-items:center;justify-content:space-between;overflow:hidden}' +
      '#bqclSafety .hero:before{content:"";position:absolute;right:-40px;top:-60px;width:200px;height:200px;border-radius:50%;background:rgba(14,154,167,.28)}' +
      '#bqclSafety .hero:after{content:"";position:absolute;right:60px;bottom:-70px;width:140px;height:140px;border-radius:50%;background:rgba(200,52,52,.35)}' +
      '#bqclSafety .logo{position:relative;z-index:1;background:#fff;border-radius:10px;padding:6px 12px;display:flex}#bqclSafety .logo img{height:42px;width:auto}' +
      '#bqclSafety .kick{position:relative;z-index:1;color:#bfe6ec;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;text-align:right;line-height:1.5}' +
      '#bqclSafety .kick b{display:block;color:#fff;font-size:15px;letter-spacing:.1em}' +
      '#bqclSafety .badge{position:absolute;left:26px;top:96px;width:64px;height:64px;border-radius:50%;background:#0e9aa7;border:5px solid #fff;display:flex;align-items:center;justify-content:center;z-index:2;animation:bqPulse 2.4s ease-in-out infinite}' +
      '#bqclSafety .body{padding:46px 28px 6px}' +
      '#bqclSafety .eyebrow{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#0e9aa7;margin:0 0 6px}' +
      '#bqclSafety h2{margin:0 0 10px;font-size:28px;line-height:1.15;color:#0f2a47;font-weight:800;letter-spacing:-.01em}' +
      '#bqclSafety p.msg{margin:0;font-size:16px;line-height:1.65;color:#3a4a5e}' +
      '#bqclSafety .foot{padding:22px 28px 24px;display:flex;align-items:center;justify-content:space-between;gap:12px}' +
      '#bqclSafety .proj{font-size:11px;color:#7a8799;line-height:1.4}' +
      '#bqclSafety button{background:#0f2a47;color:#fff;border:0;border-radius:10px;padding:12px 24px;font-weight:700;font-size:14px;cursor:pointer;transition:background .2s,transform .15s;white-space:nowrap}' +
      '#bqclSafety button:hover,#bqclSafety button:focus{background:#0e9aa7;outline:none;transform:translateY(-1px)}' +
      '#bqclSafety .stripe{height:6px;background:repeating-linear-gradient(135deg,#f2b705 0 14px,#0f2a47 14px 28px)}' +
      '@media (prefers-reduced-motion:reduce){#bqclSafety,#bqclSafety .card,#bqclSafety .badge{animation:none}}' +
      '@media (max-width:440px){#bqclSafety h2{font-size:23px}#bqclSafety .proj{display:none}#bqclSafety .foot{justify-content:flex-end}}';
    document.head.appendChild(css);
    function mk(tag, cls, txt){ var n = document.createElement(tag); if(cls) n.className = cls; if(txt != null) n.textContent = txt; return n; }
    var o = mk('div'); o.id = 'bqclSafety'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Safety message');
    var card = mk('div', 'card');
    var hero = mk('div', 'hero');
    var logo = mk('div', 'logo'); var img = document.createElement('img'); img.alt = 'Bin Quraya'; img.src = 'assets/Bin_Quraya_Logo-2048x1130.png'; logo.appendChild(img);
    var kick = mk('div', 'kick', 'Safety message'); kick.insertBefore(mk('b', null, 'Safety first'), kick.firstChild);
    hero.appendChild(logo); hero.appendChild(kick);
    var badge = mk('div', 'badge'); badge.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>';
    var body = mk('div', 'body'); body.appendChild(mk('p', 'eyebrow', 'Today’s reminder')); body.appendChild(mk('h2', null, m[0])); body.appendChild(mk('p', 'msg', m[1]));
    var foot = mk('div', 'foot'); var proj = mk('div', 'proj'); proj.appendChild(document.createTextNode('Bin Quraya Company Ltd. (BQCL)')); proj.appendChild(document.createElement('br')); proj.appendChild(document.createTextNode('Master Gas System III, Package 05'));
    var b = mk('button', null, 'Continue to dashboard'); b.type = 'button'; foot.appendChild(proj); foot.appendChild(b);
    card.appendChild(hero); card.appendChild(badge); card.appendChild(body); card.appendChild(foot); card.appendChild(mk('div', 'stripe')); o.appendChild(card); document.body.appendChild(o);
    function close(){ if(o.parentNode) o.parentNode.removeChild(o); document.removeEventListener('keydown', key); }
    function key(e){ if(e.key === 'Escape' || e.key === 'Enter') close(); }
    b.addEventListener('click', close); document.addEventListener('keydown', key); b.focus();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
