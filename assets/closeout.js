/* Close-out: lets an HSE officer close an open observation from the dashboard.
   Authorisation = officer's badge number (verified privately in the Apps Script). */
(function () {
  var URL_ = 'https://script.google.com/macros/s/AKfycbzdqH02gUYfWAcH2KRUat6yLT2SmHQQV4RkK_DHmVGQXMbPF_Ekzo5d5-0NH0RwGLVFeg/exec';
  var css = '.closeout-btn{margin-left:6px;padding:4px 10px;border:0;border-radius:6px;background:#0f766e;color:#fff;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}' +
    '.closeout-btn:hover{background:#115e59}' +
    '.co-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.co-box{background:#fff;border-radius:12px;max-width:440px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit;border-top:5px solid #0f766e}' +
    '.co-box h3{margin:0 0 4px;color:#0f2a4a;font-size:18px}.co-sub{font-size:12px;color:#475569;margin-bottom:12px;max-height:54px;overflow:hidden}' +
    '.co-box label{display:block;font-size:12px;font-weight:600;color:#334155;margin:10px 0 4px}' +
    '.co-box textarea,.co-box input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:6px;padding:8px;font:inherit;font-size:14px}' +
    '.co-err{color:#b91c1c;font-size:13px;margin-top:10px;min-height:16px}' +
    '.co-row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}' +
    '.co-row button{padding:8px 14px;border-radius:6px;border:0;font-weight:600;cursor:pointer}' +
    '.co-c{background:#e2e8f0;color:#334155}.co-ok{background:#0f766e;color:#fff}.co-ok[disabled]{opacity:.6;cursor:wait}' +
    '.co-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0f2a4a;color:#fff;padding:12px 18px;border-radius:8px;z-index:100000;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.3)}';
  css += '.co-th{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.co-th div{position:relative}.co-th img{width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1}.co-th b{position:absolute;top:-6px;right:-6px;background:#b91c1c;color:#fff;border-radius:50%;width:18px;height:18px;line-height:18px;text-align:center;font-size:12px;cursor:pointer}';
  css += '@media(max-width:640px){.co-ov{padding:0;align-items:stretch}.co-box{border-radius:0;max-width:none;min-height:100%;padding:16px 14px 28px}.co-box textarea,.co-box input{font-size:16px;padding:11px}.co-row button{padding:12px 18px;font-size:15px}.closeout-btn{padding:8px 12px;font-size:13px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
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
  function toast(m) { var t = document.createElement('div'); t.className = 'co-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4500); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.closeout-btn');
    if (!b) return;
    e.stopPropagation();
    var r = logRowsCache[Number(b.dataset.i)];
    if (!r) return;
    var need = true; // photo evidence is required for every close-out
    var ov = document.createElement('div'); ov.className = 'co-ov';
    ov.innerHTML = '<div class="co-box"><h3>Close out observation</h3><div class="co-sub">' + esc((r.what || '').slice(0, 160)) + '</div>' +
      '<label>What was done to close it? *</label><textarea rows="3" id="co-rem" placeholder="e.g. Area barricaded and housekeeping completed"></textarea>' +
      '<label>' + (need ? 'Evidence of corrective action: photos (required, up to 3) *' : 'Closeout photos (optional, up to 3)') + '</label><input id="co-ph" type="file" accept="image/*" multiple><div class="co-th" id="co-th"></div>' +
      '<label>Your badge number *</label><input id="co-bdg" type="password" autocomplete="off">' +
      '<div class="co-err" id="co-err"></div><div class="co-row"><button class="co-c">Cancel</button><button class="co-ok">Mark as closed</button></div></div>';
    document.body.appendChild(ov);
    var err = ov.querySelector('#co-err'), ok = ov.querySelector('.co-ok');
    ov.querySelector('.co-c').onclick = function () { ov.remove(); };
    var photos = [], th = ov.querySelector('#co-th');
    function drawTh() {
      th.innerHTML = '';
      photos.forEach(function (p, i) {
        var d = document.createElement('div'); d.innerHTML = '<img src="' + p + '"><b title="Remove">x</b>';
        d.querySelector('b').onclick = function () { photos.splice(i, 1); drawTh(); };
        th.appendChild(d);
      });
    }
    ov.querySelector('#co-ph').onchange = function (ev) {
      var inp = ev.target, files = Array.prototype.slice.call(inp.files || []);
      files.slice(0, 3 - photos.length).reduce(function (pr, f) {
        return pr.then(function () { return shrink(f).then(function (d) { if (photos.length < 3) photos.push(d); }).catch(function () { err.textContent = 'Could not read this photo. Please take it again or choose another one.'; }); });
      }, Promise.resolve()).then(function () { drawTh(); if (photos.length) err.textContent = ''; try { inp.value = ''; } catch (e) {} });
    };
    ok.onclick = function () {
      var rem = ov.querySelector('#co-rem').value.trim(), bd = ov.querySelector('#co-bdg').value.trim();
      if (!rem) { err.textContent = 'Please describe what was done.'; return; }
      if (need && !photos.length) { err.textContent = 'Attach at least one photo as evidence of the corrective action.'; return; }
      if (!bd) { err.textContent = 'Please enter your badge number.'; return; }
      ok.disabled = true; ok.textContent = 'Saving...'; err.textContent = '';
      fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'close', row: r.sheetRow, ts: r.submittedTs, what: r.what, badge: bd, remarks: rem, photos: photos.map(function (d) { return { data: d }; }) }) })
        .then(function (x) { return x.json(); })
        .then(function (j) {
          if (j && j.ok) { r.status = 'Closed'; ov.remove(); try { renderAll(); } catch (_) {} toast('Closed by ' + j.name + (j.photos ? ' (' + j.photos + ' photo' + (j.photos > 1 ? 's' : '') + ' saved)' : '')); }
          else { err.textContent = (j && j.error) || 'Could not close.'; ok.disabled = false; ok.textContent = 'Mark as closed'; }
        })
        .catch(function () { err.textContent = 'Network error. Please try again.'; ok.disabled = false; ok.textContent = 'Mark as closed'; });
    };
  }, true);
})();
