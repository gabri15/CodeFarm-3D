/* Convierte los modelos de modelos/*.json en mallas facetadas con el color por cara. */
(function (root) {
  const cache = {}, rgb = h => cache[h] ||= [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  root.CargarModelo = {
    // Una sola receta de luz para el juego y para el visor: sol cálido con sombra nítida y rebote verde del suelo.
    luz(scene, cielo, sol, sombra) {
      const C = root.BABYLON.Color3.FromHexString;
      Object.assign(cielo, { intensity: .62, diffuse: C('#DDEBF5'), groundColor: C('#6F7F56') });
      Object.assign(sol, { intensity: .95, diffuse: C('#FFEFCF'), direction: new root.BABYLON.Vector3(.62, -1, .42), position: new root.BABYLON.Vector3(-6, 16, -4) });
      sombra.useBlurExponentialShadowMap = false;
      sombra.usePercentageCloserFiltering = true;
      sombra.filteringQuality = root.BABYLON.ShadowGenerator.QUALITY_MEDIUM;
      sol.autoCalcShadowZBounds = true; // con el alcance de la cámara (10 km) la sombra se perdía
      sombra.bias = .0025; sombra.normalBias = .01; sombra.setDarkness(.26);
      Object.assign(scene.imageProcessingConfiguration, { contrast: 1.12, exposure: 1.02 });
    },
    material(scene) {
      const B = root.BABYLON, m = new B.StandardMaterial('modelos', scene);
      m.specularColor = B.Color3.Black(); m.backFaceCulling = false; m.twoSidedLighting = true;
      return m;
    },
    rgb,
    // tinte: fn(nombreDeColor) -> [r, g, b], o null para dejar fuera esa cara (así se separa la pintura de NEO).
    malla(nombre, d, paleta, scene, material, tinte = null) {
      if (!d) throw Error('Falta el modelo ' + nombre);
      const B = root.BABYLON, pos = [], col = [], nor = [], ind = [], { v, t, c, o } = d;
      for (let i = 0; i < t.length; i += 4) {
        const nombreColor = c[t[i + 3]], base = tinte ? tinte(nombreColor) : rgb(paleta[nombreColor]);
        if (!base) continue;
        const p = [0, 1, 2].map(k => [0, 1, 2].map(j => v[t[i + k] * 3 + j] / 1000)), [a, b, e] = p, n0 = ind.length;
        const u = a.map((x, k) => x - b[k]), w = e.map((x, k) => x - b[k]);
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
        const luz = .42 + .58 * (o ? o[i / 4] / 99 : 1), q = base.map(x => x * luz);
        for (let k = 0; k < 3; k++) { pos.push(...p[k]); nor.push(...n); col.push(...q, 1); ind.push(n0 + k); }
      }
      const m = new B.Mesh(nombre, scene), x = new B.VertexData();
      Object.assign(x, { positions: pos, normals: nor, colors: col, indices: ind }); x.applyToMesh(m);
      m.material = material;
      return m;
    }
  };
})(window);
