// Self-contained screen prints. Keep each instance's patterns and clips local.
let printNumber = 0;
function illustration(icon) {
  if (icon.codePointAt(0) > 127) {
    return `<svg viewBox="0 0 320 240"><text x="160" y="176" font-size="152" text-anchor="middle">${icon}</text></svg>`;
  }
  const id = 'print' + (++printNumber);
  const ink = '#19201e', cream = '#fffce7', blue = '#91c8fb', red = '#ff583d';
  const dots = `url(#${id}-dots)`, grain = `url(#${id}-grain)`;
  const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
  const path = (d, fill='none', stroke=ink, width=4) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const paint = (d, fill) => path(d,fill,'none');
  const circle = (cx,cy,r,fill,stroke=ink,width=4) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const rect = (x,y,w,h,r,fill,stroke=ink,width=4) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const tilt = (angle,body) => `<g transform="rotate(${angle} 160 112)">${body}</g>`;
  const ball = (color,design) => circle(160,112,96,color) +
    `<g clip-path="url(#${id}-ball)">${design}
      <g opacity=".19">${paint('M49 148Q206 236 231 21L294 226H52Z',ink)}</g>
      ${paint('M60 167Q201 245 246 50L290 230H60Z',dots)}
      ${circle(160,112,96,grain,'none')}
    </g>` + circle(160,112,96,'none',ink,5);
  const seam = 'M66 20Q193 112 66 204M254 20Q127 112 254 204';
  const tennisSeam = 'M62 43C79 145 211 100 195 4M119 222C104 125 239 84 257 192';
  const device = (w,h) => tilt(14,
    rect(156-w/2,116-h/2,w,h,16,'#899399') +
    rect(160-w/2,112-h/2,w,h,16,ink) +
    rect(166-w/2,118-h/2,w-12,h-12,12,blue,'none') +
    paint(`M${166-w/2} 122q${w/2} 23 ${w-12} -45v${h/2+17}q0 12 -12 12h-${w-36}q-12 0 -12 -12Z`,'#6575dc') +
    path(`M${180-w/2} 82l27 -37m-19 52l15 -20`, 'none', cream,6) +
    rect(145,121-h/2,30,7,4,ink,'none') + path(`M144 ${101+h/2}h32`,'none',cream,3));
  const art = {
    tennis: () => ball('#d5fa32',
      paint('M71 97C101 26 168 18 215 49Q121 -28 71 97Z','#f1ff85') +
      paint('M60 137C135 218 243 129 219 19L276 199L90 221Z','#acdf27') +
      paint('M91 179Q220 191 242 66L269 218H96Z','#72bc39') +
      tilt(9, path(tennisSeam,'none','#81a828',17) + path(tennisSeam,'none',cream,12)) +
      path('M92 68q7 -12 23 -21m11 -6 4 -2','none',cream,6)),
    basketball: () => ball('#ff803e',tilt(-28,path('M160 10V214M54 112H272M89 21Q192 114 89 204M231 21Q128 114 231 204','none',ink,6)) + circle(160,112,96,dots,'none')),
    soccer: () => ball(cream,tilt(13,
      path('M160 72L199 101L184 147H136L121 101Z M160 47L122 21L160 5L200 21Z M96 92L85 129L51 135V62L76 55Z M224 92L235 129L269 135V62L244 55Z M114 176L154 191L155 216H85Z M206 176L166 191L165 216H235Z',ink) +
      path('M160 47V72M96 92L121 101M199 101L224 92M114 176L136 147M184 147L206 176M85 129L77 174M235 129L243 174M122 21L76 55M200 21L244 55'))),
    baseball: () => ball(cream,tilt(-18,
      path(seam,'none','#b49773',2) + path(seam,'none','#d44337',6).replace('<path ','<path stroke-dasharray="3 9" '))),
    phone: () => device(96,184),
    tablet: () => device(143,183),
    laptop: () => rect(58,33,204,145,10,ink) + rect(66,41,188,124,4,blue,'none') +
      paint('M66 126Q111 78 173 121T254 88V165H66Z','#7062dc') +
      path('M82 89l27 -33m-12 41 13 -16','none',cream,6) +
      path('M58 174H262L296 194Q296 204 283 204H37Q24 204 24 194Z','#bbc7cf') +
      path('M26 194H294M127 191l5 -9h56l5 9', 'none',ink,3),
    banana: () => tilt(-12,path('M50 128C153 157 208 89 212 46Q215 23 238 36C280 89 223 200 126 190Q67 184 42 142Z','#ffe395') +
      paint('M68 161Q191 208 248 76Q213 231 68 161Z',dots) +
      path('M61 144C140 174 220 113 228 56','none','#fffce7',8)),
    apple: () => path('M160 62Q154 31 132 22L144 15Q168 33 165 64Z','#ad6128') +
      path('M165 49Q168 12 220 15Q211 52 165 49Z','#84cf43') +
      path('M160 64C39 3 61 225 141 204Q159 198 179 204C259 225 281 3 160 64Z',red) +
      paint('M106 181Q224 201 225 72Q262 125 209 194Q187 209 161 196Q127 207 106 181Z',dots) +
      path('M99 113Q100 91 118 81','none',cream,9) + path('M138 61Q160 73 181 61'),
    egg: () => path('M160 18C114 18 52 166 130 201C157 214 214 207 222 155C231 105 195 18 160 18Z','#ffe3bf') +
      paint('M99 137C112 207 217 173 189 43C238 115 232 201 160 205Q101 205 99 137Z',dots) +
      path('M122 96q5 -22 22 -42','none',cream,9),
    coin: () => tilt(15,circle(166,117,88,'#8f969c') + circle(157,109,88,'#d0dded') +
      circle(157,109,75,'none',ink,3) + path('M91 75L122 43M87 101L139 42','none',cream,6) +
      '<text x="157" y="130" font-family="sans-serif" font-size="62" font-weight="900" text-anchor="middle" fill="#19201e">25¢</text>'),
    battery: () => tilt(36, rect(143,14,34,24,6,'#aaa') + rect(122,27,76,178,9,ink) +
      rect(122,27,76,68,7,'#ff9d4e') + path('M149 61H171M160 50V72M149 182H171','none',cream,6) + path('M133 39V84M133 110V188','none','#fff9',5)),
    chocolate: () => tilt(-19, rect(91,25,138,177,5,'#703b27') +
      repeat(9,i=>rect(97+i%3*42,32+Math.floor(i/3)*42,40,40,3,'#b8693a')+path(`M${104+i%3*42} ${54+Math.floor(i/3)*42}v-15h22`,'none','#eba668',4)) +
      path('M90 92L122 121L174 114L229 86V188H90Z',cream) +
      path('M86 105L142 137L233 109V204H86Z',red) + path('M114 160H206M130 175H190','none',cream,7)),
    watermelon: () => path('M217 89Q285 74 268 132Q265 152 206 162L209 143Q258 131 248 109L213 111Z',blue) +
      [[95,58,8],[146,24,-15],[177,55,7],[121,71,-4]].map(([x,y,a])=>
        `<g transform="translate(${x} ${y}) rotate(${a} 24 24)">` +
        rect(0,0,49,48,6,'#ff4b5c') + path('M7 8H38','none','#ffabb4',6) +
        path('M15 24l2 4M36 20l-1 4','none',ink,4) + '</g>').join('') +
      path('M69 87H231L212 201H91Z','#7cd8bb') + path('M91 200H212L216 172H86Z',dots) +
      path('M93 103L101 155','none',cream,7) + path('M207 107H185M204 128H191M201 149H179'),
    car: () => path('M20 143L30 104L72 97L115 58H203L243 103L286 114L301 156L286 172H23Z',red) +
      path('M91 99L121 67H153V99ZM165 67H198L226 99H165Z',blue) +
      path('M26 122H45V137H23M289 123H268L276 138H294',cream) +
      path('M124 116H141M113 155H207') +
      [77,241].map(x=>circle(x,166,32,ink)+circle(x,166,18,cream)+circle(x,166,6,ink)).join(''),
  };
  return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <clipPath id="${id}-ball"><circle cx="160" cy="112" r="96"/></clipPath>
      <pattern id="${id}-dots" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(30)">
        <circle cx="3" cy="3" r="1.25" fill="${ink}" opacity=".53"/>
      </pattern>
      <pattern id="${id}-grain" patternUnits="userSpaceOnUse" width="29" height="31">
        ${repeat(62,i=>circle(i*17%29,i*i*7%31,.42+i%5*.13,i%3?'#19201e30':'#ffffefa0','none'))}
      </pattern>
    </defs>
    <ellipse cx="160" cy="224" rx="${icon==='car'?118:66}" ry="6" fill="${ink}"/>
    ${path('M56 65L39 52M72 45L62 26M260 64L277 52M248 44L253 32','none',ink,4)}
    ${(art[icon] || art.tennis)()}
  </svg>`;
}
