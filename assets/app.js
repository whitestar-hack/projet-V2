"use strict";
document.documentElement.classList.add("js");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* En-tête et objectifs éclairés au défilement */
const top_ = document.querySelector(".top");
const hero = document.querySelector(".hero");
const title = document.querySelector("h1");
const univers = document.querySelector(".univers, #but3");
const souris = { on: false, x: 0, y: 0, tx: 0, ty: 0 };
const fin = document.getElementById("fin");
const finTop = () => (fin ? fin.getBoundingClientRect().top : Infinity);

function onScroll() {
  const h = innerHeight;
  const cl = univers && univers.getBoundingClientRect();
  top_.classList.toggle("clair", !!cl && cl.top < h * 0.1 && cl.bottom > h * 0.6);
  top_.classList.toggle("solid", scrollY > (hero ? h * 0.75 : 24) && finTop() > 80);
}

/* L'étoile : une sphère calculée pixel par pixel sur la carte graphique */
const FRAG = `
precision highp float;
uniform vec2 res; uniform vec2 c; uniform float rad; uniform float t; uniform float glow; uniform float drift; uniform float px; uniform float ecl; uniform float flt;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float stars(vec2 p,float cell,float keep){ vec2 g=floor(p/cell),f=fract(p/cell); float r=h2(g);
  if(r>keep) return 0.;
  vec2 o=.2+.6*vec2(h2(g+3.7),h2(g+9.2)); float m=h2(g+5.1);
  float d=length(f-o)*cell; return smoothstep(.5+m*.9,0.,d)*(.25+.75*m)*(.8+.2*sin(t*.9+m*40.)); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px;
  vec3 col=vec3(.0196,.0235,.0314);
  vec2 s=p+vec2(0.,drift);
  col+=vec3(.86,.92,1.)*(stars(s,46.,.34)+stars(s*1.3+80.,90.,.4)*1.2);
  if(glow>.001){
    vec2 q=(p-c)/rad; float d=length(q);
    float aa=1.5/rad;
    float near=smoothstep(.5,.75,rad*px/res.y);
    float e=max(d-1.,0.);
    vec2 dir=q/max(d,.001);
    float ray=fbm(vec3(dir*2.6+11.,t*.05+e*.6));
    float cor=exp(-e*7.5)*.62+exp(-e*2.3)*.26*(.35+1.3*ray);
    cor+=ecl*(exp(-e*30.)*.75+exp(-e*9.)*.9*pow(max(dot(dir,vec2(.64,-.77)),0.),7.));
    vec3 halo=mix(vec3(.62,.75,1.),vec3(.70,.78,.92)*.72,near)*cor*glow;
    halo=mix(halo,vec3(dot(halo,vec3(.33)))*.28,flt);
    float lune=1.-smoothstep(1.-aa,1.+aa,length(q-vec2(.8,-.6)*(1.-ecl)*2.05));
    if(ecl<.001) lune=0.;
    vec3 body=vec3(0.);
    if(d<1.&&flt>.999) body=vec3(1.);
    else if(d<1.){
      float z=sqrt(1.-d*d); vec3 n=vec3(q,z);
      float a=t*.035; n.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xz;
      vec3 w=n*2.4+23.; float f1=fbm(w+vec3(0.,t*.02,0.));
      float f2=fbm(n*7.+41.+f1*2.6+vec3(t*.03));
      float vein=1.-abs(2.*f2-1.); vein=pow(vein,3.);
      float limb=mix(pow(z,.55),.72+.28*z,near);
      float g=smoothstep(.28,.72,f1);
      float l=(.24+.56*limb)*(.58+.42*g)+vein*.24*limb;
      body=mix(vec3(.55,.66,.86),vec3(1.,.995,.985),smoothstep(.28,.80,l))*(.66+.42*l);
      body+=vec3(.55,.70,1.)*pow(1.-z,4.)*mix(.55,.22,near);
      body=mix(min(body,vec3(1.)),vec3(1.),flt);
      body=mix(body,vec3(.0196,.0235,.0314)+vec3(.5,.6,.8)*pow(1.-z,9.)*.5*ecl,lune);
    }
    float k=1.-smoothstep(1.-aa,1.,d);
    col=mix(col+halo,body,k*glow);
  }
  col+=(h2(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(col,1.);
}`;

function startStar() {
  const canvas = document.getElementById("star");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return;
  const prog = gl.createProgram();
  const add = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  };
  add(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}");
  add(gl.FRAGMENT_SHADER, FRAG);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const k of ["res", "c", "rad", "t", "glow", "drift", "px", "ecl", "flt"]) u[k] = gl.getUniformLocation(prog, k);
  canvas.parentElement.classList.add("on");
  document.documentElement.classList.add("gl");

  let w = 0, h = 0, px = 1, finesse = 1;
  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    px = Math.min(devicePixelRatio || 1, 1.5) * finesse;
    canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  /* Une étape par section : [x, y, rayon, éclat, éclipse, blancheur] */
  const box = (e) => e.getBoundingClientRect();
  const coin = (b, ecl, y) => [w * 0.83, b.top + h * y + w * 0.12, w * 0.12, 1, ecl, 0];
  const ETAPES = {
    accueil: (b, s) => { const t = box(title); return [w / 2, t.top + t.height / 2, s ? w * 0.47 : Math.min(w * 0.3, h * 0.39), 1, 0, 0.75]; },
    propos: (b, s) => [w / 2, b.top + b.height / 2, s ? w * 0.6 : Math.min(w * 0.36, Math.max(h * 0.44, 300)), 1, 1, 0],
    bref: (b, s) => (s ? [w * 0.88, b.top + 150, w * 0.27, 1, 0, 0.2] : [0, b.top + b.height / 2, Math.min(Math.max(h, 680), w * 0.78) * 0.42, 1, 0, 0.5]),
    univers: () => [w / 2, h / 2, Math.hypot(w, h) * 0.62, 1, 0, 1],
    methode: () => { const d = box(document.querySelector(".methode li:last-child .phase")); return [d.left + d.width / 2, d.top + d.height / 2, d.width / 2, 1, 0, 0]; },
    sommaire: (b, s) => { const v = ETAPES.methode(b, s); v[3] = 0; return v; },
    competences: (b, s) => [...centre(b, s), s ? w * 0.13 : Math.min(h * 0.145, w * 0.12), 1, 0, 0.35],
    langages: (b, s) => [w * (s ? 0.62 : 0.27), h * 0.5, s ? w * 0.4 : Math.min(h * 0.37, w * 0.25), 1, 0, 1],
    hack: (b, s) => (s ? coin(b, 1, 0.16) : [w * 0.05, b.top + b.height * 0.5, Math.min(w * 0.36, h * 0.6), 1, 1, 0]),
    faille: (b, s) => (souris.on ? [souris.x, souris.y, h * 0.13, 1, 0, 1] : [w * 0.86, b.top + h * 0.2, Math.min(w, h) * 0.12, 1, 0, 1]),
    but1: (b, s) => [w * (s ? 0.78 : 0.82), b.top + b.height * (s ? 0.22 : 0.3), Math.min(w, h) * 0.085, 1, 0, 0.3],
    but2: (b, s) => [w * (s ? 0.3 : 0.27), b.top + b.height * 0.5, s ? w * 0.44 : h * 0.4, 1, 0, 1],
    but3: () => [w / 2, h / 2, Math.hypot(w, h) * 0.62, 1, 0, 1],
    contact: (b, s) => [w / 2, b.top + b.height / 2 + 10, s ? w * 0.6 : Math.min(w * 0.36, Math.max(h * 0.41, 290)), 1, 1, 0],
    ecrire: (b, s) => (s ? coin(b, 1, 0.1) : [w * 0.25, b.top + h * 0.66, Math.min(w * 0.15, h * 0.21), 1, 1, 0]),
    sujets: () => [w / 2, h / 2, Math.hypot(w, h) * 0.62, 1, 0, 1],
    questions: (b, s) => (s ? coin(b, 0.55, 0.16) : [w * 0.2, b.top + h * 0.66, Math.min(w * 0.13, h * 0.2), 1, 0.55, 0]),
    perdu: (b, s) => (s ? [w * 0.72, h * 0.24, w * 0.18, 1, 1, 0] : [w * 0.78, h * 0.5, Math.min(w * 0.19, h * 0.36), 1, 1, 0]),
  };
  const etapes = [...document.querySelectorAll("main > section")].filter((e) => ETAPES[e.id]);
  function etat(small) {
    let s = null;
    for (const e of etapes) {
      const b = box(e);
      if (s && b.top > h) break;
      const v = ETAPES[e.id](b, small);
      if (!s) { s = v; continue; }
      const k = Math.min(1, Math.max(0, (h * 0.95 - b.top) / (h * 0.85)));
      const m = k * k * (3 - 2 * k);
      s = s.map((x, i) => x + (v[i] - x) * m);
      if (v[3] > 0) s[5] = Math.max(s[5], Math.min(1, 6 * m * (1 - m)));
    }
    return s;
  }

  function draw(ms) {
    const small = w <= 760;
    souris.x += (souris.tx - souris.x) * 0.16; souris.y += (souris.ty - souris.y) * 0.16;
    const y = scrollY;
    const rise = Math.min(1, Math.max(0, 1 - finTop() / h));
    let cx, cy, r, glow, ecl = 0, flt = 0;
    const base = etat(small) || [w / 2, h, 1, 0, 0, 0];
    if (rise > 0) {
      const e = 1 - Math.pow(1 - rise, 2);
      const R = Math.max(w * 0.85, h * 0.75);
      const bas = [w / 2, h + R - h * (small ? 0.3 : 0.32) * e + (1 - e) * h * 0.25, R, 1, 0, 0];
      if (base[3] < 0.05) { bas[3] = Math.min(1, rise * 1.6); [cx, cy, r, glow, ecl, flt] = bas; }
      else { const m = rise * rise * (3 - 2 * rise); [cx, cy, r, glow, ecl, flt] = base.map((x, k) => x + (bas[k] - x) * m); flt = Math.max(flt, Math.min(1, 6 * m * (1 - m))); }
    } else {
      [cx, cy, r, glow, ecl, flt] = base;
    }
    if (fin) fin.classList.toggle("pose", rise > 0.8);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.c, cx, cy);
    gl.uniform1f(u.rad, r);
    gl.uniform1f(u.t, calm.matches ? 12 : 12 + ms / 1000);
    gl.uniform1f(u.glow, glow);
    gl.uniform1f(u.drift, y * 0.12);
    gl.uniform1f(u.px, px);
    gl.uniform1f(u.ecl, ecl);
    gl.uniform1f(u.flt, flt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* 30 images par seconde au repos, tout de suite pendant le défilement */
  let last = 0, moved = true, avant = 0, lent = 0;
  function loop(ms) {
    /* Appareil lent : on baisse la finesse de l'image plutôt que la fluidité */
    lent = ms - avant > 30 ? lent + 1 : Math.max(0, lent - 1); avant = ms;
    if (lent > 45 && finesse > 0.6) { finesse *= 0.75; lent = 0; size(); moved = true; }
    if (moved || (!calm.matches && ms - last > 32)) { draw(ms); last = ms; moved = false; }
    requestAnimationFrame(loop);
  }
  addEventListener("scroll", () => { moved = true; }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || calm.matches) return;
    if (!souris.on) { souris.x = e.clientX; souris.y = e.clientY; souris.on = true; }
    souris.tx = e.clientX; souris.ty = e.clientY;
  }, { passive: true });
  addEventListener("resize", () => { size(); moved = true; });
  canvas.addEventListener("webglcontextlost", () => {
    canvas.parentElement.classList.remove("on");
    document.documentElement.classList.remove("gl");
  });
  size();
  requestAnimationFrame(loop);
}

addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
onScroll();
startStar();


/* Compétences : sept astres sur deux orbites */
const systeme = document.querySelector(".systeme");
function centre(b, s) { return [b.left + b.width * (s ? 0.5 : 0.54), b.top + b.height * (s ? 0.5 : 0.52)]; }
if (systeme) {
  const groupes = [...systeme.querySelectorAll(".groupe")].map((g) => [...g.querySelectorAll("li")]);
  const anneaux = systeme.querySelectorAll("ellipse");
  const pause = systeme.querySelector(".pause");
  let angle = 0.5, arret = calm.matches, prec = 0;
  function placer() {
    const W = systeme.clientWidth, H = systeme.clientHeight, s = W <= 760;
    const [cx, cy] = centre({ left: 0, top: 0, width: W, height: H }, s);
    const inc = s ? 0 : -0.16;
    groupes.forEach((lis, k) => {
      const rx = W * (s ? [0.25, 0.35] : [0.2, 0.36])[k], ry = H * (s ? [0.165, 0.29] : [0.225, 0.33])[k];
      const el = anneaux[k];
      el.setAttribute("cx", cx); el.setAttribute("cy", cy); el.setAttribute("rx", rx); el.setAttribute("ry", ry);
      el.setAttribute("transform", `rotate(${(inc * 180) / Math.PI} ${cx} ${cy})`);
      lis.forEach((li, i) => {
        /* Petit écran : les astres se balancent au lieu de tourner, pour que les noms ne se touchent pas */
        const a = s
          ? ([[-135, -45, 35, 145], [-90, 50, 130]][k][i] * Math.PI) / 180 + Math.sin(angle * 5 + k * 2) * 0.13
          : (k ? -angle : angle) + (i * 2 * Math.PI) / lis.length;
        const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
        li.style.transform = `translate(${cx + x * Math.cos(inc) - y * Math.sin(inc)}px, ${cy + x * Math.sin(inc) + y * Math.cos(inc)}px)`;
      });
    });
  }
  function tourner(ms) {
    if (!arret && scrollY < innerHeight) { angle += Math.min(50, ms - prec) * 0.00011; placer(); }
    prec = ms; requestAnimationFrame(tourner);
  }
  pause.hidden = calm.matches;
  pause.addEventListener("click", () => { arret = !arret; pause.textContent = arret ? "Relancer les orbites" : "Arrêter les orbites"; });
  addEventListener("resize", placer);
  placer(); requestAnimationFrame(tourner);
}

/* Trouve la faille */
const verdict = document.querySelector(".verdict");
if (verdict) {
  const dire = (t, c) => { verdict.textContent = t; if (c) { const e = document.createElement("code"); e.textContent = c; verdict.append(e); } };
  const lignes = [...document.querySelectorAll(".faille button")];
  const indices = ["Demander un nom n'est pas dangereux. C'est ce qu'on en fait ensuite qui compte.", "", "Cette ligne exécute la requête, mais le piège est déjà dedans.", "Afficher le résultat ne crée pas la faille. Cherche plus haut."];
  lignes.forEach((b, i) => b.addEventListener("click", () => {
    if ("ok" in b.dataset) {
      lignes.forEach((x) => x.classList.remove("non")); b.classList.add("oui");
      dire("Trouvé : c'est une injection SQL. Le nom est collé dans la requête, donc un attaquant peut y écrire ses propres commandes. On corrige en séparant les deux :", 'base.execute("SELECT * FROM comptes WHERE nom = ?", (nom,))');
    } else { b.classList.add("non"); dire(indices[i]); }
  }));
}

/* Formulaire : envoi sans quitter la page ; sans JavaScript, l'envoi classique marche aussi */
const form = document.getElementById("formulaire");
if (form) {
  const etat = document.getElementById("etat");
  const bouton = form.querySelector("button");
  const merci = "Ton message est envoyé. Je te réponds par mail.";
  if (location.hash === "#merci") etat.textContent = merci;
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (form.elements.botcheck.checked) return;
    bouton.disabled = true;
    etat.className = "etat";
    etat.textContent = "Envoi en cours...";
    try {
      const data = Object.fromEntries(new FormData(form));
      delete data.redirect;
      const rep = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      const json = await rep.json();
      if (!rep.ok || String(json.success) !== "true") throw new Error(json.message || rep.status);
      form.reset();
      etat.textContent = merci;
    } catch (e) {
      etat.className = "etat rate";
      etat.textContent = "L'envoi n'a pas marché. Ton texte est toujours là : réessaie dans un instant.";
    }
    bouton.disabled = false;
  });
}
