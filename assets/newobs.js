/* New observation: HSE officers can submit an observation from the dashboard (badge-verified). */
(function () {
  var URL_ = 'https://script.google.com/macros/s/AKfycbzdqH02gUYfWAcH2KRUat6yLT2SmHQQV4RkK_DHmVGQXMbPF_Ekzo5d5-0NH0RwGLVFeg/exec';
  var TYPES = ['Unsafe Condition (Hazard in the environment)', 'Unsafe Act/Behavior (Person doing something wrong)', 'Positive Reinforcement (Good safety practice observed)'];
  var CATS = ['Tools/Equipment Defects or Misuse', 'Vehicle/Equipment Operation', 'Housekeeping/Clutter', 'Personal Protective Equipment (PPE) Violation/Lack of PPE', 'Positive Observation', 'Environmental', 'Health & Welfare', 'Hot work / Fire Safety / Egress Issues', 'Barrication & Signages', 'Procedure Compliance', 'Manual Handling/Lifting', 'Excavation /Trench / Confined Space', 'Slips', 'Trips & Falls', 'Chemical/Material Handling', 'Procedure Violation/Lack of Training', 'Electrical Hazards/Lockout Tagout', 'Training', 'Working at Height/Fall Protection', 'Line of Fire', 'Heat Stress'];
  var CORR = ['Yes, by the observer', 'Yes, by the involved party', 'No, immediate correction was not possible'];
  var css = '.no-fab{position:fixed;right:18px;bottom:18px;z-index:9000;background:#0f766e;color:#fff;border:0;border-radius:28px;padding:12px 18px;font-weight:700;font-size:14px;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer}.no-fab:hover{background:#115e59}' +
    '.no-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto}' +
    '.no-box{background:#fff;border-radius:12px;max-width:560px;width:100%;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.35);border-top:5px solid #0f766e;margin:auto}' +
    '.no-box h3{margin:0 0 2px;color:#0f2a4a;font-size:18px}.no-sub{font-size:12px;color:#64748b;margin-bottom:6px}' +
    '.no-box label{display:block;font-size:12px;font-weight:600;color:#334155;margin:10px 0 4px}' +
    '.no-box input[type=text],.no-box input[type=password],.no-box input[type=datetime-local],.no-box select,.no-box textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:6px;padding:8px;font:inherit;font-size:14px}' +
    '.no-cats{max-height:150px;overflow:auto;border:1px solid #cbd5e1;border-radius:6px;padding:6px}.no-cats label{display:flex;gap:6px;align-items:flex-start;font-weight:400;margin:3px 0;font-size:13px}.no-cats input{margin-top:2px}' +
    '.no-th{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.no-th div{position:relative}.no-th img{width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1}.no-th b{position:absolute;top:-6px;right:-6px;background:#b91c1c;color:#fff;border-radius:50%;width:18px;height:18px;line-height:18px;text-align:center;font-size:12px;cursor:pointer}' +
    '.no-err{color:#b91c1c;font-size:13px;margin-top:10px;min-height:16px}.no-row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}' +
    '.no-row button{padding:9px 16px;border-radius:6px;border:0;font-weight:600;cursor:pointer}.no-c{background:#e2e8f0;color:#334155}.no-ok{background:#0f766e;color:#fff}.no-ok[disabled]{opacity:.6;cursor:wait}' +
    '.no-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0f2a4a;color:#fff;padding:12px 18px;border-radius:8px;z-index:100000;font-size:14px}';
  css += '@media(max-width:640px){body{padding-bottom:76px}.no-fab{right:12px;bottom:12px;padding:12px 16px;z-index:900}.no-ov{padding:0;align-items:stretch}.no-box{border-radius:0;max-width:none;min-height:100%;padding:16px 14px 28px}.no-box input[type=text],.no-box input[type=password],.no-box input[type=datetime-local],.no-box select,.no-box textarea{font-size:16px;padding:11px}.no-cats{max-height:200px}.no-cats label{padding:6px 2px;font-size:14px}.no-row button{padding:12px 18px;font-size:15px}.no-row{position:sticky;bottom:0;background:#fff;padding-top:8px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m) { var t = document.createElement('div'); t.className = 'no-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4500); }
  function shrink(file) {
    function toJpeg(src, w, h) {
      var k = Math.min(1, 1280 / Math.max(w, h)); var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', 0.72);
    }
    function viaReader() {
      return new Promise(function (res, rej) {
        var fr = new FileReader(); fr.onerror = function () { rej(new Error('read')); };
        fr.onload = function () {
          var im = new Image(); im.onerror = function () { rej(new Error('decode')); };
          im.onload = function () { try { res(toJpeg(im, im.width, im.height)); } catch (e) { rej(e); } };
          im.src = fr.result;
        };
        fr.readAsDataURL(file);
      });
    }
    if (window.createImageBitmap) {
      return createImageBitmap(file).then(function (b) { var d = toJpeg(b, b.width, b.height); if (b.close) b.close(); return d; }).catch(viaReader);
    }
    return viaReader();
  }
  function nowLocal() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }

  var fab = document.createElement('button'); fab.className = 'no-fab'; fab.textContent = '+ New observation';
  fab.onclick = open; document.body.appendChild(fab);

  function open() {
    var ov = document.createElement('div'); ov.className = 'no-ov';
    ov.innerHTML = '<div class="no-box"><h3>New observation</h3><div class="no-sub">For HSE officers. Your name and designation are filled in from your badge number.</div>' +
      '<label>Date and time of observation (Riyadh time) *</label><input type="datetime-local" id="no-dt" value="' + nowLocal() + '">' +
      '<label>Location (area / department) *</label><input type="text" id="no-loc">' +
      '<label>Type of observation *</label><select id="no-type"><option value="">Select...</option>' + TYPES.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>' +
      '<label>What specifically was observed? *</label><textarea id="no-what" rows="3"></textarea>' +
      '<label>Category (select all that apply) *</label><div class="no-cats">' + CATS.map(function (c) { return '<label><input type="checkbox" value="' + esc(c) + '"> ' + esc(c) + '</label>'; }).join('') + '</div>' +
      '<label>Immediate action taken (if any)</label><input type="text" id="no-imm">' +
      '<label>Was it corrected on the spot?</label><select id="no-corr"><option value="">Select...</option>' + CORR.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>' +
      '<div id="no-sevw"><label>Severity potential if left uncorrected (1 low - 5 high) *</label><select id="no-sev"><option value="">Select...</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></div>' +
      '<div id="no-stw"><label>Status *</label><select id="no-st"><option value="">Select...</option><option value="Open">Open (action still needed, photos optional)</option><option value="Closed">Closed (already fixed, evidence photo required)</option></select></div>' +
      '<label>Responsible person</label><input type="text" id="no-resp">' +
      '<label id="no-actl">Corrective action taken</label><input type="text" id="no-act">' +
      '<label id="no-phl">Photos (optional, up to 3)</label><input type="file" id="no-ph" accept="image/*" multiple><div class="no-th" id="no-th"></div>' +
      '<label>Your badge number *</label><input type="password" id="no-bdg" autocomplete="off">' +
      '<div class="no-err" id="no-err"></div><div class="no-row"><button class="no-c">Cancel</button><button class="no-ok">Submit observation</button></div></div>';
    document.body.appendChild(ov);
    var q = function (s) { return ov.querySelector(s); }, err = q('#no-err'), ok = q('.no-ok'), photos = [], th = q('#no-th');
    q('.no-c').onclick = function () { ov.remove(); };
    function refresh() {
      var pos = /positive/i.test(q('#no-type').value), cl = !pos && (q('#no-st').value === 'Closed' || /near miss|stop work/i.test(q('#no-type').value));
      q('#no-sevw').style.display = pos ? 'none' : '';
      q('#no-stw').style.display = pos ? 'none' : '';
      q('#no-actl').textContent = cl ? 'Corrective action taken (required for Closed, Near Miss and Stop Work) *' : 'Corrective action taken';
      q('#no-phl').textContent = (cl || pos) ? 'Evidence of corrective action: photos (required, up to 3) *' : 'Photos (optional, up to 3)';
    }
    q('#no-type').onchange = refresh; q('#no-st').onchange = refresh;
    function drawTh() {
      th.innerHTML = '';
      photos.forEach(function (p, i) {
        var d = document.createElement('div'); d.innerHTML = '<img src="' + p + '"><b title="Remove">x</b>';
        d.querySelector('b').onclick = function () { photos.splice(i, 1); drawTh(); };
        th.appendChild(d);
      });
    }
    q('#no-ph').onchange = function (ev) {
      var inp = ev.target, files = Array.prototype.slice.call(inp.files || []);
      files.slice(0, 3 - photos.length).reduce(function (pr, f) {
        return pr.then(function () { return shrink(f).then(function (d) { if (photos.length < 3) photos.push(d); }).catch(function () { err.textContent = 'Could not read this photo. Please take it again or choose another one.'; }); });
      }, Promise.resolve()).then(function () { drawTh(); if (photos.length) err.textContent = ''; try { inp.value = ''; } catch (e) {} });
    };
    ok.onclick = function () {
      var type = q('#no-type').value, positive = /positive/i.test(type), need = !positive && (q('#no-st').value === 'Closed' || /near miss|stop work/i.test(type));
      var cats = Array.prototype.map.call(ov.querySelectorAll('.no-cats input:checked'), function (c) { return c.value; });
      var dt = q('#no-dt').value, loc = q('#no-loc').value.trim(), what = q('#no-what').value.trim(), bd = q('#no-bdg').value.trim(), sev = q('#no-sev').value;
      var msg = !dt ? 'Enter the date and time.' : !loc ? 'Enter the location.' : !type ? 'Choose the type of observation.' : what.length < 10 ? 'Describe what was observed.' : !cats.length ? 'Choose at least one category.' : (!positive && !sev) ? 'Choose a severity.' : (!positive && !q('#no-st').value) ? 'Choose the status: Open or Closed.' : (need && !q('#no-act').value.trim()) ? 'Describe the corrective action taken.' : ((need || positive) && !photos.length) ? 'Attach at least one photo as evidence of the corrective action.' : !bd ? 'Enter your badge number.' : '';
      if (msg) { err.textContent = msg; return; }
      var iso = new Date(dt + ':00+03:00');
      if (isNaN(iso.getTime())) { err.textContent = 'Check the date and time.'; return; }
      ok.disabled = true; ok.textContent = 'Submitting...'; err.textContent = '';
      fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({
        action: 'submit', badge: bd, status: q('#no-st').value, dateIso: iso.toISOString(), location: loc, type: type, what: what, categories: cats,
        immediate: q('#no-imm').value, corrected: q('#no-corr').value, severity: /positive/i.test(type) ? '0' : sev, responsible: q('#no-resp').value, action_: '', actionTaken: q('#no-act').value,
        photos: photos.map(function (d) { return { data: d }; }) }) })
        .then(function (x) { return x.json(); })
        .then(function (j) {
          if (j && j.ok) { ov.remove(); toast('Saved as ' + j.name + '. Reloading...'); setTimeout(function () { location.reload(); }, 1600); }
          else { err.textContent = (j && j.error) || 'Could not save.'; ok.disabled = false; ok.textContent = 'Submit observation'; }
        })
        .catch(function () { err.textContent = 'Network error. Please try again.'; ok.disabled = false; ok.textContent = 'Submit observation'; });
    };
  }
})();
