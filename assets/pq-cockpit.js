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

  // Coordinates in the 2042 × 770 faceplate artwork.
  const digits = ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'];
  const bars = {
    a:'M5 1H95L80 16H20Z', g:'M4 65L18 57H82L96 65L82 73H18Z',
    b:'M98 3V60L83 54V18Z', c:'M98 127V70L83 76V112Z',
    d:'M5 129H95L80 114H20Z', e:'M2 127V70L17 76V112Z', f:'M2 3V60L17 54V18Z'
  };
  const glyphs = digits.map(keys => new Path2D([...keys].map(key => bars[key]).join(' ')));
  const speedWell = new Path2D('M770 195H1240L1201 347L1188 440H744L754 338L775 280H762Z');
  const inactiveMarks = [
    [189,117,180,62], [190,199,82,81], [190,540,125,102],
    [591,119,73,67], [668,118,247,67], [1169,118,215,68],
    [1664,117,187,64], [1764,199,82,50], [1769,503,80,80],
    [688,221,75,53], [615,272,66,57], [592,345,121,43],
    [1251,225,81,47], [1240,282,82,69], [1199,356,129,82],
    [941,440,151,36], [675,408,65,55], [652,475,178,48],
    [529,583,58,54], [679,570,174,66], [1236,564,127,82],
    [1447,579,63,62], [1547,619,128,34], [1684,587,174,66]
  ];

  const usUnits = document.documentElement.dataset.country === 'US';

  function readings({speed, power, distance}) {
    return {
      speed: Math.round(speed * 3.6 / (usUnits ? 1.609344 : 1)),
      power: (power / (usUnits ? 745.699872 : 1000)).toFixed(1),
      distance: (distance / (usUnits ? 1.609344 : 1)).toFixed(1)
    };
  }

  function instrument(canvas, peak) {
    const ctx = canvas.getContext('2d');
    const previous = {};
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = 'rgba(0,0,0,.26)';
    for (const rect of inactiveMarks) ctx.fillRect(...rect);
    if (usUnits) {
      for (const [label, x, y, width, height] of [
        ['mph', 1199, 356, 129, 82],
        ['hp', 1520, 414, 105, 39],
        ['mi', 1236, 564, 127, 82]
      ]) {
        ctx.fillStyle = '#030609';
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = '#fafcff';
        ctx.font = 'italic 600 32px sans-serif';
        ctx.fillText(label, x + 6, y + 31);
      }
    }
    function field(key, value, rect, paint, outline) {
      if (previous[key] === value) return;
      previous[key] = value;
      ctx.save();
      ctx.beginPath();
      ctx.rect(...rect);
      ctx.clip();
      if (outline) ctx.clip(outline);
      ctx.clearRect(...rect);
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
      if (previous.gear !== gear) {
        field('gear',gear,[420,325,118,111],()=>write(String(gear),gear === 1 ? 413 : 435,336,63,87,0,.23));

        // The artwork shows all gear segments at once. Leave only the
        // selected level lit, following the gaps between the painted segments.
        const x = 477;
        const y = 380;
        const radius = 170;
        const litEnd = [90,197,309][gear-1];
        ctx.save();
        ctx.beginPath();
        ctx.arc(x,y,radius,0,Math.PI*2);
        ctx.arc(x,y,116,0,Math.PI*2,true);
        ctx.clip();
        ctx.clearRect(x-radius,y-radius,2*radius,2*radius);
        if (gear < 3) {
          ctx.fillStyle = 'rgba(0,0,0,.78)';
          ctx.beginPath();
          ctx.arc(x,y,radius+1,litEnd*Math.PI/180,309*Math.PI/180);
          ctx.lineTo(x,y);
          ctx.fill();
        }
        ctx.restore();
      }
      field('speed',display.speed,[743,195,500,245],()=>{
        const speed = String(display.speed).padStart(2,'0');
        if (speed.length > 2) write(speed[0],760,215,45,213,0,.22);
        write(speed.slice(-2),812,215,173,213,13,.21);
      },speedWell);
      field('power',display.power,[1478,349,149,65],()=>write(display.power.padStart(4,'0'),1488,356,36,52,4,.2));
      field('pct',pct,[1199,456,145,67],()=>{
        const value = String(pct).padStart(2,'0');
        write(value,1330-value.length*42,470,36,47,6);
      });
      field('odo',display.distance,[856,556,378,90],()=>write(display.distance.padStart(7,'0'),865,570,51,66,6,0));
      field('bar',pct,[847,478,336,29],()=>{
        for (let segment = 0; segment < 5; segment++) {
          const x = 852 + segment * 66.4;
          const fill = Math.max(0,Math.min(1,pct / 20 - segment));
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#263752';
          ctx.beginPath();
          ctx.roundRect(x,485,62,19,4);
          ctx.fill();
          if (fill > 0) {
            ctx.save();
            ctx.clip();
            ctx.fillStyle = '#fafcff';
            ctx.fillRect(x,485,62 * fill,19);
            ctx.restore();
          }
        }
      });
      const lit = Math.round(power / peak * 8);
      if (lit === previous.lit) return;
      previous.lit = lit;
      ctx.save();
      ctx.beginPath();
      ctx.arc(1552,383,162,0,Math.PI*2);
      ctx.arc(1552,383,108,0,Math.PI*2,true);
      ctx.clip();
      ctx.clearRect(1389,220,326,326);
      ctx.fillStyle = 'rgba(0,0,0,.78)';
      ctx.beginPath();
      ctx.arc(1552,383,164,(163-lit*36.5)*Math.PI/180,-129*Math.PI/180,true);
      ctx.lineTo(1552,383);
      ctx.fill();
      ctx.restore();
    };
  }

  // Inverse orthographic projection of the rubber sleeve. Keep the collar,
  // silhouette and lighting fixed while grooves roll around the shaft.
  function gripRenderer(drive) {
    const image = drive.querySelector('img');
    const canvas = drive.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const ends = ctx.createLinearGradient(0,0,900,0);
    ends.addColorStop(0, 'black');
    ends.addColorStop(.243, 'black');
    ends.addColorStop(.28, 'transparent');
    ends.addColorStop(.91, 'transparent');
    ends.addColorStop(.97, 'black');
    const light = ctx.createLinearGradient(0, 90, 0, 222);
    light.addColorStop(0, '#ffffff16');
    light.addColorStop(.55, '#ffffff00');
    light.addColorStop(1, '#00000066');
    let previous;
    return twist => {
      if (!image.naturalWidth || previous === twist) return;
      previous = twist;
      ctx.clearRect(0,0,900,300);
      if (!twist) return;
      ctx.drawImage(image,0,0);
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const angle = twist * Math.PI / 3;
      for (let y = 90; y < 222; y++) {
        const latitude = Math.asin((y + .5 - 156) / 66) - angle;
        const row = 156 + 64 * Math.sin(latitude);
        ctx.drawImage(image,218,row,656,1,218,y,656,1);
      }
      ctx.globalAlpha = twist;
      ctx.fillStyle = light;
      ctx.fillRect(218,90,656,132);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.fillStyle = ends;
      ctx.fillRect(0,0,900,300);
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
      const state = {gear:1, throttle:0, speed:0, power:0, charge:.25, distance:11.1};
      const controller = this.controller = new AbortController();
      const on = (target,type,fn) => target.addEventListener(type,fn,{signal:controller.signal});
      const paintGrip = gripRenderer(drive);
      const percent = this.querySelector('.lcd-throttle-hint b');
      const gearLabel = this.querySelector('.lcd-gear-hint b');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      let pointer, origin, travel, last, announced, twist = 0, keyboard = false, demoThrottle = false;
      const showGrip = () => {
        paintGrip(twist);
        const label = Math.round(state.throttle * 100) + '% throttle';
        if (percent.textContent !== label) percent.textContent = label;
      };
      on(drive.querySelector('img'),'load',showGrip);
      const render = () => {
        draw(state);
        const now = performance.now();
        if (!announced || now-announced > 1000 || !state.speed) {
          const display = readings(state);
          output.textContent = `Gear ${state.gear}, ${display.speed} ${usUnits ? 'mph' : 'km/h'}, ${display.power} ${usUnits ? 'hp' : 'kW'}, ${Math.ceil(state.charge * 100)}%, ${display.distance} ${usUnits ? 'miles' : 'km'}`;
          announced = now;
        }
      };
      function step(dt) {
        const [limit, fraction, launch] = levels[state.gear-1];
        const v = state.speed;
        const cap = spec.speed * limit * state.throttle;
        // Illustrative 150 kg combined mass, rolling resistance and aerodynamic drag.
        const drag = .65 + .00095*v*v;
        const available = Math.min(spec.peak*fraction, spec.rated + (spec.peak-spec.rated)*Math.min(1,v/10));
        const demand = Math.max(0, Math.min(launch * state.throttle, (cap-v)*1.25));
        const driving = state.throttle > 0 && state.charge > 0 && v <= cap;
        const force = driving ? Math.min(150*(demand+drag),available * state.throttle / Math.max(v,1)) : 0;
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
        if (pointer === undefined && !keyboard && !demoThrottle && twist) {
          // Critically damped return, with drive cut immediately on release.
          const t = (time - returnTime) * .026;
          twist = reduced.matches || t > 8 ? 0 : releasedAt * (1 + t) * Math.exp(-t);
        }
        while (elapsed > 0) {
          const dt = Math.min(elapsed,1/60);
          step(dt);
          elapsed -= dt;
        }
        showGrip();
        render();
        this.frame = twist || state.speed || state.power ? requestAnimationFrame(frame) : 0;
      };
      let returnTime, releasedAt;
      const input = value => {
        state.throttle = twist = Number.isFinite(value) ? Math.max(0, Math.min(1,value)) : 0;
        if (!this.frame) {
          last = performance.now();
          this.frame = requestAnimationFrame(frame);
        }
      };
      const release = () => {
        if (pointer === undefined && !keyboard) return;
        pointer = undefined;
        keyboard = false;
        state.throttle = 0;
        returnTime = performance.now();
        releasedAt = twist;
        drive.removeAttribute('data-held');
        pauseDemo();
      };
      on(drive,'pointerdown',event=>{
        if (event.button !== 0 || pointer !== undefined || keyboard) return;
        pointer = event.pointerId;
        travel = Math.min(135, Math.max(74,drive.clientWidth * .48));
        origin = event.clientY - twist * travel;
        drive.setPointerCapture(pointer);
        drive.toggleAttribute('data-held',true);
        input(twist);
      });
      on(drive,'pointermove',event=>{
        if (event.pointerId === pointer) input((event.clientY-origin)/travel);
      });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        on(drive,type,event=>{ if (event.pointerId === pointer) release(); });
      }
      on(drive,'contextmenu',event=>event.preventDefault());
      on(drive,'keydown',event=>{
        if ([' ','Enter'].includes(event.key)) {
          event.preventDefault();
          if (event.repeat || pointer !== undefined) return;
          keyboard = true;
          drive.toggleAttribute('data-held',true);
          input(1);
        }
      });
      on(window,'keyup',event=>{ if (keyboard && [' ','Enter'].includes(event.key)) release(); });
      on(drive,'blur',()=>{ if (keyboard) release(); });
      on(window,'blur',release);
      on(document,'visibilitychange',release);
      const shift = delta => {
        state.gear = Math.max(1, Math.min(levels.length, state.gear + delta));
        gearLabel.textContent = 'Gear ' + state.gear;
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
      // Use the same simulation inputs for the idle demo, without synthetic DOM events.
      let demoTimer, demoStep, demoKey;
      const queueDemo = delay => {
        clearTimeout(demoTimer);
        demoTimer = setTimeout(() => startDemo.call(this), delay);
      };
      const releaseDemo = () => {
        demoKey?.removeAttribute('data-demo-press');
        demoKey = undefined;
        if (demoThrottle) {
          demoThrottle = false;
          state.throttle = 0;
          returnTime = performance.now();
          releasedAt = twist;
          drive.removeAttribute('data-held');
        }
      };
      const stopDemo = () => {
        clearTimeout(demoTimer);
        clearTimeout(demoStep);
        releaseDemo();
      };
      function startDemo() {
        if (pointer !== undefined || keyboard) {
          queueDemo(60000);
          return;
        }
        const bounds = this.getBoundingClientRect();
        if (document.hidden || reduced.matches || bounds.top >= innerHeight || bounds.bottom <= 0) {
          queueDemo(10000);
          return;
        }

        const firstShift = state.gear === levels.length ? -1 : 1;
        const tap = (delta, remaining) => {
          demoKey = Array.from(selectors).find(key => Number(key.dataset.gear) === delta);
          demoKey?.setAttribute('data-demo-press', '');
          shift(delta);
          demoThrottle = true;
          drive.setAttribute('data-held', '');
          input(.55);
          demoStep = setTimeout(() => {
            releaseDemo();
            if (remaining) demoStep = setTimeout(() => tap(-delta, remaining - 1), 280);
          }, 400);
        };
        tap(firstShift, 1);
        queueDemo(10000);
      }
      const pauseDemo = () => {
        stopDemo();
        queueDemo(60000);
      };
      for (const control of [drive, ...selectors]) {
        control.addEventListener('pointerdown', pauseDemo, {capture: true, signal: controller.signal});
        control.addEventListener('click', pauseDemo, {capture: true, signal: controller.signal});
      }
      this.addEventListener('keydown', event => {
        if ([' ', 'enter', 'arrowup', 'arrowdown', 'g'].includes(event.key.toLowerCase())) pauseDemo();
      }, {capture: true, signal: controller.signal});
      on(document, 'visibilitychange', () => { if (document.hidden) pauseDemo(); });
      on(reduced, 'change', pauseDemo);
      controller.signal.addEventListener('abort', stopDemo, {once: true});
      queueDemo(10000);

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
