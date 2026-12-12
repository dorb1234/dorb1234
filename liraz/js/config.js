/* Liraz Boutique Gifts: everything Liraz may want to change, in one place.
   An empty value ("") hides its button automatically. */
window.LIRAZ = {
  instagram: "liraz_boutique_gifts",
  tiktok: "liraz_boutique_gifts",
  // WhatsApp in international format without "+" or dashes, e.g. "9725XXXXXXXX".
  whatsapp: "",

  /* Bouquets in the gallery. Add a photo: put it in assets/bouquets/ and set img.
     Until then a drawn bouquet in these colors is shown, labelled as an illustration. */
  bouquets: [
    { title: "זר ורדים אדומים", img: "", colors: ["#a3213f", "#8c1733", "#b92f50"], wrap: "#f3e9df", ribbon: "#7d1f3a" },
    { title: "זר ורוד עדין", img: "", colors: ["#f0a3b8", "#e58aa3", "#f6c3cf"], wrap: "#fdf6f2", ribbon: "#d9708f" },
    { title: "זר שמנת ופודרה", img: "", colors: ["#f6e6da", "#efcfc0", "#fbf2ea"], wrap: "#e9dccd", ribbon: "#b8915a" },
    { title: "זר צבעוני", img: "", colors: ["#e86f8f", "#f2b84b", "#c9a0dc", "#f4a3b4"], wrap: "#fffaf3", ribbon: "#c9577a" },
    { title: "זר בורדו ושמנת", img: "", colors: ["#7d1f3a", "#f4e7dc", "#9c2a4c"], wrap: "#efe3d6", ribbon: "#5e1735" },
    { title: "זר לבן", img: "", colors: ["#fbf7f2", "#f1ebe4", "#fffdfa"], wrap: "#e8ddd2", ribbon: "#c9577a" }
  ],

  /* Up to 3 short videos. Each one is either:
       { tiktok: "https://www.tiktok.com/@liraz_boutique_gifts/video/1234567890" }
     or a local clip (short, muted, vertical):
       { src: "assets/video/clip1.mp4", poster: "assets/video/clip1.jpg" }
     Empty list: placeholders are shown. */
  videos: []
};
