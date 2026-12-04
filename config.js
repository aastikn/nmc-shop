// Public settings for the NMC shop. The Supabase key below is a publishable key, safe to expose.
window.NMC = {
  supabaseUrl: 'https://mrwhgoirrhxaetuqcnic.supabase.co',
  supabaseKey: 'sb_publishable_FHRiLAHXA2YuyQFq7Qa_Rw_VY1NJrhP',
  shopName: 'NMC',
  tagline: 'Everyday kurtis, made modern',
  whatsapp: '',            // shop WhatsApp number with country code, digits only, e.g. 919876543210
  currency: '₹',
  sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
  categories: ['Everyday', 'Office', 'Festive', 'Co-ord sets', 'Anarkali', 'Straight'],
  colours: {
    Black:'#1c1c1c', White:'#f7f5f0', Red:'#c0282d', Maroon:'#6d1a2a', Pink:'#e48aa6', Peach:'#f3b79a',
    Yellow:'#f2c63d', Mustard:'#c8962a', Green:'#3f7d4e', Olive:'#6b6b2f', Teal:'#1f7a7a', Blue:'#2f5fa8',
    Navy:'#1c2a4d', Purple:'#6a3c8f', Beige:'#d8c6a5', Grey:'#8a8a8a', Orange:'#e0762b', Brown:'#6b4630'
  }
};
window.NMC.img = f => window.NMC.supabaseUrl + '/storage/v1/object/public/products/' + f;
