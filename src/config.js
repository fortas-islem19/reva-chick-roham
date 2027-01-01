// كل ما يتغيّر في المتجر موجود هنا: الأسعار، العلب، الروابط.
// السعر null يعني «غير محدد بعد»: تعرض الصفحة أنه يُؤكد في واتساب ولا تخترع رقماً.

export const SHOP = {
  name: 'Réva Chic',
  tagline: "L'élégance qui vous ressemble",
  city: 'الجزائر العاصمة',
  phone: '0553463885',
  phoneDisplay: '0553 46 38 85',
  whatsapp: '213553463885',
  instagram: 'https://www.instagram.com/reva_chic/',
  tiktok: 'https://www.tiktok.com/@rva.chic',
  videos: [
    { title: 'فيديو الخواتم الأربعة', url: 'https://www.tiktok.com/@rva.chic/video/7717271604228803858' },
    { title: 'فيديو قلادة إنفينيتي', url: 'https://www.tiktok.com/@rva.chic/video/7715501463266528519' },
  ],
  facebook: '', // ضع رابط صفحة الفايسبوك هنا ليظهر في الصفحة
}

export const METALS = { gold: 'ذهبي', silver: 'فضي' }

export const PRODUCTS = [
  {
    id: 'rings',
    name: 'الخواتم الأربعة',
    detail: 'خاتم التاج، خاتم الحجر البيضاوي، الخاتم المفتوح والحلقة السادة. تُلبس معاً أو كل واحد وحده.',
    price: 1300,
    metals: ['gold', 'silver'],
  },
  {
    id: 'infinity',
    name: 'طقم إنفينيتي',
    detail: 'قلادة اللانهاية المرصّعة، رمز الحب الأبدي، مع الخواتم الأربعة. باللون الفضي.',
    price: null,
    metals: ['silver'],
  },
  {
    id: 'duo',
    name: 'طقم الحلقتين',
    detail: 'قلادة بحلقتين متشابكتين مع الخواتم الأربعة، باللون الذهبي.',
    price: null,
    metals: ['gold'],
  },
]

export const BOXES = [
  { id: 'standard', name: 'العلبة العادية', detail: 'داخلة في السعر', price: 0 },
  { id: 'luxe', name: 'علبة Luxe', detail: 'حمراء لامعة بقفل تاج ذهبي وبطانة بيضاء', price: null },
]

export const MAX_QUANTITY = 10
