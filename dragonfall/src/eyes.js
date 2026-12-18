import * as T from "three";
import { group, mesh, surface, clamp } from "./forge";

// Keep the globe perfectly still during blinks. Two curved, ridged lids
// have different travel and meet along a line below the optical axis.
function cap(u, f) {
  const k = u * 2 - 1,
    h = Math.max(0, 1 - k * k) ** 0.8;
  return [
    0.069 + 0.061 * h - 0.023 * f * f * h,
    (0.071 * f + 0.007) * h,
    k * 0.181,
  ];
}
export function reptileEye(eye, type, side, hide) {
  const anchor = group(eye, 0.011, 0, -0.006);
  const tone = [0xff921c, 0x67d9ff, 0xffc041][type];
  const iris = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      tint: { value: new T.Color(tone) },
      focus: { value: 0 },
      aim: { value: new T.Vector2() },
      heat: { value: 0 },
      veil: { value: 0 },
    },
    vertexShader: `
    varying vec2 st;
    varying vec3 eyeVector;
    varying vec3 curvature;
    void main(){
      st=uv;
      vec4 point=modelViewMatrix*vec4(position,1.);
      eyeVector=-point.xyz;
      curvature=normalMatrix*vec3(1.,(uv.y-.5)*1.32,(uv.x-.5)*1.83);
      gl_Position=projectionMatrix*point;
    }
  `,
    fragmentShader: `
   varying vec2 st;
   varying vec3 eyeVector;
   varying vec3 curvature;
   uniform vec2 aim;
   uniform vec3 tint;
   uniform float focus,heat,veil;
   float hash(float v){return fract(sin(v*125.31)*7891.3);}
   float noise(float v){float f=fract(v);return mix(hash(floor(v)),hash(floor(v)+1.),f*f*(3.-2.*f));}
   void main(){
    vec3 N=normalize(curvature),V=normalize(eyeVector);
    // The pupil sits beneath a convex cornea. Its displacement grows
    // towards the rim, where we see more of the recessed iris.
    vec2 p=(st-vec2(.438,.5)-aim)*vec2(4.35,1.94);
    p*=.88+.085*dot(p,p);
    p+=.035*(1.-abs(dot(N,V)))*vec2(N.x,-N.y);
    float r=length(p),angle=atan(p.y,p.x);
    float rays=(angle+3.14159265)/6.283185;
    float slit=.126+.115*focus;
    p.x+=.004*sin(p.y*33.)*(1.-smoothstep(.24,.71,abs(p.x)));
    float boundary=abs(p.x+.073*p.y)-slit*(1.-pow(abs(p.y),1.36));
    float pupil=smoothstep(-.009,.013,boundary);
    float ember=exp(-10.*abs(boundary-.086));
    float fibre=noise(113.*rays+sin(8.*r+angle*11.)*.48);
    float thread=noise(293.*rays+1.16*r+sin(6.*r-20.*angle)*.47);
    float rings=.63+.37*sin(29.*r+fibre*5.+sin(angle*9.));
    float radial=(.22+.82*fibre+.41*thread)*(.71+.47*rings);
    float edge=1.-smoothstep(.76,1.22,r+fibre*.108);
    vec3 amber=tint*(radial+.21)*(1.03-r*.43+heat*.39);
    amber+=mix(tint,vec3(1.,.81,.42),.35)*(.51*ember+.26*thread);
    float crypts=noise(rays*60.+sin(9.*r+angle*14.))*.62+.33*noise(rays*123.+8.*r);
    amber*=.62+.22*crypts+.24*rings+.23*thread;
    // Scalloped collarette, broken pigment bands and fine radial lacunae.
    float furrow=noise(87.*rays+sin(r*7.+angle*13.)*.31);
    float rim=.5+.059*sin(17.*angle)+.124*(furrow-.5);
    float band=r-rim;
    float arc=noise(53.*r+1.3*fibre+.47*furrow);
    amber*=.74+.37*arc+.16*fibre;
    amber*=1.-.62*exp(-31.*abs(band))*smoothstep(.19,.71,crypts);
    amber+=vec3(.68,.49,.27)*exp(-41.*abs(band+.038))*(.38+.62*thread);
    amber*=1.-.65*smoothstep(.62,.93,furrow)*smoothstep(.46,.74,r);
    amber*=mix(vec3(1.),vec3(.68,.45,.36),smoothstep(.62,.93,r));
    vec3 col=mix(vec3(.012,.005,.004),amber,edge);
    col+=tint*.13*exp(-38.*abs(r-.938))*crypts;
    col=mix(vec3(.002,.001,.002),col,pupil);
    float shade=.24+.76*pow(max(0.,sin(st.y*3.14159)),.65);
    col*=shade*(1.-.57*smoothstep(.58,.975,st.y));
    col+=vec3(.17,.12,.064)*exp(-82.*abs(r-.83))*(.28+fibre);
    col+=vec3(.14,.078,.026)*exp(-140.*abs(st.y-.079))*sin(st.x*3.14);
    vec3 refl=reflect(-V,N);
    float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
    col+=vec3(.115,.14,.18)*(.04+fresnel)*smoothstep(-.5,.8,refl.y);
    float glint=length((refl.xy-vec2(.34,.41))*vec2(.83,1.5));
    float spark=length(refl.xy-vec2(.57,.32));
    col+=vec3(1.,.97,.84)*(.056*exp(-6.*glint)+1.7*exp(-105.*glint*glint)+1.24*exp(-920.*spark*spark));
    col+=vec3(.28,.46,.60)*.11*smoothstep(.01,.4,refl.y)*(1.-smoothstep(.4,.64,refl.y));
    float horizon=.204+.038*sin(refl.x*14.)+.012*sin(refl.x*29.);
    float sheen=smoothstep(horizon-.022,horizon+.011,refl.y)*(1.-smoothstep(.31,.66,refl.y));
    col+=vec3(.36,.49,.67)*sheen*(.16+fresnel*.22)*(.79+.21*cos(17.*refl.x));
    float wetline=.072+.037*pow(abs(2.*st.x-1.),2.);
    col+=vec3(.65,.75,.88)*exp(-120.*abs(st.y-wetline))*(.26+.74*noise(st.x*25.))*sin(st.x*3.14159);
    // Nictitating membrane leads the heavy lids during blinks.
    float cover=veil*1.24-st.x-.12+.36*(st.y-.5)*(st.y-.5);
    float threadline=exp(-156.*abs(cover));
    col=mix(col,vec3(.33,.46,.53),smoothstep(-.009,.008,cover)*(.47+.19*noise(st.y*37.+cover*12.)));
    col+=threadline*vec3(.31,.49,.57);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,
  });
  mesh(
    anchor,
    surface(56, 24, (u, v) => cap(u, v * 2 - 1)),
    iris,
  );
  const lids = group(anchor),
    parts = [];
  for (const s of [-1, 1]) {
    const lidMat = hide.clone();
    lidMat.side = T.DoubleSide;
    lidMat.color.multiplyScalar(s > 0 ? 0.67 : 0.42);
    const coords = (u, v, closed) => {
      const f = T.MathUtils.lerp(
        1.14 * s,
        closed ? -0.157 - s * 0.048 : 0.94 * s,
        v,
      );
      const p = cap(u, f);
      p[0] += 0.006 + 0.006 * Math.sin(v * 3.14) + 0.0013 * Math.cos(34 * v);
      return p;
    };
    const shell = surface(42, 14, (u, v) => coords(u, v, false));
    const end = surface(42, 14, (u, v) => coords(u, v, true));
    for (const k of ["position", "normal"])
      shell.morphAttributes[k] = [end.attributes[k]];
    const lid = mesh(lids, shell, lidMat);
    parts.push(lid);
  }
  return (t, blink, breath, bank, inhale, gaze, attention) => {
    // Brief saccades with a slow return, mirrored into the two sockets.
    const look = Math.tanh(Math.sin(0.92 * t + 0.26 * Math.sin(t * 1.375)) * 8);
    iris.uniforms.aim.value.set(
      side *
        (0.025 * look -
          0.043 * bank +
          gaze * 0.042 -
          (attention?.x ?? 0) * 0.066) -
        0.012 * breath,
      0.022 * Math.sin(t * 1.72) + (attention?.y ?? 0) * 0.15,
    );
    iris.uniforms.focus.value =
      0.46 + 0.26 * inhale - 0.48 * breath + 0.16 * look;
    iris.uniforms.heat.value = breath;
    iris.uniforms.veil.value = T.MathUtils.smoothstep(blink, 0.04, 0.68);
    for (const lid of parts)
      lid.morphTargetInfluences[0] = clamp(
        blink + 0.105 * breath + 0.018 * (1 + inhale),
        0,
        1,
      );
  };
}
