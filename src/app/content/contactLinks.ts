// Owner-confirmed public TinyPods showroom and social profiles (17 Dec 2026).
export const showroom = {
  address: "Str. Bisericii nr. 5, 927180 Movilița, Romania",
  latitude: "44.631786",
  longitude: "26.4767031",
  mapsPin: "https://maps.app.goo.gl/kwqrDQ7TvqHTYuh38",
  facebook: "https://www.facebook.com/profile.php?id=61579009795373",
  instagram: "https://www.instagram.com/tinypodsoffice/",
} as const;
const coordinates = showroom.latitude + "," + showroom.longitude;
export const contactLinks = {
  maps: showroom.mapsPin,
  directions: "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(coordinates),
  waze: "https://www.waze.com/ul?ll=" + encodeURIComponent(coordinates) + "&navigate=yes",
  embed: "https://maps.google.com/maps?q=" + encodeURIComponent(coordinates) + "&z=17&output=embed",
  whatsapp: "https://wa.me/40752109002",
  facebook: showroom.facebook,
  instagram: showroom.instagram,
} as const;

