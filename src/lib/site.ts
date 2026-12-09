// All values here are placeholders. They move to the site_settings table (admin dashboard) in Phase 5.
export const site = {
  name: "ImHoq",
  fullName: "Imdadul Hoque Riju",
  whatsapp: "", // digits with country code, e.g. 91XXXXXXXXXX
  email: "",
  facebook: "https://www.facebook.com/btwitzimu/",
};
export const nav = [
  ["Home", "/"], ["About Me", "/about"], ["Services", "/services"], ["Portfolio", "/portfolio"],
  ["Dreamcatcher Academy", "/dreamcatcher"], ["Blog", "/blog"], ["Contact", "/contact"],
] as const;
export const services = [
  { slug: "website-development", title: "Website Design & Development", blurb: "Business websites, landing pages, responsive design and ongoing maintenance." },
  { slug: "software-development", title: "Custom Software Development", blurb: "Business tools, dashboards and workflow systems built around how you work." },
  { slug: "digital-marketing", title: "Digital Marketing", blurb: "Strategy, social media, content, campaign planning and performance reports." },
  { slug: "business-digitalization", title: "Business Digitalization", blurb: "Move your processes online and make daily work faster to run." },
  { slug: "ai-automation", title: "AI Automation", blurb: "Practical AI workflows that save time on repeat tasks." },
  { slug: "ai-video-production", title: "AI Video Production", blurb: "AI-assisted video creation, editing workflows and content production." },
];
export const courseCategories = ["Website Development", "Software Development", "AI Video Making", "Digital Marketing", "AI Tools & Automation"];
export function waLink(msg: string) {
  return site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg)}` : "/contact";
}
