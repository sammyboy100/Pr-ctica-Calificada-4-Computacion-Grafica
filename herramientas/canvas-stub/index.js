// Sustituto mínimo de "canvas": el compilador de MindAR solo usa drawImage + getImageData.
// Evita compilar la librería nativa (que en Windows suele fallar).
exports.createCanvas = () => {
  let img;
  return { getContext: () => ({ drawImage: (i) => { img = i; }, getImageData: () => ({ data: img.rgba }) }) };
};
