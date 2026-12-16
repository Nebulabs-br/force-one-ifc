// Modelo paramétrico local. Escala relativa à largura, sem pretensão de desenho técnico.
(() => {
'use strict';
const vertex = `
attribute vec3 pos, normal;
attribute vec2 coord;
attribute float surface, accessory;
uniform float yaw, scale, aspect, center, pair;
varying vec3 n, object;
varying vec2 uv;
varying float mat;
void main(){
  vec3 p=pos;
  if(accessory>0.5){
    p.z=.244+(p.z-.244)*pair;
    p.xy=mix(vec2(sign(pos.x)*.445,2.835),p.xy,pair);
  }
  float s=sin(yaw),c=cos(yaw);
  mat3 spin=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  mat3 pitch=mat3(1.,0.,0.,0.,.99955,.03,0.,-.03,.99955);
  vec3 pt=pitch*spin*p;
  n=pitch*spin*normal;
  object=p;
  uv=coord;
  mat=surface;
  gl_Position=vec4(pt.x*scale/aspect,(pt.y-center)*scale,-pt.z*.25,1.-pt.z*.046);
}`;
const fragment = `
precision highp float;
varying vec3 n,object;
varying vec2 uv;
varying float mat;
uniform sampler2D art, screen, courtyard;
uniform float finish,pair;
float soft(float x,float w){return 1.-smoothstep(-w,w,x);}
float rect(vec2 p,vec2 size,float radius){
  vec2 d=abs(p)-size+radius;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
}
float band(float x,float a,float b){return smoothstep(a-.02,a+.02,x)*(1.-smoothstep(b-.02,b+.02,x));}
vec3 cameraGlass(vec2 p,vec3 reflection,vec3 R){
  float bevel=rect(p-vec2(0.,.215),vec2(.735,.436),.143);
  float lamp=rect(p+vec2(0.,.47),vec2(.444,.205),.088);
  float edge=min(bevel,lamp);
  vec3 base=vec3(.11,.115,.124)+reflection*.57+vec3(.08)*p.y;
  base=mix(base,vec3(.025)+vec3(.075)*max(0.,-p.y),soft(edge,.012));
  base+=vec3(.23)*soft(abs(edge)-.009,.012)*max(0.,-p.y);
  vec2 eye=p-vec2(.0,.208)+.033*R.xy;
  float r=length(eye);
  vec3 lens=vec3(.16,.163,.17)+.046*p.x;
  lens=mix(lens,vec3(.062,.069,.08)+.028*cos(163.*r),soft(r-.323,.008));
  lens+=vec3(.11,.14,.18)*soft(abs(r-.242)-.008,.01);
  lens=mix(lens,vec3(.023,.021,.036)+vec3(.06,.07,.11)*smoothstep(.03,.22,r),soft(r-.21,.015));
  lens+=vec3(.24,.18,.15)*exp(-90.*dot(eye+vec2(.105,.095),eye+vec2(.105,.095)));
  lens+=vec3(.54,.6,.73)*soft(length(eye-vec2(.07,.095))-.033,.013);
  lens+=vec3(.28)*soft(length(eye-vec2(.145,.106))-.017,.01);
  base=mix(base,lens+reflection*.47,soft(bevel+.09,.012));
  vec2 l=vec2(abs(p.x)-.214,(p.y+.47)*1.16);
  vec3 led=mix(vec3(1.,.26,.31),vec3(1.,.86,.65),step(0.,p.x*object.x));
  vec3 light=led*(.22+.81*exp(-60.*dot(l,l)))+vec3(.58)*soft(length(l)-.062,.02);
  light*=.91+.09*cos(p.x*150.)*cos(p.y*145.);
  base=mix(base,light,soft(lamp+.058,.012));
  base=mix(base,vec3(.015),soft(length(p-vec2(0.,.803))-.031,.009));
  return base+reflection*.14;
}
void main(){
  vec3 N=normalize(n);
  vec3 R=reflect(normalize(vec3(object.xy*.047,-1.)),N);
  float rim=pow(1.-clamp(abs(N.z),0.,1.),3.);
  float diffuse=max(0.,dot(N,normalize(vec3(-.51,.75,.67))));
  float side=max(0.,dot(N,normalize(vec3(.91,.42,-.12))));
  float strip=pow(max(0.,dot(R,normalize(vec3(-.68,.42,.68)))),24.);
  float key=R.x+.21*object.x-.09*object.y;
  float softbox=band(key,-.92,-.81)+.36*band(key,-.77,-.72)+.56*band(key,.64,.79);
  float sky=smoothstep(-.16,.12,R.y+.12*R.x+object.y*.115+.11*object.x);
  vec2 env=vec2(.51+.42*R.x+.096*object.x,.52-.28*R.y-object.y*.091);
  vec3 scene=texture2D(courtyard,clamp(env,.01,.99),1.7).rgb;
  scene=mix(scene,vec3(dot(scene,vec3(.24,.62,.14))),.52);
  vec3 reflection=scene*.132+vec3(.032*sky+.105*strip+.22*rim+.085*softbox);
  float light=.55+.49*diffuse+.24*side+.065*N.y;
  vec3 black=vec3(.018,.022,.025), ivory=vec3(1.03,1.024,1.015);
  vec3 color=mix(black,ivory,finish)*light+reflection*mix(.78,.36,finish);
  if(mat<1.5){
    if(object.z>.244){
      vec2 a=max(abs(vec2(object.x-.055,object.y-.365))-vec2(.47,.91),0.);
      float ao=.43*exp(-length(a)*12.);
      float r=length(vec2(abs(object.x)-.465,object.y-2.79));
      ao+=pair*.49*exp(-max(0.,r-.278)*15.);
      color*=1.-ao;
      float dotGlow=exp(-12.*max(0.,length(vec2(abs(object.x)-.445,object.y-2.835))-.064));
      color+=vec3(.005,.17,.066)*dotGlow*(1.-pair);
    }
    if(mat>.5){
      vec3 ink=texture2D(art,uv).rgb;
      bool wall=object.z>.25;
      float mask=smoothstep(.15,.86,ink.g);
      float halo=texture2D(art,uv,2.5).g;
      float glow=texture2D(art,uv,3.8).g;
      if(wall && uv.y*2172.<(343.-uv.x*48.)){mask=0.;halo=0.;glow=0.;}
      float border=wall?min(.838-abs(object.x),object.y>0.?min(2.57-object.y,object.y-1.49):min(-.51-object.y,object.y+3.29)):min(.171-abs(object.z+.0175),3.17-abs(object.y));
      float falloff=smoothstep(.0,.099,border);
      if(!wall)glow*=.42;
      vec3 neon=mix(vec3(.012,1.,.255),vec3(.665,1.,.798),ink.r);
      neon*=mix(vec3(1.),vec3(.63,.91,.87),finish);
      color+=vec3(.002,.253,.081)*(halo*.9+glow*.55)*falloff*(1.-.5*finish);
      color=mix(color,neon+reflection*.29,mask);
    }
    if(object.z>.275 && object.y<1.5){
      color+=vec3(.0,.105,.05)*smoothstep(1.15,1.45,object.y);
      if(N.y>.85){
        vec2 reflected=vec2(.45+.49*object.x,.28-.24*(object.z-.25));
        vec3 indirect=texture2D(art,reflected,1.4).rgb;
        color+=vec3(.02,.28,.09)*indirect.g;
      }
    }
  }else if(mat<2.5){
    color=texture2D(screen,uv).rgb+reflection*.34;
  }else if(mat<3.5){
    color=vec3(.55,.54,.53)*light+reflection;
  }else if(mat<4.5){
    color=vec3(.011,.015,.019)+reflection*.27;
  }else if(mat<5.5){
    color=vec3(.16+sky*.33+.23*strip+.22*rim)*light+reflection*1.85;
  }else if(mat<6.5){
    color=black*.45+reflection*.56;
  }else if(mat<7.5){
    float shade=.79+.18*smoothstep(.3,.56,object.z);
    color=ivory*((.21+.74*light)*shade)+reflection*.23;
    color+=vec3(.004,.084,.036)*max(0.,-N.y);
  }else if(mat<8.5){
    color=vec3(.04,.98,.38)*(.65+light*.4);
  }else if(mat<9.5){
    color=black*2.3+reflection*.84;
  }else if(mat<10.5){
    color=texture2D(art,uv).rgb*(.63+.37*diffuse)+reflection*.31;
  }else if(mat<11.5){
    color=cameraGlass(uv,reflection,R);
  }else if(mat<12.5){
    color=vec3(.34,.336,.33)*light+reflection*.25;
  }else{
    color=ivory*(.67+.28*light)*(.47+.50*smoothstep(.38,.67,object.z))+reflection*.18;
    color+=vec3(0.,.04,.02)*max(0.,-N.y);
  }
  gl_FragColor=vec4(color,1.);
}`;

function geometry(){
  const data=[];
  let accessory=0;
  const emit=(p,n,uv,m)=>data.push(...p,...n,...uv,m,accessory);
  const front=[0,0,1], top=[0,1,0], bottom=[0,-1,0], rear=[0,0,-1];
  const map=(x,y)=>[x/724,y/2172];
  const uvBox=(x,y,r,b)=>[map(x,y),map(r,y),map(r,b),map(x,b)];
  function quad(points,n,m=0,uv=[[0,0],[1,0],[1,1],[0,1]]){
    for(const i of [0,1,2,0,2,3]) emit(points[i],n.length===4?n[i]:n,uv[i],m);
  }
  function plate(x1,y1,x2,y2,z,m,uv){
    quad([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],front,m,uv);
  }
  // Perfil arredondado nos quatro cantos e filetes de acabamento na profundidade.
  function shell(w,h,r,z0,z1,material,edge){
    const ring=[];
    for(let k=0;k<4;k++)for(let i=0;i<=6;i++){
      const t=(k+i/6)*Math.PI/2;
      const nx=Math.cos(t),ny=Math.sin(t);
      ring.push([(k===0||k===3?w-r:r-w)+nx*r,(k<2?h-r:r-h)+ny*r,nx,ny]);
    }
    const rings=[[z0,edge,-1],[z0+edge,0,0],[z1-edge,0,0],[z1,edge,1]];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      const p=([x,y,nx,ny],[z,d])=>[x-nx*d,y-ny*d,z];
      const n=([,,nx,ny],[,,nz])=>[nx,ny,nz];
      for(let j=0;j<3;j++){
        let u=rings[j],v=rings[j+1];
        quad([p(a,u),p(b,u),p(b,v),p(a,v)],[n(a,u),n(b,u),n(b,v),n(a,v)],material);
      }
      for(const j of [0,3]){
        const mid=[0,0,rings[j][0]];
        quad([mid,p(a,rings[j]),p(b,rings[j]),mid],j?front:rear,material);
      }
    }
  }
  shell(.988,3.38,.045,-.25,.208,0,.02);
  shell(1,3.4,.041,.208,.25,0,.012);
  shell(.95,3.34,.044,-.262,-.248,0,.006);
  // Superfícies emissivas com UVs das artes do IFC. O verso fica sem inscrições.
  plate(-.823,2.57,.816,1.49,.252,1,[map(88,325),map(571,290),map(571,624),map(88,640)]);
  plate(-.857,-.51,.85,-3.29,.252,1,[map(78,1231),map(584,1231),map(584,2080),map(78,2052)]);
  for(const d of [-1,1]){
    const x=d*.989;
    quad([[x,3.17,d*.155],[x,3.17,-d*.19],[x,-3.17,-d*.19],[x,-3.17,d*.155]],
      [d,0,0],1,uvBox(646,110,692,2044));
  }
  // Superfícies de revolução. Cada perfil define raio e distância ao longo do eixo.
  function lathe(cx,cy,cz,profile,m,turn=0,steps=48){
    const c=Math.cos(turn),s=Math.sin(turn);
    const rot=(x,y,z)=>[c*x+s*z,y,c*z-s*x];
    function point([r,z],a){
      const [x,y,d]=rot(Math.cos(a)*r,Math.sin(a)*r,z);
      return [cx+x,cy+y,cz+d];
    }
    for(let j=1;j<profile.length;j++){
      const u=profile[j-1],v=profile[j],dz=v[1]-u[1],dr=u[0]-v[0];
      const normal=a=>rot(Math.cos(a)*dz,Math.sin(a)*dz,dr);
      for(let i=0;i<steps;i++){
        const a=i*Math.PI*2/steps,b=(i+1)*Math.PI*2/steps;
        quad([point(u,a),point(u,b),point(v,b),point(v,a)],[normal(a),normal(b),normal(b),normal(a)],m);
      }
    }
  }
  const disc=(x,y,z,r,t,m,count=32)=>lathe(x,y,z,[[r,0],[r,t*.6],[r*.91,t],[0,t]],m,0,count);
  for(const d of [-1,1]){
    for(const y of [3.24,1.5,-.21,-1.92,-3.24]){
      lathe(d*.929,y,.25,[[.034,0],[.035,.007],[.033,.012],[.025,.018],[.013,.022],[0,.022]],5,0,24);
      disc(d*.929,y,.272,.01,.002,9,12);
    }
    disc(d*.445,2.835,.25,.077,.012,9);
    disc(d*.445,2.835,.263,.066,.006,8);
  }
  disc(.51,-1.45,.253,.225,.021,5);
  lathe(.51,-1.45,.273,[[.205,0],[.201,.009],[.186,.015],[.17,.018],[.09,.025],[0,.026]],6,0,64);
  // Berço em cunha. O terminal inclinado contém vidro, visor e base em planos separados.
  const z=y=>.414+(y+.465)*.221;
  for(const d of [-1,1]){
    const x=.493*d;
    quad([[x,1.425,.25],[x,1.425,z(1.425)],[x,-.465,z(-.465)],[x,-.465,.25]],[d,0,0]);
  }
  for(const y of [1.425,-.465]){
    quad([[-.493,y,.25],[.493,y,.25],[.493,y,z(y)],[-.493,y,z(y)]],y>0?top:bottom);
  }
  function panel(x1,y1,x2,y2,d,m,uv){
    quad([[x1,y1,z(y1)+d],[x2,y1,z(y1)+d],[x2,y2,z(y2)+d],[x1,y2,z(y2)+d]],[0,-.221,1],m,uv);
  }
  // Filete metálico em torno do vidro e sombra na junção com o berço.
  for(const d of [-1,1]){
    const x=.494*d;
    for(const [start,end,m] of [[-.082,-.067,9],[-.066,-.047,5],[-.047,-.001,6]]){
      quad([[x,1.422,z(1.422)+start],[x,1.422,z(1.422)+end],
        [x,-.462,z(-.462)+end],[x,-.462,z(-.462)+start]],[d,0,.1],m);
    }
    quad([[x,1.422,z(1.422)],[x,-.462,z(-.462)],
          [x*.977,-.454,z(-.454)+.006],[x*.977,1.414,z(1.414)+.006]],[d*.55,-.18,1],5);
  }
  panel(-.483,1.415,.483,-.455,.004,5);
  panel(-.48,1.41,.48,-.45,.0065,6);
  panel(-.421,1.175,.421,-.153,.008,2);
  panel(-.48,-.224,.48,-.458,.008,10,[map(168,1149),map(426,1149),map(432,1210),map(173,1210)]);
  panel(-.47,1.39,.47,1.196,.008,10,uvBox(135,662,397,718));
  // Base, aro com recorte em U e cabeça esférica. A orientação da face
  // é independente da base. O vidro recebe a arte procedural da lente.
  accessory=1;
  for(const d of [-1,1]){
    const x=d*.445,y=2.835;
    const base=(profile,mat)=>lathe(x,y,.251,profile,mat,0,72);
    base([[.296,0],[.308,.008],[.31,.017],[.31,.078],[.306,.083],[.29,.083]],7);
    base([[.304,.082],[.304,.086]],12);
    base([[.305,.086],[.308,.089],[.304,.139],[.3,.151],[.282,.154],[.26,.152]],7);
    base([[.269,.116],[.258,.15],[.226,.24],[0,.24]],9);
    const tilt=.16,turn=d*.57;
    const c=Math.cos(turn),s=Math.sin(turn),ct=Math.cos(tilt),st=Math.sin(tilt);
    const axis=(a,b,z)=>[a*c+(b*st+z*ct)*s,b*ct-z*st,-a*s+(b*st+z*ct)*c];
    const center=[x,y,.508];
    const world=p=>p.map((v,i)=>v+center[i]);
    const shellAt=(t,r,z)=>{
      const co=Math.cos(t),si=Math.sin(t);
      const cut=Math.pow(Math.max(0.,.5+.5*(d*co*.96-si*.28)),2.3);
      const advance=.174*(1.-cut);
      return [x+r*co,y+r*si,.403+z*advance];
    };
    const profile=[[.298,0],[.283,.77],[.278,.96],[.27,1],[.254,.99],[.245,.94],[.241,.12]];
    const count=80;
    const step=2*Math.PI/count;
    for(let i=0;i<count;i++){
      const a=i*step,b=a+step;
      const up=t=>[Math.cos(t),Math.sin(t),.135];
      const inside=t=>[-Math.cos(t),-Math.sin(t),-.09];
      for(let k=1;k<profile.length;k++){
        const v=profile[k-1],w=profile[k];
        const normal=(t,j)=>j<=1?up(t):j===2?[Math.cos(t),Math.sin(t),.69]:j===3||j===4?front:inside(t);
        quad([shellAt(a,...v),shellAt(b,...v),shellAt(b,...w),shellAt(a,...w)],
          [normal(a,k-1),normal(b,k-1),normal(b,k),normal(a,k)],k>5?12:7);
      }
    }
    const radius=.236;
    function ball(t,f){
      const normal=axis(Math.cos(t)*Math.sin(f),Math.sin(t)*Math.sin(f),Math.cos(f));
      return [world(normal.map(v=>radius*v)),normal];
    }
    const end=.916;
    for(let i=0;i<count;i++){
      const a=i*step,b=a+step;
      for(let j=0;j<24;j++){
        const q=end+j*.082;
        const ps=[ball(a,q),ball(b,q),ball(b,q+.082),ball(a,q+.082)];
        quad(ps.map(p=>p[0]),ps.map(p=>p[1]),13);
      }
      const radial=(t,r,z)=>world(axis(Math.cos(t)*r,Math.sin(t)*r,z));
      const tip=axis(0,0,1);
      const rings=[[radius*Math.sin(end),radius*Math.cos(end)],[.187,.166],[.185,.174],[.183,.178],[.178,.178],[.176,.176]];
      for(let k=1;k<rings.length;k++){
        const v=rings[k-1],w=rings[k];
        const norm=t=>axis(Math.cos(t),Math.sin(t),k===1?.12:k===2?.43:1.7);
        quad([radial(a,...v),radial(b,...v),radial(b,...w),radial(a,...w)],
          k>=4?tip:[norm(a),norm(b),norm(b),norm(a)],k===5?12:7);
      }
      const mid=radial(0,0,.176);
      quad([mid,radial(a,.176,.176),radial(b,.176,.176),mid],tip,11,
        [[0,0],[Math.cos(a),Math.sin(a)],[Math.cos(b),Math.sin(b)],[0,0]]);
    }
  }
  return new Float32Array(data);
}

// As texturas locais são empacotadas em JS para funcionar também em file://.
async function renderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl) return null;
  if(!window.ifcTextures) await new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='assets/ifc/texturas.js';
    tag.onload=resolve;
    tag.onerror=reject;
    document.head.append(tag);
  });
  const images=await Promise.all(window.ifcTextures.map(async src=>{
    const img=new Image(); img.src=src; await img.decode();return img;
  }));
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const data=geometry();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  let offset=0;
  for(const [name,size] of Object.entries({pos:3,normal:3,coord:2,surface:1,accessory:1})){
    const index=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,size,gl.FLOAT,false,40,offset);
    offset+=size*4;
  }
  const loc=name=>gl.getUniformLocation(program,name);
  images.forEach((img,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(loc(['art','screen','courtyard'][i]),i);
  });
  const uniforms=['yaw','scale','aspect','center','finish','pair'].map(loc);
  gl.enable(gl.DEPTH_TEST);
  return (state,view)=>{
    const {width,height}=canvas.getBoundingClientRect();
    const density=Math.min(3, Math.max(2,devicePixelRatio),1720/Math.max(width,height));
    const w=Math.round(width*density),h=Math.round(height*density);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const values=[state.yaw*Math.PI/180,view.scale,width/height,view.center,state.finish,state.pair];
    values.forEach((v,i)=>gl.uniform1f(uniforms[i],v));
    gl.drawArrays(gl.TRIANGLES,0,data.length/10);
  };
}

const find=sel=>document.querySelector(sel);
const stage=find('#stage'),canvas=stage.querySelector('canvas'),still=find('#still');
const range=find('#height'),gesture=find('#gesture'),zoom=find('#zoom');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const views=[...document.querySelectorAll('[data-view]')];
const options=[...document.querySelectorAll('.options button')];
const clamp=(x,low=0,high=1)=>Math.max(low,Math.min(high,x));
const cycle=x=>((x%360)+360)%360;
const delta=(a,b)=>cycle(b-a+180)-180;
const state={yaw:-20,pan:.5,detail:0,finish:0,pair:0};
const target={...state};
let draw,drag,raf,loaded=false,failed=false;
const tweens=new Map();
function viewport(){
  const ratio=(canvas.clientWidth||stage.clientWidth)/(canvas.clientHeight||stage.clientHeight);
  const scale=.265+state.detail*(Math.min(.98,ratio*.86)-.265);
  const limit=Math.max(0,3.52-.98/scale);
  return {scale,limit,center:(state.pan*2-1)*limit};
}
function paint(){
  const a=cycle(Math.round(state.yaw));
  find('#angle').textContent=a+'°';
  find('#reverse').hidden=failed||a<105||a>255;
  for(const b of views)b.setAttribute('aria-pressed',String(Math.abs(delta(a,+b.dataset.view))<4));
  if(draw)draw(state,viewport());
  else still.style.setProperty('--pos',100*(1-state.pan)+'%');
  range.value=Math.round(state.pan*100);
}
function frame(now){
  raf=null;
  for(const [key,t] of tweens){
    const progress=clamp((now-t.start)/t.duration);
    state[key]=t.from+(target[key]-t.from)*(1-(1-progress)**3);
    if(progress===1)tweens.delete(key);
  }
  paint();
  if(tweens.size)schedule();
}
function schedule(){if(!raf)raf=requestAnimationFrame(frame);}
function to(key,value,duration=0){
  target[key]=value;
  if(!duration||reduced.matches){
    tweens.delete(key);state[key]=value;
  }else tweens.set(key,{from:state[key],start:performance.now(),duration});
  schedule();
}
function select(button){
  if(button) for(const item of button.parentElement.children)
    item.setAttribute('aria-pressed',String(button===item));
  const f=find('[data-finish][aria-pressed=true]');
  const pair=find('[data-pair=yes]').getAttribute('aria-pressed')==='true';
  const id=f.dataset.finish+(pair?'-com-cameras':'');
  const label='IFC '+f.textContent+(pair?' com':' sem')+' câmeras superiores';
  if(button?.hasAttribute('data-finish'))to('finish',Number(f.dataset.finish==='cristal'),360);
  if(button?.hasAttribute('data-pair')){
    to('pair',Number(pair),300);
    if(target.detail && pair)to('pan',1,380);
  }
  stage.dataset.model=id;
  still.src='assets/v05/produto-'+id+'.webp';
  find('#proposal-model').src=still.src;
  find('#installed').src='assets/v05/entrada-'+id+'.webp';
  find('#installed-label').textContent='IFC '+f.textContent+' · '+(pair?'Com':'Sem')+' câmeras superiores';
  find('.chosen').classList.toggle('white',f.dataset.finish==='cristal');
  find('#selected').textContent=label;
  stage.setAttribute('aria-label',label);
  find('#project-version').textContent=label;
}
function instructions(){
  gesture.textContent=target.detail ?
    (failed?'Arraste para cima ou para baixo para ver os detalhes.':'Arraste para os lados para girar e para cima ou para baixo para explorar.') :
    (failed?'Vista fixa. Ative o WebGL para girar em 360°.':'Arraste para girar em 360°.');
}
function detail(on){
  stage.classList.toggle('close',on);
  zoom.setAttribute('aria-pressed',String(on));
  zoom.querySelector('span').textContent=on?'Ver inteiro':'Ver detalhes';
  range.hidden=!on;
  to('detail',Number(on),410);
  if(on)to('pan',target.pair?1:.61,360);
  instructions();
}
function turn(degrees){
  if(failed)return;
  to('yaw',state.yaw+delta(state.yaw,degrees),400);
}
for(const b of options)b.onclick=()=>select(b);
for(const b of views)b.onclick=()=>turn(+b.dataset.view);
zoom.onclick=()=>detail(!target.detail);
range.oninput=()=>to('pan',Number(range.value)/100);
stage.onkeydown=e=>{
  if(e.key==='Escape'&&target.detail){detail(false);zoom.focus({preventScroll:true});return;}
  if(e.target!==stage)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')to('yaw',target.yaw+(e.key==='ArrowLeft'?-15:15),130);
  else if(e.key==='Home')turn(0);
  else if(target.detail&&['ArrowUp','ArrowDown'].includes(e.key))to('pan',clamp(target.pan+(e.key==='ArrowUp'?.12:-.12)),120);
  else return;
  e.preventDefault();
};
stage.onpointerdown=e=>{
  if(e.target!==stage||!e.isPrimary||e.button!==0)return;
  to('yaw',state.yaw);to('pan',state.pan);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,angle:state.yaw,pan:state.pan};
  stage.setPointerCapture(e.pointerId);
  stage.classList.add('dragging');
};
stage.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.axis){
    if(Math.hypot(dx,dy)<4)return;
    drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  }
  if(drag.axis==='x'&&!failed)to('yaw',drag.angle+dx*360/(stage.clientWidth*.85));
  if(drag.axis==='y'&&target.detail){
    const v=viewport();
    const span=Math.max(1,(canvas.clientHeight||stage.clientHeight)*v.scale*v.limit);
    to('pan',clamp(drag.pan+dy/span));
  }
};
function stop(){drag=null;stage.classList.remove('dragging');}
stage.onlostpointercapture=stop;
stage.onpointercancel=stop;
reduced.onchange=()=>{if(reduced.matches){tweens.clear();Object.assign(state,target);schedule();}};
new ResizeObserver(schedule).observe(stage);
function fallback(){
  failed=true;draw=null;still.hidden=false;canvas.hidden=true;
  find('.view-tools').hidden=true;find('#angle').hidden=true;
  instructions();schedule();
}
async function init(){
  try{draw=await renderer(canvas);}catch(error){console.warn('Vista fixa do IFC',error);}
  if(!draw)return fallback();
  failed=false;canvas.hidden=false;still.hidden=true;
  find('.view-tools').hidden=false;find('#angle').hidden=false;
  instructions();schedule();
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
canvas.addEventListener('webglcontextrestored',init);
select();
const observer=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting&&!loaded){loaded=true;observer.disconnect();init();}
},{rootMargin:'850px'});
observer.observe(stage);
})();
