/** Détails situés dans le repère du dessin. Les lumières suivent les fenêtres, même en portrait. */
type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const tau = PI * 2;
const moon = [[286,39],[276,33],[263,32],[285,37],[236,36],[261,41],[299,36]];

function halo(c: Pen, x: number, y: number, radius: number, color: string) {
    const light = c.createRadialGradient(x,y,0,x,y,radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0,7) + '00');
    c.fillStyle = light;
    c.fillRect(x-radius,y-radius,radius*2,radius*2);
}

/** Chaque oiseau articule les deux ailes autour du corps, avec un temps de plané. */
function flock(c: Pen, t: number, route: number) {
    const k = ((t + 3) % 25) / 14;
    if (k >= 1) return;
    const [mx,my] = moon[route];
    const x = mx + (k-.5)*410;
    const y = my+12+sin(k*PI*2)*8;
    c.fillStyle = '#142333';
    c.globalAlpha = .78 * Math.min(1,k*6,(1-k)*6);
    for (let i=0;i<7;i++) {
        const d = Math.ceil(i/2);
        const dx = x - d*16 + sin(i*8+t)*2;
        const dy = y + (i%2 ? 1 : -1)*d*5 + sin(i+t*2)*1.6;
        const lift = sin(t*9+i*5) * Math.max(.12,cos(t*.84+i*.6)) * 3.5 - 1;
        c.beginPath();
        c.moveTo(dx-6,dy+lift);
        c.quadraticCurveTo(dx-2,dy-1,dx,dy+.3);
        c.quadraticCurveTo(dx+2,dy-1,dx+5,dy+lift*.83);
        c.quadraticCurveTo(dx+2,dy,dx,dy+1.4);
        c.quadraticCurveTo(dx-2,dy,dx-6,dy+lift);
        c.fill();
    }
    c.globalAlpha = 1;
}

function lake(c: Pen, t: number, small: boolean) {
    const cx = small ? 291 : 260, top = small ? 167 : 144;
    c.save();
    c.translate(cx,top);
    if (small) c.scale(.41,.44);
    for (let i=1;i<72;i++) {
        const y = i*1.03 + sin(t*2+i)*.65;
        const x = sin(i*41)*(.27*y+7) + sin(i*2.7+t*1.7)*6;
        const width = (3+sin(t*3+i*8)*2)*(1+y*.04);
        c.fillStyle = i%3 ? '#fffcdd' : '#ddfaff';
        c.globalAlpha = (.42+.38*sin(i*7+t*2.7)) * (1-i/74);
        c.beginPath();
        c.ellipse(x,y,width,.3+y*.006,0,0,tau);
        c.fill();
    }
    c.restore();
    for (let i=0;i<8;i++) {
        const k = (t*.47 + i*.373)%1;
        const x = small ? cx+cos(i*9)*23 : 38+i*61;
        const y = small ? 184+sin(i*4)*7 : 176+sin(i*4)*19;
        c.lineWidth = .55;
        c.strokeStyle = '#dbfffd';
        c.globalAlpha = .6*(1-k);
        c.beginPath();
        c.ellipse(x,y,1+k*15,.4+k*3,0,0,tau);
        c.stroke();
    }
    c.globalAlpha = 1;
}

function windows(c: Pen, t: number) {
    const points = [[78,112],[102,111],[118,108],[86,88],[109,87],[153,131],[427,146],[448,137],[485,129],[505,112]];
    points.forEach(([x,y],i) => {
        c.globalAlpha = .62+.24*sin(t*2+i*3)+.13*sin(t*5+i);
        halo(c,x,y,10,'#ffb35bc0');
        c.fillStyle = '#ffe4a3';
        c.fillRect(x-1,y-1,2,2);
    });
    c.globalAlpha = 1;
    // Lanternes de papier qui montent du village dans le creux de la vallée.
    for (let i=0;i<7;i++) {
        const k = (t/18+i*.373)%1;
        const x = 206 + (i*83)%185 + 13*sin(t*.4+i*3) + 32*k;
        const y = 201-211*k;
        c.globalAlpha = Math.min(1,k*6,(1-k)*6);
        halo(c,x,y,13,'#ffab4999');
        c.fillStyle = '#ffae56';
        c.beginPath();
        c.roundRect(x-1.9,y-3,3.8,5.5,1.3);
        c.fill();
        c.fillStyle = '#fff6b8';
        c.fillRect(x-1,y,2,2);
    }
    c.globalAlpha = 1;
}

function attic(c: Pen, t: number) {
    halo(c,90,85,42+sin(t*1.7)*3,'#ffbc5f83');
    halo(c,476,106,38+cos(t*2)*4,'#ffbc5f55');
    halo(c,77,114,28,'#5bf5af40');
    c.fillStyle = '#203932';
    c.fillRect(66,103,23,22);
    c.fillStyle = '#a1efb5';
    const line = Math.floor(t*2)%7;
    for (let i=0;i<line;i++) c.fillRect(67+i%2*2,105+i*2.7,7+(i*17)%11,.56);
    if (sin(t*8)>0) c.fillRect(67,105+line*2.7,2,1.3);
    for (const phase of [0,.5]) {
        c.beginPath();
        for (let i=0;i<24;i++) {
            const k = (i/24);
            const x = 121 + (1+5*k)*sin(9*k-t*2+phase) - k*3;
            c.lineTo(x,127-k*33);
        }
        c.lineWidth = .68;
        c.strokeStyle = '#ffe7ca68';
        c.stroke();
    }
    for (let i=0;i<27;i++) {
        const k = (t*.09+i*.62)%1;
        c.globalAlpha = sin(k*PI)*.74;
        c.fillStyle = '#ffedb9';
        c.beginPath();
        c.arc(87+sin(i*13+t*.4)*(5+k*28),86+k*48,.42,0,tau);
        c.fill();
    }
    c.globalAlpha = 1;
}

function cascade(c: Pen, t: number, ink: boolean) {
    const sources = ink ? [[147,28,138],[169,24,108],[223,33,99],[398,31,104],[415,28,91],[438,36,101]] : [[410,115,23],[416,114,23],[401,142,17],[423,92,12]];
    c.fillStyle = ink ? '#101723' : '#e5faff';
    sources.forEach(([x,y,h],i) => {
        for (let j=0;j<5;j++) {
            const k = (t*(ink ? .4 : 1.7)+i*.78+j*.213)%1;
            c.globalAlpha = sin(k*PI)*.46;
            c.beginPath();
            c.ellipse(x+sin(i*7+j)*1.3,y+h*k*k,.47,1+k*3,ink ? 0 : .19,0,tau);
            c.fill();
        }
    });
    c.globalAlpha = 1;
}

export function paintDetails(c: Pen, route: number, t: number) {
    c.save();
    const [x,y] = moon[route];
    halo(c,x,y,53+7*sin(t*.76),'#fff3cf61');
    if (route === 0 || route === 5) lake(c,t,route === 0);
    if (route === 1) windows(c,t);
    if (route === 2 || route === 6) cascade(c,t,route === 6);
    if (route === 3) attic(c,t);
    if (route !== 3 && route !== 6) flock(c,t,route);
    c.restore();
}
