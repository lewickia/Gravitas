function pictureFor(q) {
  const product = productPictures[q.asin];
  if (product) return ['pictures/products/'+product, q.url, 'Amazon Berkeley Objects', 'CC BY 4.0'];
  const ref = referencePictures[q.name];
  if (ref) return ['pictures/items/'+ref[0], ...ref.slice(1)];
}

function showPicture(container,q) {
  const photo = pictureFor(q);
  if (!photo) {
    container.innerHTML = itemDrawing(q);
    return;
  }
  const image = new Image();
  image.alt = q.name;
  image.onerror = () => {
    if (image.parentNode === container) container.innerHTML = illustration(q.icon);
  };
  image.src = photo[0];
  container.replaceChildren(image);
}

function addCredit(note,q) {
  const photo = pictureFor(q);
  const line = document.createElement('span');
  line.className = 'credit';
  note.append(line);
  if (!photo) {
    line.textContent = 'Illustration';
    return;
  }
  const [,url,creator,license] = photo;
  function link(label,href) {
    const a = document.createElement('a');
    a.textContent = label;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    line.append(a);
  }
  line.append('Image · ');
  link(creator,url);
  if (!license) return;
  line.append(' · ');
  const cc = license.match(/^CC (BY(?:-SA)?) ([\d.]+)/);
  if (cc) link(license,'https://creativecommons.org/licenses/'+cc[1].toLowerCase()+'/'+cc[2]+'/');
  else if (license.startsWith('GFDL')) link(license,'pictures/GFDL-1.2.txt');
  else line.append(license);
}

// Original schematic illustrations for products lacking usable reference photos.
function itemDrawing(q) {
  const n = q.name;
  if (['battery','banana','egg'].includes(q.icon)) return illustration(q.icon);
  const ink='#182238', metal='#b8c5d4', white='#fff9eb', blue='#8ccef0', gold='#ffb56d', wood='#d59365';
  const box=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path=(d,c='none')=>`<path d="${d}" fill="${c}"/>`;
  const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const label=(text,y,size=13,c=white)=>`<text x="160" y="${y}" font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle" font-size="${size}" stroke="none" fill="${c}">${text}</text>`;
  const panel=(x,y,w,h)=>box(x,y,w,h,blue)+path(`M${x+10} ${y+h-12}l${w-20} -${h-24}`);
  const feet=box(58,175,14,27,wood)+box(248,175,14,27,wood);
  const sofa=box(52,80,216,99,wood,24)+box(59,92,202,67,white,14)+box(48,145,224,43,gold,12);
  let body;
  if (q.icon==='laptop') {
    const model=n.replace(/^an? /,'').split(' laptop')[0];
    const size=parseFloat(n.split('(').at(-1));
    const scale=.7+size/60;
    const hue=([...model].reduce((h,c)=>h*31+c.charCodeAt(0),0)>>>0)%360;
    const accent='hsl('+hue+',68%,54%)';
    body=box(49,32,222,145,metal,8)+box(55,39,210,128,ink)+
      path('M57 136Q104 61 168 101T263 57V165H57Z',accent)+
      path('M57 157Q104 92 168 129T263 87V165H57Z',blue)+
      label(model,79,model.length>20?12:15)+
      path('M49 177H271L302 203Q302 211 288 211H32Q18 211 18 203Z',metal)+
      repeat(2,r=>repeat(15,k=>box(55+k*14,181+r*7,10,3,ink,1)))+
      box(132,196,56,7,white,2);
    body='<g transform="translate(160 120) scale('+scale+') translate(-160 -120)">'+body+'</g>';
  } else if (q.source==='Camera dataset') {
    const model=n.replace(/^an? /,'').split(' camera')[0];
    const large=/DSLR|D2X|Lumix|PowerShot S|DSC-H/.test(model);
    const r=large?60:45;
    body=box(60,61,39,15,metal)+box(38,73,244,123,large?'#485060':metal,19)+
      (large?path('M121 73L136 40H205L223 73Z','#485060'):'')+
      box(42,83,45,108,ink,12)+box(217,83,49,16,white)+
      dot(166,133,r,ink)+dot(166,133,r-8,metal)+dot(166,133,r-15,'#304673')+
      dot(166,133,r-23,ink)+dot(155,122,9,blue)+dot(176,142,5,white)+
      box(75,199,170,26,ink,9)+label(model,217,12);
  } else if (q.icon==='phone') {
    const modern=/11|12/.test(n);
    body=box(102,10,116,220,metal,21)+box(108,16,104,208,ink,16)+
      box(111,modern?20:41,98,modern?200:155,blue,10)+
      (modern?box(135,17,50,10,ink):dot(160,210,9,metal))+
      repeat(12,i=>box(117+(i%4)*23,53+Math.floor(i/4)*24,17,17,[gold,white,'#66c997','#fd7787'][i%4],4))+
      label(n.replace(/^an |^the /,''),166,12,ink);
  } else if (/freezer/.test(n)) {
    const chest=n.includes('chest'), h=n.includes('upright')?181:110,w=chest?224:133;
    body=box(160-w/2,212-h,w,h,white)+box(160-w/2,212-h,w,20,metal)+box(144-w/3,241-h,36,7,ink);
  } else if (/bed base/.test(n)) {
    const width=n.includes('single')?155:n.includes('double')?206:244;
    body=box(160-width/2,150,width,48,wood)+path('M'+(160-width/2)+' 150L95 52H225L'+(160+width/2)+' 150Z',white)+
      repeat(6,i=>box(91-i*3,59+14*i,138+i*6,7,wood,1));
  } else if (/electric stove|cooktop/.test(n)) {
    body=(n.includes('stove')?box(65,100,190,112,white)+box(81,124,158,75,ink)+box(95,135,130,9,metal):'')+
      path('M65 107L90 27H230L255 107Z',metal)+repeat(4,i=>dot(116+i%2*88,48+39*Math.floor(i/2),17,ink)+dot(116+i%2*88,48+39*Math.floor(i/2),10,blue));
  } else if (n.includes('display cabinet')) {
    body=box(85,17,150,203,wood)+panel(96,29,59,143)+panel(165,29,59,143)+
      repeat(3,i=>box(94,60+37*i,132,5,white))+box(95,180,130,30,gold)+dot(160,195,4,ink);
  } else if (n.includes('TV stand')) {
    body=feet+box(35,106,250,79,wood)+box(40,114,66,63,gold)+box(214,114,66,63,gold)+
      box(114,114,92,63,ink)+box(121,142,78,9,metal)+box(121,157,78,11,white);
  } else if (n.includes('table')) {
    const y = n.includes('coffee') ? 112 : 62;
    body=repeat(2,i=>box(56+i*192,y,16,198-y,wood)+box(86+i*132,y,14,153-y,wood))+
      box(37,y,246,19,wood)+path('M37 '+y+'l42 -38h162l42 38Z',gold);
  } else if (n.includes('armchair')) {
    body=box(90,38,140,141,blue,29)+box(85,150,150,55,blue,16)+
      repeat(2,i=>box(64+156*i,111,36,83,gold,15));
  } else if (/futon|cane sofa/.test(n)) {
    body=feet+sofa+box(62,93,96,49,white)+box(162,93,96,49,white);
  } else if (/door|glazed window/.test(n)) {
    body=box(95,13,130,213,n.includes('wooden')?wood:white)+panel(107,25,106,82)+box(107,126,106,87,n.includes('window')?blue:metal)+dot(210,116,6,gold);
  } else if (n.includes('wooden gate')) {
    body=repeat(8,i=>box(45+i*30,64,22,144,wood))+box(40,88,243,15,gold)+box(40,169,243,15,gold);
  } else if (n.includes('stereo')) {
    body=box(33,63,254,125,ink)+box(110,76,100,99,metal)+box(122,85,76,27,blue)+dot(160,144,21,ink)+
      repeat(2,i=>dot(72+i*176,101,19,white)+dot(72+i*176,150,27,metal));
  } else if (n.includes('blanket')) {
    body=repeat(3,i=>box(45,121+i*21,230,41,[gold,blue,white][i],18))+path('M45 135L79 58H260L275 135Z',gold)+repeat(7,i=>path('M'+(81+24*i)+' 59l-19 76'));
  } else if (n.includes('washer-dryer')) {
    body=box(83,23,154,194,white)+box(93,34,134,35,metal)+dot(160,139,60,metal)+dot(160,139,48,blue)+dot(201,51,12,ink);
  } else if (n.includes('tanning bed')) {
    body=feet+box(32,144,256,49,white,18)+box(41,136,238,20,blue)+path('M39 132L54 38Q60 24 81 27L274 71L274 102L68 66L61 132Z',metal)+path('M73 71L269 107',blue);
  } else if (n.includes('Photo Studio')) {
    body=box(63,23,194,194,ink)+box(77,40,166,159,white)+path('M77 199L109 164H211L243 199Z',metal)+box(105,47,110,10,blue);
  } else return '';
  return '<svg viewBox="0 0 320 240"><g stroke="'+ink+'" stroke-width="3" stroke-linejoin="round">'+body+'</g></svg>';
}
