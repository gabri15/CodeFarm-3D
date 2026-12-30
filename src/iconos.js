/* Iconos propios sobre una retícula de 24: caras planas, como los modelos.
   Interfaz: un solo color (currentColor) y una cara más clara. Cosechas: los colores de cada cultivo. */
(function (root) {
  const cara = (puntos, luz) => `<polygon points="${puntos}"${luz ? ` opacity="${luz}"` : ''}/>`;
  const color = (puntos, hex) => `<polygon points="${puntos}" fill="${hex}"/>`;
  const interfaz = {
    ejecutar: cara('6,3 21,12 6,12') + cara('6,12 21,12 6,21', .68),
    paso: cara('4,4 15,12 4,12') + cara('4,12 15,12 4,20', .68) + cara('17,4 20.5,4 20.5,20 17,20'),
    pausa: cara('5,4 10,4 10,20 5,20') + cara('14,4 19,4 19,20 14,20', .8),
    reiniciar: '<path d="M19.4 13.2A7.6 7.6 0 1 1 16.9 6.3" fill="none" stroke="currentColor" stroke-width="2.8"/>' + cara('14.2,1.6 21.4,5.2 15,10'),
    campana: cara('2,6 8.6,3.4 8.6,18 2,20.6') + cara('8.6,3.4 15.4,6 15.4,20.6 8.6,18', .6) + cara('15.4,6 22,3.4 22,18 15.4,20.6'),
    arbol: '<path d="M12 8v5M12 13H5.5v3M12 13h6.5v3" fill="none" stroke="currentColor" stroke-width="2" opacity=".7"/>' + cara('12,1.5 15.6,5 12,8.5 8.4,5') + cara('5.5,15 9,18.5 5.5,22 2,18.5') + cara('18.5,15 22,18.5 18.5,22 15,18.5'),
    menu: cara('3,4.5 21,4.5 21,7.7 3,7.7') + cara('3,10.4 21,10.4 21,13.6 3,13.6', .8) + cara('3,16.3 21,16.3 21,19.5 3,19.5', .6),
    tienda: cara('2.5,9 21.5,9 19,20.5 5,20.5') + cara('2.5,9 7,9 8.4,20.5 5,20.5', .55).replace('/>', ' fill="#0F1B16"/>') + '<path d="M7.4 9l3-6M16.6 9l-3-6" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    logros: cara('6.5,3 17.5,3 16.2,12.4 12,15.2 7.8,12.4') + cara('6.2,4.8 2,4.8 3.4,10.4 7.2,11', .6) + cara('17.8,4.8 22,4.8 20.6,10.4 16.8,11', .6) + cara('10.6,14.4 13.4,14.4 13.4,18 10.6,18', .8) + cara('7,18 17,18 18,21 6,21'),
    podio: cara('9,7 15,7 15,21 9,21') + cara('2.5,12 8.4,12 8.4,21 2.5,21', .66) + cara('15.6,14.5 21.5,14.5 21.5,21 15.6,21', .5) + cara('12,1.4 14.4,3.8 12,6.2 9.6,3.8'),
    guia: cara('12,5.4 21.5,3.6 21.5,18.4 12,20.4') + cara('12,5.4 2.5,3.6 2.5,18.4 12,20.4', .66),
    sonido: cara('2.5,9 7,9 12.5,4 12.5,20 7,15 2.5,15') + '<path d="M15.8 8.6a5 5 0 0 1 0 6.8M18.6 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2.2" opacity=".7"/>',
    estrella: cara('12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6') + '<polygon points="12,2 14.9,8.6 22,9.3 12,12.6" fill="#fff" opacity=".28"/>',
    candado: '<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".75"/>' + cara('4.5,10.5 19.5,10.5 19.5,21 4.5,21'),
    pista: cara('12,2 18.6,5.4 18.6,11 15.2,15 8.8,15 5.4,11 5.4,5.4') + cara('9,16.4 15,16.4 15,18.4 9,18.4', .75) + cara('10,19.6 14,19.6 13,22 11,22', .55),
    explicar: cara('2.5,3.5 21.5,3.5 21.5,16.5 12,16.5 7,21.5 7,16.5 2.5,16.5') + '<path d="M6.8 8.2h10.4M6.8 12h6.6" stroke="#182A14" stroke-width="2" fill="none"/>',
    cerrar: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13" stroke="currentColor" stroke-width="3" fill="none"/>',
    hecho: '<path d="M4 12.6l5.4 5.4L20.4 6.4" stroke="currentColor" stroke-width="3.2" fill="none"/>',
    aviso: cara('12,2.5 22.5,21 1.5,21') + '<path d="M12 9v5.4M12 16.4v2.4" stroke="#182A14" stroke-width="2.6"/>',
    laboratorio: cara('8.5,2 15.5,2 15.5,4.4 8.5,4.4') + cara('9.6,5 14.4,5 14.4,9.4 21,21.5 3,21.5 9.6,9.4', .5) + cara('7,14.4 17,14.4 21,21.5 3,21.5'),
    diario: cara('3,5 21,5 21,10 3,10') + cara('3,11 21,11 21,21 3,21', .66) + cara('7,2.4 9.4,2.4 9.4,7 7,7') + cara('14.6,2.4 17,2.4 17,7 14.6,7'),
    cuenta: cara('12,2.5 16,5 16,9.6 12,12 8,9.6 8,5') + cara('4,21.5 6,15.4 12,13.4 18,15.4 20,21.5', .72),
    acercar: '<path d="M12 4.5v15M4.5 12h15" stroke="currentColor" stroke-width="3" fill="none"/>',
    alejar: '<path d="M4.5 12h15" stroke="currentColor" stroke-width="3" fill="none"/>',
    centrar: '<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" stroke="currentColor" stroke-width="2.6" fill="none"/>' + cara('12,8 16,12 12,16 8,12'),
    girar: '<path d="M6 10.6C3.6 11.6 2.2 13 2.2 14.5 2.2 17.5 6.6 20 12 20s9.8-2.5 9.8-5.5c0-1.5-1.4-2.9-3.8-3.9" fill="none" stroke="currentColor" stroke-width="2.4"/>' + cara('12,2 17,4.6 12,7.2 7,4.6') + cara('7,4.6 12,7.2 12,14 7,11.4', .55) + cara('17,4.6 17,11.4 12,14 12,7.2', .8)
  };
  const cosechas = {
    hierba: color('11,22 13,22 14.6,6 12.6,9', '#6E9F4B') + color('10,22 12,22 7,8 5.6,10', '#93BE5E') + color('12,22 14,22 20,11 17.8,11', '#4F8040') + color('14.6,1.6 16.4,4.6 14.6,8.4 12.8,4.8', '#EADFA2') + color('5.4,4.6 7.2,7 6.4,10.6 4.4,8', '#EADFA2'),
    arbusto: color('2.6,16 6,9.4 12,6.6 18,9.4 21.4,16 18,20.6 6,20.6', '#6E9F4B') + color('12,6.6 18,9.4 21.4,16 12,14', '#93BE5E') + color('6,20.6 18,20.6 12,14', '#4F8040') + color('8,12 9.6,13.4 8,15 6.4,13.4', '#D9596B') + color('15.6,15.4 17.2,17 15.6,18.6 14,17', '#D9596B') + color('13.4,9 14.8,10.4 13.4,11.8 12,10.4', '#D9596B'),
    zanahoria: color('8.4,9.4 15.6,9.4 12,22.4', '#EC8A3E') + color('8.4,9.4 12,9.4 12,22.4', '#F2A25C') + color('12,9 9.6,2.6 7.4,3.4', '#6E9F4B') + color('12,9 12.8,1.4 10.6,1.6', '#93BE5E') + color('12,9 16.8,3.4 14.6,2.6', '#4F8040'),
    maiz: color('12,2 15.4,6.6 15.4,14.6 12,19.6 8.6,14.6 8.6,6.6', '#F2C14E') + color('12,2 15.4,6.6 15.4,14.6 12,19.6', '#DDA639') + color('11,22 5,17 6,9.4 9.4,15.4 12,22', '#6E9F4B') + color('13,22 19,17 18,9.4 14.6,15.4 12,22', '#4F8040'),
    lechuga: color('12,3.4 18.4,5.6 21.6,12 18.4,18.6 12,21 5.6,18.6 2.4,12 5.6,5.6', '#6E9F4B') + color('12,6.6 16.6,8.4 18.4,12.4 16,17 12,18.4 8,17 5.6,12.4 7.4,8.4', '#93BE5E') + color('12,9.6 14.6,12.4 12,15.6 9.4,12.4', '#C9E08F'),
    arbol: color('10.4,17 13.6,17 13.6,22.4 10.4,22.4', '#7A5636') + color('12,9 20,18 4,18', '#4F8040') + color('12,5 18,13.4 6,13.4', '#5F9145') + color('12,1.4 16,9 8,9', '#6E9F4B'),
    calabaza: color('3,13 6.4,7.6 12,6.4 17.6,7.6 21,13 17.6,19.6 12,21 6.4,19.6', '#E07F2F') + color('9,7 12,6.4 15,7 16,13.4 15,20.2 12,21 9,20.2 8,13.4', '#F09A4A') + color('10.8,6.6 11.4,2.4 14.4,2.8 13.4,6.6', '#66703A'),
    girasol: [0, 45, 90, 135, 180, 225, 270, 315].map((g, i) => `<polygon points="12,1.6 14.6,6.4 12,9 9.4,6.4" fill="${i % 2 ? '#E5A93A' : '#F2C14E'}" transform="rotate(${g} 12 12)"/>`).join('') + color('12,7.4 15.3,8.7 16.6,12 15.3,15.3 12,16.6 8.7,15.3 7.4,12 8.7,8.7', '#6B4A2F'),
    cactus: color('9,4 12,2 15,4 15,22 9,22', '#4E9468') + color('12,2 15,4 15,22 12,22', '#69AD7E') + color('4,8.4 6.8,8.4 6.8,12.6 9,12.6 9,15.6 4,15.6', '#4E9468') + color('20,6.4 17.2,6.4 17.2,10.8 15,10.8 15,13.8 20,13.8', '#69AD7E'),
    tesoro: color('2.6,11 21.4,11 21.4,20.6 2.6,20.6', '#A8682F') + color('4.4,5 19.6,5 21.4,11 2.6,11', '#C98545') + color('9.6,9 14.4,9 14.4,15.2 9.6,15.2', '#F4C552')
  };
  cosechas.podrida = color('4,13 7,9 12,10 17,8 20,13 18,19 6,19', '#6A5344') + color('4,13 7,9 9,14 8,19 6,19', '#4B3B33') + color('12,10 14,13 11,15 13,19 10,19 9,14', '#33271F') + color('15,13 18,12 17,16', '#93A08C') + color('11,9 10,5 13,6 13,10', '#4B3B33');
  interfaz.plano = cara('3,3 11,3 11,11 3,11') + cara('13,3 21,3 21,11 13,11', .55) + cara('3,13 11,13 11,21 3,21', .55) + cara('13,13 21,13 21,21 13,21');
  const dibujar = (dentro, clase) => `<svg viewBox="0 0 24 24" class="icono ${clase}" fill="currentColor" aria-hidden="true">${dentro}</svg>`;
  root.Iconos = {
    interfaz: Object.fromEntries(Object.entries(interfaz).map(([k, v]) => [k, dibujar(v, 'i-' + k)])),
    cosechas: Object.fromEntries(Object.entries(cosechas).map(([k, v]) => [k, dibujar(v, 'c-' + k)]))
  };
  // En la página: <i data-icono="ejecutar"></i>
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
    for (const n of document.querySelectorAll('[data-icono]')) n.innerHTML = root.Iconos.interfaz[n.dataset.icono] || root.Iconos.cosechas[n.dataset.icono] || '';
  });
  if (typeof module !== 'undefined') module.exports = root.Iconos;
})(typeof window !== 'undefined' ? window : globalThis);
