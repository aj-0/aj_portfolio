// Decorative isometric MCU network. Coordinates stay in the circuit plane.
(() => {
    const canvas = document.getElementById('bgCanvas');
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const colors = ['#3884FF', '#00D4AA'];
    let width, height, routes = [], frame, previous = 0, elapsed = 0;

    function resize() {
        width = innerWidth;
        height = innerHeight;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        routes = [];
        // The isometric projection halves vertical distance. Overscan the plane
        // so traces reach the top/bottom as well as the left/right viewport edges.
        const reach = Math.max(width, height * 2) * (width < 600 ? 1.8 : 1.3);
        for (let side = 0; side < 4; side++) {
            for (let pin = 0; pin < 8; pin++) {
                const offset = (pin - 3.5) * 10;
                const turn = (pin - 3.5) * reach / 5;
                const rotate = (x, y) => {
                    for (let i = 0; i < side; i++) [x, y] = [-y, x];
                    return { x, y };
                };
                const bend = 120 + pin * 28;
                const path = [rotate(59, offset), rotate(bend, offset),
                    rotate(bend, offset + turn), rotate(reach, offset + turn)];
                const lengths = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y));
                routes.push({ path, lengths, total: lengths.reduce((a, b) => a + b, 0),
                    phase: ((side * 8 + pin) * 0.618) % 1, reverse: pin % 2 === 0,
                    color: colors[(side + pin) % 2] });
            }
        }
        draw();
    }

    function point(route, distance) {
        distance = Math.max(0, Math.min(route.total, distance));
        for (let i = 0; i < route.lengths.length; i++) {
            const length = route.lengths[i];
            if (distance <= length || i === route.lengths.length - 1) {
                const t = length ? distance / length : 0;
                const a = route.path[i], b = route.path[i + 1];
                return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
            }
            distance -= length;
        }
    }

    function dot(x, y, radius, color) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }

    function draw() {
        const light = getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim().toUpperCase() === '#F0F5FC';
        ctx.clearRect(0, 0, width, height);
        ctx.save();
        ctx.translate(width / 2, height / 2);
        const scale = width < 600 ? 0.78 : 1;
        ctx.scale(scale, scale * 0.5);
        ctx.rotate(Math.PI / 4);

        // A quiet socket outline keeps the chip visually anchored to the board.
        ctx.strokeStyle = light ? 'rgba(56,132,255,0.18)' : 'rgba(56,132,255,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-72, -72, 144, 144);
        routes.forEach((route, index) => {
            ctx.strokeStyle = light ? 'rgba(56,132,255,0.22)' : 'rgba(56,132,255,0.19)';
            ctx.beginPath();
            route.path.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
            ctx.stroke();
            const junction = route.path[2];
            dot(junction.x, junction.y, 2.5, light ? '#A9CFFF' : '#244F7D');
            // Distance-based movement gives constant speed, including at corners.
            const packets = Math.ceil(route.total / 1100);
            for (let packet = 0; packet < packets; packet++) {
                const progress = (route.phase + packet / packets + elapsed * 65 / route.total) % 1;
                const distance = (route.reverse ? 1 - progress : progress) * route.total;
                ctx.shadowColor = route.color;
                ctx.shadowBlur = 4;
                for (let tail = 9; tail >= 0; tail--) {
                    const d = distance + (route.reverse ? 1 : -1) * tail * 4;
                    if (d < 0 || d > route.total) continue;
                    const p = point(route, d);
                    ctx.globalAlpha = (1 - tail / 10) * 0.7;
                    dot(p.x, p.y, tail === 0 ? 3 : 2, route.color);
                }
            }
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;
            if (index % 8 === 0) dot(junction.x, junction.y, 4, route.color);
        });

        // Short silver contacts on all four sides: recognizable MCU, simple styling.
        for (let side = 0; side < 4; side++) {
            ctx.save();
            ctx.rotate(side * Math.PI / 2);
            for (let pin = 0; pin < 8; pin++) {
                const y = (pin - 3.5) * 10;
                ctx.fillStyle = light ? '#9BAFC5' : '#34516D';
                ctx.fillRect(45, y - 3, 15, 6);
                ctx.fillStyle = light ? '#DFE9F3' : '#6B8BA8';
                ctx.fillRect(47, y - 3, 12, 2);
            }
            ctx.restore();
        }
        // Layered graphite package with a softly bevelled lid.
        ctx.fillStyle = light ? '#65768D' : '#091320';
        ctx.beginPath();
        ctx.roundRect(-49, -49, 98, 98, 6);
        ctx.fill();
        ctx.save();
        ctx.translate(-6, -6);
        const top = ctx.createLinearGradient(-46, -46, 46, 46);
        top.addColorStop(0, light ? '#A0AEC0' : '#2B425D');
        top.addColorStop(0.5, light ? '#8494AB' : '#182B42');
        top.addColorStop(1, light ? '#73849C' : '#102036');
        ctx.fillStyle = top;
        ctx.beginPath();
        ctx.roundRect(-46, -46, 92, 92, 5);
        ctx.fill();
        ctx.strokeStyle = light ? '#B5C6D9' : '#3B5978';
        ctx.stroke();
        ctx.strokeStyle = light ? 'rgba(235,244,255,0.25)' : 'rgba(109,162,211,0.2)';
        ctx.strokeRect(-37, -37, 74, 74);
        dot(-31, -31, 3, light ? '#DCE8F5' : '#668BAE');
        // Etched silicon floorplan replaces the lettering.
        ctx.fillStyle = light ? '#6B819B' : '#0C1C30';
        ctx.fillRect(-23, -23, 46, 46);
        ctx.strokeStyle = light ? '#B9CCDF' : '#52789D';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-23, -23, 46, 46);
        ctx.strokeRect(-17, -17, 22, 25);
        for (let row = 0; row < 5; row++) {
            ctx.strokeRect(10, -17 + row * 7, 8, 4);
        }
        for (let col = 0; col < 4; col++) ctx.strokeRect(-17 + col * 6, 13, 3, 5);
        ctx.fillStyle = colors[1];
        ctx.globalAlpha = 0.6;
        dot(-6, -5, 2.5, colors[1]);
        ctx.restore();
        ctx.restore();
    }

    function tick(timestamp) {
        elapsed += previous ? Math.min((timestamp - previous) / 1000, 0.05) : 0;
        previous = timestamp;
        draw();
        frame = requestAnimationFrame(tick);
    }

    function start() {
        cancelAnimationFrame(frame);
        previous = 0;
        draw();
        if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', start);
    resize();
    start();
})();
