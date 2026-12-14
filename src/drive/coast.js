import * as T from "three";
import { mesh, random, texture, bend, haze } from "./scenery";

function horizon() {
  const rand = random(81);
  // The last few blocks across the bay are baked into a wraparound skyline.
  // Leave the alpha clear above the roofline for the live cloud field.
  return texture(4096, 512, (g, w, h) => {
    for (let layer = 0; layer < 3; layer++) {
      for (let x = -12; x < w;) {
        const width = 22 + rand() * 76;
        const y =
          h * (0.19 + 0.41 * rand() + 0.13 * layer) +
          73 * Math.exp(-(((x - 2020) / 90) ** 2));
        const face = rand() > 0.45 ? 0.21 : 0.68;
        const hue =
          layer === 0 ? "#bc86ab" : layer === 1 ? "#a47299" : "#725986";
        g.fillStyle = hue;
        g.fillRect(x, y, width, h);
        g.fillRect(x + width * 0.21, y - 7, width * 0.43, 9);
        if (rand() > 0.69) {
          g.fillRect(x + width * 0.54, y - 32, 1.7, 28);
          g.fillStyle = "#ffcac8";
          g.fillRect(x + width * 0.54, y - 33, 2, 3);
        }
        g.fillStyle = "#ffc3a24d";
        g.fillRect(x, y, width * face, h);
        g.fillStyle = "#fff49a88";
        g.fillRect(x, y, width, 1.5);
        for (let j = y + 4; j < h; j += 6) {
          g.fillStyle = "#24165e37";
          g.fillRect(x, j, width, 1.4);
          g.fillStyle = "#ffdfb4bd";
          for (let k = x + 3; k < x + width - 4; k += 5)
            if (rand() < 0.17) g.fillRect(k, j + 1, 3, 3);
        }
        x += width + rand() * 21;
      }
    }
  });
}

export function sky(scene, uniforms) {
  const m = mesh(scene, new T.PlaneGeometry(2, 2), {
    uniforms: { ...uniforms, skyline: { value: horizon() } },
    depthWrite: false,
    depthTest: true,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:
      haze +
      `
      varying vec3 ray;uniform sampler2D noiseMap,skyline;uniform vec4 frame;uniform float clock;
      void main() {
        vec3 dir=normalize(ray);
        float yaw=atan(dir.x,-dir.z)+frame.w*.56;
        float y=max(.0,dir.y);
        vec2 sun=vec2(.064,.211);
        vec2 uv=vec2(yaw,y);
        float radius=length((uv-sun)*vec2(.82,1.));
        float light=exp(-radius*5.);
        vec3 c=mix(vec3(1.,.68,.45),vec3(1.,.57,.69),smoothstep(.0,.32,y));
        c=mix(c,vec3(.43,.35,.84),smoothstep(.16,.59,y));
        c=mix(c,vec3(.13,.23,.63),smoothstep(.53,1.,y));
        vec2 q=uv*vec2(1.32,2.42)+vec2(.001*clock,.39);
        float n=texture2D(noiseMap,q*.69).g;
        n+=texture2D(noiseMap,q*1.5).g*.24+texture2D(noiseMap,q*4.).g*.08;
        float cloud=smoothstep(.48,.855,n)*smoothstep(.085,.32,y);
        c=mix(c,vec3(.30,.18,.61)+vec3(.39,.105,.02)*light,cloud);
        c+=vec3(.28,.246,.19)*exp(-abs(n-.568)*21.)*.44;
        c+=vec3(.54,.45,.187)*light+vec3(.12,.22,.16)*exp(-radius*18.);
        c+=vec3(.7,.57,.4)*(1.-smoothstep(.028,.031,radius));
        vec4 city=texture2D(skyline,vec2(.5+yaw*.46,clamp(dir.y*3.6+.1,.004,.996)));
        vec3 farColor=mix(city.rgb,vec3(1.04,.634,.535),.31+.45*exp(-y*6.));
        farColor+=light*vec3(.33,.26,.17);
        c=mix(c,farColor,city.a);
        gl_FragColor=vec4(linearLight(c),1.);
      }`,
  });
  // Draw the sky last, behind opaque objects. Early depth testing skips
  // most of the cloud shader on phones, particularly in the cockpit.
  m.renderOrder = 900;
}

// Centres of elevated rail crossings and cantilevered road signs, in metres.
export const tracks = [100, 587, 1686, 2130];
export const signs = [351, 763, 1320, 1886];
export function road(scene, uniforms) {
  const plane = new T.PlaneGeometry(580, 900);
  plane.rotateX(-Math.PI / 2);
  plane.translate(0, -0.01, -40);
  const asphalt = mesh(scene, plane, {
    uniforms,
    vertexShader: `
      varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:
      bend +
      haze +
      `
      varying vec3 p; uniform sampler2D noiseMap;
      uniform float travel,clock;
      float line(float x,float w){
        float a=min(fwidth(x)*.56,.13)+.001;
        return 1.-smoothstep(w-a,w+a,abs(x));
      }
      float interval(float z,vec4 stations){
        vec4 q=abs(stations-z);
        return min(min(q.x,q.y),min(q.z,q.w));
      }
      void main(){
        float x=p.x-sweep(p.z),z=travel-p.z;
        float station=mod(z,2304.);
        float d=abs(p.z);
        vec2 uv=vec2(x,z);
        // Biscayne: a band of rippled water beyond the seaward barrier.
        if(x>11. && station>772. && station<1528.) {
          vec2 waves=uv*vec2(.043,.26);
          float w=texture2D(noiseMap,waves+clock*.018).g;
          float streak=texture2D(noiseMap,uv*vec2(.02,.58)-clock*.011).b;
          vec3 bay=mix(vec3(.125,.28,.47),vec3(.37,.67,.79),w);
          bay+=vec3(.72,.28,.18)*smoothstep(.42,.82,w)*smoothstep(.48,.76,streak);
          gl_FragColor=vec4(linearLight(mist(bay,p)),1.);return;
        }
        float a=abs(x), lane=mod(x+1.85,3.7)-1.85;
        float lines=x< -10.?x+14.:x;
        float mark=mod(lines+1.85,3.7)-1.85;
        float dash=1.-smoothstep(1.62,1.68,abs(mod(z,10.)-5.));
        float grain=texture2D(noiseMap,uv*vec2(.39,.21)).r-.5;
        vec3 cloud=texture2D(noiseMap,uv*vec2(.043,.006)).rgb;
        float fine=texture2D(noiseMap,uv*vec2(.157,.059)).g;
        float smear=texture2D(noiseMap,uv*vec2(.33,.008)).g;
        float streak=texture2D(noiseMap,uv*vec2(.247,.0014)).g;
        vec3 color=mix(vec3(.196,.205,.324),vec3(.342,.337,.502),smoothstep(1.,90.,d));
        color+=.137*grain+.072*(cloud.g-.5)+.044*(fine-.5)+.036*(streak-.5);
        // Polished wheel tracks, rough patches, tar seams and paint wear.
        float track=abs(abs(mark+.035*sin(z*.13))-.78);
        color-=.044*exp(-track*track*8.)*(.4+smear);
        color-=.054*line(mark+1.35+.015*smear,.009);
        color-=.038*line(mod(z+.05*x,41.)-13.,.019);
        float flare=pow(max(0.,1.-abs(x*.123-.03)),2.);
        color+=vec3(.27,.135,.105)*flare*smoothstep(7.,107.,d)*(.44+streak);
        float edges=exp(-abs(a-9.7)*.48);
        float strip=.22+.78*pow(.5+.5*cos(.261799*(z-2.)),3.);
        color+=vec3(.16,.083,.077)*edges*strip*(.33+smear);
        color+=mix(vec3(.084,.03,.075),vec3(.081,.046,.065),step(0.,x))*smoothstep(2.,9.,a)*cloud.g;
        color-=vec3(.054,.049,.071)*exp(-abs(a-9.88)*2.);
        color+=vec3(.39,.245,.094)*edges*pow(.5+.5*cos(.261799*z),24.)*(.3+.8*smear);
        // Alternating sunlight, palm shadows and viaduct shade.
        float bands=smoothstep(-.94,-.42,sin(z*.153+x*.19)+.4*cos(z*.32));
        color*=.84+.16*bands;
        // Smudged reflections from the glazing, with a narrow cool edge
        // under the white lane markers.
        float spill=pow(.5+.5*cos(z*.21+cloud.y),7.);
        color+=mix(vec3(.039,.067,.157),vec3(.16,.076,.028),smoothstep(.32,.67,fine))
          *smoothstep(4.,10.,a)*(.36+.64*streak)*(.16+1.44*spill);
        color+=vec3(.034,.05,.094)*line(abs(mark)-1.85,.245)*dash;
        float poleShadow=mod(z+x*.57,29.)-12.;
        color*=1.-.12*exp(-abs(poleShadow)*1.75)*smoothstep(3.,8.,a);
        float cross=interval(station,vec4(${tracks.join(".0,")}.0));
        float sign=interval(station,vec4(${signs.join(".0,")}.0));
        float shade=1.-.48*(1.-smoothstep(1.7,4.8,cross))-.23*(1.-smoothstep(.12,1.42,sign));
        float stripes=line(abs(mark)-1.85,.078)*dash*(1.-step(8.,a)+step(10.1,-x));
        float wear=.83+grain*.17+fine*.16;
        float edge=line(a-9.34,.089);
        color=mix(color,vec3(.97,.947,1.),stripes*wear);
        color=mix(color,x<0.?vec3(1.15,.79,.035):vec3(.94,.92,1.),edge*wear);
        float stud=line(mod(z,10.)-7.13,.071);
        color+=vec3(1.,.87,.68)*line(abs(mark)-1.85,.053)*stud*step(a,8.);
        color+=vec3(1.2,.68,.21)*line(a-9.57,.053)*step(.966,fract(z*.32));
        color*=shade;
        color+=vec3(.02,.085,.098)*edges*(1.-smoothstep(1.,6.,cross));
        gl_FragColor=vec4(linearLight(mist(color,p)),1.);
      }`,
  });
  asphalt.renderOrder = 800;
}
