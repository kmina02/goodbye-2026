/* Browser UI for two independent exports: private full journal and selected share cards. */
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const THEMES = {
    plum: { paper: '#deedf6', ink: '#24475f', muted: '#486b83', border: '#ffffff' },
    butter: { paper: '#fff5db', ink: '#453747', muted: '#886e79', border: '#ffffff' },
    rose: { paper: '#f7e6eb', ink: '#563a50', muted: '#956d83', border: '#ffffff' },
  };
  function rounded(ctx, x, y, w, h, radius) {
    ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius); ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h); ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius); ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y); ctx.closePath();
  }
  function canvasOf(height) {
    const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = height;
    return canvas;
  }
  function imageBlob(canvas, type = 'image/png') {
    return new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('Could not render this page.')), type, .94));
  }
  async function renderShareCard(card, story, palette, demo) {
    await document.fonts.ready;
    const canvas = canvasOf(story ? 1920 : 1080), ctx = canvas.getContext('2d');
    const theme = THEMES[card.theme] || THEMES.plum, height = canvas.height;
    ctx.fillStyle = theme.paper; ctx.fillRect(0, 0, 1080, height);
    const atmosphere = ctx.createLinearGradient(0, 0, 1080, height);
    atmosphere.addColorStop(0, '#ffffff70'); atmosphere.addColorStop(.5, '#b8e3f044');
    atmosphere.addColorStop(1, '#e0f5e766'); ctx.fillStyle = atmosphere;
    ctx.fillRect(0, 0, 1080, height);
    ctx.shadowColor = '#50748b24'; ctx.shadowBlur = 35; ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#ffffff52';
    rounded(ctx, 48, 48, 984, height - 96, 46); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = theme.border; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#ffffffa8'; ctx.lineWidth = 1;
    rounded(ctx, 55, 55, 970, height - 110, 40); ctx.stroke();
    ctx.fillStyle = theme.muted; ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('A LITTLE PIECE OF MY 2026', 104, story ? 210 : 150);
    const orbY = story ? 310 : 165;
    const color = palette[card.color] || '#c3a9ed';
    const glow = ctx.createRadialGradient(880, orbY, 8, 880, orbY, 70);
    glow.addColorStop(0, '#ffffff'); glow.addColorStop(.24, color);
    glow.addColorStop(.7, color); glow.addColorStop(1, '#85a9bf');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(880, orbY, 52, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = theme.ink; ctx.font = '32px Georgia, serif';
    const questionLines = root.MemoryReportContent.wrap(card.question, 745,
      text => ctx.measureText(text).width);
    let y = story ? 465 : 285;
    for (const line of questionLines) { ctx.fillText(line, 104, y); y += 43; }
    y += story ? 90 : 52;
    const quoteTop = y;
    let fontSize = story ? 64 : 50, lines;
    do {
      ctx.font = fontSize + 'px Georgia, serif';
      lines = root.MemoryReportContent.wrap(card.excerpt, 858, text => ctx.measureText(text).width);
      if (quoteTop + lines.length * fontSize * 1.35 <= height - 160) break;
      fontSize -= 2;
    } while (fontSize >= 30);
    if (fontSize < 30) throw new Error('Please shorten this excerpt to fit the selected card.');
    ctx.font = fontSize + 'px Georgia, serif';
    for (const line of lines) { ctx.fillText(line, 104, y); y += fontSize * 1.35; }
    ctx.fillStyle = theme.muted; ctx.font = 'italic 25px Georgia, serif';
    ctx.fillText('Goodbye, 2026.', 104, height - 95);
    ctx.textAlign = 'right'; ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(demo ? 'FICTIONAL SAMPLE' : card.questionId, 974, height - 95);
    return canvas;
  }
  function create({ getState, scheduleSave, flushSave, makeCover, download }) {
    let previewIndex = null;
    let previewVersion = 0;
    const invalid = new Set();
    const status = text => { $('reportStatus').textContent = text; };
    function updateSelection(index, patch) {
      const state = getState();
      state.sharing.entries[index] = { included: false, excerpt: '',
        ...state.sharing.entries[index], ...patch };
      scheduleSave();
    }
    async function preview(index = previewIndex) {
      const version = ++previewVersion;
      const state = getState();
      const chosen = Object.entries(state.sharing.entries).find(([, value]) => value.included && value.excerpt.trim());
      if (index === null || !state.sharing.entries[index]?.included) index = chosen ? Number(chosen[0]) : null;
      previewIndex = index;
      if (index === null || invalid.has(index)) {
        $('sharePreview').replaceChildren();
        const p = document.createElement('p'); p.className = 'hint';
        p.textContent = 'Choose a memory and add a short excerpt to preview your card.';
        $('sharePreview').append(p); return;
      }
      try {
        const sharing = { ...state.sharing, entries: { [index]: state.sharing.entries[index] } };
        const card = root.MemoryReportContent.shareCards(state.questions, state.records, sharing)[0];
        const canvas = await renderShareCard(card, false, state.palette, state.demo);
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label',
          'Share preview. ' + card.question + ' ' + card.excerpt);
        if (version === previewVersion) $('sharePreview').replaceChildren(canvas);
      } catch (error) { if (version === previewVersion) { $('sharePreview').replaceChildren(); status(error.message); } }
    }
    function renderChoices() {
      const state = getState(); invalid.clear(); previewIndex = null;
      $('shareTheme').value = state.sharing.theme;
      $('includeCover').checked = state.sharing.includeCover;
      $('shareChoices').replaceChildren();
      Object.keys(state.records).map(Number).sort((a, b) => a - b).forEach(index => {
        const selection = state.sharing.entries[index] || { included: false, excerpt: '' };
        const item = document.createElement('article'); item.className = 'share-choice';
        const label = document.createElement('label'), check = document.createElement('input');
        check.type = 'checkbox'; check.checked = selection.included;
        const title = document.createElement('span'); title.textContent = state.questions[index];
        label.append(check, title);
        const field = document.createElement('textarea'); field.value = selection.excerpt;
        field.setAttribute('aria-label', 'Share excerpt for ' + root.MemoryReportContent.questionId(index));
        field.placeholder = 'Only these words will appear on your share card…';
        const counter = document.createElement('small'); counter.className = 'share-count';
        const details = document.createElement('details'), summary = document.createElement('summary');
        summary.textContent = 'Read my full answer (private)';
        const original = document.createElement('p'); original.textContent = state.records[index].text;
        details.append(summary, original);
        const use = document.createElement('button'); use.className = 'text-button';
        use.textContent = 'Use my answer';
        const show = document.createElement('button'); show.className = 'text-button';
        show.textContent = 'Preview this card ↗';
        function count() { counter.textContent = Array.from(field.value).length + ' / 220 characters'; }
        function edit() {
          const size = Array.from(field.value).length;
          count();
          if (size > 220) { invalid.add(index); $('sharePreview').replaceChildren(); status('Please shorten the excerpt to 220 characters. This edit is not saved yet.'); return; }
          invalid.delete(index); updateSelection(index, { excerpt: field.value });
          previewIndex = index; preview(index);
        }
        field.oninput = edit;
        check.onchange = () => {
          updateSelection(index, { included: check.checked });
          field.disabled = !check.checked;
          if (check.checked && !field.value && Array.from(state.records[index].text).length <= 220) {
            field.value = state.records[index].text; edit();
          }
          previewIndex = index; preview(index);
        };
        use.onclick = () => {
          if (Array.from(state.records[index].text).length > 220) {
            status('Your answer is longer than a share card. Choose a short excerpt; the full answer stays in your PDF.'); return;
          }
          check.checked = true; field.disabled = false;
          updateSelection(index, { included: true }); field.value = state.records[index].text; edit();
        };
        show.onclick = () => { previewIndex = index; preview(index); };
        field.disabled = !check.checked; count();
        item.append(label, details, field, counter, use, show); $('shareChoices').append(item);
      });
      preview();
    }
    $('shareTheme').onchange = () => { getState().sharing.theme = $('shareTheme').value; scheduleSave(); preview(); };
    $('includeCover').onchange = () => { getState().sharing.includeCover = $('includeCover').checked; scheduleSave(); };
    function lock(value) {
      for (const id of ['downloadReport', 'storyReport', 'pdfReport']) $(id).disabled = value;
      if (!value) $('pdfReport').disabled = Object.keys(getState().records).length !== 30;
    }
    async function exportImages(story) {
      if (!$('consent').checked) { status('Please review and confirm the selected image excerpts first.'); $('consent').focus(); return; }
      if (invalid.size) { status('Shorten the over-limit excerpts before downloading.'); return; }
      const state = getState();
      let cards;
      try { cards = root.MemoryReportContent.shareCards(state.questions, state.records, state.sharing); }
      catch (error) { status(error.message); return; }
      if (!cards.length && !state.sharing.includeCover) { status('Choose at least one answer or explicitly include your orb cover.'); return; }
      const snapshot = structuredClone({ cards, palette: state.palette, demo: state.demo,
        includeCover: state.sharing.includeCover });
      flushSave(); lock(true);
      try {
        const files = [];
        if (snapshot.includeCover) {
          const cover = await imageBlob(await makeCover(story));
          files.push({ name: '2026-cover.png', bytes: new Uint8Array(await cover.arrayBuffer()) });
        }
        for (let i = 0; i < snapshot.cards.length; i += 1) {
          status('Creating share card ' + (i + 1) + ' of ' + snapshot.cards.length + '…');
          const card = snapshot.cards[i];
          const canvas = await renderShareCard(card, story, snapshot.palette, snapshot.demo);
          const blob = await imageBlob(canvas);
          files.push({ name: '2026-' + card.questionId + (story ? '-story' : '-square') + '.png',
            bytes: new Uint8Array(await blob.arrayBuffer()) });
        }
        if (files.length === 1) download(new Blob([files[0].bytes], { type: 'image/png' }), files[0].name);
        else download(new Blob([root.MemoryShareZip.build(files)], { type: 'application/zip' }),
          '2026-selected-cards' + (story ? '-story' : '-square') + '.zip');
        status('Ready. Only your selected excerpts and explicitly included cover were exported.');
      } catch (error) { status(error.message || 'Could not create the images. Your words are still saved.'); }
      finally { lock(false); }
    }
    async function exportPrivatePdf() {
      if (!$('pdfConsent').checked) { status('Confirm that the private PDF includes all of your full answers.'); $('pdfConsent').focus(); return; }
      const state = getState();
      let entries;
      try { entries = root.MemoryReportContent.privateJournal(state.questions, state.records); }
      catch (error) { status(error.message); return; }
      flushSave(); lock(true);
      try {
        await document.fonts.ready;
        const measuring = canvasOf(1528).getContext('2d');
        const pages = root.MemoryReportContent.paginate(entries, (text, type) => {
          measuring.font = type === 'question' ? '32px Georgia, serif' : '24px system-ui, sans-serif';
          return measuring.measureText(text).width;
        });
        const images = [];
        async function add(canvas) {
          const jpeg = await imageBlob(canvas, 'image/jpeg');
          images.push({ jpeg: new Uint8Array(await jpeg.arrayBuffer()), width: canvas.width, height: canvas.height });
        }
        await add(await makeCover(true));
        for (let index = 0; index < pages.length; index += 1) {
          status('Creating private journal page ' + (index + 1) + ' of ' + pages.length + '…');
          const canvas = canvasOf(1528), ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff9ef'; ctx.fillRect(0, 0, 1080, 1528);
          ctx.fillStyle = '#947387'; ctx.font = '15px system-ui, sans-serif';
          ctx.fillText('GOODBYE, 2026  /  MY PRIVATE YEARBOOK', 108, 78);
          ctx.strokeStyle = '#d9c9c4'; ctx.beginPath(); ctx.moveTo(108, 105); ctx.lineTo(972, 105); ctx.stroke();
          ctx.textBaseline = 'top';
          for (const line of pages[index]) {
            if (line.type === 'label') { ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#9b6b85'; }
            else if (line.type === 'question') { ctx.font = '32px Georgia, serif'; ctx.fillStyle = '#3a2f42'; }
            else { ctx.font = '24px system-ui, sans-serif'; ctx.fillStyle = '#554a58'; }
            ctx.fillText(line.text, 108, line.y);
          }
          ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = '#947387';
          ctx.fillText((state.demo ? 'FICTIONAL SAMPLE  /  ' : 'PRIVATE  /  ')
            + (index + 1) + ' OF ' + pages.length, 108, 1472);
          await add(canvas);
        }
        const bytes = root.MemoryKeepsakePdf.buildImagePdfPages(images);
        download(new Blob([bytes], { type: 'application/pdf' }),
          'goodbye-2026-private-journal' + (state.demo ? '-sample' : '') + '.pdf');
        status('Your private PDF includes the cover, all 30 questions and every complete saved answer.');
      } catch { status('Could not create the PDF. All of your saved answers remain here; please try again.'); }
      finally { lock(false); }
    }
    return { renderChoices, exportImages, exportPrivatePdf };
  }
  const api = { create, renderShareCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryReportStudio = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
