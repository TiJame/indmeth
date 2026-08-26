export const siteConfig = {
  name: "IndMeth",
  legalName: "IndMeth Engineering",
  tagline: "Engineering better methods. Delivering real results.",
  description:
    "IndMeth designs efficient industrial processes and helps manufacturers raise quality, standardize operations, and drive continuous improvement through proven methodologies, automation, and custom machine development.",
  url: "https://www.indmeth.com.br",
  locale: "en_US",
  phoneDisplay: "+55 (32) 9 9197-7784",
  phoneE164: "+5532991977784",
  whatsappUrl: "https://wa.me/5532991977784",
  email: "contact@indmeth.com.br",
  address: "Juiz de Fora, Minas Gerais, Brazil",
  socials: {
    linkedin: "https://www.linkedin.com/company/indmeth",
    instagram: "https://www.instagram.com/indmeth",
  },
} as const;

export const navItems = [
  { label: "Services", href: "/services" },
  { label: "About Us", href: "/about" },
  { label: "Approach", href: "/approach" },
  { label: "Insights", href: "/insights" },
] as const;
