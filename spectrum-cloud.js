(() => {
  'use strict';
  const rgbToHsl = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
  };
  window.MaterialSpectrum = {
    create({ photos, projectById, photoBadge, photoUrl, onSelect, host }) {
      const byId = id => document.getElementById(id);
      const preview = byId('spectrumPreview');
      const samples = [];
      let current = null, pinned = null;
      host.replaceChildren();
      const guides = document.createElement('div'); guides.className = 'color-cloud-guides'; guides.setAttribute('aria-hidden', 'true');
      guides.innerHTML = '<i></i><i></i><i></i><span class="cloud-center">图像采样色<br /><small>IMAGE COLOURS</small></span>';
      ['朱红', '金黄', '草绿', '青碧', '靛蓝', '绛紫'].forEach((label, index) => {
        const node = document.createElement('b'); node.textContent = label;
        const angle = index * Math.PI / 3 - Math.PI / 2;
        node.style.left = `${50 + Math.cos(angle) * 48}%`; node.style.top = `${50 + Math.sin(angle) * 48}%`;
        node.style.setProperty('--hue', String(index * 60)); guides.appendChild(node);
      });
      host.appendChild(guides);
      photos.filter(photo => !photo.derived).forEach(photo => photo.colors.forEach((color, index) => {
        const { h, s, l } = rgbToHsl(color.hex);
        samples.push({ photo, color, index, h, s, l, id: `${photo.id}-${index}` });
      }));
      samples.sort((a, b) => a.h - b.h || a.l - b.l || a.id.localeCompare(b.id));
      // A short, bounded displacement prevents nearby samples from covering one another.
      // Hue and saturation remain the anchors; duplicate works are counted once in the UI.
      samples.forEach((sample, i) => {
        const angle = (sample.s < .075 ? i * 137.508 : sample.h - 90) * Math.PI / 180;
        const radius = sample.s < .075 ? .13 + sample.l * .25 : .21 + Math.sqrt(sample.s) * .65;
        sample.x = sample.ax = Math.cos(angle) * radius;
        sample.y = sample.ay = Math.sin(angle) * radius;
      });
      for (let pass = 0; pass < 36; pass++) {
        for (let i = 0; i < samples.length; i++) {
          const a = samples[i];
          for (let j = i + 1; j < samples.length; j++) {
            const b = samples[j]; let dx = a.x - b.x, dy = a.y - b.y;
            const distance = Math.hypot(dx, dy), min = .064;
            if (distance >= min) continue;
            if (distance < .0001) { dx = Math.cos(i * 2.4) * .001; dy = Math.sin(i * 2.4) * .001; }
            const push = (min - distance) * .5 / Math.max(.001, Math.hypot(dx, dy));
            a.x += dx * push; a.y += dy * push; b.x -= dx * push; b.y -= dy * push;
          }
          const displacement = Math.hypot(a.x - a.ax, a.y - a.ay);
          if (displacement > .19) { a.x = a.ax + (a.x - a.ax) * .19 / displacement; a.y = a.ay + (a.y - a.ay) * .19 / displacement; }
        }
      }
      function highlight() {
        host.querySelectorAll('.color-sample').forEach(node => {
          node.classList.toggle('same-work', Boolean(current && node.dataset.photoId === current.photo.id));
          node.classList.toggle('pinned', node.dataset.sampleId === pinned);
        });
        host.classList.toggle('has-preview', Boolean(current));
        preview.classList.toggle('is-pinned', Boolean(pinned));
        byId('releaseColor').hidden = !pinned;
      }
      function show(sample) {
        current = sample;
        const { photo, color } = sample, project = projectById.get(photo.projectId);
        byId('colorPreviewEmpty').hidden = true; byId('colorPreviewContent').hidden = false;
        byId('colorPreviewImage').src = photo.file; byId('colorPreviewImage').alt = photo.title;
        byId('colorPreviewBadge').textContent = photoBadge(photo);
        byId('colorPreviewSwatch').style.background = color.hex;
        byId('colorPreviewHex').textContent = color.hex;
        byId('colorPreviewName').textContent = `${color.name} · 图像采样约 ${(color.weight * 100).toFixed(1)}%`;
        byId('colorPreviewTitle').textContent = photo.title;
        byId('colorPreviewCraft').textContent = `${project.name} · ${project.province}`;
        byId('colorPreviewRelation').textContent = photo.relation;
        const source = byId('colorPreviewSource'); source.href = photoUrl(photo);
        source.textContent = `图片来源：${photo.credit} · ${photo.license} ↗`;
        byId('colorPreviewPalette').replaceChildren();
        photo.colors.forEach((other, index) => {
          const button = document.createElement('button'); button.type = 'button'; button.style.background = other.hex;
          button.setAttribute('aria-label', `${photo.title}，${other.hex}`); button.title = other.hex;
          button.classList.toggle('active', other.hex === color.hex);
          button.addEventListener('click', () => { const next = samples.find(s => s.photo.id === photo.id && s.index === index); pinned = next.id; show(next); });
          byId('colorPreviewPalette').appendChild(button);
        });
        highlight();
      }
      function clear() {
        current = null; pinned = null;
        byId('colorPreviewEmpty').hidden = false; byId('colorPreviewContent').hidden = true;
        highlight();
      }
      samples.forEach((sample, i) => {
        const node = document.createElement('button'); node.type = 'button'; node.className = 'color-sample';
        node.dataset.projectId = sample.photo.projectId; node.dataset.photoId = sample.photo.id;
        node.dataset.sampleId = sample.id; node.dataset.color = sample.color.hex;
        node.style.cssText = `left:${50 + sample.x * 44}%;top:${50 + sample.y * 44}%;--sample-color:${sample.color.hex};--sample-tilt:${Math.sin(i * 2.4) * 10}deg;--sample-delay:${Math.min(800, i * 3)}ms`;
        node.setAttribute('aria-label', `${sample.color.hex}，${sample.photo.title}，点击固定预览`);
        const img = document.createElement('img'); img.src = sample.photo.file; img.alt = ''; img.loading = 'lazy';
        const swatch = document.createElement('i'); swatch.setAttribute('aria-hidden', 'true'); node.append(img, swatch);
        node.addEventListener('pointerenter', () => { if (!pinned) show(sample); });
        node.addEventListener('focus', () => { if (!pinned) show(sample); });
        node.addEventListener('click', () => { pinned = pinned === sample.id ? null : sample.id; show(sample); });
        sample.node = node; host.appendChild(node);
      });
      host.addEventListener('click', event => { if (event.target === host || event.target.closest('.color-cloud-guides')) clear(); });
      byId('releaseColor').addEventListener('click', () => { pinned = null; highlight(); });
      byId('openColorProject').addEventListener('click', () => { if (current) onSelect(current.photo.projectId, current.photo.id); });
      preview.addEventListener('keydown', event => { if (event.key === 'Escape') { pinned = null; highlight(); } });
      return {
        clear,
        count: matches => samples.filter(sample => matches(projectById.get(sample.photo.projectId))).length,
        update(matches, projectId) {
          samples.forEach(sample => {
            sample.node.classList.toggle('dimmed', !matches(projectById.get(sample.photo.projectId)));
            sample.node.classList.toggle('selected', sample.photo.projectId === projectId);
          });
          if (current && !matches(projectById.get(current.photo.projectId))) clear();
        }
      };
    }
  };
})();
