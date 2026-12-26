// Leave native playback and posters in place when autoplay is unavailable.
(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!window.IntersectionObserver || reduced.matches || navigator.connection?.saveData) return;

    const visible = new Set();
    const paused = new WeakSet();
    let current, pending;

    function select(video) {
        clearTimeout(pending);
        const previous = current;
        current = video;
        previous?.pause();
    }

    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.intersectionRatio >= 0.6) visible.add(entry.target);
            else visible.delete(entry.target);
        }
        if (visible.has(current) || current?.matches(':fullscreen')) return;
        select();
        // A jump from the contents can scroll past several demos in one second.
        const next = [...visible].find(video => !paused.has(video));
        if (!next) return;
        pending = setTimeout(() => {
            current = next;
            next.play().catch(() => { next.controls = true; });
        }, 300);
    }, {threshold: 0.6});

    for (const video of document.querySelectorAll('.pme-demo video')) {
        // The first drag often ends on the keyboard under the playback bar.
        // Reveal the controls on first interaction and leave them to the browser.
        video.tabIndex = 0;
        const showControls = () => { video.controls = true; };
        video.addEventListener('pointerenter', showControls);
        video.addEventListener('focus', showControls);
        video.addEventListener('playing', () => {
            if (!video.matches(':hover, :focus')) video.controls = false;
        }, {once: true});
        video.addEventListener('play', () => {
            paused.delete(video);
            if (video !== current) select(video);
        });
        video.addEventListener('pause', () => {
            showControls();
            if (video === current) paused.add(video);
        });
        observer.observe(video);
    }
    reduced.addEventListener('change', () => {
        observer.disconnect();
        select();
    });
})();
