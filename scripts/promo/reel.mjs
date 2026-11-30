// Instagram Reel builder: `bun scripts/promo/reel.mjs` -> promo/reel/7nights-reel.mp4 (1080x1920, 30 fps, 15 s, H.264 + AAC).
// Input: in-game stills (portrait, HUD hidden) in REEL_SRC (default promo/reel-src, names s2_0.png etc).
// Frames are drawn deterministically from a timeline (Ken Burns push-ins, text beats, flash cuts), then ffmpeg encodes them
// together with a synthesized heartbeat/drone soundtrack, so there is no third-party music or footage to license.
import { mkdirSync, writeFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH ?? "/tmp/pw/node_modules/playwright-core");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ROOT = resolve(import.meta.dir, "../..");
const SRC = process.env.REEL_SRC ?? join(ROOT, "promo/reel-src");
const OUT = join(ROOT, "promo/reel");
const TMP = join(OUT, "frames");
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const W = 1080, H = 1920, FPS = 30, DUR = 15;

// shot timeline: file, start, end, text beats [lines, appearAt]
const pick = (...names) => names.find((n) => existsSync(join(SRC, n + ".png"))) ?? null;
const shots = [
  { f: pick("s2_0", "s1_0"), a: 0.0, b: 2.6, dim: 0.78, beats: [["EVERY DUSK", 0.25], ["THE DARK PICKS", 0.95], ["ONE OF YOU.", 1.65]], big: true },
  { f: pick("s2_1", "s2_2", "s2_0"), a: 2.6, b: 5.2, dim: 0.35, beats: [["100 SOULS.", 0.2], ["ONE BEAST.", 1.0]] },
  { f: pick("s1_1", "s1_0"), a: 5.2, b: 7.8, dim: 0.35, beats: [["SURVIVE", 0.2], ["SEVEN NIGHTS.", 0.8]] },
  { f: pick("s20_0", "s20_1"), a: 7.8, b: 10.3, dim: 0.25, beats: [["27 WORLDS.", 0.2]], sub: "Snow villages. Pyramids. Pagodas." },
  { f: pick("s27_0", "s9_0", "s27_1"), a: 10.3, b: 12.6, dim: 0.3, beats: [["SAME HORROR.", 0.2], ["NEW PLACE.", 0.9]] },
  { f: pick("s2_2", "s2_0"), a: 12.6, b: 15.0, dim: 0.7, end: true, beats: [] },
].filter((s) => s.f);
if (!shots.length) throw new Error(`no stills found in ${SRC}`);
shots[shots.length - 1].b = DUR;
for (let i = 1; i < shots.length; i++) shots[i].a = shots[i - 1].b;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:#000;overflow:hidden;position:relative;font-family:"Impact","Arial Black",Arial,sans-serif;color:#fff}
.layer{position:absolute;inset:0;overflow:hidden}.img{position:absolute;inset:-6%;background-size:cover;background-position:center;will-change:transform}
.shade{position:absolute;inset:0}.vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 35%,rgba(0,0,0,.78) 100%)}
.txt{position:absolute;left:0;right:0;text-align:center;font-weight:900;letter-spacing:6px;text-shadow:0 8px 40px #000,0 0 30px rgba(0,0,0,.9)}
.logo{position:absolute;top:96px;left:0;right:0;text-align:center;font-size:54px;letter-spacing:12px;opacity:.92}.logo b{color:#ff3b3b}
.flash{position:absolute;inset:0;background:#fff;opacity:0}.bar{position:absolute;left:0;bottom:0;height:8px;background:#ff3b3b}
.age{position:absolute;bottom:70px;left:0;right:0;text-align:center;font:600 26px "Helvetica Neue",Arial,sans-serif;letter-spacing:4px;opacity:.75}
.sub{position:absolute;left:0;right:0;text-align:center;font:600 40px "Helvetica Neue",Arial,sans-serif;letter-spacing:2px}
.cta{position:absolute;left:50%;transform:translateX(-50%);padding:26px 70px;border:5px solid #ff3b3b;color:#ff3b3b;font-size:58px;letter-spacing:10px;background:rgba(0,0,0,.45)}
</style></head><body>
<div id="stage" class="layer"></div><div class="vig"></div><div class="logo">7<b>NIGHTS</b></div><div id="t"></div><div id="flash" class="flash"></div><div class="bar" id="bar"></div>
<div class="age">18+ MATURE · BLOOD AND HORROR</div>
<script>
const SHOTS=${JSON.stringify(shots.map((s) => ({ ...s, f: "file://" + join(SRC, s.f + ".png") })))};
const DUR=${DUR};
const ease=(x)=>x<0?0:x>1?1:x*x*(3-2*x);
const stage=document.getElementById("stage"), tl=document.getElementById("t"), fl=document.getElementById("flash"), bar=document.getElementById("bar");
stage.innerHTML=SHOTS.map((s,i)=>'<div class="layer" id="L'+i+'"><div class="img" id="I'+i+'" style="background-image:url('+s.f+')"></div><div class="shade" id="S'+i+'"></div></div>').join("");
function render(t){
  SHOTS.forEach((s,i)=>{
    const L=document.getElementById("L"+i), I=document.getElementById("I"+i), S=document.getElementById("S"+i);
    const on = t>=s.a-0.001 && t<s.b+0.001;
    L.style.opacity = on ? 1 : 0;
    if(!on) return;
    const p=(t-s.a)/(s.b-s.a);
    const dir = i%2? -1 : 1;
    I.style.transform="scale("+(1.02+0.10*p)+") translate("+(dir*p*1.2)+"%,"+(-p*1.0)+"%)";
    S.style.background="rgba(0,0,0,"+(s.dim - (s.end?0:0.12*Math.sin(p*3.14)))+")";
  });
  // text beats
  let h="";
  const cur=SHOTS.find(s=>t>=s.a&&t<s.b)||SHOTS[SHOTS.length-1];
  const lt=t-cur.a;
  if(cur.end){
    const k=ease(lt/0.5);
    h+='<div class="txt" style="top:700px;font-size:190px;opacity:'+k+';transform:scale('+(1.15-0.15*k)+')">7<span style="color:#ff3b3b">NIGHTS</span></div>';
    h+='<div class="txt" style="top:930px;font-size:56px;letter-spacing:8px;opacity:'+ease((lt-0.5)/0.5)+'">SURVIVE THE SEVEN NIGHTS</div>';
    h+='<div class="cta" style="top:1120px;opacity:'+ease((lt-1.1)/0.4)+'">PLAY NOW</div>';
  } else {
    const n=cur.beats.length;
    cur.beats.forEach(([line,at],j)=>{
      const k=ease((lt-at)/0.35);
      if(k<=0) return;
      const size=cur.big?118:(line.length>11?124:148);
      const y=(cur.big?640:760)+j*(size*1.12);
      const jit=cur.big&&lt<2.3?(Math.sin(t*90)*3):0;
      h+='<div class="txt" style="top:'+y+'px;font-size:'+size+'px;opacity:'+k+';transform:translate('+jit+'px,'+((1-k)*40)+'px)">'+line+'</div>';
    });
    if(cur.sub){ h+='<div class="sub" style="top:1130px;opacity:'+ease((lt-0.8)/0.4)+'">'+cur.sub+'</div>'; }
  }
  tl.innerHTML=h;
  // flash on every cut + a fade from black at the start and to black at the very end
  let f=0; for(const s of SHOTS){ const d=t-s.a; if(s.a>0&&d>=0&&d<0.18) f=Math.max(f,0.85*(1-d/0.18)); }
  fl.style.opacity=f;
  document.body.style.opacity = t<0.4 ? ease(t/0.4) : (t>DUR-0.3 ? ease((DUR-t)/0.3) : 1);
  bar.style.width=(100*t/DUR)+"%";
}
</script></body></html>`;
writeFileSync(join(OUT, "reel.html"), html);

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
await page.goto("file://" + join(OUT, "reel.html"));
await page.waitForTimeout(1500);
const N = DUR * FPS;
for (let i = 0; i < N; i++) {
  await page.evaluate((t) => render(t), i / FPS);
  await page.screenshot({ path: join(TMP, String(i).padStart(4, "0") + ".jpg"), type: "jpeg", quality: 92 });
}
await browser.close();

// soundtrack: low drone + heartbeat that speeds up, a riser into the end card, a hit on the last cut
const heart = "0.9*sin(2*PI*58*t)*exp(-14*mod(t,0.8))+0.6*sin(2*PI*52*t)*exp(-16*mod(t+0.55,0.8))";
const audio = `aevalsrc='${heart}+0.22*sin(2*PI*43*t)+0.12*sin(2*PI*64.5*t)*(0.6+0.4*sin(2*PI*0.2*t))':s=44100:d=${DUR}`;
const af = [
  "[1:a]volume=0.9[a0]",
  `anoisesrc=d=${DUR}:c=pink:a=0.5:s=44100,highpass=f=800,volume='if(between(t,9.4,12.6),(t-9.4)/3.2*0.35,0)':eval=frame[a1]`,
  `aevalsrc='1.2*sin(2*PI*50*(t-12.6))*exp(-5*(t-12.6))*gte(t,12.6)':s=44100:d=${DUR}[a2]`,
  `[a0][a1][a2]amix=inputs=3:normalize=0,afade=t=in:d=0.4,afade=t=out:st=${DUR - 0.5}:d=0.5,alimiter=limit=0.8,volume=0.8[aout]`,
].join(";");
const r = spawnSync("ffmpeg", ["-y", "-framerate", String(FPS), "-i", join(TMP, "%04d.jpg"), "-f", "lavfi", "-i", audio, "-filter_complex", af, "-map", "0:v", "-map", "[aout]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", join(OUT, "7nights-reel.mp4")], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
rmSync(TMP, { recursive: true, force: true });
console.log("wrote", join(OUT, "7nights-reel.mp4"), readdirSync(OUT).join(", "));
