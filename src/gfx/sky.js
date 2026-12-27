import * as THREE from 'three';

/** Painted sky: gradient, sun halo, drifting high cloud, and optional aurora or nebula. */
export function skyDome(o, sunDir) {
  const uniforms = {
    sunDir: { value: sunDir }, top: { value: new THREE.Color(o.top) }, low: { value: new THREE.Color(o.horizon) },
    sunColor: { value: new THREE.Color(o.sun) }, wisp: { value: new THREE.Color(o.wisp ?? 0xffffff) },
    amount: { value: o.wisps ?? 0.6 }, aurora: { value: o.aurora ?? 0 }, nebula: { value: o.nebula ?? 0 },
    sunSize: { value: o.sunSize ?? 900 }, time: { value: 0 },
  };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 sunDir,top,low,sunColor,wisp;uniform float amount,aurora,nebula,sunSize,time;varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
      void main(){vec3 v=normalize(d);
        vec3 c=mix(low,top,pow(max(v.y,0.),.55));
        float s=max(dot(v,sunDir),0.);
        c+=sunColor*(pow(s,sunSize)*3.+pow(s,60.)*.35+pow(s,6.)*.14);
        vec2 p=v.xz/(abs(v.y)+.22);
        float w=smoothstep(.48,.82,fbm(p*1.7+vec2(time*.008,0.)));
        c=mix(c,wisp,w*amount*smoothstep(0.,.18,v.y));
        float band=fbm(vec2(atan(v.z,v.x)*5.,time*.05));
        c+=aurora*mix(vec3(.1,.9,.6),vec3(.4,.4,1.),band)*exp(-pow((v.y-.32-band*.18)*9.,2.))*(.35+.65*fbm(vec2(atan(v.z,v.x)*22.,v.y*3.)));
        float cloud=fbm(v.xz*2.6+v.y*3.),other=fbm(v.zy*3.1+9.);
        c+=nebula*(vec3(.55,.08,.6)*pow(cloud,3.)*1.6+vec3(.05,.25,.7)*pow(other,3.)*1.4);
        c=mix(c,low,exp(-abs(v.y)*11.)*.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.onBeforeRender = () => { uniforms.time.value = performance.now() / 1000; };
  mesh.userData.dynamic = true;
  return mesh;
}
