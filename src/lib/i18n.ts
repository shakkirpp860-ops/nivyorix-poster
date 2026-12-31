import type { Language } from '../types';

export interface UIStrings {
  appName: string;
  navCreate: string;
  navIdeas: string;
  navSaved: string;
  navPro: string;
  heroTitle: string;
  heroSubtitle: string;
  step1Label: string;
  step1Hint: string;
  uploadPhoto: string;
  changePhoto: string;
  removePhoto: string;
  orTrySample: string;
  samplePerfume: string;
  sampleCafe: string;
  step2Label: string;
  offerPlaceholder: string;
  shopNameLabel: string;
  shopNamePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  step3Cta: string;
  creating: string;
  surpriseMe: string;
  newDesign: string;
  redesigning: string;
  downloadPost: string;
  downloadStory: string;
  downloadYoutube: string;
  downloadHd: string;
  shareWhatsapp: string;
  postFormat: string;
  storyFormat: string;
  youtubeFormat: string;
  captionsTitle: string;
  youtubeSeoTitle: string;
  youtubeTitleLabel: string;
  youtubeDescLabel: string;
  youtubeHashtagsLabel: string;
  copyAllYoutube: string;
  generateYoutubeSeo: string;
  generatingYoutubeSeo: string;
  autoRefreshDesign: string;
  youtubeTrendsTitle: string;
  youtubeTrendsSub: string;
  refreshYoutubeTrends: string;
  useYoutubeTrend: string;
  activeStyleHint: string;
  clearStyleHint: string;
  copyCaption: string;
  copied: string;
  instagram: string;
  whatsappStatus: string;
  tiktok: string;
  dailyIdeasTitle: string;
  dailyIdeasSub: string;
  refreshIdeas: string;
  loadingIdeas: string;
  useIdea: string;
  quotaFreeLabel: (remaining: number) => string;
  quotaDailyBonus: string;
  quotaProLabel: string;
  quotaExhausted: string;
  unlockProBanner: string;
  unlockProCta: string;
  customLogoLabel: string;
  customLogoLocked: string;
  uploadLogo: string;
  removeLogo: string;
  previewPlaceholderTitle: string;
  previewPlaceholderSub: string;
  savedTitle: string;
  savedEmpty: string;
  openPoster: string;
  deleteSaved: string;
  proModalTitle: string;
  proModalSub: string;
  proBenefit1: string;
  proBenefit2: string;
  proBenefit3: string;
  licenseInputPlaceholder: string;
  activateLicense: string;
  verifying: string;
  proActiveTitle: string;
  proExpiresOn: string;
  deactivateLicense: string;
  adminTooltip: string;
  installApp: string;
  installIOS: string;
  iosGuideTitle: string;
  iosGuideStep1: string;
  iosGuideStep2: string;
  close: string;
  offlineBanner: string;
  designLabel: string;
  errorPrefix: string;
  dir: 'ltr' | 'rtl';
}

export const STRINGS: Record<Language, UIStrings> = {
  en: {
    appName: 'AI Poster Studio',
    navCreate: 'Create',
    navIdeas: 'Ideas',
    navSaved: 'Saved',
    navPro: 'Pro',
    heroTitle: 'Studio posters in 30 seconds',
    heroSubtitle: 'Upload a photo, type your offer, and get an HD poster with captions ready to share.',
    step1Label: '1. Product photo',
    step1Hint: 'Optional — works great with typography only',
    uploadPhoto: 'Upload Photo',
    changePhoto: 'Change Photo',
    removePhoto: 'Remove',
    orTrySample: 'Try a sample:',
    samplePerfume: 'Arabic Perfume',
    sampleCafe: 'Cafe Latte',
    step2Label: '2. About your offer',
    offerPlaceholder: 'e.g. Weekend 20% Off on Arabic Perfume',
    shopNameLabel: 'Shop Name (optional)',
    shopNamePlaceholder: 'Al Noor Perfumes',
    phoneLabel: 'Phone / WhatsApp (optional)',
    phonePlaceholder: '+971 50 123 4567',
    step3Cta: 'Create Magic Poster',
    creating: 'Designing your poster...',
    surpriseMe: 'Surprise Me',
    newDesign: 'New Design',
    redesigning: 'Refreshing style...',
    downloadPost: 'Post 1080×1080',
    downloadStory: 'Story 1080×1920',
    downloadYoutube: 'YouTube 1280×720',
    downloadHd: 'Download HD Poster',
    shareWhatsapp: 'Share to WhatsApp',
    postFormat: 'Post 1:1',
    storyFormat: 'Story 9:16',
    youtubeFormat: 'YouTube 16:9',
    captionsTitle: 'Ready-to-copy captions',
    youtubeSeoTitle: 'YouTube SEO Title, Description & Hashtags',
    youtubeTitleLabel: 'Video Title',
    youtubeDescLabel: 'Description',
    youtubeHashtagsLabel: 'Hashtags',
    copyAllYoutube: 'Copy All YouTube SEO',
    generateYoutubeSeo: 'Generate YouTube SEO',
    generatingYoutubeSeo: 'Generating SEO...',
    autoRefreshDesign: 'Auto-Refresh Design',
    youtubeTrendsTitle: "Today's Trending YouTube Styles & Topics",
    youtubeTrendsSub: 'Auto-updated daily with Gemini AI — tap any trend to apply it',
    refreshYoutubeTrends: 'Refresh Trends',
    useYoutubeTrend: 'Apply style',
    activeStyleHint: 'Style',
    clearStyleHint: 'Clear',
    copyCaption: 'Copy',
    copied: 'Copied',
    instagram: 'Instagram',
    whatsappStatus: 'WhatsApp',
    tiktok: 'TikTok',
    dailyIdeasTitle: "Today's Fresh Post Ideas",
    dailyIdeasSub: 'Tap any idea to auto-fill your offer in one click',
    refreshIdeas: 'Fresh Ideas',
    loadingIdeas: 'Loading today’s ideas...',
    useIdea: 'Use idea',
    quotaFreeLabel: (n) => `${n} free ${n === 1 ? 'poster' : 'posters'} left`,
    quotaDailyBonus: 'Includes 1 bonus poster daily',
    quotaProLabel: 'Pro Active · Unlimited HD',
    quotaExhausted: 'You used today’s free posters. Come back tomorrow for 1 free bonus or unlock Pro.',
    unlockProBanner: 'Unlock Unlimited Pro + Custom Shop Logo',
    unlockProCta: 'Enter License Key',
    customLogoLabel: 'Custom Shop Logo',
    customLogoLocked: 'Unlock with Pro License',
    uploadLogo: 'Upload Logo',
    removeLogo: 'Remove',
    previewPlaceholderTitle: 'Your poster preview appears here',
    previewPlaceholderSub: 'Tap "Create Magic Poster" or try a daily idea to generate a fresh HD design.',
    savedTitle: 'Your Saved Posters',
    savedEmpty: 'No posters saved yet. Create your first poster to see it here.',
    openPoster: 'Open',
    deleteSaved: 'Delete',
    proModalTitle: 'Unlock Pro Studio',
    proModalSub: 'Activate your client license key to remove watermarks and design without daily limits.',
    proBenefit1: 'Unlimited HD posters (Post & Story)',
    proBenefit2: 'Custom shop logo placement on every poster',
    proBenefit3: 'Clean export with zero watermark',
    licenseInputPlaceholder: 'APS-XXXX-XXXX-XXXX',
    activateLicense: 'Activate Key',
    verifying: 'Checking key...',
    proActiveTitle: 'Pro License Active',
    proExpiresOn: 'Valid until',
    deactivateLicense: 'Remove Key',
    adminTooltip: 'Admin Panel',
    installApp: 'Install App',
    installIOS: 'Install on iOS',
    iosGuideTitle: 'Install on iPhone / iPad',
    iosGuideStep1: '1. Tap the Share button in Safari.',
    iosGuideStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
    offlineBanner: 'Offline mode — showing saved content.',
    designLabel: 'Style',
    errorPrefix: 'Could not generate:',
    dir: 'ltr',
  },
  ar: {
    appName: 'AI Poster Studio',
    navCreate: 'تصميم',
    navIdeas: 'أفكار',
    navSaved: 'المحفوظات',
    navPro: 'برو',
    heroTitle: 'ملصقات احترافية في 30 ثانية',
    heroSubtitle: 'ارفع صورة المنتج، اكتب العرض، واحصل على بوستر عالي الدقة مع نصوص جاهزة للنشر.',
    step1Label: '1. صورة المنتج',
    step1Hint: 'اختيارية — يعمل بروعة حتى بالتصميم الكتابي فقط',
    uploadPhoto: 'رفع صورة',
    changePhoto: 'تغيير الصورة',
    removePhoto: 'حذف',
    orTrySample: 'جرّب مثالاً:',
    samplePerfume: 'عطر عربي',
    sampleCafe: 'لاتيه مقهى',
    step2Label: '2. تفاصيل العرض',
    offerPlaceholder: 'مثال: خصم 20% نهاية الأسبوع على العطور العربية',
    shopNameLabel: 'اسم المتجر (اختياري)',
    shopNamePlaceholder: 'عطور النور',
    phoneLabel: 'رقم الهاتف / واتساب (اختياري)',
    phonePlaceholder: '+971 50 123 4567',
    step3Cta: 'إنشاء بوستر سحري',
    creating: 'جارٍ تصميم البوستر...',
    surpriseMe: 'فاجئني',
    newDesign: 'تصميم جديد',
    redesigning: 'جارٍ تحديث الشكل...',
    downloadPost: 'منشور 1080×1080',
    downloadStory: 'ستوري 1080×1920',
    downloadYoutube: 'يوتيوب 1280×720',
    downloadHd: 'تحميل بجودة HD',
    shareWhatsapp: 'مشاركة واتساب',
    postFormat: 'منشور 1:1',
    storyFormat: 'ستوري 9:16',
    youtubeFormat: 'يوتيوب 16:9',
    captionsTitle: 'نصوص جاهزة للنسخ',
    youtubeSeoTitle: 'عنوان ووصف وهاشتاقات يوتيوب (SEO)',
    youtubeTitleLabel: 'عنوان الفيديو',
    youtubeDescLabel: 'الوصف',
    youtubeHashtagsLabel: 'الهاشتاقات',
    copyAllYoutube: 'نسخ كل بيانات يوتيوب',
    generateYoutubeSeo: 'إنشاء بيانات يوتيوب SEO',
    generatingYoutubeSeo: 'جارٍ الإنشاء...',
    autoRefreshDesign: 'تحديث تلقائي للتصميم',
    youtubeTrendsTitle: 'أساليب ومواضيع يوتيوب الرائجة اليوم',
    youtubeTrendsSub: 'تُحدَّث يومياً تلقائياً عبر Gemini AI — اضغط لتطبيق أي أسلوب',
    refreshYoutubeTrends: 'تحديث الترندات',
    useYoutubeTrend: 'تطبيق الأسلوب',
    activeStyleHint: 'الأسلوب',
    clearStyleHint: 'مسح',
    copyCaption: 'نسخ',
    copied: 'تم النسخ',
    instagram: 'إنستغرام',
    whatsappStatus: 'واتساب',
    tiktok: 'تيك توك',
    dailyIdeasTitle: 'أفكار منشورات اليوم الجديدة',
    dailyIdeasSub: 'اضغط على أي فكرة لتعبئة العرض فوراً بنقرة واحدة',
    refreshIdeas: 'أفكار جديدة',
    loadingIdeas: 'جارٍ تحميل أفكار اليوم...',
    useIdea: 'استخدم الفكرة',
    quotaFreeLabel: (n) => `متبقٍ ${n} ${n === 1 ? 'بوستر مجاني' : 'بوسترات مجانية'}`,
    quotaDailyBonus: 'يشمل بوستر مجاني إضافي يومياً',
    quotaProLabel: 'برو مفعّل · تصميم بلا حدود',
    quotaExhausted: 'استخدمت بوسترات اليوم المجانية. عد غداً لبوستر إضافي أو فعّل نسخة برو.',
    unlockProBanner: 'افتح برو غير المحدود + شعار متجرك المخصص',
    unlockProCta: 'أدخل مفتاح التفعيل',
    customLogoLabel: 'شعار المتجر المخصص',
    customLogoLocked: 'متاح مع مفتاح برو',
    uploadLogo: 'رفع الشعار',
    removeLogo: 'حذف',
    previewPlaceholderTitle: 'معاينة البوستر تظهر هنا',
    previewPlaceholderSub: 'اضغط "إنشاء بوستر سحري" أو اختر فكرة يومية لإنشاء تصميم HD جديد.',
    savedTitle: 'البوسترات المحفوظة',
    savedEmpty: 'لا توجد بوسترات محفوظة بعد. أنشئ أول تصميم ليظهر هنا.',
    openPoster: 'فتح',
    deleteSaved: 'حذف',
    proModalTitle: 'تفعيل نسخة برو',
    proModalSub: 'أدخل مفتاح الترخيص لإزالة العلامة المائية والتصميم بلا حدود يومية.',
    proBenefit1: 'تصاميم HD غير محدودة (منشور وستوري)',
    proBenefit2: 'إضافة شعار متجرك على كل بوستر',
    proBenefit3: 'تحميل نظيف بدون علامة مائية',
    licenseInputPlaceholder: 'APS-XXXX-XXXX-XXXX',
    activateLicense: 'تفعيل المفتاح',
    verifying: 'جارٍ التحقق...',
    proActiveTitle: 'مفتاح برو مفعّل',
    proExpiresOn: 'صالح حتى',
    deactivateLicense: 'إزالة المفتاح',
    adminTooltip: 'لوحة الإدارة',
    installApp: 'تثبيت التطبيق',
    installIOS: 'تثبيت على iOS',
    iosGuideTitle: 'التثبيت على iPhone / iPad',
    iosGuideStep1: '1. اضغط على زر المشاركة في متصفح Safari.',
    iosGuideStep2: '2. اختر إضافة إلى الشاشة الرئيسية.',
    close: 'إغلاق',
    offlineBanner: 'وضع عدم الاتصال — عرض المحتوى المحفوظ.',
    designLabel: 'النمط',
    errorPrefix: 'تعذّر الإنشاء:',
    dir: 'rtl',
  },
  ml: {
    appName: 'AI Poster Studio',
    navCreate: 'സൃഷ്ടിക്കുക',
    navIdeas: 'ആശയങ്ങൾ',
    navSaved: 'സേവ് ചെയ്തവ',
    navPro: 'പ്രോ',
    heroTitle: '30 സെക്കൻഡിൽ സ്റ്റുഡിയോ പോസ്റ്ററുകൾ',
    heroSubtitle: 'ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യൂ, ഓഫർ എഴുതൂ — ക്യാപ്ഷനും HD പോസ്റ്ററും തയ്യാർ.',
    step1Label: '1. പ്രോഡക്റ്റ് ഫോട്ടോ',
    step1Hint: 'ഓപ്ഷണൽ — ഫോട്ടോ ഇല്ലാതെയും മികച്ച പോസ്റ്റർ നിർമ്മിക്കാം',
    uploadPhoto: 'ഫോട്ടോ അപ്‌ലോഡ്',
    changePhoto: 'ഫോട്ടോ മാറ്റുക',
    removePhoto: 'നീക്കം ചെയ്യുക',
    orTrySample: 'സാമ്പിൾ നോക്കൂ:',
    samplePerfume: 'അറബിക് പെർഫ്യൂം',
    sampleCafe: 'കഫേ ലാറ്റെ',
    step2Label: '2. ഓഫർ വിവരങ്ങൾ',
    offerPlaceholder: 'ഉദാ: അറബിക് പെർഫ്യൂമിന് വീക്കെൻഡ് 20% ഓഫർ',
    shopNameLabel: 'കടയുടെ പേര് (ഓപ്ഷണൽ)',
    shopNamePlaceholder: 'അൽ നൂർ പെർഫ്യൂംസ്',
    phoneLabel: 'ഫോൺ / വാട്സ്ആപ്പ് (ഓപ്ഷണൽ)',
    phonePlaceholder: '+91 98765 43210',
    step3Cta: 'മാജിക് പോസ്റ്റർ സൃഷ്ടിക്കുക',
    creating: 'പോസ്റ്റർ ഡിസൈൻ ചെയ്യുന്നു...',
    surpriseMe: 'സർപ്രൈസ് മോഡ്',
    newDesign: 'പുതിയ ഡിസൈൻ',
    redesigning: 'പുതിയ ശൈലി ഒരുക്കുന്നു...',
    downloadPost: 'പോസ്റ്റ് 1080×1080',
    downloadStory: 'സ്റ്റോറി 1080×1920',
    downloadYoutube: 'യൂട്യൂബ് 1280×720',
    downloadHd: 'HD പോസ്റ്റർ ഡൗൺലോഡ്',
    shareWhatsapp: 'വാട്സ്ആപ്പിൽ ഷെയർ',
    postFormat: 'പോസ്റ്റ് 1:1',
    storyFormat: 'സ്റ്റോറി 9:16',
    youtubeFormat: 'യൂട്യൂബ് 16:9',
    captionsTitle: 'കോപ്പി ചെയ്യാനുള്ള ക്യാപ്ഷനുകൾ',
    youtubeSeoTitle: 'യൂട്യൂബ് SEO ടൈറ്റിൽ, വിവരണം & ഹാഷ്‌ടാഗുകൾ',
    youtubeTitleLabel: 'വീഡിയോ ടൈറ്റിൽ',
    youtubeDescLabel: 'വിവരണം',
    youtubeHashtagsLabel: 'ഹാഷ്‌ടാഗുകൾ',
    copyAllYoutube: 'എല്ലാം കോപ്പി ചെയ്യുക',
    generateYoutubeSeo: 'യൂട്യൂബ് SEO സൃഷ്ടിക്കുക',
    generatingYoutubeSeo: 'സൃഷ്ടിക്കുന്നു...',
    autoRefreshDesign: 'ഡിസൈൻ ഓട്ടോ-റീഫ്രഷ്',
    youtubeTrendsTitle: 'ഇന്നത്തെ ട്രെൻഡിംഗ് യൂട്യൂബ് ശൈലികളും വിഷയങ്ങളും',
    youtubeTrendsSub: 'Gemini AI വഴി ദിവസേന പുതുക്കുന്നു — പ്രയോഗിക്കാൻ ടാപ്പ് ചെയ്യൂ',
    refreshYoutubeTrends: 'ട്രെൻഡുകൾ പുതുക്കുക',
    useYoutubeTrend: 'ശൈലി ഉപയോഗിക്കുക',
    activeStyleHint: 'ശൈലി',
    clearStyleHint: 'മായ്ക്കുക',
    copyCaption: 'കോപ്പി',
    copied: 'കോപ്പി ചെയ്തു',
    instagram: 'ഇൻസ്റ്റാഗ്രാം',
    whatsappStatus: 'വാട്സ്ആപ്പ്',
    tiktok: 'ടിക്‌ടോക്ക്',
    dailyIdeasTitle: 'ഇന്നത്തെ പുത്തൻ പോസ്റ്റ് ആശയങ്ങൾ',
    dailyIdeasSub: 'ഒരു ക്ലിക്കിൽ ഓഫർ പൂരിപ്പിക്കാൻ ഏതെങ്കിലും ആശയം ടാപ്പ് ചെയ്യൂ',
    refreshIdeas: 'പുതിയ ആശയങ്ങൾ',
    loadingIdeas: 'ആശയങ്ങൾ ലോഡ് ചെയ്യുന്നു...',
    useIdea: 'ഉപയോഗിക്കുക',
    quotaFreeLabel: (n) => `${n} സൗജന്യ പോസ്റ്റർ ബാക്കി`,
    quotaDailyBonus: 'ദിവസേന 1 ബോണസ് പോസ്റ്റർ സൗജന്യം',
    quotaProLabel: 'പ്രോ സജീവം · പരിധിയില്ലാത്ത HD',
    quotaExhausted: 'ഇന്നത്തെ സൗജന്യ പോസ്റ്ററുകൾ തീർന്നു. നാളെ 1 ബോണസ് ലഭിക്കും അല്ലെങ്കിൽ പ്രോ അൺലോക്ക് ചെയ്യൂ.',
    unlockProBanner: 'പരിധിയില്ലാത്ത പ്രോ + സ്വന്തം ഷോപ്പ് ലോഗോ',
    unlockProCta: 'ലൈസൻസ് കീ നൽകുക',
    customLogoLabel: 'ഷോപ്പ് ലോഗോ',
    customLogoLocked: 'പ്രോ ലൈസൻസ് വേണം',
    uploadLogo: 'ലോഗോ അപ്‌ലോഡ്',
    removeLogo: 'നീക്കം ചെയ്യുക',
    previewPlaceholderTitle: 'നിങ്ങളുടെ പോസ്റ്റർ ഇവിടെ കാണാം',
    previewPlaceholderSub: 'HD ഡിസൈൻ ലഭിക്കാൻ "മാജിക് പോസ്റ്റർ സൃഷ്ടിക്കുക" ടാപ്പ് ചെയ്യൂ.',
    savedTitle: 'സേവ് ചെയ്ത പോസ്റ്ററുകൾ',
    savedEmpty: 'ഇതുവരെ പോസ്റ്ററുകൾ സേവ് ചെയ്തിട്ടില്ല.',
    openPoster: 'തുറക്കുക',
    deleteSaved: 'ഡിലീറ്റ്',
    proModalTitle: 'പ്രോ സ്റ്റുഡിയോ അൺലോക്ക് ചെയ്യൂ',
    proModalSub: 'വാട്ടർമാർക്ക് മാറ്റാനും പരിധിയില്ലാതെ HD പോസ്റ്റർ നിർമ്മിക്കാനും ലൈസൻസ് കീ നൽകൂ.',
    proBenefit1: 'പരിധിയില്ലാത്ത HD പോസ്റ്ററുകൾ (Post & Story)',
    proBenefit2: 'എല്ലാ പോസ്റ്ററിലും സ്വന്തം ഷോപ്പ് ലോഗോ',
    proBenefit3: 'വാട്ടർമാർക്ക് ഇല്ലാത്ത ക്ലീൻ ഡൗൺലോഡ്',
    licenseInputPlaceholder: 'APS-XXXX-XXXX-XXXX',
    activateLicense: 'കീ ആക്റ്റിവേറ്റ് ചെയ്യുക',
    verifying: 'പരിശോധിക്കുന്നു...',
    proActiveTitle: 'പ്രോ ലൈസൻസ് സജീവമാണ്',
    proExpiresOn: 'കാലാവധി',
    deactivateLicense: 'കീ നീക്കം ചെയ്യുക',
    adminTooltip: 'അഡ്മിൻ പാനൽ',
    installApp: 'ആപ്പ് ഇൻസ്റ്റാൾ',
    installIOS: 'iOS-ൽ ഇൻസ്റ്റാൾ',
    iosGuideTitle: 'iPhone / iPad-ൽ ഇൻസ്റ്റാൾ ചെയ്യാം',
    iosGuideStep1: '1. Safari-യിലെ Share ബട്ടൺ ടാപ്പ് ചെയ്യൂ.',
    iosGuideStep2: '2. Add to Home Screen തിരഞ്ഞെടുക്കൂ.',
    close: 'അടയ്ക്കുക',
    offlineBanner: 'ഓഫ്‌ലൈൻ മോഡ് — സേവ് ചെയ്ത വിവരങ്ങൾ കാണിക്കുന്നു.',
    designLabel: 'സ്റ്റൈൽ',
    errorPrefix: 'സൃഷ്ടിക്കാനായില്ല:',
    dir: 'ltr',
  },
};
