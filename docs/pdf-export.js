/* PDF-only MVP exporter: cover plus every saved question and full answer. */
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const PALETTE = Object.freeze({ background:'#ede6f6', panel:'#faf6ff',
    heading:'#4b365f', ink:'#554565', muted:'#725b87', accent:'#9870bd',
    line:'#d8c6e8', tray:'#dbc9ed', orbShade:'#806394' });
  function canvasOf(height) {
    const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = height;
    return canvas;
  }
  function imageBlob(canvas, type = 'image/jpeg') {
    return new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('Could not render this page.')), type, .94));
  }
  function create({ getState, flushSave, makeCover, download }) {
    const status = text => { $('reportStatus').textContent = text; };
    function lock(value) {
      $('pdfReport').disabled = value || Object.keys(getState().records).length !== 10;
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
          measuring.font = type === 'question' ? '32px Georgia, serif' : '24px Georgia, serif';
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
          const background = ctx.createLinearGradient(0, 0, 1080, 1528);
          background.addColorStop(0, '#f1eaf7'); background.addColorStop(1, PALETTE.background);
          ctx.fillStyle = background; ctx.fillRect(0, 0, 1080, 1528);
          ctx.fillStyle = PALETTE.panel;
          ctx.beginPath(); ctx.roundRect(54, 128, 972, 1312, 28); ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = PALETTE.muted; ctx.font = '15px Georgia, serif';
          ctx.fillText('GOODBYE, 2026  /  MY PRIVATE YEARBOOK', 108, 78);
          ctx.strokeStyle = PALETTE.line; ctx.beginPath(); ctx.moveTo(108, 105); ctx.lineTo(972, 105); ctx.stroke();
          ctx.textBaseline = 'top';
          for (const line of pages[index]) {
            if (line.type === 'label') { ctx.font = '15px Georgia, serif'; ctx.fillStyle = PALETTE.accent; }
            else if (line.type === 'question') { ctx.font = '32px Georgia, serif'; ctx.fillStyle = PALETTE.heading; }
            else { ctx.font = '24px Georgia, serif'; ctx.fillStyle = PALETTE.ink; }
            ctx.fillText(line.text, 108, line.y);
          }
          ctx.font = '14px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
          ctx.fillText((state.demo ? 'FICTIONAL SAMPLE  /  ' : 'PRIVATE  /  ')
            + (index + 1) + ' OF ' + pages.length, 108, 1472);
          await add(canvas);
        }
        const bytes = root.MemoryKeepsakePdf.buildImagePdfPages(images);
        download(new Blob([bytes], { type: 'application/pdf' }),
          'goodbye-2026-private-journal' + (state.demo ? '-sample' : '') + '.pdf');
        status('Your private PDF includes the cover, all 10 questions and every complete saved answer.');
      } catch { status('Could not create the PDF. All of your saved answers remain here; please try again.'); }
      finally { lock(false); }
    }
    return { exportPrivatePdf };
  }
  root.MemoryPdfExport = { create, PALETTE };
}(globalThis));
