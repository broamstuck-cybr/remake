/* ============================================================
   Scene 15 — mạch điện một chiều.

   The catalogue leaves this slot empty because the original page
   framed an external PhET applet. This is a local replacement: one
   cell (EMF ℰ, internal resistance r), one resistor R, a closed
   switch, an ammeter and a voltmeter, solved with Ohm's law
   I = ℰ / (R + r) so the readings agree with the sliders.
   ============================================================ */
(function () {
  'use strict';

  const E = window.TS_PHYSICS_ENGINES = window.TS_PHYSICS_ENGINES || {};
  const U = window.TSPhysicsUtil;

  function decimals(n, d) {
    return Number(n).toFixed(d === undefined ? 2 : d);
  }

  E['dien-mach-dc'] = {
    controls: [
      { key: 'emf', label: 'Suất điện động ℰ', unit: 'V', min: 1.5, max: 24, step: 0.5, value: 12 },
      { key: 'R', label: 'Điện trở R', unit: 'Ω', min: 1, max: 40, step: 0.5, value: 9 },
      { key: 'r', label: 'Điện trở trong r', unit: 'Ω', min: 0, max: 5, step: 0.1, value: 1 },
      { key: 'closed', label: 'Đóng khoá K', type: 'toggle', value: true }
    ],

    init(st) {
      st.t = 0;
      st.phase = 0;
    },

    step(st, pr, dt) {
      st.t += dt;
      const I = pr.closed ? pr.emf / (pr.R + pr.r) : 0;
      st.phase = (st.phase + I * 0.12 * dt) % 1;
      st.I = I;
    },

    draw(ctx, st, pr, w, h, p) {
      U.clear(ctx, w, h, p);
      U.grid(ctx, 0, 0, w, h, 36, p);

      const I = st.I || 0;
      const Uterm = I * pr.R;
      const pad = Math.min(64, w * 0.1);
      const left = pad, right = w - pad;
      const top = h * 0.26, bottom = h * 0.74;

      ctx.save();
      ctx.strokeStyle = I > 0 ? p.amber : p.axis;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(left, top); ctx.lineTo(right, top);
      ctx.moveTo(left, bottom); ctx.lineTo(right, bottom);
      ctx.moveTo(left, top); ctx.lineTo(left, bottom);
      ctx.moveTo(right, top); ctx.lineTo(right, bottom);
      ctx.stroke();

      // cell on the left branch
      const cellY = (top + bottom) / 2;
      ctx.fillStyle = p.panel;
      ctx.strokeStyle = p.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(left - 13, cellY - 26, 26, 52);
      ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left - 8, cellY - 12); ctx.lineTo(left + 8, cellY - 12);
      ctx.moveTo(left - 4, cellY + 12); ctx.lineTo(left + 4, cellY + 12);
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx.fillText('ℰ', left - 26, cellY - 30);
      ctx.fillText('r', left - 6, cellY + 40);

      // resistor on the top branch
      const rx = (left + right) / 2, rw = Math.min(120, (right - left) * 0.3);
      ctx.strokeStyle = p.cyan;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, top);
      for (let i = 0; i <= 6; i += 1) {
        ctx.lineTo(rx - rw / 2 + (rw / 6) * i, top + (i % 2 === 0 ? -11 : 11));
      }
      ctx.lineTo(rx + rw / 2, top);
      ctx.stroke();
      ctx.fillStyle = p.text;
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('R = ' + decimals(pr.R, 1) + ' Ω', rx, top - 22);
      ctx.textAlign = 'left';

      // ammeter on the bottom branch
      const ax = (left + right) / 2;
      ctx.fillStyle = p.panel;
      ctx.strokeStyle = p.text;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ax, bottom, 21, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.amber;
      ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('A', ax, bottom + 4);
      ctx.fillStyle = p.text;
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx.fillText(decimals(I, 2) + ' A', ax, bottom + 38);
      ctx.textAlign = 'left';

      // voltmeter across R
      const vx = right + Math.min(54, w * 0.09);
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, top); ctx.lineTo(vx, top);
      ctx.moveTo(rx + rw / 2, top); ctx.lineTo(vx, top);
      ctx.stroke();
      ctx.setLineDash([]);
      if (vx < w - 12) {
        ctx.fillStyle = p.panel;
        ctx.strokeStyle = p.text;
        ctx.beginPath();
        ctx.arc(vx, top + 26, 19, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.sky;
        ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('V', vx, top + 30);
        ctx.fillStyle = p.text;
        ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
        ctx.fillText(decimals(Uterm, 2) + ' V', vx, top + 62);
        ctx.textAlign = 'left';
      }

      // switch on the right branch
      const sy = (top + bottom) / 2;
      ctx.strokeStyle = pr.closed ? p.green : p.rose;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(right, sy - 16);
      if (pr.closed) ctx.lineTo(right, sy + 16);
      else { ctx.moveTo(right, sy - 4); ctx.lineTo(right + 17, sy - 19); }
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx.fillText('K', right + 8, sy + 30);

      // drifting charge carriers
      if (I > 0) {
        const speed = Math.min(0.55, 0.04 + I * 0.05);
        const loop = 2 * ((right - left) + (bottom - top));
        const dots = Math.min(120, Math.round(28 + I * 6));
        for (let i = 0; i < dots; i += 1) {
          const d = ((i / dots) + st.t * speed) % 1;
          let x, y;
          const seg1 = right - left, seg2 = bottom - top;
          const pos = d * loop;
          if (pos < seg1) { x = left + pos; y = top; }
          else if (pos < seg1 + seg2) { x = right; y = top + (pos - seg1); }
          else if (pos < 2 * seg1 + seg2) { x = right - (pos - seg1 - seg2); y = bottom; }
          else { x = left; y = bottom - (pos - 2 * seg1 - seg2); }
          ctx.fillStyle = 'rgba(226, 169, 75, 0.85)';
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.fillStyle = p.text;
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('I = ℰ / (R + r)', w - 14, 24);
      ctx.textAlign = 'left';

      return [
        { label: 'Cường độ I', val: decimals(I, 2) + ' A', color: p.amber },
        { label: 'Hiệu điện thế U', val: decimals(Uterm, 2) + ' V', color: p.sky },
        { label: 'Công suất P', val: decimals(Uterm * I, 1) + ' W', color: p.green },
        { label: 'Điện trở toàn mạch', val: decimals(pr.R + pr.r, 1) + ' Ω', color: p.cyan }
      ];
    }
  };
})();
