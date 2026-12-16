const by = {
  porsche: [
    "Porsche GT3 RS",
    "Black Snow",
    "porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d",
  ],
  centenario: [
    "Lamborghini Centenario LP-770 Interior SDC",
    "SDC PERFORMANCE™️",
    "lamborghini-centenario-lp-770-interior-sdc-d679af35b5694301a185c7454a700c73",
  ],
  laferrari: [
    "2014 Ferrari LaFerrari",
    "Ddiaz Design",
    "2014-ferrari-laferrari-8b46fa49718647de846387ef4c1e95b3",
  ],
  supra: [
    "Toyota Supra mk4",
    "Black Snow",
    "toyota-supra-mk4-8bebdee25b774067929bb33e648533ac",
  ],
};
export function credit(vehicle) {
  const [model, artist, path] = by[vehicle];
  return `Adapted 3D model “${model}” by ${artist}. Geometry, animation and materials modified. https://sketchfab.com/3d-models/${path} · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/`;
}

export function tourCredit() {
  const artists = Object.values(by).map(
    ([name, artist, path]) =>
      `“${name}” by ${artist}\nhttps://sketchfab.com/3d-models/${path}`,
  );
  return [
    "Adapted 3D models · Geometry, materials and animation modified.",
    ...artists,
    "CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/",
  ].join("\n\n");
}
