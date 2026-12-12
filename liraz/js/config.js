/* Liraz Boutique Gifts: everything Liraz may want to change, in one place.
   An empty value ("") hides its button automatically. */
window.LIRAZ = {
  instagram: "liraz_boutique_gifts",
  tiktok: "liraz_boutique_gifts",
  // WhatsApp in international format without "+" or dashes, e.g. "9725XXXXXXXX".
  whatsapp: "",

  /* Bouquets in the gallery. Add a photo: put it in assets/bouquets/ and set img.
     Until then a clear "photo goes here" placeholder is shown. */
  bouquets: [
    { title: "זר ורדים", img: "" },
    { title: "זר צבעוני", img: "" },
    { title: "זר בגווני פסטל", img: "" },
    { title: "זר אדום", img: "" },
    { title: "זר לבן", img: "" },
    { title: "זר גדול", img: "" }
  ],

  /* Up to 3 short videos. Each one is either:
       { tiktok: "https://www.tiktok.com/@liraz_boutique_gifts/video/1234567890" }
     or a local clip (short, muted, vertical):
       { src: "assets/video/clip1.mp4", poster: "assets/video/clip1.jpg" }
     Empty list: placeholders are shown. */
  videos: []
};
