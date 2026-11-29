// LE FILTRE « JEU D'HORREUR » (un seul passage sur toute l'image, pour rester fluide sur téléphone)
// grain de vieux film, bords très sombres, couleurs ternies, léger dédoublement des couleurs sur les bords,
// petits clignotements de lumière, et l'image qui tremble et se dédouble quand on est touché.
// force : 0 = aucun effet (accueil), 1 = l'arène ; danger : peu de vie ; touche : on vient d'être touché.
import * as THREE from 'three';

export function creerHorreur(renderer, msaa) {
  const cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: msaa ? 4 : 0 });
  const mat = new THREE.ShaderMaterial({
    uniforms: { tImage: { value: cible.texture }, uTemps: { value: 0 }, uForce: { value: 0 }, uDanger: { value: 0 }, uTouche: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tImage; uniform float uTemps, uForce, uDanger, uTouche; uniform vec2 uRes; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        // quand on est touché : l'image saute un peu
        uv += (vec2(h(vec2(uTemps, 1.3)), h(vec2(2.7, uTemps))) - 0.5) * 0.014 * uTouche;
        vec2 d = uv - 0.5; float r = length(d * vec2(uRes.x / uRes.y, 1.0));
        // dédoublement des couleurs, plus fort sur les bords
        float ab = (0.001 + 0.007 * r * r) * uForce + 0.01 * uTouche;
        vec3 c = vec3(texture2D(tImage, uv + d * ab).r, texture2D(tImage, uv).g, texture2D(tImage, uv - d * ab).b);
        // des couleurs ternies, un peu verdâtres, et des noirs plus profonds
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(c, vec3(l), 0.3 * uForce + 0.45 * uDanger);
        c *= mix(vec3(1.0), vec3(0.9, 1.0, 0.93), uForce);
        c = pow(max(c, 0.0), vec3(1.0 + 0.18 * uForce));
        // quand on a peu de vie : une teinte rouge
        c = mix(c, c * vec3(1.35, 0.6, 0.55), 0.5 * uDanger);
        // les bords très sombres
        c *= mix(1.0, smoothstep(1.05, 0.2, r), 0.8 * uForce);
        // la lumière qui clignote un peu, comme une vieille pellicule
        c *= 1.0 - 0.035 * uForce * h(vec2(floor(uTemps * 14.0), 5.1));
        // le grain
        float g = h(vUv * uRes + fract(uTemps * 7.3) * 91.7) - 0.5;
        c *= 1.0 + g * 0.3 * uForce; c += g * 0.006 * uForce;
        gl_FragColor = vec4(max(c, 0.0), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const sceneFiltre = new THREE.Scene(); sceneFiltre.add(quad);
  const camFiltre = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const H = { force: 0, touche: 0, danger: 0 };
  H.redim = () => { const v = renderer.getDrawingBufferSize(new THREE.Vector2()); cible.setSize(v.x, v.y); mat.uniforms.uRes.value.copy(v); };
  // dessine la scène avec (ou sans) le filtre
  H.rendre = (scene, camera, temps) => {
    if (H.force < 0.01 && H.touche < 0.01) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    const u = mat.uniforms; u.uTemps.value = temps % 1000; u.uForce.value = H.force; u.uDanger.value = H.danger; u.uTouche.value = H.touche;
    renderer.setRenderTarget(cible); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(sceneFiltre, camFiltre);
  };
  return H;
}
