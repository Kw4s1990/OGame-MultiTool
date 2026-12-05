App.FleetSpeed = {
    percent(value) {
        const match = /^\s*(\d{1,3}(?:[.,]\d+)?)\s*%?\s*$/.exec(String(value ?? ''));
        const n = match ? Number(match[1].replace(',','.')) : null;
        return n > 0 && n <= 100 ? n : null;
    },
    steps() {
        const steps = Array.from(document.querySelectorAll('#speedPercentage .step[data-step]')).map(el => ({
            el, step:Number(el.getAttribute('data-step')),
            percent:this.percent(el.textContent) ?? this.percent(el.getAttribute('aria-label'))
        })).filter(row=>Number.isFinite(row.step) && row.step>0);
        const labeled = steps.filter(row=>row.percent!=null);
        const nativeScale = labeled.length>=2 && labeled.every(row=>row.percent===row.step*10);
        return steps.map(row=>({...row,percent:row.percent ?? (nativeScale ? this.percent(row.step*10) : null)}))
            .filter(row=>row.percent!=null);
    },
    selected() {
        return this.steps().find(({el})=>el.classList.contains('selected') ||
            el.getAttribute('aria-selected')==='true' || el.getAttribute('aria-pressed')==='true');
    },
    choose: function(percent) {
        const value = this.percent(percent), x = this.steps().find(z=>z.percent===value);
        if (!x || x.el.disabled || x.el.getAttribute('aria-disabled')==='true') return false;
        if (this.selected()?.percent === value) return true;
        const r = x.el.getBoundingClientRect(); if (!r.width || !r.height) return false;
        const clientX = r.left + r.width / 2, clientY = r.top + r.height / 2;
        x.el.dispatchEvent(new MouseEvent('click', {bubbles:true,cancelable:true,view:window,clientX,clientY,button:0,detail:1}));
        return this.selected()?.percent === value;
    }
};

