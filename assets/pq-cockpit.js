if (!customElements.get('pq-cockpit')) {
  // Illustrative speed fractions, peak fractions and launch acceleration (m/s²).
  const levels = [[.45, .4, 2.6], [.72, .7, 3.8], [1, 1, 5]];
  function specifications(rows) {
    const data = new Map(rows.split(';').map(row => row.trim().split('|').slice(1)));
    const number = key => parseFloat(data.get(key)?.replaceAll(',', ''));
    const watts = key => {
      const match = data.get(key)?.replaceAll(',', '').match(/([\d.]+)\s*(k?)W/i);
      return Number(match?.[1]) * (match?.[2] ? 1000 : 1);
    };
    return {
      speed: number('Maximum speed') / 3.6,
      peak: watts('Peak motor power'),
      rated: watts('Motor'),
      energy: number('Battery voltage') * number('Battery capacity') * 3600
    };
  }

  // Coordinates in the original 2081 × 755 artwork.
  const digits = ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'];
  const bars = {
    a:'M5 1H95L80 16H20Z', g:'M4 65L18 57H82L96 65L82 73H18Z',
    b:'M98 3V60L83 54V18Z', c:'M98 127V70L83 76V112Z',
    d:'M5 129H95L80 114H20Z', e:'M2 127V70L17 76V112Z', f:'M2 3V60L17 54V18Z'
  };
  const glyphs = digits.map(keys => new Path2D([...keys].map(key => bars[key]).join(' ')));

  function instrument(canvas, peak) {
    const ctx = canvas.getContext('2d');
    const previous = {};
    function field(key, value, rect, paint) {
      if (previous[key] === value) return;
      previous[key] = value;
      ctx.clearRect(...rect);
      ctx.save();
      ctx.beginPath();
      ctx.rect(...rect);
      ctx.clip();
      ctx.fillStyle = 'black';
      ctx.fillRect(...rect);
      ctx.fillStyle = '#fafcff';
      ctx.shadowColor = '#276aff';
      ctx.shadowBlur = 14;
      paint();
      ctx.restore();
    }
    function write(value, x, y, width, height, spacing, slant = .18) {
      for (const char of value) {
        ctx.save();
        ctx.translate(x + height * slant, y);
        ctx.transform(width / 100, 0, -height * slant / 130, height / 130, 0, 0);
        if (char === '.') {
          ctx.beginPath();
          ctx.arc(11, 119, 10, 0, Math.PI * 2);
          ctx.fill();
          x += width * .31;
        } else {
          ctx.fill(glyphs[char]);
          ctx.fill(glyphs[char]);
          x += width + spacing;
        }
        ctx.restore();
      }
    }
    return ({gear, speed, power, charge, distance}) => {
      const kmh = Math.round(speed * 3.6);
      const kw = (power / 1000).toFixed(1);
      const pct = Math.ceil(charge * 100);
      const odo = distance.toFixed(1);
      field('gear',gear,[388,298,122,109],()=>write(String(gear),gear === 1 ? 370 : 399,306,77,90,0,.24));
      field('speed',kmh,[775,125,453,294],()=>write(String(kmh).padStart(2,'0'),810,175,181,228,18,.23));
      ctx.fillStyle = 'black';
      ctx.fillRect(1228,150,50,153);
      field('power',kw,[1540,310,176,81],()=>write(kw.padStart(4,'0'),1550,329,43,54,3));
      field('pct',pct,[1260,430,132,76],()=>write(String(pct).padStart(2,'0'),1282,446,46,53,8));
      field('odo',odo,[828,536,434,109],()=>write(odo.padStart(7,'0'),854,548,59,76,7,0));
      field('bar',pct,[850,451,364,34],()=>{
        ctx.beginPath();
        ctx.roundRect(850,462,363*pct/100,20,6);
        ctx.fill();
      });
      const lit = Math.round(power / peak * 8);
      if (lit === previous.lit) return;
      previous.lit = lit;
      ctx.save();
      ctx.beginPath();
      ctx.arc(1629,356,196,0,Math.PI*2);
      ctx.arc(1629,356,107,0,Math.PI*2,true);
      ctx.clip();
      ctx.clearRect(1430,155,400,400);
      ctx.fillStyle = 'rgba(0,0,0,.78)';
      ctx.beginPath();
      ctx.arc(1629,356,198,(163-lit*36.5)*Math.PI/180,-129*Math.PI/180,true);
      ctx.lineTo(1629,356);
      ctx.fill();
      ctx.restore();
    };
  }

  customElements.define('pq-cockpit', class extends HTMLElement {
    connectedCallback() {
      this.disconnectedCallback();
      const spec = specifications(this.dataset.specs);
      if (!Object.values(spec).every(n => Number.isFinite(n) && n > 0)) return;
      const drive = this.querySelector('[data-drive]');
      const selectors = this.querySelectorAll('[data-gear]');
      const output = this.querySelector('output');
      const draw = instrument(this.querySelector('canvas'), spec.peak);
      const state = {gear:1, speed:0, power:0, charge:.25, distance:11.1};
      const controller = this.controller = new AbortController();
      const on = (target,type,fn) => target.addEventListener(type,fn,{signal:controller.signal});
      let held = false, pointer, last, announced;
      const render = () => {
        draw(state);
        const now = performance.now();
        if (!announced || now-announced > 1000 || !state.speed) {
          output.textContent = `Gear ${state.gear}, ${Math.round(state.speed*3.6)} km/h, ${(state.power/1000).toFixed(1)} kW, ${Math.ceil(state.charge*100)}%, ${state.distance.toFixed(1)} km`;
          announced = now;
        }
      };
      function step(dt) {
        const [limit, fraction, launch] = levels[state.gear-1];
        const v = state.speed;
        const cap = spec.speed * limit;
        // Illustrative 150 kg combined mass, rolling resistance and aerodynamic drag.
        const drag = .65 + .00095*v*v;
        const available = Math.min(spec.peak*fraction, spec.rated + (spec.peak-spec.rated)*Math.min(1,v/10));
        const demand = Math.max(0, Math.min(launch, (cap-v)*1.25));
        const driving = held && state.charge > 0 && v <= cap;
        const force = driving ? Math.min(150*(demand+drag),available/Math.max(v,1)) : 0;
        const target = force * Math.max(v,1);
        state.power += (target-state.power)*(-Math.expm1(-dt*9));
        if (!target && state.power < 20) state.power = 0;
        state.speed = Math.max(0,v + dt*(force/150-drag-(driving ? 0 : 1.6)));
        state.distance += (v+state.speed)*dt/2000;
        state.charge = Math.max(0,state.charge-state.power*dt/(spec.energy*.9));
      }
      const frame = time => {
        let elapsed = Math.max(0, Math.min(.25,(time-last)/1000));
        last = time;
        while (elapsed > 0) {
          const dt = Math.min(elapsed,1/60);
          step(dt);
          elapsed -= dt;
        }
        render();
        this.frame = (held && state.charge) || state.speed || state.power ? requestAnimationFrame(frame) : 0;
      };
      const start = () => {
        held = true;
        drive.toggleAttribute('data-held',true);
        if (!this.frame) {
          last = performance.now();
          this.frame = requestAnimationFrame(frame);
        }
      };
      const release = () => {
        pointer = undefined;
        held = false;
        drive.removeAttribute('data-held');
      };
      on(drive,'pointerdown',event=>{
        if (event.button !== 0 || held) return;
        pointer = event.pointerId;
        drive.setPointerCapture(pointer);
        start();
      });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        on(drive,type,event=>{ if (event.pointerId === pointer) release(); });
      }
      on(drive,'contextmenu',event=>event.preventDefault());
      on(drive,'keydown',event=>{
        if ([' ','Enter'].includes(event.key)) {
          event.preventDefault();
          if (!event.repeat && !held) start();
        }
      });
      on(window,'keyup',event=>{ if (pointer === undefined && [' ','Enter'].includes(event.key)) release(); });
      on(drive,'blur',()=>{ if (pointer === undefined) release(); });
      on(window,'blur',release);
      on(document,'visibilitychange',release);
      const shift = delta => {
        state.gear = Math.max(1, Math.min(levels.length, state.gear + delta));
        for (const key of selectors) {
          const next = state.gear + Number(key.dataset.gear);
          key.setAttribute('aria-disabled', String(next < 1 || next > levels.length));
        }
        announced = 0;
        render();
      };
      for (const selector of selectors) {
        const change = () => shift(Number(selector.dataset.gear));
        // A second finger can shift while the first holds the throttle.
        on(selector,'pointerup',event=>{
          if (event.pointerType === 'touch' && !event.isPrimary &&
              selector.contains(document.elementFromPoint(event.clientX,event.clientY))) change();
        });
        on(selector,'click',change);
      }
      on(this,'keydown',event=>{
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          if (!event.repeat) shift(event.key === 'ArrowUp' ? 1 : -1);
        } else if (event.key.toLowerCase() === 'g' && !event.repeat) {
          shift(state.gear === levels.length ? 1 - levels.length : 1);
        }
      });
      for (const hand of this.querySelectorAll('.lcd-hand')) hand.hidden = false;
      release();
      shift(0);
    }
    disconnectedCallback() {
      this.controller?.abort();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  });
}
