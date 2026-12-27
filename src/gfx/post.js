import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// [bloom strength, bloom threshold, exposure, reflection strength]
const LOOK = {
  meadows: [0.22, 1.15, 1, 0.22], candy: [0.3, 1.12, 0.98, 0.22], storm: [0.65, 0.9, 1.05, 0.18],
  sunset: [0.45, 1.05, 1, 0.22], frost: [0.14, 1.4, 0.8, 0.25], space: [0.48, 1.05, 0.95, 0.22],
};

export function createPost(renderer, scene, camera) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.45, 1.1);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let high = true;
  return {
    get high() { return high; },
    setSize(w, h) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
    },
    setWorld(id) {
      const [strength, threshold, exposure, reflections] = LOOK[id];
      Object.assign(bloom, { strength, threshold });
      renderer.toneMappingExposure = exposure;
      scene.environmentIntensity = reflections;
    },
    toggle() { return (high = !high); },
    render() {
      renderer.info.autoReset = false;
      renderer.info.reset();
      if (high) composer.render(); else renderer.render(scene, camera);
    },
  };
}
