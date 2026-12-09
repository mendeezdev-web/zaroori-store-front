// Urdu wording for the storefront's fixed text. Keys are the English exactly as it appears on screen.
// What a store writes itself (product names, descriptions, policies, the banner) is shown as written.

export const URDU: Record<string, string> = {
  // Header, menu and footer
  Shop: "دکان",
  Sale: "سیل",
  Categories: "اقسام",
  About: "ہمارے بارے میں",
  Blog: "بلاگ",
  Delivery: "ڈیلیوری",
  Contact: "رابطہ",
  Search: "تلاش",
  "Search the range": "مصنوعات تلاش کریں",
  "Your account": "آپ کا اکاؤنٹ",
  "Close menu": "مینو بند کریں",
  "Open menu": "مینو کھولیں",
  Cart: "ٹوکری",
  Visit: "دیکھیں",
  Orders: "آرڈر",
  Checkout: "چیک آؤٹ",
  "How delivery works": "ڈیلیوری کیسے ہوتی ہے",
  "Check an order": "آرڈر چیک کریں",
  Privacy: "رازداری",
  Terms: "شرائط",
  Returns: "واپسی",

  // Products
  "Out of stock": "اسٹاک ختم",
  Fewer: "کم",
  More: "زیادہ",
  Added: "شامل ہو گیا",
  "Add to cart": "ٹوکری میں ڈالیں",
  "Saved to your wishlist": "پسندیدہ میں محفوظ",
  "Save to wishlist": "پسندیدہ میں رکھیں",
  "The range": "تمام مصنوعات",
  "Nothing matches.": "کوئی چیز نہیں ملی۔",
  "Clear the filters": "فلٹر ہٹائیں",
  Department: "شعبہ",
  "Price (Rs)": "قیمت (روپے)",
  "In stock only": "صرف دستیاب اشیا",
  Sort: "ترتیب",
  "Show results": "نتائج دکھائیں",
  Clear: "صاف کریں",
  "Price, low to high": "قیمت، کم سے زیادہ",
  "Price, high to low": "قیمت، زیادہ سے کم",
  "Name or code": "نام یا کوڈ",
  "Minimum price": "کم از کم قیمت",
  "Maximum price": "زیادہ سے زیادہ قیمت",
  Min: "کم از کم",
  Max: "زیادہ سے زیادہ",

  // Reviews
  Reviews: "تبصرے",
  "Write a review": "تبصرہ لکھیں",
  "Your rating": "آپ کی ریٹنگ",
  "Your name": "آپ کا نام",
  "Your review": "آپ کا تبصرہ",
  "Order number": "آرڈر نمبر",
  "Phone on the order": "آرڈر پر درج فون نمبر",
  Cancel: "منسوخ",
  "Send review": "تبصرہ بھیجیں",
  "Sending…": "بھیجا جا رہا ہے…",

  // Cart
  "Your cart is empty.": "آپ کی ٹوکری خالی ہے۔",
  "Shop the range": "خریداری کریں",
  Total: "کل رقم",
  "You pay before we pack it.": "پیکنگ سے پہلے ادائیگی ہوتی ہے۔",
  "No longer in the shop": "اب دکان میں دستیاب نہیں",
  Loading: "لوڈ ہو رہا ہے",
  Remove: "ہٹائیں",

  // Checkout
  "Nothing to check out.": "چیک آؤٹ کے لیے کچھ نہیں ہے۔",
  "Where should it go?": "کہاں بھیجنا ہے؟",
  "Your saved addresses": "آپ کے محفوظ پتے",
  Name: "نام",
  Phone: "فون",
  Email: "ای میل",
  City: "شہر",
  Address: "پتہ",
  "Pay with": "ادائیگی کا طریقہ",
  JazzCash: "جاز کیش",
  EasyPaisa: "ایزی پیسہ",
  "Wallet or account": "والٹ یا اکاؤنٹ",
  Card: "کارڈ",
  "Visa or Mastercard": "ویزا یا ماسٹر کارڈ",
  "Cash on delivery": "کیش آن ڈیلیوری",
  "Pay the rider": "رائیڈر کو ادا کریں",
  "Send this again": "یہ آرڈر دوبارہ بھیجیں",
  "Just this once": "صرف اس بار",
  "Every week": "ہر ہفتے",
  "Every 2 weeks": "ہر دو ہفتے",
  "Every month": "ہر مہینے",
  "Your order": "آپ کا آرڈر",
  "Discount code": "رعایتی کوڈ",
  Apply: "لگائیں",
  "Gift card": "گفٹ کارڈ",
  "Edit cart": "ٹوکری بدلیں",
  Subtotal: "ذیلی رقم",
  Discount: "رعایت",
  Free: "مفت",
  "Placing…": "آرڈر ہو رہا ہے…",
  "Checking…": "چیک ہو رہا ہے…",
  "Nothing is left to pay.": "ادا کرنے کو کچھ باقی نہیں۔",
  "Could not place the order": "آرڈر نہیں ہو سکا",

  // After ordering
  "Order placed": "آرڈر ہو گیا",
  "How to pay": "ادائیگی کیسے کریں",
  "Check this order": "یہ آرڈر چیک کریں",
  "Keep browsing": "مزید دیکھیں",
  "Sign in": "سائن اِن",
};

/** Wording with a changing part, such as a price. $1 is put back where it was. */
export const URDU_PATTERNS: [RegExp, string][] = [
  [/^Place order · (.+)$/, "آرڈر کریں · $1"],
  [/^Total (Rs .+)$/, "کل رقم $1"],
  [/^Cart, (\d+) items$/, "ٹوکری، $1 اشیا"],
];

export function toUrdu(text: string): string | null {
  const key = text.replace(/\s+/g, " ").trim();
  if (!key) return null;
  const exact = URDU[key];
  if (exact) return exact;
  for (const [shape, to] of URDU_PATTERNS) if (shape.test(key)) return key.replace(shape, to);
  return null;
}
