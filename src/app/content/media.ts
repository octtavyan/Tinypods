// Public CDN references recovered from the live TinyPods pages. Edit URLs here, never put Cloudinary credentials in the frontend.
export const MEDIA = {
  "hero": [
    "https://res.cloudinary.com/driv1havv/image/upload/v1790242746/lwivzpeltrnhosze1dqo.webp",
    "https://res.cloudinary.com/driv1havv/image/upload/v1789725757/phspahrkewz4yx7an7nu.webp"
  ],
  "blackStar": [
    "https://res.cloudinary.com/driv1havv/image/upload/v1790334025/tpxatomruxenjkpmtjfc.webp"
  ],
  "bunkie": [
    "https://res.cloudinary.com/driv1havv/image/upload/v1781777275/wic5duamlvfprgduubod.webp",
    "https://res.cloudinary.com/driv1havv/image/upload/v1781777277/usguvhkhzedrsdq60olg.webp",
    "https://res.cloudinary.com/driv1havv/image/upload/v1781777278/xyqjvmnthvlqspcjbdkg.webp"
  ],
  "nova": [
    "https://res.cloudinary.com/driv1havv/image/upload/v1790333438/wstmag3rbfnkra5olzh3.webp",
    "https://res.cloudinary.com/driv1havv/image/upload/v1792587017/nxppnhpkxzhc1ocbcw8a.webp",
    "https://res.cloudinary.com/driv1havv/image/upload/v1792587018/r9xemfwrnaupdnajjdfc.webp"
  ],
  "novaCard": "https://res.cloudinary.com/driv1havv/image/upload/v1792587231/qnlbnxfadhjhbauww3qm.webp",
  "discover": "https://res.cloudinary.com/driv1havv/image/upload/v1781777274/wphwwhnmc2zm1rgxfbn0.webp",
  "about": {
    "before": "https://res.cloudinary.com/driv1havv/image/upload/v1781777297/dx3tzsa67vcoy6oalxbl.webp",
    "after": "https://res.cloudinary.com/driv1havv/image/upload/v1781777319/zznxxcgip71iaxceh546.webp",
    "gallery": [
      "https://res.cloudinary.com/driv1havv/image/upload/v1781777282/bg2bqoft9hfuwq0xbjdw.webp",
      "https://res.cloudinary.com/driv1havv/image/upload/v1781777311/weeghwz8pf7mxqm5hg8w.webp",
      "https://res.cloudinary.com/driv1havv/image/upload/v1781777305/qrupjsoezvqrecty4em0.webp",
      "https://res.cloudinary.com/driv1havv/image/upload/v1781777285/yhftmewwoqhkngl6zpyx.webp",
      "https://res.cloudinary.com/driv1havv/image/upload/v1781777286/cmgcgkxnyzhexfiqpee6.webp"
    ],
    "mission": "https://res.cloudinary.com/driv1havv/image/upload/v1781777304/x2mmwijooslgo6xhake6.webp",
    "story": "https://res.cloudinary.com/driv1havv/image/upload/v1781777313/h3oi7ytfuq1na1uudukl.webp"
  }
};
export const mediaItems = (urls:string[]) => urls.map((url,i)=>({id:url, url, filename:url.split('/').pop()||'image.webp',type:'image/webp'}));
